import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check, Factory, Globe2, Wrench } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { PresenceMarquee } from "@/components/presence-marquee";
import { Button } from "@/components/ui/button";
import { useRevealOnScroll } from "@/hooks/use-reveal-on-scroll";
import { modeData, processSteps, type Mode } from "@/content/site-data";
import { presenceCountries } from "@/content/global-presence";
import { useSiteContent } from "@/lib/site-content";
import { automationImages } from "@/content/automation-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Modtech | Casting Machinery & Robotic Automation" },
      {
        name: "description",
        content:
          "Modtech engineers investment casting machinery and customised robotic automation systems for manufacturers worldwide.",
      },
      { property: "og:title", content: "Modtech | Casting Machinery & Robotic Automation" },
      {
        property: "og:description",
        content:
          "Investment casting machinery and customised robotic automation systems, engineered and built in India.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const advantages = [
  {
    Icon: Factory,
    title: "Indigenous development",
    text: "Machines, robot cells, controls and custom tooling developed by Modtech's engineering team in India.",
  },
  {
    Icon: Wrench,
    title: "Customised turnkey systems",
    text: "Complete solutions configured around the product, plant layout, throughput and safety requirements.",
  },
  {
    Icon: Globe2,
    title: "Worldwide support",
    text: "Ethernet-enabled remote support and service capability for installations across more than 45 countries.",
  },
];

function HomePage() {
  useRevealOnScroll();
  const content = useSiteContent("home");
  const processContent = useSiteContent("process");
  // The CMS still holds the retired division-led headline for some sites.
  // Ignore that saved value so the current hero line always wins; a new
  // title typed in the admin panel still comes through unchanged.
  const heroTitle = content.title.startsWith("Investment casting")
    ? "Precision in Every Cast."
    : content.title;
  const heroAccent = content.accent.startsWith("Robotic automation")
    ? "Intelligence in Every Move."
    : content.accent;

  return (
    <PageShell>
      <section className="home-hero on-dark relative isolate overflow-hidden bg-carbon lg:-mt-[4.5rem] lg:pt-[4.5rem]">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-20" />
        <div className="pointer-events-none absolute -left-40 top-24 -z-10 h-96 w-96 rounded-full bg-brand/[0.08] blur-3xl" />
        <div className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-96 w-96 rounded-full bg-copper/[0.08] blur-3xl" />

        <div className="mx-auto max-w-7xl px-5 pb-10 pt-10 sm:px-8 sm:pb-14 sm:pt-14 lg:pb-16 lg:pt-20">
          <header className="reveal mx-auto max-w-4xl text-center" style={{ animationDelay: "80ms" }}>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-brand sm:text-xs">
              {content.eyebrow}
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,5.75rem)] font-bold leading-[0.96] tracking-[-0.045em]">
              {heroTitle}
              <span className="mt-2 block text-gradient-brand">{heroAccent}</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-foreground/70 sm:mt-6 sm:text-base">
              {content.description}
            </p>
          </header>

          <div className="mt-9 grid gap-4 sm:mt-12 lg:grid-cols-2 lg:gap-6">
            <HomeDivisionCard division="casting" />
            <HomeDivisionCard division="robotics" />
          </div>
        </div>
      </section>

      <section className="bg-background px-5 py-12 sm:px-8 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <header className="reveal-on-scroll border-b border-border pb-5 sm:pb-9">
            <h2 className="max-w-3xl font-display text-[1.75rem] font-bold tracking-tight sm:text-5xl">
              Precision foundry machinery. Factory automation.
            </h2>
          </header>

          <div className="mt-7 space-y-12 sm:mt-12 sm:space-y-20 lg:space-y-24">
            <DivisionChapter
              title="Investment Casting Machinery"
              description="Equipment for wax preparation and injection, ceramic shell building and foundry processing, engineered for repeatable production and dependable uptime."
              image={automationImages.castingMachine}
              alt="Molten metal investment casting process with ceramic castings"
              division="casting"
              linkLabel="View casting machines"
              points={[
                "Wax injectors",
                "Wax conditioning systems",
                "Slurry preparation tanks",
                "Vertical sanders & shelling cells",
              ]}
            />
            <DivisionChapter
              title="Robotics & Automation"
              description="Custom robot cells for packaging, palletizing, pick-and-place and vision inspection, built around each product, process and factory layout."
              image={automationImages.roboticCellPhoto}
              alt="Modtech robotic case erecting cell with a six-axis arm on the factory floor"
              division="robotics"
              linkLabel="Explore automation"
              points={[
                "Robotic case erecting & packing",
                "Robotic palletizing",
                "Pick & place",
                "Vision systems",
              ]}
              reverse
            />
          </div>
        </div>
      </section>
      <section className="bg-background px-5 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto max-w-7xl">
          <div className="reveal-on-scroll grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-14">
            <div>
              <h2 className="max-w-lg font-display text-[1.75rem] font-bold leading-tight sm:text-4xl lg:text-5xl">
                Engineering that stays accountable.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                One engineering partner, from first layout through commissioning and after-sales
                support.
              </p>
            </div>
            <ol className="border-t border-border">
              {advantages.map(({ Icon, title, text }) => (
                <li
                  key={title}
                  className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2.5 border-b border-border py-3.5 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-4 sm:py-5"
                >
                  <div className="pt-0.5">
                    <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold sm:text-xl">{title}</h3>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="global-reach-heading"
        className="border-y border-border bg-carbon-2 py-7 sm:py-9"
      >
        <div className="reveal-on-scroll mx-auto grid max-w-7xl items-center gap-5 px-5 sm:px-8 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)] lg:gap-10 lg:px-8">
          <div className="min-w-0 lg:max-w-xs lg:border-r lg:border-border lg:pr-10">
            <h2
              id="global-reach-heading"
              className="font-display text-xl font-bold leading-tight sm:text-2xl"
            >
              Engineered in India.
              <span className="block text-gradient-brand">Deployed worldwide.</span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Modtech machines run in {presenceCountries.length} countries across Europe, Asia and
              the Americas.
            </p>
          </div>
          <PresenceMarquee className="min-w-0 lg:-mr-5" />
        </div>
      </section>

      <section
        id="process"
        className="relative isolate mx-4 mb-10 scroll-mt-[calc(var(--header-h)_+_1.5rem)] max-w-7xl overflow-hidden rounded-2xl border border-brand/20 bg-carbon px-5 py-7 shadow-deep sm:mx-8 sm:mb-12 sm:px-8 sm:py-10 lg:mx-auto lg:py-12"
      >
        <div className="pointer-events-none absolute inset-0 -z-20 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-brand/[0.08] to-transparent" />

        <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[minmax(17rem,0.7fr)_minmax(0,1.3fr)] lg:gap-0">
          <header className="reveal-on-scroll flex min-w-0 flex-col lg:border-r lg:border-foreground/20 lg:pr-12 xl:pr-16">
            <div className="max-w-xl">
              <h2 className="font-display text-[clamp(2rem,7.5vw,3.7rem)] font-bold leading-[0.98] tracking-[-0.035em]">
                {processContent.title}
                <span className="block text-gradient-brand">{processContent.accent}</span>
              </h2>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-foreground/65 sm:mt-4 sm:text-base">
              {processContent.description}
            </p>
            <Button
              asChild
              className="mt-4 h-11 w-full justify-between px-5 sm:mt-5 sm:w-fit sm:justify-center lg:mt-auto lg:translate-y-1"
            >
              <Link to="/contact" search={{ machine: undefined }}>
                Start a project <ArrowUpRight />
              </Link>
            </Button>
          </header>

          <ol
            className="relative border-t border-foreground/15 before:pointer-events-none before:absolute before:bottom-7 before:left-[0.4375rem] before:top-7 before:w-px before:bg-gradient-to-b before:from-brand/20 before:via-brand/80 before:to-brand/20 before:content-[''] lg:border-t-0 lg:pl-12 lg:before:left-[3.4375rem] xl:pl-16 xl:before:left-[4.4375rem]"
            aria-label="Engineering delivery process"
          >
            {processSteps.map((step, index) => (
              <li
                key={step.code}
                className="reveal-on-scroll group relative grid min-h-[4.25rem] grid-cols-[1.75rem_minmax(0,1fr)_2.25rem] items-center gap-3 border-b border-foreground/15 py-3 sm:min-h-[5.2rem] sm:grid-cols-[2.25rem_minmax(7.5rem,0.58fr)_minmax(0,1fr)_2.75rem] sm:gap-5 sm:py-4 lg:min-h-[5.35rem] lg:grid-cols-[2.25rem_minmax(7rem,0.55fr)_minmax(0,1fr)_2.75rem]"
                data-reveal-delay={index * 70}
              >
                <span className="relative z-10 grid h-4 w-4 place-items-center rounded-full border border-brand/70 bg-carbon shadow-[0_0_0_4px_var(--color-carbon),0_0_18px_color-mix(in_oklab,var(--brand)_45%,transparent)] sm:h-5 sm:w-5">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  <span className="sr-only">Step {step.code}</span>
                </span>
                <div className="min-w-0 sm:contents">
                  <h3 className="font-display text-base font-bold text-foreground sm:text-xl">
                    {step.name}
                  </h3>
                  <p className="mt-0.5 text-xs leading-snug text-foreground/60 sm:mt-0 sm:text-[15px] sm:leading-relaxed">
                    {step.desc}
                  </p>
                </div>
                <step.Icon
                  className="h-5 w-5 justify-self-end text-brand/75 transition duration-300 group-hover:scale-110 group-hover:text-brand sm:h-7 sm:w-7"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
              </li>
            ))}
          </ol>
        </div>
      </section>
    </PageShell>
  );
}

function HomeDivisionCard({ division }: { division: Mode }) {
  const data = modeData[division];
  const image = division === "casting" ? automationImages.casting : automationImages.roboticCellPhoto;
  const code = division === "casting" ? "DIV.01" : "DIV.02";

  return (
    <Link
      to="/machines"
      search={{ division }}
      className="reveal group relative min-h-[27rem] overflow-hidden rounded-3xl border border-foreground/15 bg-card shadow-deep transition duration-500 hover:-translate-y-1 hover:border-brand/55"
    >
      <img
        src={image}
        alt={data.label}
        loading="eager"
        className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.045]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-carbon via-carbon/65 to-carbon/10" />
      <div className="absolute inset-0 bg-gradient-to-br from-carbon/35 via-transparent to-brand/10" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:p-6">
        <span className="rounded-full border border-brand/40 bg-carbon/55 px-3 py-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-brand backdrop-blur-md">
          {code}
        </span>
        <span className="grid h-10 w-10 place-items-center rounded-full border border-foreground/25 bg-carbon/45 text-foreground backdrop-blur-md transition group-hover:border-brand group-hover:bg-brand group-hover:text-brand-foreground">
          <ArrowUpRight className="h-4 w-4 transition group-hover:rotate-12" />
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">
          {data.kicker}
        </p>
        <h2 className="mt-2 max-w-lg font-display text-3xl font-bold leading-[0.98] tracking-tight text-foreground sm:text-4xl lg:text-[2.7rem]">
          {data.label}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/75 sm:text-[15px]">
          {data.description}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {data.features.slice(0, 3).map((feature) => (
            <span
              key={feature.title}
              className="rounded-full border border-foreground/20 bg-carbon/45 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-foreground/80 backdrop-blur-md"
            >
              {feature.title}
            </span>
          ))}
        </div>
        <span className="mt-5 inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-brand transition group-hover:gap-3">
          Explore division <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}

function DivisionChapter({
  title,
  description,
  image,
  alt,
  division,
  linkLabel,
  points,
  reverse = false,
  imageMode = "cover",
}: {
  title: string;
  description: string;
  image: string;
  alt: string;
  division: Mode;
  linkLabel: string;
  points: string[];
  reverse?: boolean;
  imageMode?: "cover" | "product";
}) {
  const isProductImage = imageMode === "product";

  return (
    <article className="reveal-on-scroll grid gap-5 sm:gap-8 lg:grid-cols-12 lg:items-center">
      <div
        className={`home-image-reveal relative aspect-[16/10] min-h-0 overflow-hidden md:aspect-auto md:min-h-[32rem] lg:col-span-7 ${isProductImage ? "border border-border bg-[#edf2ee]" : ""} ${reverse ? "lg:order-2" : ""}`}
      >
        {isProductImage ? (
          <>
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(49,208,165,0.15),transparent_58%)]" />
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          </>
        ) : null}
        <img
          src={image}
          alt={alt}
          loading="lazy"
          className={`home-machine-image absolute inset-0 h-full w-full ${isProductImage ? "home-product-image object-contain p-4 drop-shadow-[0_22px_24px_rgba(13,46,36,0.2)] sm:p-8 md:p-12" : "object-cover"}`}
        />
      </div>
      <div className={`lg:col-span-5 ${reverse ? "lg:order-1 lg:pr-10" : "lg:pl-10"}`}>
        <h3 className="font-display text-2xl font-bold sm:text-4xl lg:text-5xl">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:mt-5 sm:text-base">
          {description}
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-2.5 max-[360px]:grid-cols-1 sm:mt-6 sm:gap-3 lg:grid-cols-1">
          {points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2 text-xs leading-snug sm:gap-3 sm:text-sm"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand sm:h-4 sm:w-4" />
              {point}
            </li>
          ))}
        </ul>
        <Button
          asChild
          variant="link"
          className="mt-5 h-auto p-0 font-mono text-[11px] uppercase tracking-wider sm:mt-7 sm:text-xs"
        >
          <Link to="/machines" search={{ division }}>
            {linkLabel} <ArrowRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
