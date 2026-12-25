import { useMemo, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronDown,
  Download,
  History,
  Loader2,
  MonitorCog,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isMediaUrl } from "@/lib/media";

export type ActivityEntry = {
  id: number;
  occurred_at: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  action: "create" | "update" | "delete";
  table_name: string;
  record_id: string | null;
  record_label: string | null;
  changes: Record<string, { old: unknown; new: unknown }>;
};

export const ACTIVITY_MIGRATION = "0017_admin_activity_log.sql";
const PAGE_SIZE = 40;

export const ACTIVITY_AREAS: Record<string, string> = {
  products: "Products",
  blog_posts: "Blog & Articles",
  news_items: "Blog Updates",
  exhibitions: "Exhibitions",
  career_vacancies: "Careers",
  site_content: "Website Content",
  site_settings: "Email Settings",
  announcement_bar: "Announcement Bar",
  enquiries: "Enquiries",
  team: "Team & Access",
};

const ACTION_META = {
  create: { verb: "created", Icon: Plus, tone: "border-brand/40 bg-brand/10 text-brand" },
  update: { verb: "updated", Icon: Pencil, tone: "border-cyan/40 bg-cyan/10 text-cyan" },
  delete: {
    verb: "deleted",
    Icon: Trash2,
    tone: "border-destructive/40 bg-destructive/10 text-destructive",
  },
} as const;

const RANGE_OPTIONS = [
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const FIELD_LABELS: Record<string, string> = {
  image_url: "Main image",
  cover_url: "Cover image",
  gallery_images: "Gallery images",
  gallery_captions: "Gallery captions",
  specs: "Specifications",
  specification_tables: "Comparison tables",
  published: "Published",
  title: "Title",
  slug: "URL slug",
  body: "Content",
  excerpt: "Summary",
  description: "Description",
  category: "Division / topic",
  section: "Product section",
  assigned_to: "Assigned to",
  internal_notes: "Internal notes",
  follow_up_at: "Follow-up date",
  is_visible: "Visible",
  active_until: "Active until",
};

function fieldLabel(field: string) {
  const key = field.includes(".") ? field.split(".").slice(1).join(".") : field;
  const label =
    FIELD_LABELS[key] ??
    key.replaceAll("_", " ").replace(/^\w/, (character) => character.toUpperCase());
  return field.startsWith("content.") || !field.includes(".")
    ? label
    : `${field.split(".")[0]} · ${label}`;
}

export function actorLabel(entry: Pick<ActivityEntry, "actor_name" | "actor_email" | "actor_id">) {
  return entry.actor_name || entry.actor_email || (entry.actor_id ? "Team member" : "System");
}

export function relativeTime(value: string) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function exactTime(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function describeActivity(entry: ActivityEntry) {
  const area = ACTIVITY_AREAS[entry.table_name] ?? entry.table_name;
  const target =
    entry.table_name === "site_content"
      ? `page “${entry.record_label ?? entry.record_id}”`
      : entry.record_label
        ? `“${entry.record_label}”`
        : "an entry";
  return { area, target, verb: ACTION_META[entry.action]?.verb ?? entry.action };
}

function ValueView({ value }: { value: unknown }) {
  const [expanded, setExpanded] = useState(false);
  if (value === null || value === undefined || value === "") {
    return <span className="italic text-muted-foreground">empty</span>;
  }
  if (typeof value === "boolean")
    return <span className="font-semibold">{value ? "Yes" : "No"}</span>;
  if (
    typeof value === "string" &&
    isMediaUrl(value) &&
    /\.(png|jpe?g|webp|avif|gif)(\?|$)|^data:image/i.test(value)
  ) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="inline-flex max-w-full items-center gap-2"
      >
        <img
          src={value}
          alt=""
          className="h-12 w-16 shrink-0 rounded-md border border-border object-cover"
        />
        <span className="truncate font-mono text-[10px] text-muted-foreground">
          {value.split("/").pop()}
        </span>
      </a>
    );
  }
  if (Array.isArray(value) && value.every((item) => typeof item === "string" && isMediaUrl(item))) {
    return (
      <span className="flex flex-wrap gap-1.5">
        {value.length === 0 && <span className="italic text-muted-foreground">none</span>}
        {(value as string[]).map((url, index) => (
          <img
            key={`${url}-${index}`}
            src={url}
            alt=""
            className="h-10 w-12 rounded-md border border-border object-cover"
          />
        ))}
      </span>
    );
  }
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  const long = text.length > 220;
  return (
    <span className="block min-w-0">
      <span
        className={`block whitespace-pre-wrap break-words ${typeof value === "string" ? "" : "font-mono text-[10px]"}`}
      >
        {long && !expanded ? `${text.slice(0, 220)}…` : text}
      </span>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-1 font-mono text-[9px] uppercase tracking-wider text-brand underline underline-offset-4"
        >
          {expanded ? "Show less" : "Show all"}
        </button>
      )}
    </span>
  );
}

function ChangeList({ entry }: { entry: ActivityEntry }) {
  const changes = Object.entries(entry.changes ?? {});
  if (entry.action === "delete") {
    return <p className="text-xs text-muted-foreground">The entry was removed.</p>;
  }
  if (changes.length === 0)
    return <p className="text-xs text-muted-foreground">No field details recorded.</p>;
  const visible =
    entry.action === "create"
      ? changes.filter(
          ([, change]) =>
            change.new !== null &&
            change.new !== "" &&
            !(Array.isArray(change.new) && change.new.length === 0),
        )
      : changes;
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      {visible.map(([field, change]) => (
        <div
          key={field}
          className="grid gap-2 border-b border-border/70 px-3 py-2.5 text-xs last:border-0 md:grid-cols-[10rem_minmax(0,1fr)_1rem_minmax(0,1fr)] md:items-start"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            {fieldLabel(field)}
          </span>
          {entry.action === "update" ? (
            <>
              <span className="min-w-0 rounded-lg bg-destructive/[0.06] px-2 py-1.5 line-through decoration-destructive/40">
                <ValueView value={change.old} />
              </span>
              <ArrowRight className="hidden h-3.5 w-3.5 self-center text-muted-foreground md:block" />
              <span className="min-w-0 rounded-lg bg-brand/[0.07] px-2 py-1.5">
                <ValueView value={change.new} />
              </span>
            </>
          ) : (
            <span className="min-w-0 md:col-span-3">
              <ValueView value={change.new} />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function ActivityRow({ entry }: { entry: ActivityEntry }) {
  const [open, setOpen] = useState(false);
  const meta = ACTION_META[entry.action] ?? ACTION_META.update;
  const { area, target, verb } = describeActivity(entry);
  const fieldCount = Object.keys(entry.changes ?? {}).length;
  const actor = actorLabel(entry);
  return (
    <li className="relative pl-12">
      <span
        className={`absolute left-0 top-3 grid h-9 w-9 place-items-center rounded-full border ${meta.tone}`}
        aria-hidden="true"
      >
        <meta.Icon className="h-4 w-4" />
      </span>
      <div className="rounded-2xl border border-border bg-card shadow-card transition hover:border-brand/40">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 p-4 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-sm leading-relaxed">
              <span className="font-semibold">{actor}</span>{" "}
              <span className="text-muted-foreground">{verb}</span> {target}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              <span className="rounded-full border border-border px-2 py-0.5">{area}</span>
              {entry.action === "update" && (
                <span>
                  {fieldCount} {fieldCount === 1 ? "field" : "fields"} changed
                </span>
              )}
              {entry.actor_email && entry.actor_name && (
                <span className="normal-case tracking-normal">{entry.actor_email}</span>
              )}
            </span>
          </span>
          <span className="text-right">
            <span className="block text-xs font-medium">{relativeTime(entry.occurred_at)}</span>
            <span className="block font-mono text-[9px] text-muted-foreground">
              {exactTime(entry.occurred_at)}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition ${open ? "rotate-180" : ""}`}
          />
        </button>
        {open && (
          <div className="border-t border-border p-4">
            <ChangeList entry={entry} />
          </div>
        )}
      </div>
    </li>
  );
}

function csvCell(value: unknown) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function exportCsv(entries: ActivityEntry[]) {
  const header = [
    "When",
    "Who",
    "Email",
    "Action",
    "Area",
    "Entry",
    "Field",
    "Old value",
    "New value",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const entry of entries) {
    const changes = Object.entries(entry.changes ?? {});
    const rows = changes.length ? changes : [["", { old: "", new: "" }] as const];
    for (const [field, change] of rows) {
      lines.push(
        [
          exactTime(entry.occurred_at),
          actorLabel(entry),
          entry.actor_email ?? "",
          entry.action,
          ACTIVITY_AREAS[entry.table_name] ?? entry.table_name,
          entry.record_label ?? entry.record_id ?? "",
          field ? fieldLabel(field) : "",
          change.old,
          change.new,
        ]
          .map(csvCell)
          .join(","),
      );
    }
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `modtech-activity-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function missingTableMessage(message: string) {
  return /admin_activity_log|does not exist|schema cache/i.test(message)
    ? `The activity log is not set up yet. Apply migration ${ACTIVITY_MIGRATION} in Supabase.`
    : message;
}

export function ActivityLog({ demo }: { demo: boolean }) {
  const [area, setArea] = useState("all");
  const [action, setAction] = useState("all");
  const [actor, setActor] = useState("all");
  const [range, setRange] = useState("30");
  const [search, setSearch] = useState("");

  const actors = useQuery({
    queryKey: ["admin", "activity-actors"],
    enabled: !demo,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_activity_log" as never)
        .select("actor_id, actor_name, actor_email")
        .not("actor_id", "is", null)
        .order("occurred_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      const map = new Map<string, string>();
      for (const row of (data ?? []) as Array<
        Pick<ActivityEntry, "actor_id" | "actor_name" | "actor_email">
      >) {
        if (row.actor_id && !map.has(row.actor_id)) map.set(row.actor_id, actorLabel(row));
      }
      return [...map.entries()];
    },
  });

  const log = useInfiniteQuery({
    queryKey: ["admin", "activity", area, action, actor, range, search.trim()],
    enabled: !demo,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let query = supabase
        .from("admin_activity_log" as never)
        .select("*")
        .order("occurred_at", { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (area !== "all") query = query.eq("table_name", area);
      if (action !== "all") query = query.eq("action", action);
      if (actor === "system") query = query.is("actor_id", null);
      else if (actor !== "all") query = query.eq("actor_id", actor);
      if (range !== "all") {
        query = query.gte(
          "occurred_at",
          new Date(Date.now() - Number(range) * 24 * 60 * 60 * 1000).toISOString(),
        );
      }
      const needle = search.trim().replace(/[%,()]/g, " ");
      if (needle)
        query = query.or(
          `record_label.ilike.%${needle}%,actor_email.ilike.%${needle}%,actor_name.ilike.%${needle}%`,
        );
      const { data, error } = await query;
      if (error) throw new Error(missingTableMessage(error.message));
      return (data ?? []) as unknown as ActivityEntry[];
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });

  const entries = useMemo(() => log.data?.pages.flat() ?? [], [log.data]);
  const grouped = useMemo(() => {
    const groups: Array<{ day: string; items: ActivityEntry[] }> = [];
    for (const entry of entries) {
      const day = new Date(entry.occurred_at).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
      const last = groups[groups.length - 1];
      if (last?.day === day) last.items.push(entry);
      else groups.push({ day, items: [entry] });
    }
    return groups;
  }, [entries]);

  const selectClass =
    "rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none ring-brand/30 transition focus:border-brand focus:ring-2";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">
            / audit trail
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Activity Log</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Every change to products, pages, media, blog, careers, settings, leads and team access:
            who made it, when, and exactly what changed.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void log.refetch()}
            disabled={demo}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${log.isRefetching ? "animate-spin" : ""}`} />{" "}
            Refresh
          </button>
          <button
            type="button"
            onClick={() => exportCsv(entries)}
            disabled={entries.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-foreground shadow-glow transition hover:-translate-y-0.5 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {demo ? (
        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand/5 p-5 text-sm text-muted-foreground">
          <MonitorCog className="h-5 w-5 shrink-0 text-brand" />
          The activity log is recorded by Supabase and is not available in local demo mode.
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-3 rounded-2xl border border-border bg-card/60 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_repeat(4,auto)]">
            <label className="relative min-w-0 sm:col-span-2 xl:col-span-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search entry, name or email…"
                aria-label="Search activity"
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2"
              />
            </label>
            <select
              value={area}
              onChange={(event) => setArea(event.target.value)}
              aria-label="Area"
              className={selectClass}
            >
              <option value="all">All areas</option>
              {Object.entries(ACTIVITY_AREAS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={action}
              onChange={(event) => setAction(event.target.value)}
              aria-label="Action"
              className={selectClass}
            >
              <option value="all">All actions</option>
              <option value="create">Created</option>
              <option value="update">Updated</option>
              <option value="delete">Deleted</option>
            </select>
            <select
              value={actor}
              onChange={(event) => setActor(event.target.value)}
              aria-label="Person"
              className={selectClass}
            >
              <option value="all">Everyone</option>
              {(actors.data ?? []).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
              <option value="system">System / scripts</option>
            </select>
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              aria-label="Date range"
              className={selectClass}
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {log.isLoading ? (
            <div className="mt-8 space-y-3">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-20 animate-pulse rounded-2xl bg-card" />
              ))}
            </div>
          ) : log.error ? (
            <div className="mt-8 rounded-2xl border border-amber/40 bg-amber/10 p-5 text-sm text-amber">
              {log.error.message}
            </div>
          ) : entries.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
              <History className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">
                No activity matches these filters.
              </p>
            </div>
          ) : (
            <div className="mt-8 space-y-8">
              {grouped.map((group) => (
                <section key={group.day} aria-label={group.day}>
                  <h2 className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {group.day}
                  </h2>
                  <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[1.125rem] before:top-2 before:w-px before:bg-border">
                    {group.items.map((entry) => (
                      <ActivityRow key={entry.id} entry={entry} />
                    ))}
                  </ol>
                </section>
              ))}
              {log.hasNextPage && (
                <div className="text-center">
                  <button
                    type="button"
                    disabled={log.isFetchingNextPage}
                    onClick={() => void log.fetchNextPage()}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-50"
                  >
                    {log.isFetchingNextPage && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{" "}
                    Load older activity
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Compact feed of the latest changes for the dashboard overview. */
export function RecentActivity({ onViewAll }: { onViewAll: () => void }) {
  const { data, error, isLoading } = useQuery({
    queryKey: ["admin", "activity", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_activity_log" as never)
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(6);
      if (error) throw new Error(missingTableMessage(error.message));
      return (data ?? []) as unknown as ActivityEntry[];
    },
    refetchInterval: 60_000,
  });

  return (
    <section
      className="rounded-2xl border border-border bg-card p-5 shadow-card"
      aria-labelledby="recent-activity-title"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-brand" />
          <h2 id="recent-activity-title" className="font-display text-base font-bold">
            Recent activity
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground transition hover:text-brand"
        >
          View all <ArrowRight className="h-3 w-3" />
        </button>
      </div>
      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-10 animate-pulse rounded-xl bg-secondary/50" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-4 text-xs leading-relaxed text-amber">{error.message}</p>
      ) : !data?.length ? (
        <p className="mt-4 text-xs text-muted-foreground">No changes recorded yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {data.map((entry) => {
            const meta = ACTION_META[entry.action] ?? ACTION_META.update;
            const { area, target, verb } = describeActivity(entry);
            return (
              <li key={entry.id} className="flex items-start gap-3 py-2.5">
                <span
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border ${meta.tone}`}
                >
                  <meta.Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-xs leading-relaxed">
                  <span className="font-semibold">{actorLabel(entry)}</span>{" "}
                  <span className="text-muted-foreground">{verb}</span> {target}
                  <span className="block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    {area} · {relativeTime(entry.occurred_at)}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
