import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock3,
  MapPin,
  Newspaper,
  Search,
  X,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { MarkdownContent } from "@/components/markdown-content";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRevealOnScroll } from "@/hooks/use-reveal-on-scroll";
import {
  news,
  exhibitions,
  categoryMeta,
  upcomingEvents,
  upcomingEventsIntro,
  upcomingEventsStory,
  type Category,
} from "@/content/site-data";
import { automationImages } from "@/content/automation-data";
import { DEMO_MODE, getDemoRows } from "@/lib/demo-admin";
import {
  CATEGORY_LABELS,
  KIND_LABELS,
  fetchPublishedPosts,
  formatDate,
  type BlogPost,
} from "@/lib/cms";
import { supabase } from "@/integrations/supabase/client";

type PublicNewsItem = (typeof news)[number] & { body?: string };
type PublicExhibition = (typeof exhibitions)[number];
type ContentFilter = "all" | "news" | "insights";

type UnifiedStory = {
  id: string;
  source: "post" | "news";
  contentType: Exclude<ContentFilter, "all">;
  title: string;
  excerpt: string;
  body: string;
  image: string;
  category: string;
  label: string;
  date: string;
  slug?: string;
  readMinutes?: number;
  pinned: boolean;
};

function normalizeCategory(value: unknown): Category {
  const category = String(value ?? "automation");
  if (category === "robotic") return "robotics";
  return category === "casting" || category === "robotics" || category === "automation"
    ? category
    : "automation";
}

function mapNewsRows(rows: Record<string, unknown>[]): PublicNewsItem[] {
  return rows
    .filter((item) => item["published"] !== false)
    .map((item) => ({
      tag: String(item["tag"] ?? "News"),
      date: String(item["date_label"] ?? ""),
      title: String(item["title"] ?? "Untitled"),
      excerpt: String(item["excerpt"] ?? ""),
      body: String(item["body"] ?? ""),
      image: String(item["image_url"] || automationImages.palletizingLine),
      imageWebp: String(item["image_url"] || automationImages.palletizingLine),
      category: normalizeCategory(item["category"]),
    }));
}

async function loadNews(): Promise<PublicNewsItem[]> {
  if (DEMO_MODE) {
    const local = mapNewsRows(getDemoRows("news_items"));
    return local.length > 0 ? local : news;
  }
  const { data, error } = await supabase
    .from("news_items")
    .select("*")
    .eq("published", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  const items = mapNewsRows((data ?? []) as Record<string, unknown>[]);
  return items.length > 0 ? items : news;
}

function mapExhibitionRows(rows: Record<string, unknown>[]): PublicExhibition[] {
  return rows
    .filter((item) => item["published"] !== false)
    .map((item) => ({
      title: String(item["title"] ?? "Untitled event"),
      date: String(item["date_label"] ?? ""),
      location: String(item["location"] ?? ""),
      image: String(item["image_url"] || automationImages.facility),
    }));
}

async function loadExhibitions(): Promise<PublicExhibition[]> {
  if (DEMO_MODE) {
    const local = mapExhibitionRows(getDemoRows("exhibitions"));
    return local.length > 0 ? local : exhibitions;
  }
  const { data, error } = await supabase
    .from("exhibitions")
    .select("*")
    .eq("published", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  const items = mapExhibitionRows((data ?? []) as Record<string, unknown>[]);
  return items.length > 0 ? items : exhibitions;
}

function postToStory(post: BlogPost): UnifiedStory {
  return {
    id: `post-${post.id}`,
    source: "post",
    contentType: post.kind === "news" ? "news" : "insights",
    title: post.title,
    excerpt: post.excerpt,
    body: post.body,
    image: post.cover_url || automationImages.casting,
    category: post.category,
    label: KIND_LABELS[post.kind] ?? post.kind,
    date: formatDate(post.published_at),
    slug: post.slug,
    readMinutes: post.read_minutes,
    pinned: post.pinned,
  };
}

function newsToStory(item: PublicNewsItem, index: number): UnifiedStory {
  return {
    id: `news-${index}-${item.title}`,
    source: "news",
    contentType: "news",
    title: item.title,
    excerpt: item.excerpt,
    body: item.body || item.excerpt,
    image: item.image,
    category: item.category,
    label: item.tag,
    date: item.date,
    pinned: false,
  };
}

export const Route = createFileRoute("/news")({
  beforeLoad: () => {
    throw redirect({ to: "/blog", replace: true });
  },
  head: () => ({
    meta: [
      { title: "Blogs & News — Modtech Machine" },
      {
        name: "description",
        content:
          "Modtech engineering blogs, company updates, case studies and exhibitions in one place.",
      },
      { property: "og:title", content: "Modtech Blogs & News" },
      {
        property: "og:description",
        content: "Engineering knowledge, factory stories and updates from Modtech Machine.",
      },
    ],
  }),
  component: () => null,
});

export function BlogsPage() {
  useRevealOnScroll();
  const [query, setQuery] = useState("");
  const [contentType, setContentType] = useState<ContentFilter>("all");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<UnifiedStory | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<(typeof upcomingEvents)[number] | null>(null);
  const queryClient = useQueryClient();
  const { data: loadedNews, isLoading: newsLoading } = useQuery({
    queryKey: ["public-news"],
    queryFn: loadNews,
  });
  const { data: loadedPosts, isLoading: postsLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: fetchPublishedPosts,
  });
  const { data: loadedExhibitions } = useQuery({
    queryKey: ["public-exhibitions"],
    queryFn: loadExhibitions,
  });

  const newsItems = loadedNews ?? news;
  const posts = useMemo(() => loadedPosts ?? [], [loadedPosts]);
  const eventItems = loadedExhibitions ?? exhibitions;
  // The 2027 show announcement ships with the build, so it stays on the hub
  // whether or not the CMS already carries a matching row.
  const eventStory = useMemo<UnifiedStory>(
    () => ({
      ...newsToStory(upcomingEventsStory, 0),
      id: "news-upcoming-events-2027",
      pinned: true,
    }),
    [],
  );
  const stories = useMemo(
    () => [
      eventStory,
      ...posts.map(postToStory),
      ...newsItems.map((item, index) => newsToStory(item, index)),
    ],
    [eventStory, newsItems, posts],
  );
  const availableCategories = useMemo(
    () => Array.from(new Set(stories.map((story) => story.category))),
    [stories],
  );
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return stories.filter((story) => {
      if (contentType !== "all" && story.contentType !== contentType) return false;
      if (category !== "all" && story.category !== category) return false;
      if (!needle) return true;
      return [story.title, story.excerpt, story.body, story.label]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [category, contentType, query, stories]);

  const hasFilters = query.trim().length > 0 || contentType !== "all" || category !== "all";
  const featured = hasFilters ? undefined : (filtered.find((story) => story.pinned) ?? filtered[0]);
  const remaining = filtered.filter((story) => story.id !== featured?.id);
  const newsCount = stories.filter((story) => story.contentType === "news").length;
  const insightCount = stories.filter((story) => story.contentType === "insights").length;

  const clearFilters = () => {
    setQuery("");
    setContentType("all");
    setCategory("all");
  };

  useEffect(() => {
    const sync = () => {
      void queryClient.invalidateQueries({ queryKey: ["public-news"] });
      void queryClient.invalidateQueries({ queryKey: ["posts"] });
      void queryClient.invalidateQueries({ queryKey: ["public-exhibitions"] });
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [queryClient]);

  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (!target) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    // Without this the page keeps scrolling behind the story on a phone, so
    // closing the dialog drops the reader somewhere else entirely.
    const { body } = document;
    const previousOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      body.style.overflow = previousOverflow;
    };
  }, [selected]);

  return (
    <PageShell>
      <section className="on-dark relative isolate overflow-hidden bg-carbon px-5 py-10 sm:px-8 sm:py-16">
        <div className="pointer-events-none absolute inset-0 -z-20">
          <img
            src={automationImages.palletizingLine}
            alt=""
            aria-hidden
            className="h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-carbon via-carbon/95 to-carbon/60" />
          <div className="absolute inset-0 bg-gradient-to-t from-carbon via-transparent to-carbon/35" />
        </div>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-25" />
        <div className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand/15 blur-[130px]" />

        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 sm:mt-8 lg:grid-cols-[1fr_0.72fr] lg:items-end lg:gap-10">
            <div>
              <h1 className="reveal max-w-4xl font-display text-[clamp(2.25rem,6vw,6.5rem)] font-bold leading-[1.02] tracking-[-0.05em] sm:leading-[0.92]">
                Ideas in motion.{" "}
                <span className="block text-gradient-brand">Progress in practice.</span>
              </h1>
              <p
                className="reveal mt-3 max-w-2xl text-sm leading-relaxed text-foreground/70 sm:mt-6 sm:text-lg"
                style={{ animationDelay: "100ms" }}
              >
                Engineering knowledge, company updates, real-world case studies and exhibition
                highlights — now in one focused blog hub.
              </p>
            </div>
            <div className="reveal grid grid-cols-3 gap-3" style={{ animationDelay: "180ms" }}>
              <HeroStat value={newsCount} label="Updates" Icon={Newspaper} />
              <HeroStat value={insightCount} label="Insights" Icon={BookOpen} />
              <HeroStat
                value={upcomingEvents.length + eventItems.length}
                label="Events"
                Icon={CalendarDays}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="relative bg-background px-5 py-10 sm:px-8 sm:py-16">
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid-fade opacity-15" />
        <div className="relative mx-auto max-w-7xl">
          <header className="mb-5 flex flex-col gap-3 border-b border-border pb-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:pb-7">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-5xl">
                Explore the latest from Modtech.
              </h2>
            </div>
            <p className="hidden max-w-md text-sm leading-relaxed text-muted-foreground sm:block sm:text-right">
              Search across announcements, technical articles and field-proven case studies.
            </p>
          </header>

          <div className="rounded-2xl border border-border bg-card p-3 shadow-card sm:p-6">
            <div className="relative">
              <label htmlFor="blogs-search" className="sr-only">
                Search blogs and insights
              </label>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="blogs-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stories or topics"
                type="search"
                className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-11 text-base outline-none ring-brand/40 transition focus:border-brand focus:ring-2 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-1 top-1 grid h-10 w-10 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="mt-4 grid min-w-0 gap-4 border-t border-border pt-4 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-8">
              <FilterGroup label="Content type" layout="segmented">
                {(["all", "news", "insights"] as ContentFilter[]).map((value) => (
                  <FilterChip
                    key={value}
                    active={contentType === value}
                    onClick={() => setContentType(value)}
                    segmented
                  >
                    {value === "all" ? "All" : value === "news" ? "Updates" : "Insights"}
                  </FilterChip>
                ))}
              </FilterGroup>
              <FilterGroup label="Topics" layout="rail">
                <FilterChip active={category === "all"} onClick={() => setCategory("all")}>
                  All topics
                </FilterChip>
                {availableCategories.map((value) => (
                  <FilterChip
                    key={value}
                    active={category === value}
                    onClick={() => setCategory(value)}
                  >
                    {CATEGORY_LABELS[value] ??
                      categoryMeta[value as Category]?.label ??
                      value.replaceAll("_", " ")}
                  </FilterChip>
                ))}
              </FilterGroup>
            </div>

            {hasFilters && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-sm text-muted-foreground">
                  {filtered.length} matching {filtered.length === 1 ? "story" : "stories"}
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand transition hover:bg-brand/10 hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" /> Clear filters
                </button>
              </div>
            )}
          </div>

          {(newsLoading || postsLoading) && stories.length === 0 && <LoadingGrid />}

          {!newsLoading && !postsLoading && filtered.length === 0 && (
            <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 px-6 py-14 text-center">
              <Search className="mx-auto h-7 w-7 text-brand" />
              <h3 className="mt-4 font-display text-xl font-bold">No matching stories found.</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Try a different search or reset the filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-brand hover:underline"
              >
                Show all stories
              </button>
            </div>
          )}

          {featured && (
            <section className="mt-12" aria-label="Featured story">
              <StoryCard story={featured} featured onOpen={setSelected} />
            </section>
          )}

          {remaining.length > 0 && (
            <section className="mt-14" aria-labelledby="latest-stories-heading">
              <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h3 id="latest-stories-heading" className="font-display text-2xl font-bold">
                    Blogs & News
                  </h3>
                </div>
                <span className="text-xs text-muted-foreground">{remaining.length} stories</span>
              </div>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {remaining.map((story, index) => (
                  <StoryCard key={story.id} story={story} index={index} onOpen={setSelected} />
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      <section
        id="upcoming-events"
        aria-labelledby="upcoming-events-heading"
        className="relative scroll-mt-[calc(var(--header-h)_+_1.5rem)] overflow-hidden bg-carbon px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="pointer-events-none absolute inset-0 bg-grid bg-grid-fade opacity-35" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-80 w-80 rounded-full bg-brand/10 blur-[110px]" />
        <div className="relative mx-auto max-w-7xl">
          <div className="reveal-on-scroll flex flex-col gap-5 border-b border-foreground/15 pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="upcoming-events-heading"
                className="font-display text-3xl font-bold tracking-tight sm:text-5xl"
              >
                Meet our team <span className="text-gradient-brand">on the show floor.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-foreground/55 sm:text-right">
              See Modtech Machine and connect with our engineers at upcoming industry events.
            </p>
          </div>

          <div className="reveal-on-scroll mt-10 rounded-3xl border border-brand/30 bg-brand/[0.06] p-6 sm:p-9">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-brand">
              <CalendarDays className="h-3.5 w-3.5" /> Upcoming events
            </span>
            <p className="mt-4 max-w-2xl font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl">
              {upcomingEventsIntro}
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {upcomingEvents.map((event) => (
                <li
                  key={event.title}
                  className="overflow-hidden rounded-2xl border border-foreground/15 bg-carbon-2/60 transition duration-300 hover:border-brand/60"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedEvent(event)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelectedEvent(event);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-white">
                    {event.image ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        loading="lazy"
                        className="h-full w-full object-contain p-4"
                      />
                    ) : (
                      <span className="px-6 text-center font-display text-lg font-bold leading-snug text-carbon">
                        {event.title}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold leading-snug tracking-tight sm:text-xl">
                      {event.title}
                    </h3>
                    <p className="mt-3 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-brand">
                      <CalendarDays className="h-3.5 w-3.5" /> {event.date}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-foreground/55">
                      <MapPin className="h-3.5 w-3.5 text-brand" /> {event.location}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/contact"
              search={{ machine: undefined }}
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-foreground transition hover:brightness-110"
            >
              Book a meeting at the show <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <Dialog
            open={selectedEvent !== null}
            onOpenChange={(open) => {
              if (!open) setSelectedEvent(null);
            }}
          >
            <DialogContent className="max-w-lg">
              {selectedEvent && (
                <>
                  <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-white">
                    {selectedEvent.image ? (
                      <img
                        src={selectedEvent.image}
                        alt={selectedEvent.title}
                        className="h-full w-full object-contain p-4"
                      />
                    ) : (
                      <span className="px-6 text-center font-display text-lg font-bold leading-snug text-carbon">
                        {selectedEvent.title}
                      </span>
                    )}
                  </div>
                  <DialogHeader>
                    <DialogTitle className="font-display text-2xl">
                      {selectedEvent.title}
                    </DialogTitle>
                    <DialogDescription asChild>
                      <div className="space-y-2 pt-2 text-sm text-foreground/80">
                        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-brand">
                          <CalendarDays className="h-3.5 w-3.5" /> {selectedEvent.date}
                        </p>
                        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground/60">
                          <MapPin className="h-3.5 w-3.5 text-brand" /> {selectedEvent.location}
                        </p>
                      </div>
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Link
                      to="/contact"
                      search={{ machine: undefined }}
                      onClick={() => setSelectedEvent(null)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-foreground transition hover:brightness-110"
                    >
                      Book a meeting <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>

          <h3 className="reveal-on-scroll mt-12 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground/50">
            Exhibition calendar
          </h3>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {eventItems.map((event, index) => (
              <article
                key={`${event.title}-${event.date}`}
                className="reveal-on-scroll group overflow-hidden rounded-2xl border border-foreground/15 bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand/60"
                data-reveal-delay={index * 80}
              >
                <div className="on-dark relative aspect-[16/10] overflow-hidden bg-carbon-2">
                  <img
                    src={event.image}
                    alt={event.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-carbon/75 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/80 backdrop-blur">
                    Exhibition
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-display text-lg font-bold leading-snug tracking-tight transition group-hover:text-brand">
                    {event.title}
                  </h3>
                  <div className="mt-4 grid gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 text-brand" /> {event.date}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-brand" /> {event.location}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {selected && <StoryDialog story={selected} onClose={() => setSelected(null)} />}
    </PageShell>
  );
}

function HeroStat({
  value,
  label,
  Icon,
}: {
  value: number;
  label: string;
  Icon: typeof Newspaper;
}) {
  return (
    <div className="rounded-xl border border-foreground/15 bg-foreground/[0.04] p-3 backdrop-blur sm:rounded-2xl sm:p-5">
      <Icon className="h-4 w-4 text-brand" />
      <span className="mt-2 block font-display text-2xl font-bold sm:mt-5 sm:text-4xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.08em] text-foreground/60 sm:tracking-[0.2em]">
        {label}
      </span>
    </div>
  );
}

function FilterGroup({
  label,
  layout,
  children,
}: {
  label: string;
  layout: "segmented" | "rail";
  children: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
        {label}
      </legend>
      <div
        className={
          layout === "segmented"
            ? "grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 sm:flex sm:w-fit"
            : "-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0"
        }
      >
        {children}
      </div>
    </fieldset>
  );
}

function FilterChip({
  active,
  onClick,
  segmented = false,
  children,
}: {
  active: boolean;
  onClick: () => void;
  segmented?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`${segmented ? "min-w-0 rounded-lg px-1.5 sm:px-4" : "shrink-0 rounded-full px-3 sm:px-4"} inline-flex min-h-10 items-center justify-center whitespace-nowrap border text-xs font-semibold transition-colors sm:text-[10px] sm:uppercase sm:tracking-[0.12em] ${
        active
          ? "border-brand bg-brand text-brand-foreground"
          : segmented
            ? "border-transparent bg-transparent text-muted-foreground hover:bg-background hover:text-foreground"
            : "border-border bg-background text-muted-foreground hover:border-brand/60 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function StoryCard({
  story,
  index = 0,
  featured = false,
  onOpen,
}: {
  story: UnifiedStory;
  index?: number;
  featured?: boolean;
  onOpen: (story: UnifiedStory) => void;
}) {
  const cardClass = `group overflow-hidden rounded-2xl border border-border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand/60 hover:shadow-deep ${
    featured ? "grid lg:grid-cols-[1.15fr_0.85fr]" : "flex h-full flex-col"
  }`;
  const content = (
    <>
      <div
        className={`on-dark relative overflow-hidden ${story.image.startsWith("/events/") ? "bg-white" : "bg-carbon-2"} ${featured ? "min-h-72 lg:min-h-[28rem]" : "aspect-[16/10]"}`}
      >
        <img
          src={story.image}
          alt={story.title}
          loading={featured ? "eager" : "lazy"}
          className={`absolute inset-0 h-full w-full transition duration-700 group-hover:scale-105 ${story.image.startsWith("/events/") ? "object-contain p-6" : "object-cover"}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-carbon/80 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-brand px-3 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-brand-foreground shadow-glow">
            {story.label}
          </span>
          {featured && (
            <span className="rounded-full border border-white/20 bg-carbon/70 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white/75 backdrop-blur">
              Featured
            </span>
          )}
        </div>
      </div>
      <div className={`flex flex-1 flex-col ${featured ? "justify-center p-7 sm:p-10" : "p-5"}`}>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          <span>{CATEGORY_LABELS[story.category] ?? story.category}</span>
          <span className="h-1 w-1 rounded-full bg-brand" />
          <span>{story.date}</span>
        </div>
        <h3
          className={`mt-3 font-display font-bold leading-tight tracking-tight transition group-hover:text-brand ${
            featured ? "text-2xl sm:text-4xl" : "text-xl"
          }`}
        >
          {story.title}
        </h3>
        <p
          className={`mt-3 text-sm leading-relaxed text-muted-foreground ${featured ? "line-clamp-4" : "line-clamp-3"}`}
        >
          {story.excerpt}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-6 font-mono text-[10px] uppercase tracking-[0.16em]">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            {story.readMinutes ? (
              <>
                <Clock3 className="h-3.5 w-3.5" /> {story.readMinutes} min read
              </>
            ) : (
              <>
                <Newspaper className="h-3.5 w-3.5" /> Company update
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 text-brand">
            Read story <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </>
  );

  if (story.source === "post" && story.slug) {
    return (
      <Link
        to="/blog/$slug"
        params={{ slug: story.slug }}
        className={cardClass}
        style={{ animationDelay: `${index * 60}ms` }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(story)}
      className={`${cardClass} text-left`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {content}
    </button>
  );
}

function LoadingGrid() {
  return (
    <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading stories">
      {[0, 1, 2].map((index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-border bg-card/50">
          <div className="aspect-[16/10] animate-pulse bg-secondary/50" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-2/5 animate-pulse rounded bg-secondary" />
            <div className="h-6 w-4/5 animate-pulse rounded bg-secondary" />
            <div className="h-4 w-full animate-pulse rounded bg-secondary" />
          </div>
        </div>
      ))}
    </div>
  );
}

function StoryDialog({ story, onClose }: { story: UnifiedStory; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-dialog-title"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <article className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-background shadow-deep sm:max-h-[90dvh] sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-7 sm:py-4">
          <div className="min-w-0 font-mono text-[10px] uppercase tracking-[0.14em] text-brand sm:tracking-[0.18em]">
            {story.label} · {story.date}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close story"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border transition hover:border-brand hover:text-brand sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <img
          src={story.image}
          alt=""
          className={`aspect-[16/9] w-full sm:aspect-[16/7] ${story.image.startsWith("/events/") ? "bg-white object-contain p-6" : "object-cover"}`}
        />
        <div className="px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-9">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {CATEGORY_LABELS[story.category] ?? story.category}
          </div>
          <h2
            id="story-dialog-title"
            className="mt-3 font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl"
          >
            {story.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {story.excerpt}
          </p>
          <div className="mt-6 border-t border-border pt-6 sm:mt-8 sm:pt-8">
            <MarkdownContent value={story.body} />
          </div>
        </div>
      </article>
    </div>
  );
}
