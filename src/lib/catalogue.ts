import {
  functionalities,
  machineSection,
  productSectionMeta,
  type Category,
  type Machine,
  type ProductSection,
} from "@/content/site-data";
import { DEMO_MODE, getDemoRows } from "@/lib/demo-admin";
import { supabase } from "@/integrations/supabase/client";
import { publishedMachineSpecification } from "@/content/official-machine-specifications";
import { resolveBundledAsset, sameJson } from "@/lib/media";

type ProductRow = Record<string, unknown>;

const CMS_RETRY_DELAY_MS = 5 * 60 * 1000;
let cmsRetryAfter = 0;

function stringList(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : fallback;
}

/** Every bundled catalogue image, used to repair saved copies of hashed asset URLs. */
export const builtInMachineImages: string[] = [
  ...new Set(functionalities.flatMap((machine) => [machine.image, ...(machine.images ?? [])])),
];

export function resolveMachineImage(url: string) {
  return resolveBundledAsset(url, builtInMachineImages);
}

/** Captions stay aligned with gallery images, so empty entries are kept. */
function captionList(value: unknown, fallback: string[]) {
  return Array.isArray(value) && value.length > 0
    ? value.map((item) => String(item ?? ""))
    : fallback;
}

/**
 * Machines whose specification table is generated from their `specs` list (the
 * robotics range and single-configuration casting machines). For these, an
 * edited `specs` list must regenerate the table, or the edit never shows.
 */
export function hasGeneratedSpecificationTable(machine: Machine) {
  return Boolean(
    machine.officialSourceUrl &&
    machine.specificationTables?.length &&
    sameJson(
      machine.specificationTables,
      publishedMachineSpecification(machine.specs, machine.officialSourceUrl),
    ),
  );
}

function specifications(value: unknown, fallback: Machine["specs"]) {
  if (!Array.isArray(value)) return fallback;
  const parsed = value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({ label: String(item.label ?? ""), value: String(item.value ?? "") }))
    .filter((item) => item.label && item.value);

  // Product rows created before specifications were populated contain the
  // column's default empty array. Keep the verified built-in specification
  // set in that case instead of replacing it with an empty table.
  return parsed.length > 0 ? parsed : fallback;
}

function specificationTables(
  value: unknown,
  fallback: Machine["specificationTables"],
): Machine["specificationTables"] {
  if (!Array.isArray(value)) return fallback;
  const parsed = value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      title: String(item.title ?? ""),
      columns: stringList(item.columns, []),
      rows: Array.isArray(item.rows)
        ? item.rows
            .filter(
              (row): row is Record<string, unknown> => Boolean(row) && typeof row === "object",
            )
            .map((row) => ({
              label: String(row.label ?? ""),
              values: Array.isArray(row.values) ? row.values.map((cell) => String(cell ?? "")) : [],
            }))
            .filter((row) => row.label && row.values.length > 0)
        : [],
      sourceUrl: item.sourceUrl ? String(item.sourceUrl) : undefined,
      note: item.note ? String(item.note) : undefined,
    }))
    .filter(
      (table) =>
        table.title &&
        table.columns.length > 0 &&
        table.rows.length > 0 &&
        table.rows.every((row) => row.values.length === table.columns.length),
    );

  return parsed.length > 0 ? parsed : fallback;
}

function specificationStatus(
  value: unknown,
  fallback: Machine["specificationStatus"],
): Machine["specificationStatus"] {
  return value === "verified" || value === "project-specific" || value === "source-review"
    ? value
    : fallback;
}

function category(value: unknown): Category {
  const next = String(value ?? "casting");
  return next === "automation" || next === "robotics" ? next : "casting";
}

function section(value: unknown, fallback: ProductSection): ProductSection {
  const next = String(value ?? "") as ProductSection;
  return next in productSectionMeta ? next : fallback;
}

function mergeProduct(row: ProductRow, base?: Machine): Machine {
  const nextCategory = category(row.category ?? base?.category);
  const fallbackImage = base?.image ?? "/productsimg/casting/4-pillar-wax-injector.png";
  const customImage = row.image_url ? resolveMachineImage(String(row.image_url)) : "";
  const image = customImage || base?.image || fallbackImage;

  const customGallery = stringList(row.gallery_images, []).map(resolveMachineImage);
  let images = customGallery.length > 0 ? customGallery : (base?.images ?? []);
  // A new main image replaces the matching first gallery view, so the detail
  // page does not keep showing the old photo.
  if (customGallery.length === 0 && customImage && base?.images && base.images[0] === base.image) {
    images = [customImage, ...base.images.slice(1)];
  }

  const specs = specifications(row.specs, base?.specs ?? []);
  const officialSourceUrl =
    String(row.official_source_url || base?.officialSourceUrl || "") || undefined;
  const generatedTable = base ? hasGeneratedSpecificationTable(base) : false;
  const storedTables = specificationTables(row.specification_tables, undefined);
  // Older saves copied the generated table into the CMS; treat that copy as unset.
  const customTables =
    storedTables && !(generatedTable && sameJson(storedTables, base?.specificationTables))
      ? storedTables
      : undefined;
  const tables =
    customTables ??
    (generatedTable && officialSourceUrl
      ? publishedMachineSpecification(specs, officialSourceUrl)
      : base?.specificationTables);

  return {
    code: String(row.code ?? base?.code ?? "CUSTOM"),
    slug: String(row.slug ?? base?.slug ?? "custom-machine"),
    title: String(row.title ?? base?.title ?? "Custom Machine"),
    image,
    desc: String(row.description ?? base?.desc ?? ""),
    category: nextCategory,
    section: section(
      row.section,
      base
        ? machineSection(base)
        : nextCategory === "casting"
          ? "wax-injection-machines"
          : "flexible-industrial-automation",
    ),
    tagline: String(row.tagline ?? base?.tagline ?? ""),
    group: base?.group ?? (nextCategory === "casting" ? "wax-automation" : "robotic"),
    images,
    highlights: stringList(row.highlights, base?.highlights ?? []),
    applications: stringList(row.applications, base?.applications ?? []),
    specs,
    specificationTables: tables,
    specificationStatus: specificationStatus(
      row.specification_status,
      base?.specificationStatus ?? (base ? "verified" : "project-specific"),
    ),
    specificationNote: String(row.specification_note || base?.specificationNote || "") || undefined,
    galleryCaptions: captionList(
      row.gallery_captions,
      customGallery.length > 0 ? [] : (base?.galleryCaptions ?? []),
    ),
    videos: base?.videos,
    officialSourceUrl,
    datasheetUrl: String(row.datasheet_url || base?.datasheetUrl || "") || undefined,
  };
}

/**
 * `hiddenSlugs` lists unpublished product rows. Visitors cannot read those rows,
 * so without it an unpublished override would leave the built-in machine live.
 */
export function mergeCatalogue(rows: ProductRow[], hiddenSlugs: Iterable<string> = []) {
  const overrides = new Map(rows.map((row) => [String(row.slug ?? ""), row]));
  const hidden = new Set(hiddenSlugs);
  const catalogue: Machine[] = [];

  for (const machine of functionalities) {
    const override = overrides.get(machine.slug);
    if (!override) {
      if (!hidden.has(machine.slug)) catalogue.push(machine);
      continue;
    }
    overrides.delete(machine.slug);
    if (override.published !== false) catalogue.push(mergeProduct(override, machine));
  }

  for (const row of overrides.values()) {
    if (row.published !== false && row.slug && row.title) catalogue.push(mergeProduct(row));
  }

  return catalogue;
}

export async function fetchPublishedMachines() {
  if (DEMO_MODE) {
    if (typeof window === "undefined") return functionalities;
    return mergeCatalogue(getDemoRows("products"));
  }

  // Avoid turning a temporary CMS/network outage into one failed request per
  // machine page. The source-controlled catalogue remains complete and safe to
  // serve while the CMS is retried after a short cooldown.
  if (Date.now() < cmsRetryAfter) return functionalities;

  const [{ data, error }, hiddenResult] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true }),
    // Added in migration 0018; until it is applied the call fails and nothing is hidden.
    supabase.rpc("hidden_product_slugs" as never),
  ]);
  if (error) {
    cmsRetryAfter = Date.now() + CMS_RETRY_DELAY_MS;
    console.warn("Product CMS is unavailable; serving the verified built-in catalogue.", error);
    return functionalities;
  }
  cmsRetryAfter = 0;
  const hiddenSlugs = hiddenResult.error
    ? []
    : ((hiddenResult.data ?? []) as unknown[]).map((item) =>
        typeof item === "string"
          ? item
          : String((item as Record<string, unknown>)["hidden_product_slugs"] ?? ""),
      );
  return mergeCatalogue((data ?? []) as ProductRow[], hiddenSlugs);
}

export async function fetchPublishedMachine(slug: string) {
  const catalogue = await fetchPublishedMachines();
  return catalogue.find((machine) => machine.slug === slug) ?? null;
}
