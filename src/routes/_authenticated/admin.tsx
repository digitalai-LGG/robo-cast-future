import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronRight,
  ExternalLink,
  Film,
  Images,
  Layers3,
  Menu,
  ArrowRight,
  Bold,
  BriefcaseBusiness,
  CalendarDays,
  Copy,
  Download,
  Clock3,
  Eye,
  FileText,
  Globe2,
  Heading2,
  History,
  Inbox,
  Italic,
  LayoutDashboard,
  Loader2,
  List as ListIcon,
  LogOut,
  Mail,
  Megaphone,
  MonitorCog,
  Newspaper,
  Package,
  Phone,
  Plus,
  Quote,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/cms";
import { validateCareerDraft } from "@/lib/career-admin";
import {
  assignLead,
  inviteTeamMember,
  resendTeamInvite,
  updateTeamMember,
} from "@/lib/team.functions";
import { EmailDeliveryCard, MyProfile } from "@/components/admin/account-panels";
import {
  DEFAULT_ANNOUNCEMENT,
  isAnnouncementActive,
  safeAnnouncementUrl,
  type Announcement,
} from "@/lib/announcement";
import { BrandLogo } from "@/components/brand-logo";
import { MarkdownContent } from "@/components/markdown-content";
import { FieldGalleryEditor } from "@/components/field-gallery-editor";
import { AnnouncementMessage } from "@/components/announcement-message";
import { ActivityLog, RecentActivity } from "@/components/admin/activity-log";
import {
  parseAboutFieldGallery,
  serializeAboutFieldGallery,
  validateAboutFieldGallery,
} from "@/lib/about-field-gallery";
import {
  deleteDemoRow,
  endDemoSession,
  getDemoRows,
  LOCAL_ADMIN_BYPASS,
  saveDemoRow,
  saveDemoSettings,
  updateDemoRow,
} from "@/lib/demo-admin";
import {
  fetchSiteContent,
  getSiteContent,
  saveSiteContent,
  SITE_CONTENT_GROUPS,
  SITE_CONTENT_PAGES,
} from "@/lib/site-content";
import {
  functionalities,
  machineDivision,
  machineSection,
  productSectionMeta,
  type ProductSection,
} from "@/content/site-data";
import { hasGeneratedSpecificationTable, resolveMachineImage } from "@/lib/catalogue";
import { backgroundVideoSource, isMediaUrl, sameJson } from "@/lib/media";
import { GalleryField, ImageField, VideoField } from "@/components/admin/media-fields";
import {
  cleanSpecRows,
  cleanSpecTables,
  SpecListEditor,
  SpecTablesEditor,
  toSpecRows,
  toSpecTables,
} from "@/components/admin/spec-editors";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { section?: Tab; page?: string } => {
    const section = typeof search.section === "string" ? search.section : undefined;
    const validSections = [
      "overview",
      "website",
      "announcement",
      "posts",
      "products",
      "news",
      "exhibitions",
      "careers",
      "enquiries",
      "team",
      "settings",
      "activity",
      "profile",
    ];
    const page = typeof search.page === "string" ? search.page : undefined;
    return {
      section: validSections.includes(section ?? "") ? (section as Tab) : undefined,
      page: page && SITE_CONTENT_PAGES.some((item) => item.id === page) ? page : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Admin â€” Modtech Machine" },
      {
        name: "description",
        content:
          "Manage blog posts, products, news, exhibitions and enquiries for Modtech Machine.",
      },
      { property: "og:title", content: "Modtech Machine Admin" },
      {
        property: "og:description",
        content: "Content management for the Modtech Machine website.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Tab =
  | "overview"
  | "website"
  | "announcement"
  | "posts"
  | "products"
  | "news"
  | "exhibitions"
  | "careers"
  | "enquiries"
  | "team"
  | "settings"
  | "activity"
  | "profile";

const TABS = [
  {
    id: "overview",
    label: "Overview",
    description: "Dashboard",
    group: "Workspace",
    Icon: LayoutDashboard,
  },
  {
    id: "website",
    label: "Website Content",
    description: "Pages, images, videos & divisions",
    group: "Website",
    Icon: Globe2,
  },
  {
    id: "announcement",
    label: "Announcement Bar",
    description: "Upcoming events moving line",
    group: "Website",
    Icon: Megaphone,
  },
  {
    id: "products",
    label: "Products",
    description: "Machine catalogue",
    group: "Catalogue",
    Icon: Package,
  },
  {
    id: "posts",
    label: "Blog & Articles",
    description: "Editorial content",
    group: "Publishing",
    Icon: FileText,
  },
  {
    id: "news",
    label: "Blog Updates",
    description: "Short updates & resources",
    group: "Publishing",
    Icon: Newspaper,
  },
  {
    id: "exhibitions",
    label: "Exhibitions",
    description: "Events calendar",
    group: "Publishing",
    Icon: CalendarDays,
  },
  {
    id: "careers",
    label: "Careers",
    description: "Job openings",
    group: "Publishing",
    Icon: BriefcaseBusiness,
  },
  { id: "enquiries", label: "Enquiries", description: "Sales leads", group: "Sales", Icon: Inbox },
  {
    id: "team",
    label: "Team & Access",
    description: "People, roles & access",
    group: "Administration",
    Icon: Users,
  },
  {
    id: "settings",
    label: "Email Settings",
    description: "Notifications",
    group: "Administration",
    Icon: Settings2,
  },
  {
    id: "activity",
    label: "Activity Log",
    description: "Who changed what",
    group: "Administration",
    Icon: History,
  },
  {
    id: "profile",
    label: "My Profile",
    description: "Your name & password",
    group: "Account",
    Icon: UserRound,
  },
] as const;

const ROLE_LABELS = {
  admin: "Super Admin",
  editor: "Content Editor",
  sales_manager: "Sales Manager",
  sales: "Sales Person",
} as const;

type Row = Record<string, unknown> & { id?: string };

type EnquiryRow = {
  assigned_to: string | null;
  id: string;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  message: string;
  priority: string;
  internal_notes: string;
  follow_up_at: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

type TeamMember = {
  id: string;
  email: string | null;
  full_name: string | null;
  active: boolean;
  role: "admin" | "editor" | "sales_manager" | "sales";
};

function formatAdminDate(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function UnsavedChangesGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: () => dirty,
    disabled: !dirty,
    withResolver: true,
  });

  if (blocker.status !== "blocked") return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-carbon/80 p-5 backdrop-blur-sm">
      <div
        className="w-full max-w-sm rounded-2xl border border-border bg-background p-6 shadow-deep"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        aria-describedby="unsaved-description"
      >
        <AlertTriangle className="h-6 w-6 text-brand" />
        <h2 id="unsaved-title" className="mt-4 font-display text-lg font-bold">
          Leave without saving?
        </h2>
        <p id="unsaved-description" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Your unsaved changes will be lost.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={blocker.reset}
            className="rounded-full border border-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:border-brand hover:text-foreground"
          >
            Keep editing
          </button>
          <button
            type="button"
            onClick={blocker.proceed}
            className="rounded-full bg-destructive px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white hover:brightness-110"
          >
            Discard changes
          </button>
        </div>
      </div>
    </div>
  );
}

type FieldDef = {
  key: string;
  label: string;
  type?:
    | "text"
    | "textarea"
    | "richtext"
    | "number"
    | "bool"
    | "list"
    | "select"
    | "json"
    | "image"
    | "gallery"
    | "specs"
    | "spectables";
  options?: Array<string | { value: string; label: string }>;
  full?: boolean;
  required?: boolean;
  hint?: string;
  /** Starts a titled group in the editor drawer. */
  group?: string;
};

const PRODUCT_DIVISION_OPTIONS = [
  { value: "casting", label: "Investment Casting" },
  { value: "robotics", label: "Robotics & Automation" },
];

const PRODUCT_SECTION_OPTIONS = (
  Object.entries(productSectionMeta) as Array<
    [ProductSection, (typeof productSectionMeta)[ProductSection]]
  >
).map(([value, section]) => ({
  value,
  label: `${section.division === "casting" ? "Casting" : "Robotics"} â€” ${section.label}`,
}));

type CollectionTab = Exclude<
  Tab,
  | "overview"
  | "website"
  | "announcement"
  | "enquiries"
  | "team"
  | "settings"
  | "activity"
  | "profile"
>;

const SCHEMAS: Record<
  CollectionTab,
  {
    table: string;
    order: string;
    asc?: boolean;
    titleKey: string;
    description: string;
    fields: FieldDef[];
    blank: Row;
  }
> = {
  posts: {
    table: "blog_posts",
    order: "published_at",
    titleKey: "title",
    description: "Create long-form insights, articles and case studies for the public blog.",
    fields: [
      { key: "title", label: "Title", full: true, required: true, group: "Article" },
      {
        key: "slug",
        label: "URL slug",
        required: true,
        hint: "Generated from the title when left blank.",
      },
      {
        key: "kind",
        label: "Type",
        type: "select",
        options: ["blog", "article", "news", "case_study"],
      },
      {
        key: "category",
        label: "Topic",
        type: "select",
        options: ["casting", "automation", "robotics", "company"],
      },
      { key: "author", label: "Author" },
      {
        key: "cover_url",
        label: "Cover image",
        type: "image",
        full: true,
        group: "Cover & summary",
        hint: "Shown on the blog list and at the top of the article.",
      },
      { key: "excerpt", label: "Short summary", type: "textarea", full: true },
      { key: "body", label: "Article content", type: "richtext", full: true, group: "Content" },
      { key: "tags", label: "Tags (comma separated)", type: "list", full: true },
      { key: "pinned", label: "Pinned", type: "bool", group: "Publishing" },
      { key: "published", label: "Published", type: "bool" },
    ],
    blank: {
      title: "",
      slug: "",
      kind: "blog",
      category: "casting",
      author: "Modtech Machine",
      read_minutes: 4,
      cover_url: "",
      excerpt: "",
      body: "",
      tags: [],
      pinned: false,
      published: true,
    },
  },
  products: {
    table: "products",
    order: "sort_order",
    asc: true,
    titleKey: "title",
    description:
      "Add custom machines or override a built-in catalogue item by using the same URL slug.",
    fields: [
      {
        key: "title",
        label: "Machine name",
        full: true,
        required: true,
        group: "Basics",
      },
      { key: "code", label: "Code", required: true },
      { key: "slug", label: "URL slug", required: true },
      {
        key: "category",
        label: "Division",
        type: "select",
        options: PRODUCT_DIVISION_OPTIONS,
        required: true,
      },
      {
        key: "section",
        label: "Product section",
        type: "select",
        options: PRODUCT_SECTION_OPTIONS,
        required: true,
        hint: "Where this product appears on the public Machines page.",
      },
      {
        key: "image_url",
        label: "Main image",
        type: "image",
        full: true,
        group: "Images",
        hint: "Used on machine cards and listings.",
      },
      {
        key: "gallery_images",
        label: "Product page gallery",
        type: "gallery",
        full: true,
        hint: "Views shown on the machine's own page.",
      },
      { key: "tagline", label: "Tagline", full: true, group: "Content" },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "highlights", label: "Highlights (comma separated)", type: "list", full: true },
      { key: "applications", label: "Applications (comma separated)", type: "list", full: true },
      {
        key: "specs",
        label: "Specifications",
        type: "specs",
        full: true,
        group: "Specifications",
        hint: "The first four appear as quick specs at the top of the product page.",
      },
      {
        key: "specification_tables",
        label: "Model comparison tables",
        type: "spectables",
        full: true,
        hint: "Use a table to compare several models side by side. Without one, the Specifications list is shown as the table.",
      },
      {
        key: "specification_status",
        label: "Specification status",
        type: "select",
        options: [
          { value: "verified", label: "Verified source data" },
          { value: "project-specific", label: "Project specific" },
          { value: "source-review", label: "Source review required" },
        ],
      },
      {
        key: "specification_note",
        label: "Specification note",
        type: "textarea",
        full: true,
        hint: "Explain configuration limits or a source conflict without inventing a value.",
      },
      {
        key: "official_source_url",
        label: "Official source URL",
        full: true,
        group: "Sources & publishing",
      },
      { key: "datasheet_url", label: "Approved datasheet URL", full: true },
      { key: "published", label: "Published", type: "bool" },
    ],
    blank: {
      title: "",
      code: "",
      slug: "",
      category: "casting",
      section: "wax-injection-machines",
      sort_order: 100,
      image_url: "",
      gallery_images: [],
      gallery_captions: [],
      tagline: "",
      description: "",
      highlights: [],
      applications: [],
      specs: [],
      specification_tables: [],
      specification_status: "project-specific",
      specification_note: "",
      official_source_url: "",
      datasheet_url: "",
      published: true,
    },
  },
  news: {
    table: "news_items",
    order: "sort_order",
    asc: true,
    titleKey: "title",
    description: "Publish company announcements and resource updates.",
    fields: [
      { key: "title", label: "Headline", full: true, required: true, group: "Update" },
      { key: "tag", label: "Label" },
      {
        key: "category",
        label: "Topic",
        type: "select",
        options: ["casting", "automation", "robotics"],
      },
      { key: "date_label", label: "Date text" },
      { key: "image_url", label: "Image", type: "image", full: true, group: "Image & story" },
      { key: "excerpt", label: "Summary", type: "textarea", full: true },
      { key: "body", label: "Full story", type: "richtext", full: true },
      { key: "published", label: "Published", type: "bool" },
    ],
    blank: {
      title: "",
      tag: "News",
      category: "casting",
      date_label: "",
      sort_order: 100,
      image_url: "",
      excerpt: "",
      body: "",
      published: true,
    },
  },
  exhibitions: {
    table: "exhibitions",
    order: "sort_order",
    asc: true,
    titleKey: "title",
    description: "Maintain trade shows, conferences and upcoming events.",
    fields: [
      { key: "title", label: "Event name", full: true, required: true },
      { key: "date_label", label: "Date text" },
      { key: "location", label: "Location" },
      { key: "image_url", label: "Event image", type: "image", full: true },
      { key: "published", label: "Published", type: "bool" },
    ],
    blank: {
      title: "",
      date_label: "",
      location: "",
      sort_order: 100,
      image_url: "",
      published: true,
    },
  },
  careers: {
    table: "career_vacancies",
    order: "sort_order",
    asc: true,
    titleKey: "title",
    description: "Publish vacancies with the details candidates need before emailing HR.",
    fields: [
      { key: "title", label: "Vacancy name", full: true, required: true },
      { key: "openings", label: "No. of vacancies", type: "number", required: true },
      { key: "department", label: "Department", full: true, required: true },
      { key: "qualification", label: "Educational qualification", full: true, required: true },
      { key: "experience", label: "Required experience", full: true, required: true },
      { key: "responsibilities", label: "Key responsibilities", full: true, required: true },
      { key: "published", label: "Published", type: "bool" },
    ],
    blank: {
      title: "",
      openings: 1,
      department: "",
      qualification: "",
      experience: "",
      responsibilities: "",
      sort_order: 100,
      published: false,
    },
  },
};

function nonEmptyArray(value: unknown): unknown[] | null {
  return Array.isArray(value) && value.length > 0 ? value : null;
}

function mergeAdminProductRows(rows: Row[]): Row[] {
  const overrides = new Map(rows.map((row) => [String(row["slug"] ?? ""), row]));
  const builtInRows: Row[] = functionalities.map((machine, index) => {
    const override = overrides.get(machine.slug);
    overrides.delete(machine.slug);
    const generatedTables = hasGeneratedSpecificationTable(machine);
    // Generated tables mirror the Specifications list, so the editor shows none
    // and the public page rebuilds the table from the edited list.
    const defaultTables = generatedTables ? [] : (machine.specificationTables ?? []);
    const storedTables = nonEmptyArray(override?.["specification_tables"]);
    const tables =
      storedTables && !(generatedTables && sameJson(storedTables, machine.specificationTables))
        ? storedTables
        : defaultTables;
    const storedGallery = nonEmptyArray(override?.["gallery_images"]) as string[] | null;
    const image = override?.["image_url"]
      ? resolveMachineImage(String(override["image_url"]))
      : machine.image;
    let gallery = storedGallery ? storedGallery.map(resolveMachineImage) : (machine.images ?? []);
    if (!storedGallery && image !== machine.image && machine.images?.[0] === machine.image) {
      gallery = [image, ...machine.images.slice(1)];
    }
    return {
      title: machine.title,
      code: machine.code,
      slug: machine.slug,
      category: machineDivision(machine),
      section: machineSection(machine),
      sort_order: (index + 1) * 10,
      tagline: machine.tagline,
      description: machine.desc,
      highlights: machine.highlights,
      applications: machine.applications,
      specification_status: machine.specificationStatus ?? "verified",
      specification_note: machine.specificationNote ?? "",
      official_source_url: machine.officialSourceUrl ?? "",
      datasheet_url: machine.datasheetUrl ?? "",
      published: true,
      ...override,
      specs: nonEmptyArray(override?.["specs"]) ?? machine.specs,
      specification_tables: tables,
      image_url: image,
      gallery_images: gallery,
      gallery_captions:
        nonEmptyArray(override?.["gallery_captions"]) ??
        (storedGallery ? [] : (machine.galleryCaptions ?? [])),
      _builtIn: true,
      _hasOverride: Boolean(override),
      _defaultImage: machine.image,
      _defaultGallery: machine.images ?? [],
      _defaultCaptions: machine.galleryCaptions ?? [],
      _defaultSpecs: machine.specs,
      _defaultTables: defaultTables,
    } satisfies Row;
  });

  const customRows: Row[] = [...overrides.values()].map((row) => ({
    ...row,
    section:
      row["section"] ??
      (row["category"] === "casting" ? "wax-injection-machines" : "flexible-industrial-automation"),
    gallery_images: row["gallery_images"] ?? [],
    gallery_captions: row["gallery_captions"] ?? [],
    specs: row["specs"] ?? [],
    specification_tables: row["specification_tables"] ?? [],
    specification_status: row["specification_status"] ?? "project-specific",
    specification_note: row["specification_note"] ?? "",
    official_source_url: row["official_source_url"] ?? "",
    datasheet_url: row["datasheet_url"] ?? "",
    _builtIn: false,
    _hasOverride: false,
  }));

  return [...builtInRows, ...customRows].sort(
    (a, b) => Number(a["sort_order"] ?? 0) - Number(b["sort_order"] ?? 0),
  );
}

/**
 * Built-in catalogue values are stored as empty (null / []) while unchanged, so
 * the public site keeps using the source-controlled copy, including bundled
 * images whose hashed URLs change with every build.
 */
function productPayloadForSave(payload: Row) {
  if (!payload["_builtIn"]) return payload;
  const next = { ...payload };
  if (next["image_url"] === next["_defaultImage"]) next["image_url"] = null;
  const galleryIsDefault = sameJson(next["gallery_images"], next["_defaultGallery"]);
  if (galleryIsDefault) next["gallery_images"] = [];
  if (galleryIsDefault && sameJson(next["gallery_captions"], next["_defaultCaptions"])) {
    next["gallery_captions"] = [];
  }
  if (sameJson(next["specs"], next["_defaultSpecs"])) next["specs"] = [];
  if (sameJson(next["specification_tables"], next["_defaultTables"])) {
    next["specification_tables"] = [];
  }
  return next;
}

function AdminPage() {
  const { section, page } = Route.useSearch();
  const tab = section ?? "overview";
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, role, demo } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const permissions: Record<typeof role, readonly Tab[]> = {
    admin: [
      "overview",
      "website",
      "announcement",
      "posts",
      "products",
      "news",
      "exhibitions",
      "careers",
      "enquiries",
      "team",
      "settings",
      "activity",
      "profile",
    ],
    editor: [
      "overview",
      "website",
      "posts",
      "products",
      "news",
      "exhibitions",
      "careers",
      "profile",
    ],
    sales_manager: ["overview", "enquiries", "team", "profile"],
    sales: ["overview", "enquiries", "profile"],
  };
  const allowedTabs = permissions[role];
  const visibleTabs = TABS.filter((item) => allowedTabs.includes(item.id));
  const activeTab = allowedTabs.includes(tab) ? tab : "overview";

  const canSeeLeads = allowedTabs.includes("enquiries");
  const { data: newLeadCount = 0 } = useQuery({
    queryKey: ["admin", "new-lead-count", demo],
    enabled: canSeeLeads,
    refetchInterval: 60_000,
    queryFn: async () => {
      if (demo) {
        return (getDemoRows("enquiries") as EnquiryRow[]).filter((row) => row.status === "new")
          .length;
      }
      const { count, error } = await supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "new");
      if (error) throw error;
      return count ?? 0;
    },
  });
  const activeMeta = TABS.find((item) => item.id === activeTab) ?? TABS[0];
  const { data: displayName } = useQuery({
    queryKey: ["admin", "display-name", user.id, demo],
    enabled: !demo,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      return data?.full_name ?? null;
    },
  });

  function setTab(nextTab: Tab, nextPage?: string) {
    setMenuOpen(false);
    void navigate({
      to: "/admin",
      search: { section: nextTab === "overview" ? undefined : nextTab, page: nextPage },
    });
  }

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);

  const navigation = (
    <AdminNavigation
      tabs={visibleTabs}
      activeTab={activeTab}
      onSelect={setTab}
      badges={{ enquiries: newLeadCount }}
    />
  );
  const accountCard = (
    <div className="rounded-2xl border border-border bg-background/60 p-3">
      <button
        type="button"
        onClick={() => setTab("profile")}
        title="Open my profile"
        className="flex w-full items-center gap-3 rounded-xl p-1 text-left transition hover:bg-secondary/60"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 font-display text-sm font-bold uppercase text-brand">
          {(displayName || user.email || "?").slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold">{displayName || user.email}</span>
          {displayName && (
            <span className="block truncate text-[11px] text-muted-foreground">{user.email}</span>
          )}
          <span className="block font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
            {ROLE_LABELS[role]}
            {demo ? " Â· demo" : ""}
          </span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-2 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition hover:border-brand hover:text-brand"
        >
          <Eye className="h-3.5 w-3.5" /> Website
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border px-2 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition hover:border-destructive hover:text-destructive"
        >
          <LogOut className="h-3.5 w-3.5" /> {LOCAL_ADMIN_BYPASS ? "Exit" : "Sign out"}
        </button>
      </div>
    </div>
  );

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    if (demo) {
      endDemoSession();
      navigate({ to: LOCAL_ADMIN_BYPASS ? "/" : "/auth", replace: true });
      return;
    }
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-carbon/95 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border text-muted-foreground transition hover:border-brand hover:text-brand lg:hidden"
            aria-label="Open admin menu"
            aria-expanded={menuOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="flex shrink-0 items-center" aria-label="Modtech website">
            <BrandLogo className="h-7" />
          </Link>
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] sm:flex"
          >
            <span className="text-border">/</span>
            <button
              type="button"
              onClick={() => setTab("overview")}
              className="text-muted-foreground transition hover:text-brand"
            >
              Control centre
            </button>
            {activeTab !== "overview" && (
              <>
                <ChevronRight className="h-3 w-3 text-muted-foreground" />
                <span className="truncate text-brand">{activeMeta.label}</span>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ConnectionStatus demo={demo} />
            {canSeeLeads && newLeadCount > 0 && (
              <button
                type="button"
                onClick={() => setTab("enquiries")}
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-border text-muted-foreground transition hover:border-brand hover:text-brand"
                aria-label={`${newLeadCount} new enquiries`}
                title={`${newLeadCount} new enquiries`}
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-brand px-1 font-mono text-[9px] font-bold text-brand-foreground">
                  {newLeadCount > 99 ? "99+" : newLeadCount}
                </span>
              </button>
            )}
            <Link
              to="/"
              target="_blank"
              className="hidden items-center gap-2 rounded-xl border border-border px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand md:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View site
            </Link>
          </div>
        </div>
      </header>

      {demo && (
        <div className="border-b border-brand/20 bg-brand/5">
          <div className="flex items-center gap-3 px-4 py-2.5 text-xs text-muted-foreground sm:px-6 lg:px-8">
            <MonitorCog className="h-4 w-4 shrink-0 text-brand" />
            <span>
              <strong className="font-medium text-foreground">Local testing workspace.</strong>{" "}
              Changes stay in this browser and no Supabase requests are made.
            </span>
          </div>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-border bg-card/30 lg:block">
          <div
            className={`sticky top-16 flex flex-col gap-3 p-4 ${demo ? "h-[calc(100dvh-6.5rem)]" : "h-[calc(100dvh-4rem)]"}`}
          >
            <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:thin]">
              {navigation}
            </div>
            <div className="shrink-0">{accountCard}</div>
          </div>
        </aside>

        {menuOpen && (
          <div
            className="fixed inset-0 z-50 bg-carbon/75 backdrop-blur-sm lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            onMouseDown={(event) => {
              if (event.currentTarget === event.target) setMenuOpen(false);
            }}
          >
            <div className="flex h-dvh w-[19rem] max-w-[85vw] flex-col gap-4 overflow-y-auto border-r border-border bg-background p-4 shadow-deep">
              <div className="flex items-center justify-between">
                <BrandLogo className="h-6" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full border border-border transition hover:border-brand hover:text-brand"
                  aria-label="Close admin menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1">{navigation}</div>
              {accountCard}
            </div>
          </div>
        )}

        <section className="relative min-w-0 px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-grid bg-grid-fade opacity-[0.07]"
          />
          <div className="mx-auto max-w-7xl">
            {activeTab === "overview" ? (
              <DashboardOverview demo={demo} onNavigate={setTab} role={role} />
            ) : activeTab === "website" ? (
              <WebsiteContent key={page ?? "website"} demo={demo} initialPage={page} />
            ) : activeTab === "announcement" ? (
              <AnnouncementSettings demo={demo} />
            ) : activeTab === "enquiries" ? (
              <Enquiries demo={demo} role={role} userId={user.id} />
            ) : activeTab === "team" ? (
              <Team demo={demo} role={role} userId={user.id} />
            ) : activeTab === "settings" ? (
              <Settings demo={demo} />
            ) : activeTab === "activity" ? (
              <ActivityLog demo={demo} />
            ) : activeTab === "profile" ? (
              <MyProfile demo={demo} role={role} user={user} />
            ) : (
              <Collection key={activeTab} demo={demo} tab={activeTab} />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function AdminNavigation({
  tabs,
  activeTab,
  onSelect,
  badges,
}: {
  tabs: ReadonlyArray<(typeof TABS)[number]>;
  activeTab: Tab;
  onSelect: (tab: Tab) => void;
  badges: Partial<Record<Tab, number>>;
}) {
  const groups = [...new Set(tabs.map((item) => item.group))];
  return (
    <nav aria-label="Admin sections" className="space-y-4">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-1.5 px-3 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground/80">
            {group}
          </p>
          <ul className="space-y-0.5">
            {tabs
              .filter((item) => item.group === group)
              .map(({ id, label, description, Icon }) => {
                const active = activeTab === id;
                const badge = badges[id] ?? 0;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelect(id)}
                      aria-current={active ? "page" : undefined}
                      title={description}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                        active
                          ? "bg-brand/10 font-semibold text-foreground shadow-[inset_3px_0_0_var(--brand)]"
                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${active ? "text-brand" : "text-muted-foreground group-hover:text-foreground"}`}
                      />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {badge > 0 && (
                        <span className="rounded-full bg-brand px-1.5 py-0.5 font-mono text-[9px] font-bold text-brand-foreground">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Shows whether the browser can still reach Supabase.
 *
 * Everything in here is one query away from the database, so when a key is
 * rotated, a free project is paused or the network drops, the useful thing is
 * to see it in the header rather than to guess from a form that will not save.
 */
function ConnectionStatus({ demo }: { demo: boolean }) {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "connection"],
    enabled: !demo,
    queryFn: async () => {
      const startedAt = Date.now();
      const { error } = await supabase.from("announcement_bar").select("id").limit(1);
      if (error) throw error;
      return { latency: Date.now() - startedAt };
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
    staleTime: 30_000,
  });

  if (demo) {
    return (
      <span className="hidden items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-brand md:inline-flex">
        <MonitorCog className="h-3 w-3" /> Local demo
      </span>
    );
  }

  const state = isLoading ? "checking" : data ? "online" : "offline";
  const tone =
    state === "online"
      ? "border-brand/30 bg-brand/5 text-brand"
      : state === "offline"
        ? "border-destructive/40 bg-destructive/5 text-destructive"
        : "border-border bg-card text-muted-foreground";
  const label =
    state === "online" ? "Database live" : state === "offline" ? "No database" : "Checking";

  return (
    <span
      title={
        state === "online"
          ? `Supabase responded in ${data?.latency}ms`
          : state === "offline"
            ? "Supabase could not be reached. Saving will fail until it recovers."
            : "Checking the Supabase connectionâ€¦"
      }
      className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] md:inline-flex ${tone}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          state === "online"
            ? "bg-brand shadow-glow"
            : state === "offline"
              ? "bg-destructive"
              : "animate-pulse bg-muted-foreground"
        }`}
      />
      {label}
    </span>
  );
}

function DashboardOverview({
  demo,
  onNavigate,
  role,
}: {
  demo: boolean;
  onNavigate: (tab: Tab, page?: string) => void;
  role: "admin" | "editor" | "sales_manager" | "sales";
}) {
  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: async () => {
      if (demo) {
        return {
          posts: getDemoRows("blog_posts"),
          products: mergeAdminProductRows(getDemoRows("products") as Row[]),
          news: getDemoRows("news_items"),
          exhibitions: getDemoRows("exhibitions"),
          careers: getDemoRows("career_vacancies"),
          enquiries: getDemoRows("enquiries") as EnquiryRow[],
        };
      }
      if (role === "sales" || role === "sales_manager") {
        const { data: enquiries, error } = await supabase
          .from("enquiries")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return {
          posts: [],
          products: [],
          news: [],
          exhibitions: [],
          careers: [],
          enquiries: enquiries ?? [],
        };
      }
      const [posts, products, news, exhibitions, careers, enquiries] = await Promise.all([
        supabase.from("blog_posts").select("id, published, updated_at"),
        supabase.from("products").select("*"),
        supabase.from("news_items").select("id, published, updated_at"),
        supabase.from("exhibitions").select("id, published, updated_at"),
        supabase.from("career_vacancies").select("id, published, updated_at"),
        supabase
          .from("enquiries")
          .select("id, name, company, status, created_at")
          .order("created_at", { ascending: false }),
      ]);
      // One unavailable table (for example a migration that has not been applied yet)
      // must not blank the whole dashboard â€” report it instead.
      const unavailable = (
        [
          ["Blog & articles", posts.error],
          ["Products", products.error],
          ["News items", news.error],
          ["Exhibitions", exhibitions.error],
          ["Careers", careers.error],
          ["Enquiries", enquiries.error],
        ] as const
      )
        .filter(([, failure]) => failure)
        .map(([label]) => label);
      if (unavailable.length === 6) throw enquiries.error ?? new Error("Dashboard unavailable");
      return {
        posts: posts.data ?? [],
        products: mergeAdminProductRows((products.data ?? []) as Row[]),
        news: news.data ?? [],
        exhibitions: exhibitions.data ?? [],
        careers: careers.data ?? [],
        enquiries: enquiries.data ?? [],
        unavailable,
      };
    },
  });

  const cards =
    role === "sales" || role === "sales_manager"
      ? []
      : [
          {
            tab: "posts" as const,
            label: "Blog & articles",
            value: data?.posts.length ?? 0,
            published: data?.posts.filter((item) => item.published).length ?? 0,
            Icon: FileText,
          },
          {
            tab: "products" as const,
            label: "Products",
            value: data?.products.length ?? 0,
            published: data?.products.filter((item) => item.published).length ?? 0,
            Icon: Package,
          },
          {
            tab: "news" as const,
            label: "News items",
            value: data?.news.length ?? 0,
            published: data?.news.filter((item) => item.published).length ?? 0,
            Icon: Newspaper,
          },
          {
            tab: "exhibitions" as const,
            label: "Exhibitions",
            value: data?.exhibitions.length ?? 0,
            published: data?.exhibitions.filter((item) => item.published).length ?? 0,
            Icon: CalendarDays,
          },
          {
            tab: "careers" as const,
            label: "Careers",
            value: data?.careers.length ?? 0,
            published: data?.careers.filter((item) => item.published).length ?? 0,
            Icon: BriefcaseBusiness,
          },
        ];
  const newEnquiries = data?.enquiries.filter((item) => item.status === "new") ?? [];
  const salesWorkspace = role === "sales" || role === "sales_manager";
  const unavailableSections =
    data && "unavailable" in data ? ((data.unavailable as string[] | undefined) ?? []) : [];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-brand">
            / dashboard
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Control centre
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {salesWorkspace
              ? "Review incoming leads, record follow-ups and keep every opportunity moving."
              : "Manage public content, review incoming leads and keep the website up to date."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-full border border-border bg-card px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {newEnquiries.length} new {newEnquiries.length === 1 ? "enquiry" : "enquiries"}
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand disabled:cursor-wait disabled:opacity-60"
            aria-label="Refresh dashboard data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {!salesWorkspace && (
        <section aria-labelledby="quick-actions-title" className="mt-8">
          <h2
            id="quick-actions-title"
            className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground"
          >
            Quick actions
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {(
              [
                {
                  title: "Home page images",
                  text: "Division cards and section photos",
                  Icon: Images,
                  go: () => onNavigate("website", "home_media"),
                },
                {
                  title: "Background videos",
                  text: "Machines, Divisions & About heroes",
                  Icon: Film,
                  go: () => onNavigate("website", "media_videos"),
                },
                {
                  title: "Division text",
                  text: "Names, descriptions & capabilities",
                  Icon: Layers3,
                  go: () => onNavigate("website", "division_casting"),
                },
                {
                  title: "Products & specs",
                  text: "Images, gallery and specifications",
                  Icon: Package,
                  go: () => onNavigate("products"),
                },
                {
                  title: "Blog & articles",
                  text: "Write, upload cover, publish",
                  Icon: FileText,
                  go: () => onNavigate("posts"),
                },
                ...(role === "admin"
                  ? [
                      {
                        title: "Announcement bar",
                        text: "Upcoming events line",
                        Icon: Megaphone,
                        go: () => onNavigate("announcement"),
                      },
                    ]
                  : [
                      {
                        title: "Blog updates",
                        text: "Short news & resources",
                        Icon: Newspaper,
                        go: () => onNavigate("news"),
                      },
                    ]),
              ] as const
            ).map(({ title, text, Icon, go }) => (
              <button
                key={title}
                type="button"
                onClick={go}
                className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand/60"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand transition group-hover:bg-brand group-hover:text-brand-foreground">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-sm font-semibold">{title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {text}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-brand" />
              </button>
            ))}
          </div>
        </section>
      )}

      {isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-36 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          Could not load dashboard data. Please refresh.
        </div>
      ) : (
        <>
          {unavailableSections.length > 0 && (
            <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber/40 bg-amber/10 p-4 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
              <p className="leading-relaxed">
                <span className="font-semibold">
                  {unavailableSections.join(", ")} could not be loaded.
                </span>{" "}
                The rest of the dashboard is up to date. This usually means a database migration is
                still pending for those tables.
              </p>
            </div>
          )}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {cards.map(({ tab, label, value, published, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-left shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-deep"
              >
                <span className="pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full bg-brand/10 opacity-0 blur-2xl transition duration-300 group-hover:opacity-100" />
                <div className="relative flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand transition duration-300 group-hover:bg-brand group-hover:text-brand-foreground">
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-brand" />
                </div>
                <div className="relative mt-5 font-display text-3xl font-bold tabular-nums">
                  {value}
                </div>
                <div className="relative mt-1 text-sm font-medium">{label}</div>
                {/* How much of this collection is actually live, at a glance. */}
                <div
                  className="relative mt-3 h-1 overflow-hidden rounded-full bg-secondary"
                  role="img"
                  aria-label={`${published} of ${value} published`}
                >
                  <span
                    className="block h-full rounded-full bg-brand transition-[width] duration-500"
                    style={{ width: `${value > 0 ? Math.round((published / value) * 100) : 0}%` }}
                  />
                </div>
                <div className="relative mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                  {published} published Â· {value - published} drafts
                </div>
              </button>
            ))}
          </div>

          <div
            className={`mt-8 grid gap-6 ${role === "admin" && !demo ? "xl:grid-cols-2" : "grid-cols-1"}`}
          >
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold">Recent enquiries</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Latest messages from the website.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("enquiries")}
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-border">
                {data?.enquiries.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate("enquiries")}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-secondary/30"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${item.status === "new" ? "bg-brand shadow-glow" : "bg-muted-foreground/40"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {item.name}
                        {item.company ? ` Â· ${item.company}` : ""}
                      </span>
                      <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        {new Date(item.created_at).toLocaleDateString("en-GB")} Â· {item.status}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
                {data?.enquiries.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                    No enquiries yet.
                  </p>
                )}
              </div>
            </section>

            {role === "admin" && !demo && (
              <RecentActivity onViewAll={() => onNavigate("activity")} />
            )}
          </div>
        </>
      )}

      <AdminHealth role={role} demo={demo} />
    </div>
  );
}

const HEALTH_TABLES: Record<
  "admin" | "editor" | "sales_manager" | "sales",
  Array<{ table: string; label: string; column?: string }>
> = {
  admin: [
    { table: "announcement_bar", label: "Announcement bar" },
    { table: "site_content", label: "Website content", column: "page_id" },
    { table: "site_settings", label: "Email settings", column: "key" },
    { table: "blog_posts", label: "Blog & articles" },
    { table: "products", label: "Products" },
    { table: "news_items", label: "News" },
    { table: "exhibitions", label: "Exhibitions" },
    { table: "career_vacancies", label: "Careers" },
    { table: "enquiries", label: "Enquiries" },
    { table: "admin_activity_log", label: "Activity log" },
    { table: "storage:site-media", label: "Media uploads" },
  ],
  editor: [
    { table: "site_content", label: "Website content", column: "page_id" },
    { table: "storage:site-media", label: "Media uploads" },
    { table: "blog_posts", label: "Blog & articles" },
    { table: "products", label: "Products" },
    { table: "news_items", label: "News" },
    { table: "exhibitions", label: "Exhibitions" },
    { table: "career_vacancies", label: "Careers" },
  ],
  sales_manager: [{ table: "enquiries", label: "Enquiries" }],
  sales: [{ table: "enquiries", label: "Enquiries" }],
};

function AdminHealth({
  role,
  demo,
}: {
  role: "admin" | "editor" | "sales_manager" | "sales";
  demo: boolean;
}) {
  const checks = HEALTH_TABLES[role];
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "health", role, demo],
    enabled: !demo,
    queryFn: async () => {
      const results = await Promise.all(
        checks.map(async (check) => {
          const startedAt = Date.now();
          const { error } = check.table.startsWith("storage:")
            ? await supabase.storage.from(check.table.slice(8)).list("", { limit: 1 })
            : await supabase
                .from(check.table as never)
                .select(check.column ?? "id")
                .limit(1);
          return {
            ...check,
            ok: !error,
            message: error?.message ?? "Ready",
            latency: Date.now() - startedAt,
          };
        }),
      );
      return results;
    },
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
    staleTime: 30_000,
  });

  if (demo) {
    return (
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand/5 px-4 py-3 text-sm">
        <MonitorCog className="h-4 w-4 shrink-0 text-brand" />
        <span className="text-muted-foreground">
          Local demo mode is active. Supabase writes are disabled for this browser.
        </span>
      </div>
    );
  }

  const failed = data?.filter((check) => !check.ok) ?? [];
  const healthy = !isLoading && data?.length === checks.length && failed.length === 0;

  return (
    <section
      className="mt-8 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
      aria-labelledby="health-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-brand" />
            <h2 id="health-title" className="font-display text-base font-bold">
              System health
            </h2>
            <span
              className={`rounded-full border px-2 py-1 font-mono text-[9px] uppercase tracking-wider ${healthy ? "border-brand/30 bg-brand/5 text-brand" : "border-amber/40 bg-amber/10 text-amber"}`}
            >
              {isLoading
                ? "Checking"
                : healthy
                  ? "All checks passed"
                  : `${failed.length} needs attention`}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Read access and migration availability for the admin workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-3 py-2 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Run checks
        </button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {(
          data ?? checks.map((check) => ({ ...check, ok: false, latency: 0, message: "Checking" }))
        ).map((check) => (
          <div
            key={check.table}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-border/80 bg-background/50 px-3 py-2.5"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${check.ok ? "bg-brand shadow-glow" : isLoading ? "animate-pulse bg-muted-foreground" : "bg-amber"}`}
            />
            <span className="min-w-0 flex-1 truncate text-xs">{check.label}</span>
            <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {check.ok ? `${check.latency}ms` : isLoading ? "â€¦" : "Check failed"}
            </span>
          </div>
        ))}
      </div>
      {failed.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-amber">
          {failed[0].label}: {failed[0].message}. If this is a new table, apply the matching
          Supabase migration before saving from admin.
        </p>
      )}
    </section>
  );
}

function WebsiteContent({ demo, initialPage }: { demo: boolean; initialPage?: string }) {
  const [pageId, setPageId] = useState(initialPage ?? SITE_CONTENT_PAGES[0].id);
  const [values, setValues] = useState<Record<string, string>>(() => getSiteContent(pageId));
  const [savedValues, setSavedValues] = useState<Record<string, string>>(() =>
    getSiteContent(pageId),
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const page = SITE_CONTENT_PAGES.find((item) => item.id === pageId) ?? SITE_CONTENT_PAGES[0];
  const dirty = JSON.stringify(values) !== JSON.stringify(savedValues);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    void fetchSiteContent(pageId)
      .then((nextValues) => {
        if (!active) return;
        setValues(nextValues);
        setSavedValues(nextValues);
      })
      .catch((error: unknown) => {
        if (active)
          setLoadError(error instanceof Error ? error.message : "Could not load page content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageId, reloadToken]);

  function selectPage(nextPageId: string) {
    if (dirty) {
      toast.error("Save or reset your changes before opening another page.");
      return;
    }
    setPageId(nextPageId);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">
            / website editor
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Website Content</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Edit public page copy, the About field gallery, Home process content and shared contact
            details.{" "}
            {demo
              ? "Local demo changes stay in this browser."
              : "Published changes are shared across the live website."}
          </p>
        </div>
        <a
          href={page.previewPath}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
        >
          <Eye className="h-4 w-4" /> Preview page
        </a>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[16rem_minmax(0,1fr)]">
        <nav className="space-y-5 xl:sticky xl:top-6 xl:self-start" aria-label="Website pages">
          {SITE_CONTENT_GROUPS.map((group) => {
            const items = SITE_CONTENT_PAGES.filter((item) => item.group === group);
            const groupId = `content-group-${group.toLowerCase().replaceAll(" ", "-")}`;
            return (
              <section key={group} aria-labelledby={groupId}>
                <p
                  id={groupId}
                  className="mb-2 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground"
                >
                  {group}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-1">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectPage(item.id)}
                      aria-current={pageId === item.id ? "page" : undefined}
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        pageId === item.id
                          ? "border-brand/50 bg-brand/10 shadow-[inset_3px_0_0_hsl(var(--brand))]"
                          : "border-border bg-card hover:border-brand/40"
                      }`}
                    >
                      <span className="block font-display text-sm font-semibold">{item.label}</span>
                      <span className="mt-1 hidden text-[11px] leading-relaxed text-muted-foreground xl:block">
                        {item.description}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </nav>

        <form
          className="overflow-hidden rounded-2xl border border-border bg-card shadow-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (loadError) return;
            if (pageId === "about") {
              const galleryError = validateAboutFieldGallery(parseAboutFieldGallery(values));
              if (galleryError) {
                toast.error(galleryError);
                return;
              }
            }
            const invalidImage = page.fields.find(
              (field) =>
                field.image &&
                (pageId !== "about" || !field.key.startsWith("about_photo_")) &&
                String(values[field.key] ?? "").trim() &&
                !isMediaUrl(String(values[field.key] ?? "")),
            );
            if (invalidImage) {
              toast.error(
                `${invalidImage.label} needs an uploaded image, a site path or an http(s) URL.`,
              );
              return;
            }
            const invalidVideo = page.fields.find(
              (field) =>
                field.video &&
                String(values[field.key] ?? "").trim() &&
                backgroundVideoSource(String(values[field.key])).type === "none",
            );
            if (invalidVideo) {
              toast.error(
                `${invalidVideo.label} needs a YouTube link or an uploaded MP4/WebM video.`,
              );
              return;
            }
            setSaving(true);
            try {
              await saveSiteContent(pageId, values);
              setSavedValues({ ...values });
              toast.success(`${page.label} updated.`);
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not save page content.");
            } finally {
              setSaving(false);
            }
          }}
        >
          {loadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive sm:px-6"
            >
              <span>Could not load live content: {loadError}</span>
              <button
                type="button"
                onClick={() => setReloadToken((current) => current + 1)}
                className="rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold hover:bg-destructive/10"
              >
                Retry
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-brand">
                {page.group}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold">{page.label}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{page.description}</p>
            </div>
            <span className="rounded-full border border-border bg-secondary/40 px-3 py-1.5 font-mono text-[9px] tracking-[0.1em] text-muted-foreground">
              Live at {page.previewPath}
            </span>
          </div>
          <fieldset
            disabled={loading || saving || Boolean(loadError)}
            className="grid gap-5 p-5 disabled:opacity-60 sm:p-6"
          >
            {page.fields
              .filter((field) => pageId !== "about" || !field.key.startsWith("about_photo_"))
              .map((field, index, visibleFields) => {
                const heading =
                  field.section && field.section !== visibleFields[index - 1]?.section ? (
                    <div className="flex items-center gap-3 pt-2 first:pt-0">
                      <h3 className="font-display text-base font-bold">{field.section}</h3>
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  ) : null;
                const fieldValue = values[field.key] ?? "";
                const update = (nextValue: string) =>
                  setValues((current) => ({ ...current, [field.key]: nextValue }));
                if (field.image) {
                  return (
                    <Fragment key={field.key}>
                      {heading}
                      <ImageField
                        label={field.label}
                        value={fieldValue}
                        onChange={update}
                        folder={`site/${pageId}`}
                        defaultValue={field.defaultValue}
                        hint={field.hint}
                      />
                    </Fragment>
                  );
                }
                if (field.video) {
                  return (
                    <Fragment key={field.key}>
                      {heading}
                      <VideoField
                        label={field.label}
                        value={fieldValue}
                        onChange={update}
                        folder={`site/${pageId}`}
                        defaultValue={field.defaultValue}
                        hint={field.hint}
                      />
                    </Fragment>
                  );
                }
                return (
                  <Fragment key={field.key}>
                    {heading}
                    <div>
                      <label
                        htmlFor={`site-${pageId}-${field.key}`}
                        className="block font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
                      >
                        {field.label}
                      </label>
                      {field.multiline ? (
                        <textarea
                          id={`site-${pageId}-${field.key}`}
                          rows={4}
                          value={fieldValue}
                          onChange={(event) => update(event.target.value)}
                          className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm leading-relaxed outline-none ring-brand/30 transition focus:border-brand focus:ring-2"
                        />
                      ) : (
                        <input
                          id={`site-${pageId}-${field.key}`}
                          type="text"
                          inputMode={field.number ? "numeric" : undefined}
                          value={fieldValue}
                          onChange={(event) => {
                            if (field.number && !/^\d{0,5}$/.test(event.target.value)) return;
                            update(event.target.value);
                          }}
                          className={`mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2 ${field.number ? "max-w-[10rem]" : ""}`}
                        />
                      )}
                      {field.hint && (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {field.hint}
                        </p>
                      )}
                    </div>
                  </Fragment>
                );
              })}
            {pageId === "about" && (
              <FieldGalleryEditor
                photos={parseAboutFieldGallery(values)}
                onChange={(photos) =>
                  setValues((current) => ({
                    ...current,
                    field_gallery: serializeAboutFieldGallery(photos),
                  }))
                }
              />
            )}
          </fieldset>
          <div className="flex items-center justify-between border-t border-border bg-secondary/20 px-5 py-4 sm:px-6">
            <span
              className={`text-xs ${dirty ? "font-medium text-brand" : "text-muted-foreground"}`}
            >
              {loadError
                ? "Not connected to live content"
                : loading
                  ? "Loading contentâ€¦"
                  : dirty
                    ? "Unsaved changes"
                    : demo
                      ? "Saved in this browser"
                      : "Published to the website"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!dirty || loading || saving || Boolean(loadError)}
                onClick={() => setValues({ ...savedValues })}
                className="rounded-full border border-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={!dirty || loading || saving || Boolean(loadError)}
                className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-foreground shadow-glow transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}{" "}
                Save changes
              </button>
            </div>
          </div>
        </form>
      </div>
      <UnsavedChangesGuard dirty={dirty} />
    </div>
  );
}

type BulkAction = "publish" | "unpublish" | "delete";

type SortMode = "default" | "newest" | "oldest" | "az" | "za";

const SORT_OPTIONS: Array<{ value: SortMode; label: string }> = [
  { value: "default", label: "Default order" },
  { value: "newest", label: "Recently updated" },
  { value: "oldest", label: "Oldest updated" },
  { value: "az", label: "Title Aâ€“Z" },
  { value: "za", label: "Title Zâ€“A" },
];

function rowKey(row: Row, titleKey: string) {
  return String(row["id"] ?? row["slug"] ?? row[titleKey] ?? "");
}

function rowTimestamp(row: Row) {
  const raw = row["updated_at"] ?? row["created_at"] ?? row["published_at"] ?? row["date"];
  const time = raw ? new Date(String(raw)).getTime() : Number.NaN;
  return Number.isFinite(time) ? time : 0;
}

function Collection({ tab, demo }: { tab: CollectionTab; demo: boolean }) {
  const schema = SCHEMAS[tab];
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const [sort, setSort] = useState<SortMode>("default");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", schema.table],
    queryFn: async () => {
      if (demo) {
        const rows = getDemoRows(schema.table) as Row[];
        return tab === "products" ? mergeAdminProductRows(rows) : rows;
      }
      const { data, error } = await supabase
        .from(schema.table as never)
        .select("*")
        .order(schema.order, { ascending: schema.asc ?? false });
      if (error) throw error;
      const rows = (data ?? []) as Row[];
      return tab === "products" ? mergeAdminProductRows(rows) : rows;
    },
  });

  const invalidateAfterWrite = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["admin", schema.table] });
    queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
    if (tab === "products") queryClient.invalidateQueries({ queryKey: ["public-machines"] });
    if (tab === "news") queryClient.invalidateQueries({ queryKey: ["public-news"] });
    if (tab === "exhibitions") queryClient.invalidateQueries({ queryKey: ["public-exhibitions"] });
    if (tab === "careers") queryClient.invalidateQueries({ queryKey: ["public-career-vacancies"] });
  }, [queryClient, schema.table, tab]);

  const persistRow = useCallback(
    async (row: Row) => {
      if (demo) {
        saveDemoRow(schema.table, row);
        return;
      }
      const payload = productPayloadForSave({ ...row });
      delete payload["created_at"];
      delete payload["updated_at"];
      for (const key of Object.keys(payload)) {
        if (key.startsWith("_")) delete payload[key];
      }
      const id = payload["id"] as string | undefined;
      delete payload["id"];
      const client = supabase.from(schema.table as never);
      const result = id
        ? await client
            .update(payload as never)
            .eq("id", id)
            .select("id")
        : await client.insert(payload as never).select("id");
      if (result.error) throw result.error;
      if (!result.data?.length)
        throw new Error("Save was not confirmed. Please check your access and retry.");
    },
    [demo, schema.table],
  );

  const deleteRow = useCallback(
    async (id: string) => {
      if (demo) {
        deleteDemoRow(schema.table, id);
        return;
      }
      const { data, error } = await supabase
        .from(schema.table as never)
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Delete was not confirmed. Please refresh and retry.");
    },
    [demo, schema.table],
  );

  const save = useMutation({
    mutationFn: persistRow,
    onSuccess: () => {
      toast.success("Saved");
      setEditing(null);
      invalidateAfterWrite();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: deleteRow,
    onSuccess: () => {
      toast.success("Entry deleted");
      setDeleting(null);
      invalidateAfterWrite();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const bulk = useMutation({
    mutationFn: async ({ action, rows }: { action: BulkAction; rows: Row[] }) => {
      let done = 0;
      for (const row of rows) {
        if (action === "delete") {
          const id = row["id"];
          if (!id) continue;
          await deleteRow(String(id));
        } else {
          await persistRow({ ...row, published: action === "publish" });
        }
        done += 1;
      }
      return { action, done };
    },
    onSuccess: ({ action, done }) => {
      const verb =
        action === "delete" ? "deleted" : action === "publish" ? "published" : "moved to draft";
      toast.success(`${done} ${done === 1 ? "entry" : "entries"} ${verb}.`);
      setSelected(new Set());
      invalidateAfterWrite();
    },
    onError: (e: Error) => {
      toast.error(e.message);
      invalidateAfterWrite();
    },
  });

  const rows = data ?? [];
  const filteredRows = rows.filter((row) => {
    if (status === "published" && row["published"] === false) return false;
    if (status === "draft" && row["published"] !== false) return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return [row[schema.titleKey], row["slug"], row["category"], row["section"], row["code"]]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });

  const visibleRows =
    sort === "default"
      ? filteredRows
      : [...filteredRows].sort((a, b) => {
          if (sort === "newest") return rowTimestamp(b) - rowTimestamp(a);
          if (sort === "oldest") return rowTimestamp(a) - rowTimestamp(b);
          const left = String(a[schema.titleKey] ?? "").toLowerCase();
          const right = String(b[schema.titleKey] ?? "").toLowerCase();
          return sort === "az" ? left.localeCompare(right) : right.localeCompare(left);
        });

  const publishedCount = rows.filter((row) => row["published"] !== false).length;
  const visibleKeys = visibleRows.map((row) => rowKey(row, schema.titleKey));
  const selectedRows = visibleRows.filter((row) => selected.has(rowKey(row, schema.titleKey)));
  const allVisibleSelected = visibleKeys.length > 0 && selectedRows.length === visibleKeys.length;
  const busy = save.isPending || remove.isPending || bulk.isPending;

  const toggleSelection = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const duplicateRow = (row: Row) => {
    const copy: Row = { ...row };
    delete copy["id"];
    delete copy["created_at"];
    delete copy["updated_at"];
    for (const key of Object.keys(copy)) {
      if (key.startsWith("_")) delete copy[key];
    }
    copy[schema.titleKey] = `${String(row[schema.titleKey] ?? "Untitled")} (copy)`;
    if ("slug" in copy) copy["slug"] = `${slugify(String(row["slug"] ?? ""))}-copy`;
    if ("code" in copy && copy["code"]) copy["code"] = `${String(copy["code"])}-COPY`;
    if ("published" in copy) copy["published"] = false;
    if ("pinned" in copy) copy["pinned"] = false;
    save.reset();
    setEditing(copy);
  };

  const previewUrl = (row: Row) => {
    if (tab === "posts" && row["slug"]) return `/blog/${String(row["slug"])}`;
    if (tab === "products" && row["slug"]) return `/machines/${String(row["slug"])}`;
    if (tab === "news" || tab === "exhibitions") return "/blog";
    if (tab === "careers") return "/careers";
    return null;
  };
  const SectionIcon = TABS.find((item) => item.id === tab)?.Icon ?? FileText;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">/ content</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {TABS.find((t) => t.id === tab)?.label}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {schema.description}
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(error) || isLoading}
          onClick={() => {
            save.reset();
            setEditing({ ...schema.blank });
          }}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-foreground shadow-glow transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> New entry
        </button>
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border bg-card/60 p-4 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`Search ${TABS.find((item) => item.id === tab)?.label.toLowerCase()}...`}
            aria-label="Search entries"
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2"
          />
        </label>
        <div className="flex gap-2">
          {(["all", "published", "draft"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatus(value)}
              aria-pressed={status === value}
              className={`rounded-full border px-3 py-2 font-mono text-[9px] uppercase tracking-[0.14em] transition ${status === value ? "border-brand bg-brand text-brand-foreground" : "border-border text-muted-foreground hover:border-brand/60"}`}
            >
              {value}
            </button>
          ))}
        </div>
        <label className="shrink-0">
          <span className="sr-only">Sort entries</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none ring-brand/30 transition focus:border-brand focus:ring-2"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <span className="shrink-0 text-xs text-muted-foreground">
          {visibleRows.length} of {rows.length} Â· {publishedCount} live
        </span>
      </div>

      {selectedRows.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-brand/40 bg-brand/[0.07] p-3 sm:p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand">
            {selectedRows.length} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => bulk.mutate({ action: "publish", rows: selectedRows })}
              className="rounded-full border border-border bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition hover:border-brand hover:text-brand disabled:opacity-50"
            >
              Publish
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => bulk.mutate({ action: "unpublish", rows: selectedRows })}
              className="rounded-full border border-border bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition hover:border-brand hover:text-brand disabled:opacity-50"
            >
              Move to draft
            </button>
            <button
              type="button"
              disabled={busy || selectedRows.every((row) => !row["id"])}
              onClick={() => {
                const deletable = selectedRows.filter((row) => row["id"]);
                const resettable = deletable.filter((row) => row["_builtIn"]).length;
                const message = resettable
                  ? `Delete ${deletable.length - resettable} entries and reset ${resettable} built-in products to default content?`
                  : `Delete ${deletable.length} ${deletable.length === 1 ? "entry" : "entries"}? This cannot be undone.`;
                if (!window.confirm(message)) return;
                bulk.mutate({ action: "delete", rows: deletable });
              }}
              className="rounded-full border border-destructive/40 bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-destructive transition hover:bg-destructive/10 disabled:opacity-50"
            >
              Delete
            </button>
          </div>
          {bulk.isPending && <Loader2 className="h-4 w-4 animate-spin text-brand" />}
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground underline underline-offset-4 transition hover:text-brand"
          >
            Clear selection
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-8 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          {tab === "careers" && String(error.message).includes("career_vacancies")
            ? "Careers table is not available in Supabase yet. Apply migration 0012_career_vacancies.sql before adding vacancies."
            : `Could not load this collection: ${error.message}`}
          <button
            type="button"
            onClick={() => void refetch()}
            className="ml-3 font-mono text-[10px] uppercase tracking-wider underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-3">
          {visibleRows.length > 0 && (
            <label className="flex w-fit cursor-pointer items-center gap-2 px-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:text-brand">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(visibleKeys))}
                className="h-3.5 w-3.5 accent-[var(--brand)]"
              />
              {allVisibleSelected ? "Clear all" : `Select all ${visibleRows.length}`}
            </label>
          )}
          {visibleRows.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
              <SectionIcon className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">
                {rows.length === 0
                  ? "Nothing here yet. Add your first entry."
                  : "No entries match your search and filters."}
              </p>
            </div>
          )}
          {visibleRows.map((row) => (
            <div
              key={rowKey(row, schema.titleKey)}
              className={`group flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-card transition ${
                selected.has(rowKey(row, schema.titleKey))
                  ? "border-brand/60 ring-1 ring-brand/25"
                  : "border-border hover:border-brand/40"
              }`}
            >
              <input
                type="checkbox"
                checked={selected.has(rowKey(row, schema.titleKey))}
                onChange={() => toggleSelection(rowKey(row, schema.titleKey))}
                aria-label={`Select ${String(row[schema.titleKey] ?? "entry")}`}
                className="h-4 w-4 shrink-0 accent-[var(--brand)]"
              />
              <div className="grid h-14 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-secondary/60 text-muted-foreground">
                {row["cover_url"] || row["image_url"] ? (
                  <img
                    src={String(row["cover_url"] || row["image_url"])}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <SectionIcon className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-[12rem] flex-1">
                <div className="truncate font-display text-base font-semibold transition group-hover:text-brand">
                  {String(row[schema.titleKey] ?? "Untitled")}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  {Boolean(row["code"]) && <span>{String(row["code"])}</span>}
                  {Boolean(row["category"]) && <span>{String(row["category"])}</span>}
                  {tab === "products" && Boolean(row["section"]) && (
                    <span>
                      {productSectionMeta[String(row["section"]) as ProductSection]?.label ??
                        String(row["section"])}
                    </span>
                  )}
                  {tab === "products" && row["_builtIn"] === true && (
                    <span className={row["_hasOverride"] ? "text-brand" : undefined}>
                      {row["_hasOverride"] ? "Customized" : "Default catalogue"}
                    </span>
                  )}
                  {Boolean(row["date_label"]) && <span>{String(row["date_label"])}</span>}
                  {tab === "careers" && <span>{String(row["openings"])} openings</span>}
                  {Boolean(row["updated_at"]) && (
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3 w-3" /> {formatAdminDate(row["updated_at"])}
                    </span>
                  )}
                  {row["pinned"] === true && <span className="text-brand">Pinned</span>}
                </div>
              </div>
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate({ ...row, published: row["published"] === false })}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition ${
                  row["published"] === false
                    ? "border-border text-muted-foreground hover:border-brand hover:text-brand"
                    : "border-brand/30 bg-brand/10 text-brand hover:bg-brand/15"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${row["published"] === false ? "bg-muted-foreground" : "bg-brand shadow-glow"}`}
                />
                {row["published"] === false ? "Draft" : "Published"}
              </button>
              {previewUrl(row) && row["published"] !== false && (
                <a
                  href={previewUrl(row) ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </a>
              )}
              <button
                type="button"
                onClick={() => duplicateRow(row)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
                title="Create a draft copy of this entry"
              >
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </button>
              <button
                type="button"
                onClick={() => {
                  save.reset();
                  setEditing({ ...row });
                }}
                className="rounded-full border border-border px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] transition hover:border-brand hover:text-brand"
              >
                Edit
              </button>
              {Boolean(row["id"]) && (
                <button
                  type="button"
                  disabled={remove.isPending}
                  onClick={() => setDeleting(row)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-destructive hover:text-destructive"
                  aria-label={`${row["_builtIn"] ? "Reset" : "Delete"} ${String(row[schema.titleKey] ?? "entry")}`}
                  title={row["_builtIn"] ? "Reset this product to its built-in content" : undefined}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditorDrawer
          fields={schema.fields}
          folder={schema.table}
          row={editing}
          busy={save.isPending}
          error={save.isError ? save.error.message : undefined}
          onChange={(row) => {
            if (save.isError) save.reset();
            setEditing(row);
          }}
          onClose={() => setEditing(null)}
          onSave={(row) => {
            const next = { ...row };
            if ("slug" in next && !String(next["slug"] ?? "").trim()) {
              next["slug"] = slugify(String(next["title"] ?? ""));
            }
            const missingField = schema.fields.find(
              (field) => field.required && !String(next[field.key] ?? "").trim(),
            );
            if (missingField) {
              toast.error(`${missingField.label} is required.`);
              return;
            }
            if ("slug" in next && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(next["slug"]))) {
              toast.error("URL slug can only contain lowercase letters, numbers and hyphens.");
              return;
            }
            if (tab === "products") {
              const division = String(next["category"] ?? "");
              const section = String(next["section"] ?? "") as ProductSection;
              if (
                !productSectionMeta[section] ||
                productSectionMeta[section].division !== division
              ) {
                toast.error("Choose a product section that belongs to the selected division.");
                return;
              }
            }
            if (tab === "posts") {
              const words = String(next["body"] ?? "")
                .trim()
                .split(/\s+/)
                .filter(Boolean).length;
              next["read_minutes"] = Math.max(1, Math.ceil(words / 200));
            }
            if (tab === "careers") {
              const validated = validateCareerDraft(next);
              if (validated.error) {
                toast.error(validated.error);
                return;
              }
              Object.assign(next, validated.value);
            }
            for (const field of schema.fields) {
              if (field.type === "specs") {
                next[field.key] = cleanSpecRows(toSpecRows(next[field.key]));
              }
              if (field.type === "spectables") {
                const cleaned = cleanSpecTables(toSpecTables(next[field.key]));
                if (cleaned.error) {
                  toast.error(cleaned.error);
                  return;
                }
                next[field.key] = cleaned.tables;
              }
              if (field.type === "image") {
                const value = String(next[field.key] ?? "").trim();
                if (value && !isMediaUrl(value)) {
                  toast.error(
                    `${field.label} needs an uploaded image, a site path or an http(s) URL.`,
                  );
                  return;
                }
                next[field.key] = value;
              }
              if (field.type === "gallery") {
                const images = Array.isArray(next[field.key]) ? (next[field.key] as unknown[]) : [];
                if (images.some((image) => !isMediaUrl(String(image)))) {
                  toast.error("Every gallery image needs a valid image URL.");
                  return;
                }
              }
            }
            for (const field of schema.fields.filter((item) => item.type === "json")) {
              if (typeof next[field.key] === "string") {
                try {
                  next[field.key] = JSON.parse(next[field.key] as string);
                  if (!Array.isArray(next[field.key])) throw new Error("Expected an array");
                } catch {
                  toast.error(`${field.label} must be a valid JSON array.`);
                  return;
                }
              }
            }
            save.mutate(next);
          }}
        />
      )}
      {deleting && (
        <DeleteConfirmation
          title={String(deleting[schema.titleKey] ?? "Untitled entry")}
          reset={Boolean(deleting["_builtIn"])}
          busy={remove.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={() => remove.mutate(String(deleting["id"]))}
        />
      )}
    </div>
  );
}

function DeleteConfirmation({
  title,
  reset = false,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string;
  reset?: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-carbon/80 p-5 backdrop-blur-sm"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-deep">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h2 id="delete-title" className="mt-5 font-display text-xl font-bold">
          {reset ? "Reset product changes?" : "Delete this entry?"}
        </h2>
        <p id="delete-description" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {reset
            ? `â€œ${title}â€ will return to its built-in catalogue content.`
            : `â€œ${title}â€ will be permanently removed. This action cannot be undone.`}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-border px-5 py-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground transition hover:border-brand hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-full bg-destructive px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {reset ? "Reset to default" : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}

function EditorDrawer({
  fields,
  folder,
  row,
  busy,
  error,
  onChange,
  onClose,
  onSave,
}: {
  fields: FieldDef[];
  folder: string;
  row: Row;
  busy: boolean;
  error?: string;
  onChange: (row: Row) => void;
  onClose: () => void;
  onSave: (row: Row) => void;
}) {
  const initialValue = useRef(JSON.stringify(row));
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dirty = JSON.stringify(row) !== initialValue.current;
  const isCareerEditor = fields.some((field) => field.key === "qualification");

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }, [busy, dirty, onClose]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) requestClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [busy, requestClose]);

  useEffect(() => {
    document.documentElement.classList.add("nav-open");
    const protectRefresh = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", protectRefresh);
    return () => {
      document.documentElement.classList.remove("nav-open");
      window.removeEventListener("beforeunload", protectRefresh);
    };
  }, [dirty]);

  function set(key: string, value: unknown) {
    const next = { ...row, [key]: value };
    // Keep the first gallery view in step with the main image it mirrors.
    if (
      key === "image_url" &&
      Array.isArray(row["gallery_images"]) &&
      row["gallery_images"].length > 0 &&
      row["gallery_images"][0] === row["image_url"]
    ) {
      next["gallery_images"] = [value, ...(row["gallery_images"] as unknown[]).slice(1)];
    }
    if (key === "title" && "slug" in row && !row["id"] && !String(row["slug"] ?? "").trim()) {
      next["slug"] = slugify(String(value));
    }
    if (key === "category" && "section" in row) {
      const division = value === "casting" ? "casting" : "robotics";
      const currentSection = String(row["section"] ?? "") as ProductSection;
      if (productSectionMeta[currentSection]?.division !== division) {
        next["section"] = (Object.keys(productSectionMeta) as ProductSection[]).find(
          (section) => productSectionMeta[section].division === division,
        );
      }
    }
    onChange(next);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-carbon/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={row["id"] || row["_builtIn"] ? "Edit entry" : "New entry"}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) requestClose();
      }}
    >
      <div
        className={`h-dvh w-full overflow-y-auto border-l border-border bg-background px-5 shadow-deep sm:px-8 ${fields.some((field) => field.type === "richtext" || field.type === "spectables") ? "max-w-4xl" : "max-w-2xl"}`}
      >
        <div className="sticky top-0 z-10 -mx-5 flex items-center justify-between border-b border-border bg-background/95 px-5 py-5 backdrop-blur sm:-mx-8 sm:px-8">
          <div className="min-w-0 pr-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-brand">
              {row["id"]
                ? row["_builtIn"]
                  ? "Editing customized catalogue machine"
                  : "Editing content"
                : row["_builtIn"]
                  ? "Customizing built-in catalogue machine"
                  : "Creating content"}
            </p>
            <h2 className="mt-1 truncate font-display text-xl font-bold">
              {row["id"] || row["_builtIn"]
                ? String(row["title"] || row["name"] || "Edit entry")
                : "New entry"}
            </h2>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={requestClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full border border-border transition hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            Save failed: {error}
          </p>
        )}

        <form
          className="mt-6 grid gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            onSave(row);
          }}
        >
          {fields.map((f) => {
            const value = row[f.key];
            const wrap =
              f.full || f.type === "textarea" || f.type === "richtext" ? "sm:col-span-2" : "";
            const input =
              "mt-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none ring-brand/40 transition focus:border-brand focus:ring-2";
            const options =
              f.key === "section"
                ? f.options?.filter((option) => {
                    const optionValue = typeof option === "string" ? option : option.value;
                    return (
                      productSectionMeta[optionValue as ProductSection]?.division ===
                      (row["category"] === "casting" ? "casting" : "robotics")
                    );
                  })
                : f.options;
            const groupHeading = f.group ? (
              <div className="mt-3 flex items-center gap-3 sm:col-span-2 first:mt-0">
                <h3 className="font-display text-sm font-bold">{f.group}</h3>
                <span className="h-px flex-1 bg-border" />
              </div>
            ) : null;
            const builtIn = row["_builtIn"] === true;
            if (f.type === "image") {
              return (
                <Fragment key={f.key}>
                  {groupHeading}
                  <div className={wrap}>
                    <ImageField
                      label={f.label}
                      value={String(value ?? "")}
                      onChange={(nextValue) => set(f.key, nextValue)}
                      folder={`${folder}/${String(row["slug"] || "shared")}`}
                      defaultValue={
                        builtIn && f.key === "image_url"
                          ? String(row["_defaultImage"] ?? "")
                          : undefined
                      }
                      hint={f.hint}
                      allowClear={!builtIn}
                    />
                  </div>
                </Fragment>
              );
            }
            if (f.type === "gallery") {
              const images = Array.isArray(value) ? (value as unknown[]).map(String) : [];
              const captions = Array.isArray(row["gallery_captions"])
                ? (row["gallery_captions"] as unknown[]).map(String)
                : [];
              return (
                <Fragment key={f.key}>
                  {groupHeading}
                  <div className={wrap}>
                    <GalleryField
                      label={f.label}
                      items={images.map((url, index) => ({ url, caption: captions[index] ?? "" }))}
                      onChange={(items) =>
                        onChange({
                          ...row,
                          [f.key]: items.map((item) => item.url),
                          gallery_captions: items.some((item) => item.caption.trim())
                            ? items.map((item) => item.caption)
                            : [],
                        })
                      }
                      folder={`${folder}/${String(row["slug"] || "shared")}`}
                      mainImage={String(row["image_url"] ?? "")}
                      onSetMain={(url) => onChange({ ...row, image_url: url })}
                      isDefault={
                        builtIn
                          ? sameJson(images, row["_defaultGallery"]) &&
                            sameJson(row["gallery_captions"], row["_defaultCaptions"])
                          : undefined
                      }
                      onReset={
                        builtIn
                          ? () =>
                              onChange({
                                ...row,
                                [f.key]: row["_defaultGallery"],
                                gallery_captions: row["_defaultCaptions"],
                              })
                          : undefined
                      }
                      hint={f.hint}
                    />
                  </div>
                </Fragment>
              );
            }
            if (f.type === "specs") {
              const specRows = toSpecRows(value);
              return (
                <Fragment key={f.key}>
                  {groupHeading}
                  <div className={wrap}>
                    <SpecListEditor
                      label={f.label}
                      rows={specRows}
                      onChange={(nextRows) => set(f.key, nextRows)}
                      hint={f.hint}
                      isDefault={builtIn ? sameJson(value, row["_defaultSpecs"]) : undefined}
                      onReset={builtIn ? () => set(f.key, row["_defaultSpecs"]) : undefined}
                    />
                  </div>
                </Fragment>
              );
            }
            if (f.type === "spectables") {
              return (
                <Fragment key={f.key}>
                  {groupHeading}
                  <div className={wrap}>
                    <SpecTablesEditor
                      label={f.label}
                      tables={toSpecTables(value)}
                      onChange={(tables) => set(f.key, tables)}
                      hint={f.hint}
                      isDefault={builtIn ? sameJson(value, row["_defaultTables"]) : undefined}
                      onReset={builtIn ? () => set(f.key, row["_defaultTables"]) : undefined}
                    />
                  </div>
                </Fragment>
              );
            }
            return (
              <Fragment key={f.key}>
                {groupHeading}
                <div className={wrap}>
                  {f.type === "bool" ? (
                    <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => set(f.key, e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                      {f.label}
                    </label>
                  ) : (
                    <>
                      <label
                        htmlFor={f.key}
                        className="block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground"
                      >
                        {f.label}
                        {f.required && (
                          <span className="ml-1 text-brand" aria-hidden="true">
                            *
                          </span>
                        )}
                      </label>
                      {f.type === "richtext" ? (
                        <RichTextEditor
                          value={String(value ?? "")}
                          onChange={(nextValue) => set(f.key, nextValue)}
                          onTitle={(title) => {
                            if (!String(row["title"] ?? "").trim()) set("title", title);
                          }}
                        />
                      ) : f.type === "textarea" ? (
                        <textarea
                          id={f.key}
                          required={f.required}
                          rows={f.key === "body" ? 12 : 3}
                          value={String(value ?? "")}
                          onChange={(e) => set(f.key, e.target.value)}
                          className={input}
                        />
                      ) : f.type === "select" ? (
                        <select
                          id={f.key}
                          value={String(value ?? "")}
                          onChange={(e) => set(f.key, e.target.value)}
                          className={input}
                        >
                          {options?.map((option) => {
                            const optionValue = typeof option === "string" ? option : option.value;
                            const optionLabel = typeof option === "string" ? option : option.label;
                            return (
                              <option key={optionValue} value={optionValue}>
                                {optionLabel}
                              </option>
                            );
                          })}
                        </select>
                      ) : f.type === "list" ? (
                        <input
                          id={f.key}
                          value={
                            Array.isArray(value)
                              ? (value as string[]).join(", ")
                              : String(value ?? "")
                          }
                          onChange={(e) =>
                            set(
                              f.key,
                              e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            )
                          }
                          className={input}
                        />
                      ) : f.type === "json" ? (
                        <textarea
                          id={f.key}
                          rows={6}
                          value={
                            typeof value === "string" ? value : JSON.stringify(value ?? [], null, 2)
                          }
                          onChange={(e) => set(f.key, e.target.value)}
                          className={`${input} font-mono text-xs`}
                        />
                      ) : (
                        <input
                          id={f.key}
                          required={f.required}
                          type="text"
                          inputMode={f.type === "number" ? "numeric" : undefined}
                          pattern={f.type === "number" ? "[0-9]*" : undefined}
                          maxLength={
                            isCareerEditor
                              ? f.key === "qualification"
                                ? 300
                                : f.key === "title" || f.key === "experience"
                                  ? 160
                                  : undefined
                              : undefined
                          }
                          value={String(value ?? "")}
                          onChange={(e) => {
                            if (f.type === "number" && !/^\d*$/.test(e.target.value)) return;
                            set(
                              f.key,
                              f.type === "number" && e.target.value !== ""
                                ? Number(e.target.value)
                                : e.target.value,
                            );
                          }}
                          className={input}
                        />
                      )}
                      {f.hint && (
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {f.hint}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </Fragment>
            );
          })}

          <div className="sticky bottom-0 -mx-5 mt-2 flex items-center justify-between border-t border-border bg-background/95 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:col-span-2 sm:-mx-8 sm:px-8">
            <span className="hidden text-xs text-muted-foreground sm:block">
              Press Esc to close this editor.
            </span>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-brand-foreground shadow-glow transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{" "}
              Save
            </button>
          </div>
        </form>
      </div>
      {confirmDiscard && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-carbon/75 p-5 backdrop-blur-sm">
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-background p-6 shadow-deep"
            role="alertdialog"
            aria-modal="true"
          >
            <AlertTriangle className="h-6 w-6 text-brand" />
            <h3 className="mt-4 font-display text-lg font-bold">Discard unsaved changes?</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your edits have not been saved and will be lost.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-full border border-border px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:border-brand hover:text-foreground"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-destructive px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white hover:brightness-110"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RichTextEditor({
  value,
  onChange,
  onTitle,
}: {
  value: string;
  onChange: (value: string) => void;
  onTitle: (title: string) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [importing, setImporting] = useState(false);

  function insertFormat(prefix: string, suffix = "", placeholder = "text") {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selection = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${prefix}${selection}${suffix}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selection.length);
    });
  }

  async function importDocx(file: File) {
    if (!file.name.toLowerCase().endsWith(".docx")) {
      toast.error("Please choose a .docx file.");
      return;
    }
    setImporting(true);
    try {
      const importedModule = await import("mammoth");
      const mammoth = (importedModule.default ?? importedModule) as unknown as {
        convertToMarkdown: (input: { arrayBuffer: ArrayBuffer }) => Promise<{
          value: string;
          messages: Array<{ message: string }>;
        }>;
      };
      const result = await mammoth.convertToMarkdown({ arrayBuffer: await file.arrayBuffer() });
      const markdown = result.value
        .replace(/!\[[^\]]*\]\(data:[^)]+\)/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      if (!markdown) throw new Error("The document did not contain readable text.");
      const firstHeading = markdown
        .split("\n")
        .find((line) => /^#\s+/.test(line))
        ?.replace(/^#\s+/, "")
        .trim();
      if (firstHeading) onTitle(firstHeading);
      onChange(markdown);
      setMode("write");
      toast.success(
        result.messages.length
          ? `DOCX imported with ${result.messages.length} formatting note(s).`
          : "DOCX imported successfully.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not import this DOCX file.");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const tools = [
    { label: "Heading", Icon: Heading2, action: () => insertFormat("## ", "", "Section title") },
    { label: "Bold", Icon: Bold, action: () => insertFormat("**", "**") },
    { label: "Italic", Icon: Italic, action: () => insertFormat("*", "*") },
    { label: "List", Icon: ListIcon, action: () => insertFormat("- ", "", "List item") },
    { label: "Quote", Icon: Quote, action: () => insertFormat("> ", "", "Quote") },
  ];

  return (
    <div className="mt-2 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-secondary/20 p-2">
        <div className="flex rounded-lg border border-border bg-background p-0.5">
          {(["write", "preview"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`rounded-md px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition ${mode === item ? "bg-brand text-brand-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
        {tools.map(({ label, Icon, action }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            title={label}
            aria-label={label}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-background hover:text-brand"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <input
          ref={fileRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importDocx(file);
          }}
        />
        <button
          type="button"
          disabled={importing}
          onClick={() => fileRef.current?.click()}
          className="ml-auto inline-flex items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-brand transition hover:bg-brand/10 disabled:opacity-50"
        >
          {importing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          Import DOCX
        </button>
      </div>
      {mode === "write" ? (
        <textarea
          ref={textareaRef}
          rows={18}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={
            "Write your story here...\n\n## Add section headings\n\nUse short paragraphs for easy reading."
          }
          className="min-h-[28rem] w-full resize-y bg-transparent px-5 py-4 font-mono text-sm leading-7 outline-none"
        />
      ) : (
        <div className="min-h-[28rem] px-5 py-5">
          <MarkdownContent value={value} compact />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-[10px] text-muted-foreground">
        <span>Markdown formatting Â· DOCX headings, lists and emphasis are preserved</span>
        <span>{value.trim() ? value.trim().split(/\s+/).length : 0} words</span>
      </div>
    </div>
  );
}

function Enquiries({
  demo,
  role,
  userId,
}: {
  demo: boolean;
  role: "admin" | "editor" | "sales_manager" | "sales";
  userId: string;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [assignee, setAssignee] = useState("all");
  const [editingContact, setEditingContact] = useState<string | null>(null);
  const [deletingLead, setDeletingLead] = useState<EnquiryRow | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useQuery<EnquiryRow[]>({
    queryKey: ["admin", "enquiries"],
    // New website leads appear without a manual reload.
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (demo) return getDemoRows("enquiries") as EnquiryRow[];
      const { data, error } = await supabase
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EnquiryRow[];
    },
  });

  const { data: team = [] } = useQuery<TeamMember[]>({
    queryKey: ["admin", "sales-team"],
    enabled: !demo && (role === "admin" || role === "sales_manager"),
    queryFn: async () => {
      const [{ data: profiles, error: profileError }, { data: roles, error: roleError }] =
        await Promise.all([
          supabase.from("profiles").select("id, email, full_name, active"),
          supabase.from("user_roles").select("user_id, role").eq("role", "sales"),
        ]);
      if (profileError || roleError) throw profileError ?? roleError;
      const salesIds = new Set((roles ?? []).map((item) => item.user_id));
      return (profiles ?? [])
        .filter((profile) => salesIds.has(profile.id))
        .map((profile) => ({ ...profile, role: "sales" as const }));
    },
  });

  const update = useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: Partial<EnquiryRow> }) => {
      if (demo) {
        updateDemoRow("enquiries", id, changes);
        return;
      }
      const { data: updated, error } = await supabase
        .from("enquiries")
        .update(changes)
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!updated?.length) throw new Error("Enquiry update was not confirmed. Refresh and retry.");
      const { error: activityError } = await supabase.from("lead_activities").insert({
        enquiry_id: id,
        actor_id: userId,
        action: "updated",
        details: changes,
      });
      if (activityError) console.warn("Lead activity could not be recorded", activityError.message);
    },
    onSuccess: () => {
      toast.success("Enquiry updated.");
      queryClient.invalidateQueries({ queryKey: ["admin", "enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const assignment = useMutation({
    mutationFn: async ({
      enquiryId,
      assignedTo,
    }: {
      enquiryId: string;
      assignedTo: string | null;
    }) => {
      if (demo) {
        updateDemoRow("enquiries", enquiryId, { assigned_to: assignedTo });
        return { notified: false };
      }
      return assignLead({ data: { enquiryId, assignedTo } });
    },
    onSuccess: (result) => {
      toast.success(
        result?.notified ? "Lead assigned and sales person notified." : "Lead assignment saved.",
      );
      queryClient.invalidateQueries({ queryKey: ["admin", "enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Only a super admin may delete: it mirrors the "admins delete enquiries"
  // row-level policy, so the button is never offered to someone the database
  // would refuse.
  const remove = useMutation({
    mutationFn: async (id: string) => {
      if (demo) {
        deleteDemoRow("enquiries", id);
        return;
      }
      const { data: deleted, error } = await supabase
        .from("enquiries")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!deleted?.length)
        throw new Error("Delete was not confirmed. Only a super admin can remove a lead.");
    },
    onSuccess: () => {
      toast.success("Lead deleted.");
      setDeletingLead(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = data ?? [];
  const statuses = ["new", "contacted", "quoted", "closed"];
  const visibleRows = rows.filter((row) => {
    if (status !== "all" && row.status !== status) return false;
    if (assignee === "unassigned" && row.assigned_to) return false;
    if (assignee !== "all" && assignee !== "unassigned" && row.assigned_to !== assignee)
      return false;
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return [row.name, row.company, row.email, row.phone, row.message]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });

  const ownerName = (row: EnquiryRow) => {
    const member = team.find((item) => item.id === row.assigned_to);
    return member ? member.full_name || member.email || "" : "";
  };
  const leadDate = (value: string | null) =>
    value
      ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
      : "";

  function leadText(row: EnquiryRow) {
    return [
      `Name: ${row.name}`,
      row.company ? `Company: ${row.company}` : "",
      `Email: ${row.email}`,
      row.phone ? `Phone: ${row.phone}` : "",
      `Received: ${leadDate(row.created_at)}`,
      `Status: ${row.status}${row.priority ? ` Â· Priority: ${row.priority}` : ""}`,
      ownerName(row) ? `Owner: ${ownerName(row)}` : "",
      "",
      "Message:",
      row.message,
      row.internal_notes ? `\nInternal notes:\n${row.internal_notes}` : "",
    ]
      .filter((line, index, all) => line !== "" || all[index + 1] === "Message:")
      .join("\n");
  }

  async function copyText(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied.`);
    } catch {
      toast.error("Copy failed. Select the text and copy it manually.");
    }
  }

  // Tab-separated rows paste straight into Excel or Google Sheets as columns.
  function copyAllLeads() {
    const clean = (value: unknown) =>
      String(value ?? "")
        .replace(/[\t\r\n]+/g, " ")
        .trim();
    const header = [
      "Received",
      "Name",
      "Company",
      "Email",
      "Phone",
      "Status",
      "Priority",
      "Owner",
      "Message",
    ];
    const lines = visibleRows.map((row) =>
      [
        leadDate(row.created_at),
        row.name,
        row.company,
        row.email,
        row.phone,
        row.status,
        row.priority,
        ownerName(row),
        row.message,
      ].map(clean),
    );
    void copyText(
      [header, ...lines].map((line) => line.join("\t")).join("\n"),
      `${visibleRows.length} ${visibleRows.length === 1 ? "lead" : "leads"}`,
    );
  }

  function exportCsv() {
    // Lead fields are public form input. Prefix anything a spreadsheet would treat as a
    // formula so Excel, Numbers and Sheets show the text instead of executing it.
    const escape = (value: unknown) => {
      const text = String(value ?? "");
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      "Created",
      "Name",
      "Company",
      "Email",
      "Phone",
      "Status",
      "Priority",
      "Assigned To",
      "Follow Up",
      "Message",
      "Internal Notes",
    ];
    const lines = visibleRows.map((row) => [
      leadDate(row.created_at),
      row.name,
      row.company,
      row.email,
      row.phone,
      row.status,
      row.priority,
      ownerName(row),
      leadDate(row.follow_up_at),
      row.message,
      row.internal_notes,
    ]);
    // The byte-order mark makes Excel read the file as UTF-8 (â‚¹, accents, Hindi names).
    const blob = new Blob(
      ["\uFEFF" + [header, ...lines].map((line) => line.map(escape).join(",")).join("\r\n")],
      {
        type: "text/csv;charset=utf-8",
      },
    );
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `modtech-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(href);
  }

  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">/ pipeline</p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Enquiries</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-wider transition hover:border-brand hover:text-brand disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={copyAllLeads}
            disabled={!visibleRows.length}
            title="Copy the leads shown below, ready to paste into Excel or Google Sheets"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-wider transition hover:border-brand hover:text-brand disabled:opacity-40"
          >
            <Copy className="h-4 w-4" /> Copy all
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!visibleRows.length}
            title="Download the leads shown below as a spreadsheet file (opens in Excel)"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-wider transition hover:border-brand hover:text-brand disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> Download Excel
          </button>
        </div>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Review incoming opportunities and move each conversation through the sales pipeline.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statuses.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(status === item ? "all" : item)}
            aria-pressed={status === item}
            className={`rounded-2xl border p-4 text-left transition ${
              status === item
                ? "border-brand bg-brand/10"
                : "border-border bg-card hover:border-brand/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                {item}
              </span>
              <Activity
                className={`h-3.5 w-3.5 ${item === "new" ? "text-brand" : "text-muted-foreground"}`}
              />
            </div>
            <div className="mt-2 font-display text-2xl font-bold">
              {rows.filter((row) => row.status === item).length}
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-card/60 p-4 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, company, email or message..."
            aria-label="Search enquiries"
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2"
          />
        </label>
        {(role === "admin" || role === "sales_manager") && (
          <select
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            aria-label="Filter by assignee"
            className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-brand"
          >
            <option value="all">All owners</option>
            <option value="unassigned">Unassigned</option>
            {team.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name || member.email}
              </option>
            ))}
          </select>
        )}
        <span className="shrink-0 text-xs text-muted-foreground">
          {visibleRows.length} of {rows.length} leads
        </span>
      </div>
      {isLoading ? (
        <div className="mt-8 space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-destructive" />
          <p className="mt-3 text-sm text-destructive">Could not load enquiries.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-foreground hover:border-brand hover:text-brand"
          >
            Try again
          </button>
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
          <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">
            {rows.length === 0 ? "No enquiries yet." : "No enquiries match your filters."}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {visibleRows.map((r) => (
            <div
              key={r.id}
              className={`rounded-2xl border bg-card p-5 shadow-card transition hover:border-brand/40 ${r.status === "new" ? "border-brand/30" : "border-border"}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`h-2 w-2 rounded-full ${r.status === "new" ? "bg-brand shadow-glow" : "bg-muted-foreground/40"}`}
                />
                <div className="font-display text-lg font-semibold">{r.name}</div>
                {r.company && <span className="text-sm text-muted-foreground">Â· {r.company}</span>}
                <button
                  type="button"
                  onClick={() => void copyText(leadText(r), "Lead details")}
                  aria-label={`Copy lead details for ${r.name}`}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
                <button
                  type="button"
                  onClick={() => setEditingContact(editingContact === r.id ? null : r.id)}
                  aria-expanded={editingContact === r.id}
                  className="rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand"
                >
                  {editingContact === r.id ? "Close" : "Edit details"}
                </button>
                {role === "admin" && (
                  <button
                    type="button"
                    onClick={() => setDeletingLead(r)}
                    aria-label={`Delete lead from ${r.name}`}
                    className="rounded-full border border-border p-2 text-muted-foreground transition hover:border-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <select
                  value={r.status}
                  disabled={update.isPending}
                  onChange={(e) => update.mutate({ id: r.id, changes: { status: e.target.value } })}
                  aria-label={`Status for ${r.name}`}
                  className="rounded-full border border-border bg-background px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] disabled:opacity-50"
                >
                  {statuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                <a
                  href={`mailto:${r.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-brand"
                >
                  <Mail className="h-3 w-3" /> {r.email}
                </a>
                {r.phone && (
                  <a
                    href={`tel:${r.phone}`}
                    className="inline-flex items-center gap-1.5 hover:text-brand"
                  >
                    <Phone className="h-3 w-3" /> {r.phone}
                  </a>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3 w-3" /> {new Date(r.created_at).toLocaleString("en-GB")}
                </span>
              </div>
              {editingContact === r.id && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const formData = new FormData(event.currentTarget);
                    update.mutate({
                      id: r.id,
                      changes: {
                        name: String(formData.get("name") ?? "").trim(),
                        company: String(formData.get("company") ?? "").trim(),
                        email: String(formData.get("email") ?? "").trim(),
                        phone: String(formData.get("phone") ?? "").trim(),
                      },
                    });
                    setEditingContact(null);
                  }}
                  className="mt-4 rounded-xl border border-brand/25 bg-brand/5 p-4"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                    Correct the contact details
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        { key: "name", label: "Name", type: "text", required: true },
                        { key: "company", label: "Company", type: "text", required: false },
                        { key: "email", label: "Email", type: "email", required: true },
                        { key: "phone", label: "Phone", type: "text", required: false },
                      ] as const
                    ).map((field) => (
                      <label key={field.key} className="block text-xs text-muted-foreground">
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider">
                          {field.label}
                        </span>
                        <input
                          name={field.key}
                          type={field.type}
                          required={field.required}
                          defaultValue={String(r[field.key] ?? "")}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="submit"
                      disabled={update.isPending}
                      className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-foreground disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" /> Save details
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingContact(null)}
                      className="rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:border-brand hover:text-brand"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                {(role === "admin" || role === "sales_manager") && (
                  <label className="text-xs text-muted-foreground">
                    <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider">
                      Owner
                    </span>
                    <select
                      value={r.assigned_to ?? ""}
                      disabled={assignment.isPending}
                      onChange={(event) =>
                        assignment.mutate({
                          enquiryId: r.id,
                          assignedTo: event.target.value || null,
                        })
                      }
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                    >
                      <option value="">Unassigned</option>
                      {team
                        .filter((member) => member.active)
                        .map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.full_name || member.email}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <label className="text-xs text-muted-foreground">
                  <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider">
                    Priority
                  </span>
                  <select
                    value={r.priority || "normal"}
                    disabled={update.isPending}
                    onChange={(event) =>
                      update.mutate({ id: r.id, changes: { priority: event.target.value } })
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                  >
                    {["low", "normal", "high", "urgent"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-muted-foreground">
                  <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider">
                    Next follow-up
                  </span>
                  <input
                    key={r.follow_up_at ?? "no-follow-up"}
                    type="datetime-local"
                    defaultValue={formatDateTimeLocal(r.follow_up_at)}
                    onBlur={(event) => {
                      const nextValue = event.target.value
                        ? new Date(event.target.value).toISOString()
                        : null;
                      if (nextValue === r.follow_up_at) return;
                      update.mutate({
                        id: r.id,
                        changes: { follow_up_at: nextValue },
                      });
                    }}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                  />
                </label>
              </div>
              <p className="mt-4 whitespace-pre-wrap rounded-xl bg-secondary/30 p-4 text-sm leading-relaxed text-muted-foreground">
                {r.message}
              </p>
              <label className="mt-3 block">
                <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                  Internal sales notes
                </span>
                <textarea
                  defaultValue={r.internal_notes ?? ""}
                  rows={2}
                  placeholder="Add qualification, quotation or next-step notes..."
                  onBlur={(event) => {
                    if (event.target.value !== (r.internal_notes ?? ""))
                      update.mutate({ id: r.id, changes: { internal_notes: event.target.value } });
                  }}
                  className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </label>
            </div>
          ))}
        </div>
      )}
      {deletingLead && (
        <DeleteConfirmation
          title={`${deletingLead.name}${deletingLead.company ? ` Â· ${deletingLead.company}` : ""}`}
          busy={remove.isPending}
          onCancel={() => setDeletingLead(null)}
          onConfirm={() => remove.mutate(deletingLead.id)}
        />
      )}
    </div>
  );
}

function Team({
  demo,
  role,
  userId,
}: {
  demo: boolean;
  role: "admin" | "editor" | "sales_manager" | "sales";
  userId: string;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    role: "sales" as TeamMember["role"],
  });
  const [resendingId, setResendingId] = useState<string | null>(null);
  const {
    data: members = [],
    isLoading,
    error,
    refetch,
  } = useQuery<TeamMember[]>({
    queryKey: ["admin", "team"],
    queryFn: async () => {
      if (demo) return [];
      const [{ data: profiles, error: profileError }, { data: roles, error: roleError }] =
        await Promise.all([
          supabase.from("profiles").select("id, email, full_name, active").order("created_at"),
          supabase.from("user_roles").select("user_id, role"),
        ]);
      if (profileError || roleError) throw profileError ?? roleError;
      const roleByUser = new Map((roles ?? []).map((item) => [item.user_id, item.role]));
      return (profiles ?? [])
        .filter((profile) => roleByUser.has(profile.id))
        .map((profile) => ({ ...profile, role: roleByUser.get(profile.id)! }));
    },
  });

  const invite = useMutation({
    mutationFn: async () => {
      if (demo) return { warning: "Demo mode does not send email." };
      return inviteTeamMember({
        data: {
          fullName: form.fullName,
          email: form.email,
          role: form.role,
        },
      });
    },
    onSuccess: (result) => {
      if (result.warning) toast.warning(result.warning);
      else toast.success("Team member created and invitation code sent.");
      setForm({ fullName: "", email: "", role: "sales" });
      queryClient.invalidateQueries({ queryKey: ["admin", "team"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "sales-team"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const manageMember = useMutation({
    mutationFn: async ({
      member,
      changes,
    }: {
      member: TeamMember;
      changes: Partial<TeamMember>;
    }) => {
      if (demo) return { ok: true };
      return updateTeamMember({
        data: {
          userId: member.id,
          role: changes.role ?? member.role,
          active: changes.active ?? member.active,
          ...(changes.full_name !== undefined ? { fullName: changes.full_name } : {}),
        },
      });
    },
    onSuccess: () => {
      toast.success("Team access updated.");
      queryClient.invalidateQueries({ queryKey: ["admin", "team"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "sales-team"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  async function resendInvite(member: TeamMember) {
    if (!member.email) return;
    if (demo) {
      toast.info("Demo mode does not send email.");
      return;
    }
    setResendingId(member.id);
    try {
      const result = await resendTeamInvite({ data: { userId: member.id } });
      toast.success(`Invitation code sent to ${result.email}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the invitation.");
    } finally {
      setResendingId(null);
    }
  }

  const roleLabel: Record<TeamMember["role"], string> = {
    admin: "Super Admin",
    editor: "Content Editor",
    sales_manager: "Sales Manager",
    sales: "Sales Person",
  };

  // Mirrors the server rule in updateTeamMember: an admin manages anyone but themselves,
  // a sales manager manages sales people only. Everyone else is listed read-only.
  const canManage = (member: TeamMember) =>
    member.id !== userId &&
    (role === "admin" || (role === "sales_manager" && member.role === "sales"));

  const manageBlockedReason = (member: TeamMember) => {
    if (member.id === userId) return "You cannot change your own access.";
    if (!canManage(member)) return `Only a super admin can manage a ${roleLabel[member.role]}.`;
    return undefined;
  };

  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">
        / access & ownership
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Team & access</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Add authorised team members. They receive a branded invitation with a one-time sign-in code;
        no password needs to be shared. After signing in they can set a password under My Profile.
      </p>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">People & roles</h2>
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {members.length} members
            </span>
          </div>
          {isLoading ? (
            <div className="mt-5 h-32 animate-pulse rounded-xl bg-secondary" />
          ) : error ? (
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-5 text-sm text-destructive underline"
            >
              Could not load team. Try again.
            </button>
          ) : members.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No team members are visible yet.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-border">
              {members.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center gap-3 py-4">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 font-display font-bold text-brand">
                    {(member.full_name || member.email || "T").slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    {canManage(member) ? (
                      <input
                        key={member.full_name ?? member.id}
                        defaultValue={member.full_name ?? ""}
                        placeholder="Team member"
                        aria-label={`Name for ${member.email}`}
                        onBlur={(event) => {
                          const next = event.target.value.trim();
                          if (next === (member.full_name ?? "").trim()) return;
                          if (next.length < 2) {
                            event.target.value = member.full_name ?? "";
                            toast.error("A name needs at least two characters.");
                            return;
                          }
                          manageMember.mutate({ member, changes: { full_name: next } });
                        }}
                        className="w-full truncate rounded-lg border border-transparent bg-transparent px-1.5 py-1 text-sm font-semibold outline-none transition hover:border-border focus:border-brand focus:bg-background"
                      />
                    ) : (
                      <div className="truncate px-1.5 py-1 text-sm font-semibold">
                        {member.full_name || "Team member"}
                      </div>
                    )}
                    <div className="truncate px-1.5 text-xs text-muted-foreground">
                      {member.email}
                    </div>
                  </div>
                  {role === "admin" ? (
                    <select
                      value={member.role}
                      disabled={manageMember.isPending || !canManage(member)}
                      onChange={(event) =>
                        manageMember.mutate({
                          member,
                          changes: { role: event.target.value as TeamMember["role"] },
                        })
                      }
                      aria-label={`Role for ${member.full_name || member.email}`}
                      title={manageBlockedReason(member)}
                      className="rounded-full border border-brand/30 bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider text-brand outline-none disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <option value="admin">Super Admin</option>
                      <option value="editor">Content Editor</option>
                      <option value="sales_manager">Sales Manager</option>
                      <option value="sales">Sales Person</option>
                    </select>
                  ) : (
                    <span className="rounded-full border border-brand/30 bg-brand/5 px-3 py-1 font-mono text-[9px] uppercase tracking-wider text-brand">
                      {roleLabel[member.role]}
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider ${member.active ? "border-brand/30 bg-brand/5 text-brand" : "border-destructive/40 bg-destructive/5 text-destructive"}`}
                  >
                    {member.active ? "Active" : "Inactive"}
                  </span>
                  <button
                    type="button"
                    disabled={manageMember.isPending || !canManage(member)}
                    onClick={() =>
                      manageMember.mutate({ member, changes: { active: !member.active } })
                    }
                    className={`rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-40 ${member.active ? "border-border text-muted-foreground hover:border-destructive hover:text-destructive" : "border-border text-muted-foreground hover:border-brand hover:text-brand"}`}
                    title={manageBlockedReason(member)}
                  >
                    {member.active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      !member.active ||
                      resendingId !== null ||
                      (member.id !== userId && !canManage(member))
                    }
                    title={
                      member.active
                        ? "Email a new one-time sign-in code"
                        : "Activate this member first"
                    }
                    onClick={() => void resendInvite(member)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-mono text-[9px] uppercase tracking-wider hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resendingId === member.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Mail className="h-3 w-3" />
                    )}
                    Resend invite
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            invite.mutate();
          }}
          className="h-fit rounded-2xl border border-brand/25 bg-brand/5 p-5"
        >
          <div className="flex items-center gap-2 text-brand">
            <UserPlus className="h-4 w-4" />
            <span className="font-mono text-[10px] uppercase tracking-wider">Add team member</span>
          </div>
          <div className="mt-5 space-y-4">
            <label className="block text-xs text-muted-foreground">
              Full name
              <input
                required
                minLength={2}
                value={form.fullName}
                onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-brand"
              />
            </label>
            <label className="block text-xs text-muted-foreground">
              Work email
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-brand"
              />
            </label>
            <label className="block text-xs text-muted-foreground">
              Role
              <select
                value={form.role}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value as TeamMember["role"] })
                }
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-brand"
              >
                <option value="sales">Sales Person</option>
                {role === "admin" && <option value="admin">Super Admin</option>}
                {role === "admin" && <option value="sales_manager">Sales Manager</option>}
                {role === "admin" && <option value="editor">Content Editor</option>}
              </select>
            </label>
          </div>
          <button
            type="submit"
            disabled={invite.isPending}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-foreground disabled:opacity-50"
          >
            {invite.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}{" "}
            Create & send invite
          </button>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Supabase generates each secure code and Modtech sends it through Brevo. If email is not
            set up yet, the account is still created and you can use â€œResend inviteâ€ later.
          </p>
        </form>
      </div>
    </div>
  );
}

type AnnouncementForm = {
  message: string;
  redirect_url: string;
  is_visible: boolean;
  active_until: string;
};

function announcementToForm(announcement: Announcement): AnnouncementForm {
  let activeUntil = "";
  if (announcement.active_until) {
    const date = new Date(announcement.active_until);
    if (!Number.isNaN(date.getTime())) {
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
      activeUntil = local.toISOString().slice(0, 16);
    }
  }
  return {
    message: announcement.message,
    redirect_url: announcement.redirect_url,
    is_visible: announcement.is_visible,
    active_until: activeUntil,
  };
}

function AnnouncementSettings({ demo }: { demo: boolean }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<AnnouncementForm | null>(null);

  const { data, isLoading, error, refetch } = useQuery<Announcement>({
    queryKey: ["admin", "announcement"],
    queryFn: async () => {
      if (demo) {
        return (
          (getDemoRows("announcement_bar")[0] as unknown as Announcement | undefined) ??
          DEFAULT_ANNOUNCEMENT
        );
      }
      const { data, error } = await supabase
        .from("announcement_bar")
        .select("id, message, redirect_url, is_visible, active_until, updated_at")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw error;
      return data ?? DEFAULT_ANNOUNCEMENT;
    },
  });

  useEffect(() => {
    if (data && !form) setForm(announcementToForm(data));
  }, [data, form]);

  const save = useMutation({
    mutationFn: async (values: AnnouncementForm) => {
      const message = values.message.trim();
      const redirectUrl = values.redirect_url.trim();
      if (!message) throw new Error("Announcement text is required.");
      if (redirectUrl && !safeAnnouncementUrl(redirectUrl)) {
        throw new Error("Use a website path beginning with / or a full https:// URL.");
      }

      const activeUntil = values.active_until ? new Date(values.active_until).toISOString() : null;
      const payload: Announcement = {
        id: 1,
        message,
        redirect_url: redirectUrl,
        is_visible: values.is_visible,
        active_until: activeUntil,
        updated_at: new Date().toISOString(),
      };

      if (demo) {
        saveDemoRow("announcement_bar", payload as unknown as Row);
        return payload;
      }
      const { data, error } = await supabase
        .from("announcement_bar")
        .upsert(payload, { onConflict: "id" })
        .select("id, message, redirect_url, is_visible, active_until, updated_at")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (saved) => {
      toast.success(saved.is_visible ? "Announcement published." : "Announcement saved as hidden.");
      setForm(announcementToForm(saved));
      queryClient.setQueryData(["admin", "announcement"], saved);
      queryClient.setQueryData(["public-announcement"], isAnnouncementActive(saved) ? saved : null);
      void queryClient.invalidateQueries({ queryKey: ["public-announcement"] });
    },
    onError: (saveError: Error) => toast.error(saveError.message),
  });

  const values =
    form ?? (data ? announcementToForm(data) : announcementToForm(DEFAULT_ANNOUNCEMENT));
  const initialValues = data ? announcementToForm(data) : announcementToForm(DEFAULT_ANNOUNCEMENT);
  const dirty = Boolean(form && JSON.stringify(form) !== JSON.stringify(initialValues));
  const redirectIsInvalid = Boolean(
    values.redirect_url.trim() && !safeAnnouncementUrl(values.redirect_url),
  );
  const preview: Announcement = {
    id: 1,
    message: values.message,
    redirect_url: values.redirect_url,
    is_visible: values.is_visible,
    active_until: values.active_until ? new Date(values.active_until).toISOString() : null,
  };
  const previewIsActive = isAnnouncementActive(preview);

  return (
    <div className="max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">
            / website announcement
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Upcoming Events announcement
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Edit the moving Upcoming Events line at the top of every public page, set where it
            links, and choose when it should stop appearing.
          </p>
        </div>
        <span
          className={`w-fit rounded-full border px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] ${
            previewIsActive
              ? "border-brand/35 bg-brand/10 text-brand"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          {previewIsActive ? "Live on website" : values.is_visible ? "Expired" : "Hidden"}
        </span>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
            Live appearance preview
          </div>
        </div>
        <div className="p-4 sm:p-6">
          <div className="overflow-hidden rounded-lg border border-brand/25">
            <div className="announcement-bar">
              <div className="announcement-label" aria-hidden="true">
                <Megaphone className="h-3.5 w-3.5" />
                <span>Upcoming Events</span>
              </div>
              <div className="announcement-viewport">
                <div className="announcement-track">
                  {Array.from({ length: 4 }, (_, index) => (
                    <span key={index} className="announcement-segment">
                      <span className="announcement-signal" />
                      <AnnouncementMessage
                        message={values.message.trim() || "Your announcement will appear here"}
                      />
                      {values.redirect_url.trim() && (
                        <span className="font-semibold text-brand-foreground/75">Explore â†—</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 h-72 animate-pulse rounded-2xl bg-card" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          Could not load the announcement settings.
          <button
            type="button"
            onClick={() => void refetch()}
            className="ml-3 font-mono text-[10px] uppercase tracking-wider underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : (
        <form
          className="mt-6 grid gap-6 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(values);
          }}
        >
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-background/55 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-display text-sm font-semibold">Show announcement</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Turn this off to hide the bar without deleting its content.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={values.is_visible}
              onClick={() => setForm({ ...values, is_visible: !values.is_visible })}
              className={`relative h-7 w-12 shrink-0 overflow-hidden rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
                values.is_visible
                  ? "border-brand bg-brand shadow-glow"
                  : "border-border bg-secondary"
              }`}
            >
              <span
                className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm ring-1 ring-black/5 transition-transform duration-200 ${
                  values.is_visible ? "translate-x-5" : "translate-x-0"
                }`}
              />
              <span className="sr-only">Toggle announcement visibility</span>
            </button>
          </div>

          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Moving line text
            </span>
            <textarea
              required
              rows={3}
              maxLength={220}
              value={values.message}
              onChange={(event) => setForm({ ...values, message: event.target.value })}
              className="mt-2 w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm leading-relaxed outline-none ring-brand/40 transition focus:border-brand focus:ring-2"
              placeholder="Add upcoming event details for the moving top line"
            />
            <span className="mt-1.5 flex justify-between text-xs text-muted-foreground">
              <span>Keep it short and action-oriented for the best scrolling experience.</span>
              <span>{values.message.length}/220</span>
            </span>
          </label>

          <label className="block">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Redirect URL
            </span>
            <input
              type="text"
              value={values.redirect_url}
              onChange={(event) => setForm({ ...values, redirect_url: event.target.value })}
              className={`mt-2 w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none ring-brand/40 transition focus:ring-2 ${
                redirectIsInvalid ? "border-destructive" : "border-border focus:border-brand"
              }`}
              placeholder="/blog/post-slug or https://example.com/event"
            />
            <p
              className={`mt-1.5 text-xs ${redirectIsInvalid ? "text-destructive" : "text-muted-foreground"}`}
            >
              {redirectIsInvalid
                ? "Use an internal path beginning with / or a full http(s) URL."
                : "Optional. Clicking the bar opens this blog, event or notice page."}
            </p>
          </label>

          <div>
            <div className="flex items-end justify-between gap-4">
              <label className="min-w-0 flex-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Display until
                </span>
                <input
                  type="datetime-local"
                  value={values.active_until}
                  onChange={(event) => setForm({ ...values, active_until: event.target.value })}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-brand/40 transition focus:border-brand focus:ring-2"
                />
              </label>
              {values.active_until && (
                <button
                  type="button"
                  onClick={() => setForm({ ...values, active_until: "" })}
                  className="mb-1 shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted-foreground underline underline-offset-4 transition hover:text-brand"
                >
                  No expiry
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Leave blank to keep it live until you switch it off manually.
            </p>
          </div>

          <button
            type="submit"
            disabled={save.isPending || redirectIsInvalid}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-brand px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-brand-foreground shadow-glow transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {save.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save announcement
          </button>
        </form>
      )}
      <UnsavedChangesGuard dirty={dirty} />
    </div>
  );
}

const SETTING_FIELDS: {
  key: string;
  label: string;
  hint: string;
  placeholder: string;
  required?: boolean;
}[] = [
  {
    key: "admin_notify_email",
    label: "Lead notification email",
    hint: "Every new enquiry is emailed here.",
    placeholder: "sales@yourdomain.com",
  },
  {
    key: "sender_email",
    label: "Reply-to email",
    hint: "Customer replies come here. Brevo uses the verified technical sender automatically.",
    placeholder: "info@yourdomain.com",
  },
  {
    key: "sender_name",
    label: "Sender name",
    hint: "Shown as the From name in the inbox.",
    placeholder: "Modtech Machine",
  },
  {
    key: "site_url",
    label: "Public website URL",
    hint: "Optional. Used for branded links in customer and sales emails; the emails omit those links while it is empty.",
    placeholder: "https://www.modtechworld.com",
    required: false,
  },
  {
    key: "email_logo_url",
    label: "Email logo URL",
    hint: "Optional full HTTPS URL to a publicly accessible logo. The text logo remains as fallback.",
    placeholder: "https://www.modtechworld.com/modtech-logo.png",
    required: false,
  },
];

function Settings({ demo }: { demo: boolean }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Record<string, string> | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      if (demo) {
        return Object.fromEntries(
          getDemoRows("site_settings").map((row) => [String(row["key"]), String(row["value"])]),
        );
      }
      const { data, error } = await supabase.from("site_settings").select("key, value");
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<
        string,
        string
      >;
    },
  });

  useEffect(() => {
    if (data && !form) setForm({ ...data });
  }, [data, form]);

  const save = useMutation({
    mutationFn: async (values: Record<string, string>) => {
      if (demo) {
        saveDemoSettings(values);
        return;
      }
      const rows = SETTING_FIELDS.map((f) => ({ key: f.key, value: values[f.key] ?? "" }));
      const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
      if (error) throw error;
    },
    onSuccess: (_result, values) => {
      toast.success("Email settings saved.");
      setForm({ ...values });
      queryClient.setQueryData(["admin", "settings"], { ...values });
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const values = form ?? data ?? {};
  const dirty = Boolean(form && JSON.stringify(form) !== JSON.stringify(data ?? {}));
  const missingRequired = SETTING_FIELDS.filter(
    (field) => field.required !== false && !values[field.key]?.trim(),
  );

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-2xl font-bold tracking-tight">Email Settings</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Set where new website enquiries and customer replies are sent. Modtech uses the active,
        verified Brevo sender automatically.
      </p>
      <div className="mt-8">
        <EmailDeliveryCard demo={demo} />
      </div>
      {isLoading ? (
        <div className="mt-8 h-40 animate-pulse rounded-xl bg-card" />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          Could not load email settings.
          <button
            type="button"
            onClick={() => void refetch()}
            className="ml-3 font-mono text-[10px] uppercase tracking-wider underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : (
        <form
          className="mt-8 grid gap-5 rounded-2xl border border-border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(values);
          }}
        >
          {missingRequired.length > 0 && (
            <div
              className="flex items-start gap-3 rounded-xl border border-amber/40 bg-amber/10 p-4 text-sm text-amber"
              role="status"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">
                Lead email delivery is not fully configured. Add{" "}
                {missingRequired.map((field) => field.label).join(", ")} and save before relying on
                enquiry notifications.
              </p>
            </div>
          )}
          {SETTING_FIELDS.map((f) => (
            <div key={f.key}>
              <label
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground"
                htmlFor={f.key}
              >
                {f.label}
              </label>
              <input
                id={f.key}
                type={f.key.endsWith("_url") ? "url" : f.key.includes("email") ? "email" : "text"}
                required={f.required !== false}
                value={values[f.key] ?? ""}
                placeholder={f.placeholder}
                onChange={(e) => setForm({ ...values, [f.key]: e.target.value })}
                className="mt-2 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none ring-brand/40 transition focus:border-brand focus:ring-2"
              />
              <p className="mt-1.5 text-xs text-muted-foreground">{f.hint}</p>
            </div>
          ))}
          <button
            type="submit"
            disabled={save.isPending}
            className="mt-1 inline-flex w-fit items-center gap-2 rounded-full bg-brand px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-brand-foreground transition hover:translate-y-[-2px] disabled:opacity-60"
          >
            {save.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}{" "}
            Save settings
          </button>
        </form>
      )}
      <UnsavedChangesGuard dirty={dirty} />
    </div>
  );
}
