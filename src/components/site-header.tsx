import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Bot, ChevronDown, Factory, Megaphone, Menu, X } from "lucide-react";
import { Link, useLocation } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { safeAnnouncementUrl, type Announcement } from "@/lib/announcement";
import { AnnouncementMessage } from "@/components/announcement-message";
import type { Mode } from "@/content/site-data";

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About Us" },
  { to: "/divisions", label: "Divisions" },
  { to: "/blog", label: "Blogs & News" },
  { to: "/careers", label: "Careers" },
  { to: "/contact", label: "Contact" },
] as const;

type DivisionMenuItem = {
  label: string;
  href: string;
  children?: Array<{ label: string; href: string }>;
};

const DIVISION_MENU: Array<{
  mode: Mode;
  code: string;
  label: string;
  eyebrow: string;
  description: string;
  items: DivisionMenuItem[];
}> = [
  {
    mode: "casting",
    code: "DIV.01",
    label: "Investment Casting",
    eyebrow: "Precision foundry machinery",
    description: "Wax, ceramic shell and post-cast systems for a complete foundry line.",
    items: [
      {
        label: "Wax injectors & soluble wax",
        href: "/machines?division=casting#wax-injection-machines",
        children: [
          { label: "4-Pillar Wax Injector", href: "/machines/4-pillar-wax-injector" },
          { label: "C-Frame Wax Injector", href: "/machines/c-frame-wax-injector" },
          { label: "4-Pillar Soluble Wax Injector", href: "/machines/4-pillar-soluble-wax-injector" },
          { label: "C-Frame Soluble Wax Injector", href: "/machines/c-frame-soluble-wax-injector" },
          { label: "Automode Wax Injector", href: "/machines/automode-wax-injector" },
          { label: "Manual Wax Injection Machine", href: "/machines/manual-wax-injection-machine" },
          { label: "4-Pillar IGT Wax Injector", href: "/machines/igt-4-pillar-wax-injector" },
          { label: "C-Frame IGT Wax Injector", href: "/machines/igt-c-frame-wax-injector" },
        ],
      },
      {
        label: "Wax preparation & conditioning",
        href: "/machines?division=casting#wax-processing-conditioning",
        children: [
          { label: "Wax Extruder", href: "/machines/wax-extruder-standard" },
          { label: "Heavy-Duty Wax Extruder", href: "/machines/wax-extruder-heavy-duty" },
          { label: "Wax Melting Tank", href: "/machines/wax-melting-tank" },
          { label: "Wax Conditioning Tank", href: "/machines/wax-conditioning-tank" },
        ],
      },
      {
        label: "Ceramic injectors",
        href: "/machines?division=casting#ceramic-injectors",
        children: [
          { label: "4-Pillar Ceramic Injector", href: "/machines/4-pillar-ceramic-injector" },
          { label: "C-Frame Ceramic Core Injector", href: "/machines/c-frame-ceramic-injector" },
        ],
      },
      {
        label: "Wax Automation Shell",
        href: "/machines?division=casting#wax-room-automation",
        children: [
          { label: "KAWAS — Robotic Wax Assembly Cell", href: "/machines/kawas" },
          { label: "Wax Auto Cell", href: "/machines/wax-injection-cell" },
        ],
      },
      {
        label: "Robotic shelling line",
        href: "/machines?division=casting#shelling-solutions",
        children: [
          { label: "Vertical Sander", href: "/machines/vertical-sander" },
          { label: "Fluidized Bed System", href: "/machines/fluidized-bed" },
          { label: "Slurry Preparation Tank", href: "/machines/slurry-preparation-tank" },
          { label: "Automated Shelling Solution", href: "/machines/automated-shelling-solution" },
          { label: "High Shear Mixer", href: "/machines/high-shear-mixer" },
          { label: "Wash, Rinse & Pre-Wet Tanks", href: "/machines/wash-rinse-prewet-tanks" },
          { label: "KAWAS 2 — Wax Pattern Welding Cell", href: "/machines/kawas-2" },
          { label: "Rotary Rainfall Sander", href: "/machines/rotary-rainfall-sander" },
          { label: "Stucco Elevator", href: "/machines/stucco-elevator" },
          { label: "Shell Drying Conveyor", href: "/machines/shell-drying-conveyor" },
          { label: "Enclosed Drying Cabinet", href: "/machines/enclosed-drying-cabinet" },
          { label: "Environmental Control System", href: "/machines/environmental-control-system" },
          {
            label: "M∫ppëk Shell Management System",
            href: "/machines/mappek-shell-management-system",
          },
          { label: "Dust Extraction System", href: "/machines/dust-extraction-system" },
          { label: "Power Mixers & Controls", href: "/machines/power-mixers-and-controls" },
          { label: "IC-Series Shell Robots", href: "/machines/ic-series-robots" },
          { label: "Robot Gripper", href: "/machines/robot-gripper" },
          { label: "Shell Hangers", href: "/machines/shell-hangers" },
        ],
      },
      {
        label: "Fettling & post-cast",
        href: "/machines?division=casting#fettling-equipment",
        children: [
          { label: "Cut-off Machine", href: "/machines/cut-off" },
          { label: "Shell Knock-off Machine", href: "/machines/shell-knock-off" },
        ],
      },
    ],
  },
  {
    mode: "robotics",
    code: "DIV.02",
    label: "Robotics & Automation",
    eyebrow: "Turnkey production cells",
    description: "Connected robot cells, vision and controls engineered around your process.",
    items: [
      {
        label: "End-of-line packaging",
        href: "/machines?division=robotics#end-of-line-packaging",
        children: [
          { label: "Robotic Case Erector", href: "/machines/robotic-case-erector" },
          { label: "Robotic Case Packer", href: "/machines/robotic-case-packer" },
        ],
      },
      {
        label: "Palletizing & case handling",
        href: "/machines?division=robotics#end-of-line-packaging",
        children: [{ label: "Robotic Palletizing", href: "/machines/robotic-palletizing" }],
      },
      {
        label: "Pick & place systems",
        href: "/machines?division=robotics#flexible-industrial-automation",
        children: [{ label: "Robotic Pick & Place", href: "/machines/robotic-pick-and-place" }],
      },
      {
        label: "Vision-guided automation",
        href: "/machines?division=robotics#flexible-industrial-automation",
        children: [{ label: "Vision System", href: "/machines/robotic-vision-system" }],
      },
      {
        label: "PLC, HMI & safety integration",
        href: "/machines?division=robotics#flexible-industrial-automation",
      },
    ],
  },
];

export function SiteHeader({ announcement }: { announcement: Announcement | null }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const isNavItemActive = (to: (typeof NAV_ITEMS)[number]["to"]) => {
    if (to === "/") return location.pathname === "/";
    if (to === "/divisions") {
      return (
        location.pathname.startsWith("/divisions") || location.pathname.startsWith("/machines")
      );
    }
    return location.pathname.startsWith(to);
  };

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("nav-open", open);
    return () => document.documentElement.classList.remove("nav-open");
  }, [open]);

  // --header-h drives the page's top padding, every sticky sub-nav and the
  // anchor scroll offset, so it has to grow when the announcement bar is live.
  useEffect(() => {
    const root = document.documentElement;
    if (announcement) root.dataset.announcement = "true";
    else delete root.dataset.announcement;
    return () => {
      delete root.dataset.announcement;
    };
  }, [announcement]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const desktopBreakpoint = window.matchMedia("(min-width: 80rem)");
    const closeOnDesktop = () => {
      if (desktopBreakpoint.matches) setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    desktopBreakpoint.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      desktopBreakpoint.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return (
    <header className="nav-shell fixed inset-x-0 top-0 z-40 border-b border-border">
      {announcement && <AnnouncementBar announcement={announcement} />}
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 sm:h-[4.5rem] sm:px-8 xl:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Link
          to="/"
          className="inline-flex min-w-0 items-center justify-self-start"
          aria-label="Modtech Machine — home"
        >
          <BrandLogo className="h-14 text-foreground sm:h-[4rem]" />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 items-center justify-center gap-0.5 font-display text-[13px] font-medium xl:flex"
        >
          {NAV_ITEMS.map((item) => (
            item.to === "/divisions" ? (
              <DesktopDivisionMenu
                key={item.to}
                active={isNavItemActive(item.to)}
                onNavigate={() => setOpen(false)}
              />
            ) : (
              <Link
                key={item.to}
                to={item.to}
                data-active={isNavItemActive(item.to)}
                className={`nav-link whitespace-nowrap rounded-md px-2.5 py-2 ${
                  isNavItemActive(item.to) ? "text-brand" : "text-foreground/80 hover:text-brand"
                }`}
              >
                {item.label}
              </Link>
            )
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 justify-self-end">
          <ThemeToggle />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-controls="mobile-site-menu"
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
            className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card/60 text-foreground transition hover:border-brand/50 hover:text-brand xl:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-site-menu"
          className={`overflow-y-auto overscroll-contain border-t border-border bg-card xl:hidden ${announcement ? "max-h-[calc(100dvh-6.125rem)] sm:max-h-[calc(100dvh-6.625rem)]" : "max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-4.5rem)]"}`}
        >
          <nav
            aria-label="Mobile navigation"
            className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8"
          >
            {NAV_ITEMS.map((item) =>
              item.to === "/divisions" ? (
                <MobileDivisionMenu
                  key={item.to}
                  active={isNavItemActive(item.to)}
                  onNavigate={() => setOpen(false)}
                />
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  data-active={isNavItemActive(item.to)}
                  className={`flex min-h-11 items-center rounded-lg px-4 py-2.5 font-display text-[15px] transition ${
                    isNavItemActive(item.to)
                      ? "bg-brand/12 font-semibold text-brand"
                      : "font-medium text-foreground/85 hover:bg-secondary/40 hover:text-brand"
                  }`}
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function DesktopDivisionMenu({
  active,
  onNavigate,
}: {
  active: boolean;
  onNavigate: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const closeMenu = () => {
    setIsOpen(false);
    setExpandedItem(null);
    onNavigate();
  };

  return (
    <div ref={menuRef} className="group relative">
      <button
        type="button"
        data-active={active}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`nav-link inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 ${
          active ? "text-brand" : "text-foreground/80 hover:text-brand"
        }`}
      >
        Divisions
        <ChevronDown
          className={`h-3.5 w-3.5 transition duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`fixed inset-x-4 top-[var(--header-h)] z-50 max-h-[calc(100dvh-var(--header-h)-1rem)] overflow-y-auto overscroll-contain pt-3 transition duration-200 ${
          isOpen
            ? "pointer-events-auto visible opacity-100"
            : "pointer-events-none invisible opacity-0"
        }`}
      >
        <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-2xl border border-brand/20 bg-card/95 shadow-deep backdrop-blur-xl">
          <div className="grid lg:grid-cols-[15rem_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="border-b border-border bg-carbon/60 p-5 lg:border-b-0 lg:border-r lg:p-6">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-brand">
                Explore Modtech
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-foreground">
                Two divisions.
                <span className="block text-gradient-brand">One engineering team.</span>
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Choose a process family to open its machines, systems and capabilities.
              </p>
              <Link
                to="/divisions"
                onClick={closeMenu}
                className="mt-5 inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand transition hover:gap-3"
              >
                View all divisions <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          {DIVISION_MENU.map((division) => {
            const Icon = division.mode === "casting" ? Factory : Bot;
            return (
              <div
                key={division.mode}
                className="border-b border-border p-5 last:border-b-0 lg:border-b-0 lg:p-6"
              >
                <button
                  type="button"
                  aria-expanded={expandedItem === `${division.mode}:${division.items[0]?.label}`}
                  onClick={() => {
                    const firstItem = division.items[0];
                    if (firstItem) {
                      const firstItemKey = `${division.mode}:${firstItem.label}`;
                      setExpandedItem((current) =>
                        current === firstItemKey ? null : firstItemKey,
                      );
                    }
                  }}
                  className="group/division flex w-full cursor-pointer select-none items-start gap-3 rounded-xl p-1 text-left transition hover:bg-secondary/45"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-brand/25 bg-brand/10 text-brand">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-brand">
                      {division.code}
                    </span>
                    <span className="mt-1 block font-display text-lg font-bold text-foreground">
                      {division.label}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {division.description}
                    </span>
                  </span>
                  <ChevronDown
                    className={`mt-1 h-4 w-4 shrink-0 text-brand transition group-hover/division:translate-y-0.5 ${
                      expandedItem === `${division.mode}:${division.items[0]?.label}` ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <ul className="relative mt-4 space-y-1 border-l border-brand/30 pl-4 pt-1 before:absolute before:-left-px before:top-0 before:h-full before:w-px before:bg-gradient-to-b before:from-brand before:via-brand/30 before:to-transparent">
                  {division.items.map((item) => {
                    const hasChildren = Boolean(item.children?.length);
                    const itemKey = `${division.mode}:${item.label}`;
                    return (
                      <li key={item.label}>
                        {hasChildren ? (
                          <details className="group rounded-lg">
                            <summary className="relative flex w-full cursor-pointer select-none list-none items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs text-muted-foreground transition marker:hidden before:absolute before:-left-[1.05rem] before:top-1/2 before:h-px before:w-3 before:bg-brand/35 hover:bg-brand/10 hover:text-brand [&::-webkit-details-marker]:hidden">
                              {item.label}
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 transition group-open:rotate-180" />
                            </summary>
                            <div
                              id={`${itemKey.replace(/[^a-z0-9]+/gi, "-")}-options`}
                              className="ml-3 mt-1 space-y-0.5 border-l border-brand/20 pl-3"
                            >
                              {item.children?.map((child) => (
                                <Link
                                  key={child.label}
                                  to={child.href}
                                  onClick={closeMenu}
                                  className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition hover:bg-brand/10 hover:text-brand"
                                >
                                  {child.label}
                                  <ArrowRight className="h-3 w-3 shrink-0 opacity-60" />
                                </Link>
                              ))}
                            </div>
                          </details>
                        ) : (
                          <Link
                            to={item.href}
                            onClick={closeMenu}
                            className="relative flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs text-muted-foreground transition before:absolute before:-left-[1.05rem] before:top-1/2 before:h-px before:w-3 before:bg-brand/35 hover:bg-brand/10 hover:text-brand"
                          >
                            {item.label}
                            <ArrowRight className="h-3 w-3 shrink-0 opacity-50" />
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileDivisionMenu({
  active,
  onNavigate,
}: {
  active: boolean;
  onNavigate: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  return (
    <div className="rounded-xl border border-border/70 bg-background/35">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-division-options"
        onClick={() => setIsOpen((current) => !current)}
        className={`flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl px-4 py-2.5 font-display text-[15px] transition marker:hidden ${
          active ? "font-semibold text-brand" : "font-medium text-foreground/85"
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          Divisions
        </span>
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && <div id="mobile-division-options" className="border-t border-border px-3 pb-3 pt-2">
        <Link
          to="/divisions"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-brand hover:bg-brand/10"
        >
          View all divisions <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        {DIVISION_MENU.map((division) => {
          const Icon = division.mode === "casting" ? Factory : Bot;
          return (
            <div key={division.mode} className="mt-2 rounded-xl border border-border/70 bg-card/60 p-3">
              <Link
                to="/machines"
                search={{ division: division.mode }}
                onClick={onNavigate}
                className="flex items-center gap-3 text-sm font-bold text-foreground"
              >
                <Icon className="h-4 w-4 text-brand" />
                {division.label}
                <ArrowRight className="ml-auto h-3.5 w-3.5 text-brand" />
              </Link>
              <div className="mt-2 grid gap-1 border-t border-border/70 pt-2">
                {division.items.map((item) => {
                  const hasChildren = Boolean(item.children?.length);
                  const itemKey = `${division.mode}:${item.label}`;
                  const isExpanded = expandedItem === itemKey;
                  return hasChildren ? (
                    <div key={item.label}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedItem((current) => (current === itemKey ? null : itemKey))
                        }
                        className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs transition ${
                          isExpanded
                            ? "bg-brand/12 font-semibold text-brand"
                            : "text-muted-foreground hover:bg-brand/10 hover:text-brand"
                        }`}
                      >
                        {item.label}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </button>
                      {isExpanded && (
                        <div className="ml-3 grid gap-1 border-l border-brand/25 pl-3">
                          {item.children?.map((child) => (
                            <Link
                              key={child.label}
                              to={child.href}
                              onClick={onNavigate}
                              className="flex items-center justify-between rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition hover:bg-brand/10 hover:text-brand"
                            >
                              {child.label}
                              <ArrowRight className="h-3 w-3 shrink-0 opacity-60" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      key={item.label}
                      to={item.href}
                      onClick={onNavigate}
                      className="flex items-center justify-between rounded-lg px-2 py-2 text-xs text-muted-foreground transition hover:bg-brand/10 hover:text-brand"
                    >
                      {item.label}
                      <ArrowRight className="h-3 w-3 shrink-0 opacity-50" />
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>}
    </div>
  );
}

function AnnouncementBar({ announcement }: { announcement: Announcement }) {
  const url = safeAnnouncementUrl(announcement.redirect_url);
  const message = announcement.message.trim();
  const segments = Array.from({ length: 4 }, (_, index) => (
    <span key={index} className="announcement-segment" aria-hidden="true">
      <span className="announcement-signal" />
      <AnnouncementMessage message={message} />
    </span>
  ));

  return (
    <div className="announcement-bar">
      {url ? (
        <a className="announcement-label" href={url} aria-label="View upcoming events">
          <Megaphone className="h-3.5 w-3.5" />
          <span>Upcoming Events</span>
        </a>
      ) : (
        <span className="announcement-label" aria-hidden="true">
          <Megaphone className="h-3.5 w-3.5" />
          <span>Upcoming Events</span>
        </span>
      )}
      <div className="announcement-viewport">
        {url ? (
          <a className="announcement-track" href={url} aria-label={message}>
            {segments}
          </a>
        ) : (
          <div className="announcement-track" role="status" aria-label={message}>
            {segments}
          </div>
        )}
      </div>
    </div>
  );
}
