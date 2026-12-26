import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEMO_MODE } from "@/lib/demo-admin";
import { resolveBundledAsset } from "@/lib/media";
import { automationImages } from "@/content/automation-data";
import { categoryMeta, divisions, modeData } from "@/content/site-data";

export type SiteContentField = {
  key: string;
  label: string;
  defaultValue: string;
  multiline?: boolean;
  image?: boolean;
  /** A YouTube link/id or an uploaded MP4/WebM URL. */
  video?: boolean;
  number?: boolean;
  /** Heading shown above this field in the editor, to group related fields. */
  section?: string;
  hint?: string;
};

export type SiteContentPage = {
  id: string;
  label: string;
  description: string;
  group:
    | "Main pages"
    | "Divisions"
    | "Home sections"
    | "About sections"
    | "Media"
    | "Shared details";
  previewPath: string;
  fields: SiteContentField[];
};

export const SITE_CONTENT_GROUPS: SiteContentPage["group"][] = [
  "Main pages",
  "Divisions",
  "Home sections",
  "About sections",
  "Media",
  "Shared details",
];

const divisionImage = (category: string) =>
  divisions.find((division) => division.category === category)?.image ?? "";

const divisionCard = (category: string) =>
  divisions.find((division) => division.category === category);

function divisionTextPage(
  mode: "casting" | "robotics",
  home: { title: string; description: string; points: string[] },
): SiteContentPage {
  const card = divisionCard(mode);
  const label = mode === "casting" ? "Investment Casting" : "Robotics & Automation";
  return {
    id: `division_${mode}`,
    label,
    description: `Name, descriptions and capability lists for the ${label} division.`,
    group: "Divisions",
    previewPath: `/machines?division=${mode}`,
    fields: [
      {
        key: "name",
        label: "Division name",
        defaultValue: modeData[mode].label,
        section: "Everywhere",
        hint: "Home card title and the Divisions page card.",
      },
      {
        key: "catalogue_name",
        label: "Catalogue name",
        defaultValue: categoryMeta[mode].label,
        hint: "Used in the Machines page heading, e.g. “Robotics machines & systems.”",
      },
      {
        key: "summary",
        label: "Short description",
        defaultValue: modeData[mode].description,
        multiline: true,
        hint: "Home division card and the Machines page hero.",
      },
      {
        key: "divisions_description",
        label: "Divisions page description",
        defaultValue: card?.description ?? "",
        multiline: true,
        section: "Divisions page card",
      },
      {
        key: "divisions_points",
        label: "Capabilities (one per line)",
        defaultValue: (card?.points ?? []).join("\n"),
        multiline: true,
        hint: "The first four are shown on the card.",
      },
      {
        key: "home_title",
        label: "Section title",
        defaultValue: home.title,
        section: "Home page section",
      },
      {
        key: "home_description",
        label: "Section description",
        defaultValue: home.description,
        multiline: true,
      },
      {
        key: "home_points",
        label: "Bullet points (one per line)",
        defaultValue: home.points.join("\n"),
        multiline: true,
      },
    ],
  };
}

/** Splits a one-per-line admin field into trimmed, non-empty items. */
export function lines(value: string | undefined) {
  return (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export const SITE_CONTENT_PAGES: SiteContentPage[] = [
  {
    id: "home",
    label: "Home page",
    description: "Main hero message and primary calls to action.",
    group: "Main pages",
    previewPath: "/",
    fields: [
      {
        key: "eyebrow",
        label: "Hero eyebrow",
        defaultValue: "Engineering manufacturing systems since 1990",
      },
      { key: "title", label: "Hero title", defaultValue: "Precision in Every Cast." },
      { key: "accent", label: "Hero accent title", defaultValue: "Intelligence in Every Move." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "Modtech designs and builds investment casting machinery and customised turnkey automation—from robotic case handling and palletizing to pick-and-place and vision-guided cells.",
        multiline: true,
      },
      { key: "primary_cta", label: "Primary button", defaultValue: "Explore machines" },
      { key: "secondary_cta", label: "Secondary button", defaultValue: "Talk to engineering" },
    ],
  },
  {
    id: "about",
    label: "About page",
    description: "Company introduction, field gallery and the redesigned About experience.",
    group: "Main pages",
    previewPath: "/about",
    fields: [
      { key: "eyebrow", label: "Hero eyebrow", defaultValue: "/ About Modtech · Since 1990" },
      { key: "title", label: "Hero title", defaultValue: "Engineering that moves" },
      { key: "accent", label: "Hero accent title", defaultValue: "industry forward." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "We design, build and integrate production systems—from precision wax machinery to autonomous robotic cells—under one roof in Ahmedabad.",
        multiline: true,
      },
      {
        key: "about_photo_1",
        label: "Commissioning photo URL",
        defaultValue: "/gallery/customer-visits/international-machine-commissioning.webp",
        image: true,
      },
      {
        key: "about_photo_2",
        label: "Technical collaboration photo URL",
        defaultValue: "/gallery/customer-visits/international-technical-collaboration.webp",
        image: true,
      },
      {
        key: "about_photo_3",
        label: "Customer machine visit photo URL",
        defaultValue: "/gallery/customer-visits/uk-customer-machine-visit.webp",
        image: true,
      },
    ],
  },
  {
    id: "machines",
    label: "Machines page",
    description: "Product catalogue introduction.",
    group: "Main pages",
    previewPath: "/machines",
    fields: [
      { key: "eyebrow", label: "Hero eyebrow", defaultValue: "/ machines" },
      { key: "title", label: "Hero title", defaultValue: "Solutions across the" },
      { key: "accent", label: "Hero accent title", defaultValue: "production line." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "Choose a division to filter the catalogue, then open any machine for full specifications.",
        multiline: true,
      },
    ],
  },
  {
    id: "news",
    label: "Blogs & News page",
    description: "Blogs, news, insights and exhibitions page introduction.",
    group: "Main pages",
    previewPath: "/blog",
    fields: [
      { key: "eyebrow", label: "Hero eyebrow", defaultValue: "/ blogs @ modtech" },
      { key: "title", label: "Hero title", defaultValue: "Blogs, case studies &" },
      { key: "accent", label: "Hero accent title", defaultValue: "factory stories." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "Filter by robotics, automation or casting to dive into recent deployments and engineering deep-dives.",
        multiline: true,
      },
    ],
  },
  {
    id: "contact",
    label: "Contact page",
    description: "Contact-page headline and lead-in.",
    group: "Main pages",
    previewPath: "/contact",
    fields: [
      { key: "eyebrow", label: "Hero eyebrow", defaultValue: "/ contact" },
      { key: "title", label: "Hero title", defaultValue: "Let's engineer your" },
      { key: "accent", label: "Hero accent title", defaultValue: "next production line." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "Tell us about the part, the volume, and the cycle time. We'll come back with a system blueprint.",
        multiline: true,
      },
    ],
  },
  {
    id: "divisions",
    label: "Divisions page",
    description: "Text above the two division cards.",
    group: "Main pages",
    previewPath: "/divisions",
    fields: [
      { key: "title", label: "Division heading", defaultValue: "Two divisions." },
      { key: "accent", label: "Heading highlight", defaultValue: "One engineering team." },
      {
        key: "description",
        label: "Short division description",
        defaultValue: "Choose a division to see its machines and systems.",
        multiline: true,
      },
    ],
  },
  {
    id: "solutions",
    label: "Solutions page",
    description: "Automation services and solutions page introduction.",
    group: "Main pages",
    previewPath: "/solutions",
    fields: [
      { key: "eyebrow", label: "Hero eyebrow", defaultValue: "/ services & solutions" },
      { key: "title", label: "Hero title", defaultValue: "Come & solve it with" },
      { key: "accent", label: "Hero accent title", defaultValue: "robots." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "Turnkey end-of-line packaging, palletizing, pick-and-place and vision automation—designed, built and commissioned from our Ahmedabad facility.",
        multiline: true,
      },
    ],
  },
  {
    id: "industries",
    label: "About · Industries",
    description: "Compact industries rail on the About page.",
    group: "About sections",
    previewPath: "/about#industries",
    fields: [
      { key: "eyebrow", label: "Section eyebrow", defaultValue: "/ industries served" },
      { key: "title", label: "Section title", defaultValue: "Engineered for the" },
      {
        key: "accent",
        label: "Highlighted title",
        defaultValue: "industries that build the world.",
      },
      {
        key: "description",
        label: "Section description",
        defaultValue:
          "From precision aerospace cores to high-volume automotive lines—Modtech machines run inside every major manufacturing sector.",
        multiline: true,
      },
    ],
  },
  {
    id: "process",
    label: "Home · Process",
    description: "Five-step engineering process at the bottom of the Home page.",
    group: "Home sections",
    previewPath: "/#process",
    fields: [
      { key: "eyebrow", label: "Section eyebrow", defaultValue: "/ process" },
      { key: "title", label: "Section title", defaultValue: "A transparent path" },
      {
        key: "accent",
        label: "Highlighted title",
        defaultValue: "from concept to production.",
      },
      {
        key: "description",
        label: "Section description",
        defaultValue:
          "Five clear steps. One accountable engineering team. Total visibility from first call to live production.",
        multiline: true,
      },
    ],
  },
  {
    id: "careers",
    label: "Careers page",
    description: "Hiring hero copy and the HR contact candidates apply to.",
    group: "Main pages",
    previewPath: "/careers",
    fields: [
      { key: "title", label: "Hero title", defaultValue: "Build what's next" },
      { key: "accent", label: "Hero accent title", defaultValue: "with Modtech." },
      {
        key: "description",
        label: "Hero description",
        defaultValue:
          "We design, build and commission investment casting machinery and robotic automation under one roof in Ahmedabad. Pick the role that matches your experience and email your CV to our HR team.",
        multiline: true,
      },
      {
        key: "hr_email",
        label: "HR email (receives every application)",
        defaultValue: "hr@modtechworld.com",
      },
      { key: "hr_phone", label: "HR phone", defaultValue: "+91 97234 56251" },
      {
        key: "hr_note",
        label: "Application note",
        defaultValue:
          "Applications are handled directly by our HR team - there is no portal to sign up for.",
        multiline: true,
      },
    ],
  },
  divisionTextPage("casting", {
    title: "Investment Casting Machinery",
    description:
      "Equipment for wax preparation and injection, ceramic shell building and foundry processing, engineered for repeatable production and dependable uptime.",
    points: [
      "Wax injectors",
      "Wax conditioning systems",
      "Slurry preparation tanks",
      "Vertical sanders & shelling cells",
    ],
  }),
  divisionTextPage("robotics", {
    title: "Robotics & Automation",
    description:
      "Custom robot cells for packaging, palletizing, pick-and-place and vision inspection, built around each product, process and factory layout.",
    points: ["Robotic case erecting & packing", "Robotic palletizing", "Pick & place", "Vision systems"],
  }),
  {
    id: "home_media",
    label: "Home · Images",
    description: "Division card photos and the large section images on the Home page.",
    group: "Home sections",
    previewPath: "/",
    fields: [
      {
        key: "casting_card_image",
        label: "Investment Casting card image",
        defaultValue: automationImages.casting,
        image: true,
        section: "Division cards (top of Home)",
      },
      {
        key: "robotics_card_image",
        label: "Robotics & Automation card image",
        defaultValue: automationImages.roboticCellPhoto,
        image: true,
        section: "Division cards (top of Home)",
      },
      {
        key: "casting_section_image",
        label: "Investment Casting Machinery section image",
        defaultValue: automationImages.castingMachine,
        image: true,
        section: "Division sections",
      },
      {
        key: "robotics_section_image",
        label: "Robotics & Automation section image",
        defaultValue: automationImages.roboticCellPhoto,
        image: true,
        section: "Division sections",
      },
    ],
  },
  {
    id: "media_videos",
    label: "Background videos",
    description: "Hero videos and poster images on the Machines, Divisions and About pages.",
    group: "Media",
    previewPath: "/divisions",
    fields: [
      {
        key: "casting_video",
        label: "Investment Casting video",
        defaultValue: "https://www.youtube.com/watch?v=rArfx6gCAlY",
        video: true,
        section: "Investment Casting division",
        hint: "Plays behind the Casting machines hero and the Divisions card.",
      },
      {
        key: "casting_video_start",
        label: "Start video at (seconds)",
        defaultValue: "0",
        number: true,
        section: "Investment Casting division",
        hint: "Skip an intro or title card. Applies to YouTube videos.",
      },
      {
        key: "casting_poster",
        label: "Machines page poster image",
        defaultValue: automationImages.castingMachine,
        image: true,
        section: "Investment Casting division",
        hint: "Shown while the video loads, and to visitors who turn off motion.",
      },
      {
        key: "casting_division_image",
        label: "Divisions page card image",
        defaultValue: divisionImage("casting"),
        image: true,
        section: "Investment Casting division",
      },
      {
        key: "robotics_video",
        label: "Robotics & Automation video",
        defaultValue: "https://www.youtube.com/watch?v=bd5fXFXLylE",
        video: true,
        section: "Robotics & Automation division",
        hint: "Plays behind the Robotics machines hero and the Divisions card.",
      },
      {
        key: "robotics_video_start",
        label: "Start video at (seconds)",
        defaultValue: "15",
        number: true,
        section: "Robotics & Automation division",
        hint: "Skip an intro or title card. Applies to YouTube videos.",
      },
      {
        key: "robotics_poster",
        label: "Machines page poster image",
        defaultValue: automationImages.roboticCellPhoto,
        image: true,
        section: "Robotics & Automation division",
        hint: "Shown while the video loads, and to visitors who turn off motion.",
      },
      {
        key: "robotics_division_image",
        label: "Divisions page card image",
        defaultValue: divisionImage("robotics"),
        image: true,
        section: "Robotics & Automation division",
      },
      {
        key: "divisions_hero_image",
        label: "Divisions page header background",
        defaultValue: automationImages.palletizingCell,
        image: true,
        section: "Divisions page",
      },
      {
        key: "about_video",
        label: "About page hero video",
        defaultValue: "https://www.youtube.com/watch?v=OVS9l9h-Bbc",
        video: true,
        section: "About page",
      },
      {
        key: "about_video_start",
        label: "Start video at (seconds)",
        defaultValue: "0",
        number: true,
        section: "About page",
      },
      {
        key: "about_poster",
        label: "About page poster image",
        defaultValue: "/modtech-about-video-poster.webp",
        image: true,
        section: "About page",
      },
    ],
  },
  {
    id: "global",
    label: "Global details",
    description: "Contact information and footer messaging used across the website.",
    group: "Shared details",
    previewPath: "/contact",
    fields: [
      {
        key: "company_tagline",
        label: "Company tagline",
        defaultValue:
          "India's engineering partner for robotics, automation and investment casting machinery—engineered, built and integrated under one roof.",
        multiline: true,
      },
      {
        key: "primary_email",
        label: "Casting machine enquiries email",
        defaultValue: "info@modtechworld.com",
      },
      {
        key: "automation_email",
        label: "Robotics & automation enquiries email",
        defaultValue: "sales.automation@modtechworld.com",
      },
      {
        key: "primary_phone",
        label: "Casting machine enquiries phone",
        defaultValue: "+91 97234 56251",
      },
      {
        key: "automation_phone",
        label: "Robotics & automation enquiries phone",
        defaultValue: "+91 98988 73558",
      },
      {
        key: "support_phone",
        label: "Customer support phone",
        defaultValue: "+91 87359 15913",
      },
      {
        key: "support_email",
        label: "Customer support email",
        defaultValue: "customercare@modtechworld.com",
      },
      {
        key: "spares_email",
        label: "Spare enquiries email",
        defaultValue: "spares@modtechworld.com",
      },
      {
        key: "purchase_email",
        label: "Purchase enquiries email",
        defaultValue: "purchase@modtechworld.com",
      },
      {
        key: "address",
        label: "Office address",
        defaultValue:
          "Modtech Machines Pvt Ltd — Survey No. 396, Plot No. 73P, New Ahmedabad Industrial Estate, B/h Zydus Research Center, NH 8A, Moraiya (Dist. Sanand), Ahmedabad 382 213, Gujarat, India.",
        multiline: true,
      },
      {
        key: "footer_line",
        label: "Footer line",
        defaultValue: "Engineered in India · Deployed Worldwide",
      },
    ],
  },
];

const STORAGE_KEY = "modtech-site-content";
const EVENT_NAME = "modtech-site-content-change";

export function getDefaultSiteContent(pageId: string) {
  const page = SITE_CONTENT_PAGES.find((item) => item.id === pageId);
  return Object.fromEntries((page?.fields ?? []).map((field) => [field.key, field.defaultValue]));
}

function isMediaField(field: SiteContentField) {
  return Boolean(field.image || field.video || field.number);
}

/**
 * Media fields store an empty string while they use the built-in default, so a
 * bundled image keeps working when its hashed URL changes in a new build.
 */
function withDefaults(pageId: string, stored: Record<string, string>) {
  const page = SITE_CONTENT_PAGES.find((item) => item.id === pageId);
  const values = { ...getDefaultSiteContent(pageId), ...stored };
  for (const field of page?.fields ?? []) {
    if (!isMediaField(field)) continue;
    const value = String(values[field.key] ?? "").trim();
    values[field.key] = value
      ? field.image
        ? resolveBundledAsset(value, [field.defaultValue])
        : value
      : field.defaultValue;
  }
  return values;
}

/** The values written to the CMS: defaults of media fields are stored as "". */
export function siteContentForSave(pageId: string, values: Record<string, string>) {
  const page = SITE_CONTENT_PAGES.find((item) => item.id === pageId);
  const next = { ...values };
  for (const field of page?.fields ?? []) {
    if (!isMediaField(field)) continue;
    const value = String(next[field.key] ?? "").trim();
    next[field.key] = value === field.defaultValue ? "" : value;
  }
  return next;
}

export function isDefaultSiteValue(pageId: string, key: string, value: string) {
  const field = SITE_CONTENT_PAGES.find((item) => item.id === pageId)?.fields.find(
    (item) => item.key === key,
  );
  return !field || !String(value ?? "").trim() || field.defaultValue === value;
}

function readAllContent(): Record<string, Record<string, string>> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
      string,
      Record<string, string>
    >;
  } catch {
    return {};
  }
}

export function getSiteContent(pageId: string) {
  return withDefaults(pageId, readAllContent()[pageId] ?? {});
}

function cacheSiteContent(pageId: string, values: Record<string, string>) {
  try {
    const all = readAllContent();
    all[pageId] = values;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Browser storage is only a cache; a confirmed remote save must not appear to fail.
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME));
}

export async function fetchSiteContent(pageId: string) {
  if (DEMO_MODE) return getSiteContent(pageId);
  const { data, error } = await supabase
    .from("site_content")
    .select("content")
    .eq("page_id", pageId)
    .maybeSingle();
  if (error) throw error;
  const content = data?.content;
  const remote =
    content && typeof content === "object" && !Array.isArray(content)
      ? Object.fromEntries(
          Object.entries(content).filter((entry): entry is [string, string] => {
            return typeof entry[1] === "string";
          }),
        )
      : undefined;
  return withDefaults(pageId, remote ?? {});
}

export async function saveSiteContent(pageId: string, values: Record<string, string>) {
  const stored = siteContentForSave(pageId, values);
  if (!DEMO_MODE) {
    const { data, error } = await supabase
      .from("site_content")
      .upsert({ page_id: pageId, content: stored }, { onConflict: "page_id" })
      .select("page_id");
    if (error) throw error;
    if (!data?.length) throw new Error("Page update was not confirmed. Please retry.");
  }
  cacheSiteContent(pageId, stored);
}

export function useSiteContent(pageId: string) {
  const [content, setContent] = useState(() => getDefaultSiteContent(pageId));

  useEffect(() => {
    const sync = () => setContent(getSiteContent(pageId));
    sync();
    let active = true;
    void fetchSiteContent(pageId)
      .then((next) => {
        if (!active) return;
        setContent(next);
        if (!DEMO_MODE) cacheSiteContent(pageId, siteContentForSave(pageId, next));
      })
      .catch(() => {
        // Keep the bundled defaults or last cached copy when the CMS is unavailable.
      });
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT_NAME, sync);
    return () => {
      active = false;
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT_NAME, sync);
    };
  }, [pageId]);

  return content;
}
