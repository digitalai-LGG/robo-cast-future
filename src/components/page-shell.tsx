import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BadgeCheck,
  Bot,
  ChevronDown,
  Facebook,
  Factory,
  Headset,
  Instagram,
  Linkedin,
  MapPin,
  ShoppingCart,
  UserRound,
  Wrench,
  Youtube,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BrandLogo } from "@/components/brand-logo";
import { useSiteContent } from "@/lib/site-content";
import { companyContact } from "@/content/automation-data";
import { certification } from "@/content/certification";
import { fetchPublicAnnouncement, isAnnouncementActive } from "@/lib/announcement";

export function PageShell({ children }: { children: React.ReactNode }) {
  const { data } = useQuery({
    queryKey: ["public-announcement"],
    queryFn: fetchPublicAnnouncement,
    enabled: typeof window !== "undefined",
    refetchInterval: 60_000,
  });
  const announcement = data && isAnnouncementActive(data) ? data : null;

  return (
    <>
      <SiteHeader announcement={announcement} />
      <main className="relative min-h-screen overflow-hidden bg-background pt-[var(--header-h)] text-foreground">
        {children}
      </main>
      <SiteFooter />
      <FloatingActions />
    </>
  );
}

export function PageHero({
  title,
  subtitle,
  image,
}: {
  kicker?: string;
  title: React.ReactNode;
  subtitle?: string;
  image?: string;
}) {
  return (
    <section
      className={`relative isolate overflow-hidden bg-carbon px-5 py-10 sm:px-8 sm:py-20 ${image ? "on-dark" : ""}`}
    >
      {image && (
        <div className="pointer-events-none absolute inset-0 -z-10">
          <img
            src={image}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-carbon/88 via-carbon/82 to-carbon" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-grid bg-grid-fade opacity-30" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-brand/15 blur-[140px]" />
      <div className="relative mx-auto max-w-7xl text-center">
        <h1 className="reveal mx-auto max-w-4xl font-display text-[clamp(2rem,4.6vw,3.6rem)] font-bold tracking-[-0.03em]">
          {title}
        </h1>
        {subtitle && (
          <p
            className="reveal mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            style={{ animationDelay: "120ms" }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}

function FloatingActions() {
  const [footerVisible, setFooterVisible] = useState(false);
  const whatsappNumber = companyContact.phone.replace(/\D/g, "");
  const whatsappMessage = encodeURIComponent(
    "Hello Modtech, I would like to discuss a project requirement.",
  );

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;

    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`floating-actions fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col gap-3 transition-opacity duration-300 sm:bottom-7 sm:right-7 ${footerVisible ? "pointer-events-none invisible opacity-0" : ""}`}
      aria-hidden={footerVisible}
    >
      <a
        href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Modtech on WhatsApp"
        title="Chat with Modtech on WhatsApp"
        className="group relative grid h-12 w-12 place-items-center rounded-full bg-[#25d366] text-white shadow-[0_12px_35px_rgba(37,211,102,0.42)] ring-2 ring-white/40 transition duration-200 hover:-translate-y-1 hover:scale-105 hover:bg-[#20bd5a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25d366]/35 sm:h-16 sm:w-16"
      >
        <WhatsAppIcon className="h-6 w-6 sm:h-8 sm:w-8" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-border bg-carbon px-3 py-2 font-display text-xs font-semibold text-foreground opacity-0 shadow-deep transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:block"
        >
          Chat on WhatsApp
        </span>
      </a>
    </div>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20.5 11.6a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.5-4.6A8.5 8.5 0 1 1 20.5 11.6Z" />
      <path d="M8.2 7.8c.3-.4.7-.4 1-.1l1.1 1.5c.2.3.2.6 0 .9l-.6.8c.8 1.7 1.8 2.7 3.5 3.5l.8-.6c.3-.2.6-.2.9 0l1.5 1.1c.3.2.3.7-.1 1-1 .9-2.2 1.1-3.6.5-2.5-1-4.9-3.4-5.9-5.9-.6-1.4-.4-2.7.5-3.6Z" />
    </svg>
  );
}

function SiteFooter() {
  const content = useSiteContent("global");
  const careersContent = useSiteContent("careers");
  const enquiryContacts = [
    {
      label: "Investment Casting Machine and Robotics Shelling Line",
      email: content.primary_email,
      Icon: Factory,
    },
    {
      label: "Robotics & Automation",
      email: content.automation_email,
      Icon: Bot,
    },
    {
      label: "Customer Support",
      email: content.support_email || companyContact.supportEmail,
      Icon: Headset,
    },
    {
      label: "Spare Enquiries",
      email: content.spares_email || "spares@modtechworld.com",
      Icon: Wrench,
    },
    {
      label: "Purchase Enquiries",
      email: content.purchase_email || "purchase@modtechworld.com",
      Icon: ShoppingCart,
    },
    {
      label: "Human Resources",
      email: careersContent.hr_email || "hr@modtechworld.com",
      Icon: UserRound,
    },
  ];
  const links: Array<{
    to: "/" | "/about" | "/divisions" | "/blog" | "/careers" | "/contact";
    label: string;
  }> = [
    { to: "/about", label: "About Us" },
    { to: "/divisions", label: "Divisions" },
    { to: "/blog", label: "Blogs & News" },
    { to: "/careers", label: "Careers" },
    { to: "/contact", label: "Contact Us" },
  ];
  const socials = [
    {
      href: "https://www.youtube.com/@modtechmachines",
      Icon: Youtube,
      label: "Modtech Machines on YouTube",
      hoverClass: "hover:border-[#ff0000]/70 hover:text-[#ff0000]",
    },
    {
      href: "https://www.instagram.com/modtechmachines/",
      Icon: Instagram,
      label: "Modtech Machines on Instagram",
      hoverClass: "hover:border-[#e4405f]/70 hover:text-[#e4405f]",
    },
    {
      href: "https://www.facebook.com/modtechmachine",
      Icon: Facebook,
      label: "Modtech Machines on Facebook",
      hoverClass: "hover:border-[#1877f2]/70 hover:text-[#1877f2]",
    },
    {
      href: "https://www.linkedin.com/company/modtech-machines-pvt-ltd",
      Icon: Linkedin,
      label: "Modtech Machines on LinkedIn",
      hoverClass: "hover:border-[#0a66c2]/70 hover:text-[#0a66c2]",
    },
  ];
  return (
    <footer className="on-dark relative border-t border-border bg-carbon-2 px-5 py-6 sm:px-8 sm:py-9">
      <div className="mx-auto grid max-w-7xl gap-6 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-7 lg:grid-cols-[1.1fr_0.7fr_1.5fr] lg:gap-12">
        <section className="min-w-0" aria-label="Modtech Machine">
          <Link to="/" className="inline-flex flex-col gap-2" aria-label="Modtech Machine — home">
            <BrandLogo className="h-14 text-foreground" />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-brand">
              Investment Casting · Robotics &amp; Automation
            </span>
          </Link>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground sm:mt-3 sm:text-[13px]">
            {content.company_tagline}
          </p>
          <div className="mt-5" aria-label="Modtech memberships and affiliations">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
              Modtech member of
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <div className="flex h-14 w-16 items-center justify-center overflow-hidden rounded-lg bg-white p-1.5 shadow-sm">
                <img
                  src="/partners/member-f1.png"
                  alt="Investment Casting Institute"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex h-14 w-16 items-center justify-center overflow-hidden rounded-lg bg-white p-1.5 shadow-sm">
                <img
                  src="/partners/member-f2.png"
                  alt="EICF"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex h-14 w-32 items-center justify-center overflow-hidden rounded-lg bg-white px-2 py-1 shadow-sm">
                <img
                  src="/partners/institute-indian-foundrymen.jpeg"
                  alt="The Institute of Indian Foundrymen"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </div>
          <div className="mt-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
              Certified company
            </p>
            <a
              href={certification.document}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open the Modtech ${certification.standard} certificate PDF`}
              title={`View the ${certification.standard} certificate`}
              className="group mt-3 inline-flex max-w-full items-center gap-3 rounded-xl border border-border/70 bg-card/35 p-2 pr-4 transition-colors hover:border-brand/50 hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1.5 shadow-sm">
                <img
                  src={certification.issuerLogo}
                  alt={`${certification.issuer} logo`}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-display text-sm font-bold text-foreground">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-brand" />
                  {certification.standard} Certified
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                  {certification.system} · Certified by {certification.issuer}
                </span>
                <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  Cert. {certification.certificateNumber} · Valid to {certification.validThrough}
                </span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand" />
            </a>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                title={s.label}
                className={`grid h-10 w-10 place-items-center rounded-full border border-border bg-card/60 text-muted-foreground transition duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-8 sm:w-8 ${s.hoverClass}`}
              >
                <s.Icon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </a>
            ))}
          </div>
        </section>

        <nav className="min-w-0" aria-label="Footer navigation">
          <div className="flex flex-wrap gap-x-5 gap-y-2 font-display text-xs text-muted-foreground sm:flex-col sm:gap-2 sm:text-sm">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="inline-flex min-h-9 w-fit items-center transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-0"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </nav>

        <section className="min-w-0 sm:col-span-2 lg:col-span-1" aria-labelledby="footer-enquiries">
          <div className="border-b border-border pb-2">
            <h2
              id="footer-enquiries"
              className="font-display text-sm font-semibold text-foreground"
            >
              Project enquiries
            </h2>
          </div>

          <ul className="mt-2 grid gap-2 min-[480px]:grid-cols-2">
            {enquiryContacts.map((contact) => (
              <li key={contact.label}>
                <a
                  href={`mailto:${contact.email}?subject=${encodeURIComponent(`${contact.label} enquiry`)}`}
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-border/70 bg-card/35 p-3 transition-colors hover:border-brand/50 hover:bg-card/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  aria-label={`Email Modtech for ${contact.label}`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-brand/25 bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-brand-foreground">
                    <contact.Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-xs font-semibold leading-snug text-foreground">
                      {contact.label}
                    </span>
                    <span className="mt-1 block max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[9px] leading-snug tracking-[-0.02em] text-brand sm:text-[11px] sm:tracking-normal">
                      {contact.email}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand" />
                </a>
              </li>
            ))}
          </ul>

          <details className="group mt-3">
            <summary className="flex w-fit cursor-pointer list-none items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
              <MapPin className="h-4 w-4 shrink-0 text-brand" />
              <span>Office address</span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </summary>
            <address className="mt-2 pl-6 text-[11px] not-italic leading-relaxed text-muted-foreground">
              {content.address}
            </address>
          </details>
        </section>
      </div>

      <div className="mx-auto mt-5 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-border/60 pt-4 text-center sm:flex-row sm:text-left">
        <p className="max-w-full break-words font-mono text-[9px] leading-relaxed text-muted-foreground sm:text-[10px]">
          © {new Date().getFullYear()} Modtech Machines · All rights reserved
        </p>
        <p className="max-w-full break-words font-mono text-[9px] leading-relaxed text-muted-foreground sm:text-right sm:text-[10px]">
          {content.footer_line}
        </p>
      </div>
    </footer>
  );
}
