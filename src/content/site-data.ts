import { MessagesSquare, PencilRuler, Hammer, Bot, Headphones } from "lucide-react";
import { automationImages } from "@/content/automation-data";
import {
  officialMachineSpecifications,
  publishedMachineSpecification,
  type MachineSpecificationTable,
} from "@/content/official-machine-specifications";

const castingImg = automationImages.casting;
const castingProcessImage = "/casting-process.png";
const castingProductImage = (filename: string) => `/productsimg/casting/${filename}`;
const castingGalleryImage = (machine: string, filename: string) =>
  `/productsimg/casting/gallery/${machine}/${filename}?v=2`;

const castingProductImages = {
  fourPillarWax: castingProductImage("4-pillar-wax-injector.png"),
  fourPillarSolubleWax: castingProductImage("4-pillar-soluble-wax-injector.png"),
  cFrameWax: castingProductImage("c-frame-wax-injector.jpg"),
  automodeWax: castingProductImage("automode-wax-injector.png"),
  igtWax: castingProductImage("igt-wax-injector.png"),
  igtCFrameWax: castingProductImage("igt-c-frame-wax-injector.png"),
  waxMeltingTank: castingProductImage("wax-melting-tank.png"),
  waxConditioningTank: castingProductImage("wax-conditioning-tank.png"),
  waxInjectionCell: castingProductImage("wax-injection-cell.png"),
  kawas: castingProductImage("kawas.png"),
  highShearMixer: castingProductImage("high-shear-mixer.png"),
  rainSander: castingProductImage("rain-sanders.png"),
  fluidizedBed: castingProductImage("fluidized-bed.png"),
  washRinseTanks: castingProductImage("wash-rinse-prewet-tanks.png"),
  slurryTank: castingProductImage("slurry-tank.png"),
  shellingSolution: castingProductImage("automated-shelling-solution.png"),
  fourPillarCeramic: castingProductImage("4-pillar-ceramic-injector.png"),
  cFrameCeramic: castingProductImage("c-frame-ceramic-injector.png"),
  cutOff: castingProductImage("cut-off.png"),
  shellKnockOff: castingProductImage("shell-knock-off.png"),
};

export type Mode = "casting" | "robotics";
export type Category = "casting" | "robotics" | "automation";

export const categoryMeta: Record<Category, { label: string; accent: string }> = {
  casting: { label: "Investment Casting", accent: "from-copper to-brand" },
  robotics: { label: "Robotics", accent: "from-brand to-cyan" },
  automation: { label: "Automation", accent: "from-cyan to-brand" },
};

// Stats sourced from the official Modtech company deck.
export const stats = [
  { value: "1990", label: "Founded" },
  { value: "45+", label: "Countries Served" },
  { value: "1000+", label: "Projects Delivered" },
  { value: "250+", label: "Talent Pool" },
];

export const partnerCapabilities = [
  "Robot integration",
  "PLC & HMI controls",
  "Vision systems",
  "Custom end-of-arm tooling",
  "Safety integration",
];

// Industries Modtech serves — used by the marquee strip under the hero.
export const industries = [
  "Automotive",
  "Aerospace",
  "Defence",
  "Energy & Power",
  "Oil & Gas",
  "Heavy Engineering",
  "Pumps & Valves",
  "Medical",
  "Railways",
  "Industrial Tooling",
  "Marine",
  "Agricultural Equipment",
];

export const modeData: Record<
  Mode,
  {
    label: string;
    kicker: string;
    title: string;
    description: string;
    image: string;
    features: { title: string; desc: string }[];
    primaryCta: string;
    secondaryCta: string;
  }
> = {
  casting: {
    label: "Investment Casting",
    kicker: "Precision foundry machinery",
    title: "End-to-end casting line equipment, built for uptime.",
    description:
      "From wax injectors and conditioning tanks to slurry preparation tanks, vertical sanders and ceramic injectors — industrial reliability across every step of the line.",
    image: castingImg,
    features: [
      {
        title: "Wax injectors",
        desc: "Hydraulic and servo-controlled platforms from 12T to 300T.",
      },
      {
        title: "Slurry preparation",
        desc: "Purpose-built mixing, conditioning and handling.",
      },
      { title: "Vertical sanders", desc: "Controlled stucco application for complex shells." },
      { title: "Ceramic injectors", desc: "Hydraulic precision for cores." },
    ],
    primaryCta: "Explore machines",
    secondaryCta: "Request a quote",
  },
  robotics: {
    label: "Robotics & Automation",
    kicker: "Turnkey production cells",
    title: "Robots, vision and controls engineered as one line.",
    description:
      "Six-axis robot integration, shelling automation, wax-room robotics and PLC-driven process control — built and validated under one roof.",
    image: automationImages.robot6Axis,
    features: [
      { title: "Robot cell integration", desc: "Custom EOAT, fencing, safety I/O and HMI." },
      { title: "Shelling automation", desc: "Hands-off dip · drain · stucco cycles." },
      { title: "Vision & sensors", desc: "Real-time QC and closed-loop control." },
      { title: "PLC + HMI", desc: "Production data, recipes and traceability." },
    ],
    primaryCta: "Explore machines",
    secondaryCta: "Talk to engineering",
  },
};

export const divisions: Array<{
  code: string;
  title: string;
  tag: string;
  image: string;
  description: string;
  points: string[];
  category: Category;
}> = [
  {
    code: "DIV.01",
    title: "Investment Casting",
    tag: "Precision foundry machinery",
    image: castingProcessImage,
    category: "casting",
    description:
      "End-to-end casting line equipment — wax injectors, conditioning tanks, slurry preparation tanks, vertical sanders, and ceramic injectors built for industrial reliability.",
    points: [
      "Wax injectors",
      "Conditioning tanks",
      "Slurry preparation tanks",
      "Vertical sanders",
      "Ceramic injectors",
      "Fettling equipment",
    ],
  },
  {
    code: "DIV.02",
    title: "Robotics & Automation",
    tag: "Autonomous production cells",
    image: automationImages.palletizingCell,
    category: "robotics",
    description:
      "Six-axis robot integration, shelling cells, wax-room automation and PLC-driven process control engineered for repeatable factory output.",
    points: [
      "Case erection & packing",
      "Palletizing",
      "Machine tending",
      "PLC + HMI control",
      "Vision systems",
      "Safety integration",
    ],
  },
];

export type Machine = {
  code: string;
  slug: string;
  title: string;
  image: string;
  images?: string[];
  desc: string;
  category: Category;
  section?: ProductSection;
  tagline: string;
  group:
    | "wax-injector"
    | "tank"
    | "wax-automation"
    | "shelling"
    | "ceramic-injector"
    | "fettling"
    | "robotic";
  highlights: string[];
  applications: string[];
  specs: { label: string; value: string }[];
  specificationTables?: MachineSpecificationTable[];
  specificationStatus?: "verified" | "project-specific" | "source-review";
  specificationNote?: string;
  galleryCaptions?: string[];
  videos?: { youtubeId: string; title: string }[];
  officialSourceUrl?: string;
  datasheetUrl?: string;
};

export type ProductSection =
  | "wax-injection-machines"
  | "wax-processing-conditioning"
  | "wax-room-automation"
  | "shelling-solutions"
  | "ceramic-injectors"
  | "fettling-equipment"
  | "end-of-line-packaging"
  | "flexible-industrial-automation";

export const productSectionMeta: Record<
  ProductSection,
  { label: string; division: Mode; description: string }
> = {
  "wax-injection-machines": {
    label: "Wax Injection Machines",
    division: "casting",
    description:
      "Wax injectors for precision pattern production, from manual machines to large IGT presses.",
  },
  "wax-processing-conditioning": {
    label: "Wax Processing & Conditioning",
    division: "casting",
    description: "Extrusion, melting and conditioning equipment for stable, reusable foundry wax.",
  },
  "wax-room-automation": {
    label: "Wax Room Automation",
    division: "casting",
    description:
      "Robotic cells for hands-off injection, handling, inspection and wax-component assembly.",
  },
  "shelling-solutions": {
    label: "Shelling Solutions",
    division: "casting",
    description: "Slurry preparation, sanding and automated shell-building systems.",
  },
  "ceramic-injectors": {
    label: "Ceramic Injectors",
    division: "casting",
    description:
      "Machines for repeatable ceramic core injection across industrial and aerospace applications.",
  },
  "fettling-equipment": {
    label: "Fettling Equipment",
    division: "casting",
    description: "Post-cast cut-off and shell-removal systems.",
  },
  "end-of-line-packaging": {
    label: "End-of-Line Packaging",
    division: "robotics",
    description: "Robotic case erection, packing and palletizing cells.",
  },
  "flexible-industrial-automation": {
    label: "Flexible Industrial Automation",
    division: "robotics",
    description: "Pick-and-place and vision-guided robotic systems.",
  },
};

export function machineSection(machine: Machine): ProductSection {
  if (machine.section && machine.section in productSectionMeta) return machine.section;
  if (machine.category !== "casting") {
    return ["RA.01", "RA.02", "RA.03"].includes(machine.code)
      ? "end-of-line-packaging"
      : "flexible-industrial-automation";
  }
  if (machine.code.startsWith("WI.")) return "wax-injection-machines";
  if (machine.code.startsWith("WX.") || machine.code.startsWith("TK.")) {
    return "wax-processing-conditioning";
  }
  if (machine.group === "wax-automation") return "wax-room-automation";
  if (machine.group === "shelling") return "shelling-solutions";
  if (machine.group === "ceramic-injector") return "ceramic-injectors";
  if (machine.group === "fettling") return "fettling-equipment";
  return "wax-injection-machines";
}

// Full product catalogue — mirrors modtechworld.com product taxonomy.
const castingMachines: Machine[] = [
  // ---------- Wax Injectors (IGT special-purpose, up to 300T) ----------
  {
    code: "WI.01",
    slug: "4-pillar-wax-injector",
    title: "4-Pillar Wax Injector",
    image: castingProductImages.fourPillarWax,
    category: "casting",
    group: "wax-injector",
    tagline: "4-pillar standard wax injection from 12T to 75T.",
    desc: "Semi-automatic hydraulic 4-pillar injector for standard wax, with vertical downward clamping, side injection, adjustable pressure and flow, and HMI recipe control.",
    highlights: [
      "Shipped as a plug-and-play machine",
      "Production-ready within 48 hours of delivery",
      "Simple, cost-effective hydraulic design",
      "Selectable pressure-and-flow-controlled injection programs",
      "Automatic cycle with guarded operator controls and emergency stop",
      "Remote access for rapid support",
      "Up to 200 die recipes",
      "Customised for specific industry requirements",
      "Choice of machine colour",
      "Configurable die-securing methods",
      "Multiple platen sizes",
      "Local supply voltages and country-specific parts",
    ],
    applications: ["Pumps & valves", "Energy & power", "Heavy engineering", "Defence"],
    specs: [
      { label: "Clamp force", value: "12T – 75T" },
      { label: "Daylight maximum", value: "400–1,000 mm" },
      { label: "Single-shot capacity", value: "2,000–8,000 cc" },
      { label: "Model family", value: "WI standard wax" },
      { label: "Control", value: '7" / 15.6" HMI' },
    ],
    specificationTables: officialMachineSpecifications["4-pillar-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=13",
  },
  {
    code: "WI.01S",
    slug: "4-pillar-soluble-wax-injector",
    title: "4-Pillar Soluble Wax Injector",
    image: castingProductImages.fourPillarSolubleWax,
    category: "casting",
    group: "wax-injector",
    tagline: "4-pillar soluble-wax injection from 12T to 100T.",
    desc: "Semi-automatic hydraulic 4-pillar injector for soluble wax, with vertical downward clamping, side injection, adjustable pressure and flow, and HMI recipe control.",
    highlights: [
      "Shipped as a plug-and-play machine",
      "Production-ready within 48 hours of delivery",
      "Simple, cost-effective hydraulic design",
      "Selectable pressure-and-flow-controlled injection programs",
      "Automatic cycle with guarded operator controls and emergency stop",
      "Remote access for rapid support",
      "Up to 200 die recipes",
      "Customised for specific industry requirements",
      "Choice of machine colour",
      "Configurable die-securing methods",
      "Multiple platen sizes",
      "Local supply voltages and country-specific parts",
    ],
    applications: ["Pumps & valves", "Energy & power", "Heavy engineering", "Defence"],
    specs: [
      { label: "Clamp force", value: "12T – 100T" },
      { label: "Daylight maximum", value: "400–1,000 mm" },
      { label: "Single-shot capacity", value: "1,000–3,500 cc" },
      { label: "Model family", value: "SOL soluble wax" },
      { label: "Control", value: '7" / 15.6" HMI' },
    ],
    specificationTables: officialMachineSpecifications["4-pillar-soluble-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=13",
  },
  {
    code: "WI.02",
    slug: "c-frame-wax-injector",
    title: "C-Frame Wax Injector",
    image: castingProductImages.cFrameWax,
    category: "casting",
    group: "wax-injector",
    tagline: "Accessible C-frame standard wax injection from 30T to 75T.",
    desc: "Semi-automatic hydraulic C-frame injector for standard wax, with open tooling access, vertical downward clamping, side injection, adjustable pressure and flow, and HMI recipe control.",
    highlights: [
      "Shipped as a plug-and-play machine",
      "Production-ready within 48 hours of delivery",
      "Simple, cost-effective C-frame design",
      "Selectable pressure-and-flow-controlled injection programs",
      "Automatic cycle with guarded operator controls and emergency stop",
      "Remote access for rapid support",
      "Up to 200 die recipes",
      "Customised for specific industry requirements",
      "Choice of machine colour",
      "Configurable die-securing methods",
      "Multiple platen sizes",
      "Local supply voltages and country-specific parts",
    ],
    applications: ["Automotive", "Medical", "Pumps & valves"],
    specs: [
      { label: "Clamp force", value: "30T – 75T" },
      { label: "Daylight maximum", value: "600–1,000 mm" },
      { label: "Single-shot capacity", value: "2,500–8,000 cc" },
      { label: "Model family", value: "WI standard wax" },
      { label: "Control", value: '15.6" HMI' },
    ],
    specificationTables: officialMachineSpecifications["c-frame-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=14",
  },
  {
    code: "WI.02S",
    slug: "c-frame-soluble-wax-injector",
    title: "C-Frame Soluble Wax Injector",
    image: castingProductImages.cFrameWax,
    category: "casting",
    group: "wax-injector",
    tagline: "Accessible C-frame soluble-wax injection from 12T to 100T.",
    desc: "Semi-automatic hydraulic C-frame injector for soluble wax, with open tooling access, vertical downward clamping, side injection, adjustable pressure and flow, and HMI recipe control.",
    highlights: [
      "Shipped as a plug-and-play machine",
      "Production-ready within 48 hours of delivery",
      "Simple, cost-effective C-frame design",
      "Selectable pressure-and-flow-controlled injection programs",
      "Automatic cycle with guarded operator controls and emergency stop",
      "Remote access for rapid support",
      "Up to 200 die recipes",
      "Customised for specific industry requirements",
      "Choice of machine colour",
      "Configurable die-securing methods",
      "Multiple platen sizes",
      "Local supply voltages and country-specific parts",
    ],
    applications: ["Automotive", "Medical", "Pumps & valves"],
    specs: [
      { label: "Clamp force", value: "12T – 100T" },
      { label: "Daylight maximum", value: "600–1,000 mm" },
      { label: "Single-shot capacity", value: "1,000–3,500 cc" },
      { label: "Model family", value: "SOL soluble wax" },
      { label: "Control", value: '7" / 15.6" HMI' },
    ],
    specificationTables: officialMachineSpecifications["c-frame-soluble-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=14",
  },
  {
    code: "WI.03",
    slug: "automode-wax-injector",
    title: "Automode Wax Injector",
    image: castingProductImages.automodeWax,
    category: "casting",
    group: "wax-injector",
    tagline: "Fully automatic injection with auto pattern eject.",
    desc: "Automode wax injector with automatic mould close, inject, dwell, open and pattern eject — engineered for high-volume foundries.",
    highlights: [
      "Fully automatic cycle",
      "Auto pattern eject",
      "Shipped as a plug-and-play machine",
      "Production-ready within 48 hours of delivery",
      "Simple, cost-effective design",
      "Remote access for rapid support",
      "Customised for specific industry requirements",
      "Choice of machine colour",
      "Configurable die-securing methods and platen sizes",
      "Local supply voltages and country-specific parts",
    ],
    applications: ["High-volume foundries", "Automotive Tier-1"],
    specs: [
      { label: "Clamp force", value: "12T / 30T" },
      { label: "Daylight maximum", value: "800 / 900 mm" },
      { label: "Single-shot capacity", value: "2,500 cc" },
      { label: "Injection pressure", value: "5–70 bar" },
      { label: "Control", value: '15.6" touch screen' },
    ],
    specificationTables: officialMachineSpecifications["automode-wax-injector"],
  },
  {
    code: "WI.04A",
    slug: "igt-4-pillar-wax-injector",
    title: "4-Pillar IGT Wax Injector",
    image: castingProductImages.igtWax,
    category: "casting",
    group: "wax-injector",
    tagline: "Special-purpose 4-pillar IGT wax injector from 100T to 300T clamp.",
    desc: "Large-format 4-pillar IGT wax injector for complex aerospace and energy patterns, with high-flow delivery, adjustable injection pressure and flow, and configurable tooling access.",
    highlights: [
      "Ergonomic shuttle-table access for large IGT tooling",
      "Generous tie-rod clearance and open daylight",
      "T-slot die handling system",
      "Optional second wax tank for two-wax operation",
      "Up to 500 cc/s adjustable wax flow in the supplied model documents",
      "Single-station shuttle table included",
      "Side injection with adjustable pressure and flow",
      "Platen water-cooling passages and temperature control",
      '15.6" pendant-mounted HMI',
      "Light guards and interlocked operator controls",
      "Pattern ejector included",
      "Shot capacity up to 18.5 litres",
      "120-litre wax tank",
    ],
    applications: ["IGT components", "Aerospace structures", "Power generation"],
    specs: [
      { label: "Clamp force", value: "100T to 300T" },
      { label: "Shot size", value: "18.5 L" },
      { label: "Wax flow", value: "500–1000 cc/s" },
      { label: "Wax tank", value: "120 L" },
      { label: "Injection pressure", value: "3.5–70 bar" },
      { label: "Control", value: '15" touch screen' },
    ],
    specificationTables: officialMachineSpecifications["igt-4-pillar-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=16",
  },
  {
    code: "WI.04B",
    slug: "igt-c-frame-wax-injector",
    title: "C-Frame IGT Wax Injector",
    image: castingProductImages.igtCFrameWax,
    category: "casting",
    group: "wax-injector",
    tagline: "Special-purpose C-frame IGT wax injector from 50T to 100T clamp.",
    desc: "C-frame IGT wax injector for large IGT tooling, with high-flow delivery, adjustable injection pressure and flow, and open front access for tooling.",
    highlights: [
      "Ergonomic shuttle-table access for large IGT tooling",
      "Generous tie-rod clearance and open daylight",
      "T-slot die handling system",
      "Optional second wax tank for two-wax operation",
      "Up to 500 cc/s adjustable wax flow in the supplied model documents",
      "Single-station shuttle table included",
      "Side injection with adjustable pressure and flow",
      "Platen water-cooling passages and temperature control",
      '15.6" pendant-mounted HMI',
      "Light guards and interlocked operator controls",
      "Pattern ejector included",
      "Shot capacity up to 18.5 litres",
      "120-litre wax tank",
    ],
    applications: ["IGT components", "Aerospace structures"],
    specs: [
      { label: "Clamp force", value: "50T to 100T" },
      { label: "Shot size", value: "8–18 L" },
      { label: "Wax flow", value: "350–500 cc/s" },
      { label: "Wax tank", value: "120 L" },
      { label: "Injection pressure", value: "3.5–70 bar" },
      { label: "Control", value: '15" touch screen' },
    ],
    specificationTables: officialMachineSpecifications["igt-c-frame-wax-injector"],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=16",
  },
  {
    code: "WI.06",
    slug: "manual-wax-injection-machine",
    title: "Manual Wax Injection Machine",
    image: castingGalleryImage("manual-wax-injector", "front.webp"),
    images: [
      castingGalleryImage("manual-wax-injector", "front.webp"),
      castingGalleryImage("manual-wax-injector", "front-close.webp"),
      castingGalleryImage("manual-wax-injector", "side.webp"),
      castingGalleryImage("manual-wax-injector", "side-two.webp"),
      castingGalleryImage("manual-wax-injector", "rear.webp"),
      castingGalleryImage("manual-wax-injector", "control-panel.webp"),
    ],
    category: "casting",
    group: "wax-injector",
    tagline: "Operator-controlled wax injection for flexible pattern production.",
    desc: "A manual wax injection machine designed for flexible, lower-volume pattern work, with an integrated wax preparation unit and straightforward operator controls.",
    highlights: [
      "Manual cycle control",
      "Integrated wax preparation",
      "Open working access",
      "Service-friendly layout",
    ],
    applications: [
      "Prototype patterns",
      "Short production runs",
      "Jobbing foundries",
      "Pattern development",
    ],
    specs: [
      { label: "Operation", value: "Manual / operator controlled" },
      { label: "Control", value: "Machine-mounted panel" },
      { label: "Wax supply", value: "Integrated unit" },
      { label: "Configuration", value: "Application specific" },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "Published information is limited to the supplied machine photographs. Capacity, utilities, dimensions, weight and safety package are confirmed per project.",
  },
  {
    code: "WX.01",
    slug: "wax-extruder-standard",
    title: "Wax Extruder",
    image: castingGalleryImage("wax-extruder-standard", "front.webp"),
    images: [
      castingGalleryImage("wax-extruder-standard", "front.webp"),
      castingGalleryImage("wax-extruder-standard", "three-quarter.webp"),
      castingGalleryImage("wax-extruder-standard", "side.webp"),
      castingGalleryImage("wax-extruder-standard", "control-panel.webp"),
      castingGalleryImage("wax-extruder-standard", "detail.webp"),
    ],
    category: "casting",
    group: "wax-injector",
    tagline: "Enclosed wax extrusion system for foundry wax preparation.",
    desc: "An enclosed production machine for preparing and extruding reusable foundry wax, with operator controls and foot-pedal actuation.",
    highlights: [
      "Enclosed machine body",
      "Foot-pedal operation",
      "Temperature controls",
      "Production-ready construction",
    ],
    applications: ["Wax preparation", "Wax recycling", "Investment casting wax rooms"],
    specs: [
      { label: "Model", value: "Standard build" },
      { label: "Operation", value: "Foot-pedal assisted" },
      { label: "Control", value: "Machine-mounted panel" },
      { label: "Configuration", value: "Application specific" },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "This variant is identified from the supplied photo pack. Throughput, motor power, temperature range, utilities, dimensions and weight require an approved datasheet.",
  },
  {
    code: "WX.02",
    slug: "wax-extruder-heavy-duty",
    title: "Wax Extruder — Heavy Duty",
    image: castingGalleryImage("wax-extruder-heavy-duty", "front.webp"),
    images: [
      castingGalleryImage("wax-extruder-heavy-duty", "front.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "front-wide.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "three-quarter.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "side.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "rear.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "control-panel.webp"),
      castingGalleryImage("wax-extruder-heavy-duty", "detail.webp"),
    ],
    category: "casting",
    group: "wax-injector",
    tagline: "Heavy-duty wax extrusion package with a guarded enclosure and integrated controls.",
    desc: "The heavy-duty wax extruder packages the extrusion assembly, guarded enclosure and operator controls into a robust system for investment-casting wax rooms.",
    highlights: [
      "Heavy-duty enclosed build",
      "Integrated operator controls",
      "Foot-pedal actuation",
      "Project-specific configuration",
    ],
    applications: ["Wax preparation", "Wax recycling", "Investment casting wax rooms"],
    specs: [
      { label: "Model", value: "Heavy-duty build" },
      { label: "Operation", value: "Foot-pedal assisted" },
      { label: "Control", value: "Integrated panel" },
      { label: "Configuration", value: "Project specific" },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "This variant is identified from the supplied photo pack. Throughput, motor power, temperature range, utilities, dimensions and weight require an approved datasheet.",
  },

  // ---------- Wax conditioning tanks ----------
  {
    code: "TK.01",
    slug: "wax-melting-tank",
    title: "Wax Melting Tank",
    image: castingProductImages.waxMeltingTank,
    category: "casting",
    group: "tank",
    tagline: "Consistent, efficient wax melting for reliable pattern production.",
    desc: "Wax melting tank with accurate temperature control, high-grade insulation and application-specific electric or thermic-fluid heating for consistent wax quality.",
    highlights: [
      "Uniform heating without wax degradation",
      "Accurate temperature control",
      "Energy-efficient insulated design",
      "Robust, maintenance-friendly construction",
      "User-friendly operation",
      "Electric or thermic-fluid heating",
      "Integrated safety controls and protections",
    ],
    applications: ["Investment casting foundries", "Wax preparation & storage", "Pattern shops"],
    specs: [
      { label: "Capacity", value: "Customisable to requirement" },
      { label: "Heating type", value: "Electric / thermic fluid" },
      { label: "Temperature range", value: "For standard investment-casting waxes" },
      { label: "Insulation", value: "High-grade thermal insulation" },
      { label: "Safety", value: "Integrated safety controls and protections" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=35",
  },
  {
    code: "TK.02",
    slug: "wax-conditioning-tank",
    title: "Wax Conditioning Tank",
    image: castingGalleryImage("wax-conditioning-tank", "front.webp"),
    images: [castingGalleryImage("wax-conditioning-tank", "front.webp")],
    category: "casting",
    group: "tank",
    tagline: "Holds wax at injection-ready viscosity, 24/7.",
    desc: "Wax conditioning system for filtering, de-aerating and stabilising temperature and viscosity before the wax reaches the injector.",
    highlights: [
      "Controlled melt transfer from the melting tank",
      "Precise 60–70 °C operating-temperature control",
      "Wax filtration",
      "Air removal before injection",
      "Stable process temperature",
      "Consistent injection viscosity",
      "Vacuum or mechanical de-aeration options",
      "Injection-ready wax verification",
      "Routine filter inspection and replacement",
      "Foam and entrained-air monitoring",
      "Recorded viscosity checks before injection",
    ],
    applications: ["Wax rooms", "Pattern shops"],
    specs: [
      { label: "Operating temperature", value: "Typically 60–70 °C, wax dependent" },
      { label: "Wax transfer", value: "Pump or gravity feed from melting tank" },
      { label: "Temperature control", value: "Thermostatic, with overheat prevention" },
      { label: "Filtration", value: "Fine-mesh or cartridge filtration" },
      { label: "De-aeration", value: "Vacuum system or mechanical stirring" },
      { label: "Viscosity control", value: "Temperature-adjusted and process recorded" },
      { label: "Injection-ready condition", value: "Clean, bubble-free and stable wax" },
      { label: "Contamination control", value: "Covered tank and clean transfer path" },
      { label: "Configuration", value: "Application specific" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=36",
  },

  // ---------- Wax-room automation ----------
  {
    code: "WA.01",
    slug: "wax-injection-cell",
    title: "Wax Auto Cell",
    image: castingProductImages.waxInjectionCell,
    category: "casting",
    group: "wax-automation",
    tagline: "Robotic transfer for hands-off pattern production.",
    desc: "Automated wax cell that extracts fresh patterns, cleans and sprays the mould, trims the sprue and places inspected patterns in a predefined tray sequence.",
    highlights: [
      "Precision robotic pattern extraction",
      "Programmed mould cleaning and release spray",
      "Automated sprue trimming",
      "Inspected-pattern tray placement in a predefined sequence",
      "Recipe and parameter management HMI",
      "Production statistics and alarm logging",
      "Maintenance diagnostics",
      "Reduced manual intervention and pattern variability",
    ],
    applications: ["High-volume foundries", "Automotive Tier-1"],
    specs: [
      { label: "Pattern handling", value: "Robot extraction and sequenced placement" },
      { label: "Mould service", value: "Air clean and release spray" },
      { label: "Finishing", value: "Automated sprue trimming" },
      { label: "Control", value: "Recipe-based smart HMI" },
      { label: "Diagnostics", value: "Statistics, alarms and maintenance" },
    ],
    videos: [{ youtubeId: "rArfx6gCAlY", title: "Modtech Wax Auto Cell" }],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=19",
  },
  {
    code: "WA.02",
    slug: "kawas",
    title: "KAWAS — Robotic Wax Assembly Cell",
    image: castingGalleryImage("kawas", "front.webp"),
    images: [castingGalleryImage("kawas", "front.webp")],
    category: "casting",
    group: "wax-automation",
    tagline: "Automated inspection and wax-pattern assembly in one integrated cell.",
    desc: "KAWAS combines Modtech wax injection, KUKA six-axis robotics, programmable spraying, trimming, hot-knife assembly and pattern inspection in an integrated wax-room system.",
    highlights: [
      "Fully automated inspection and assembly controls",
      "Integrated high-efficiency Modtech wax injector",
      "Pattern ejection and slab-melter / pallet loading",
      "Platen and die-temperature control with chillers",
      "Protection for up to four independent cores",
      'Windows OCS with 10.4" touchscreen',
      "Paste reservoir with rotational purge nozzle",
      "KUKA KR AGILUS six-axis robots",
      "Programmable spraying and tool changing",
      "Gate cutting, trimming and de-flashing",
      "Hot-knife wax assembly",
      "Automated pattern quality inspection",
      "Individual, row or complete-grid gluing programs",
    ],
    applications: ["Wax rooms", "Pattern assembly", "Repetitive component handling"],
    specs: [
      { label: "Robot", value: "KUKA KR AGILUS · 6 axis" },
      { label: "Control", value: 'Windows OCS · 10.4" touch screen' },
      { label: "Core handling", value: "Up to 4 independent cores" },
      { label: "Tool change", value: "Automatic" },
      { label: "Assembly", value: "Pattern, row or complete-grid gluing" },
      { label: "Inspection", value: "Injection and visual-defect checks" },
    ],
    videos: [{ youtubeId: "en-PsAB6_oo", title: "Modtech KAWAS" }],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=20",
  },
  {
    code: "WA.03",
    slug: "kawas-2",
    title: "KAWAS 2 — Wax Pattern Welding Cell",
    image: castingGalleryImage("kawas-2", "brochure-render.png"),
    images: [castingGalleryImage("kawas-2", "brochure-render.png")],
    category: "casting",
    section: "wax-room-automation",
    group: "wax-automation",
    tagline: "Dual-robot fusion welding for repeatable, glue-free wax tree assembly.",
    desc: "KAWAS 2 is a fully enclosed robotic cell that automates wax tree assembly for investment casting. Two six-axis robots position each wax pattern and control the fusion-heating process, joining patterns directly to the wax riser without glue wax while reducing operator-dependent variation.",
    highlights: [
      "Robot 1 handles and positions each wax pattern",
      "Robot 2 controls the fusion-heater tool",
      "Servo-controlled riser holding and indexing station",
      "Dual-station pattern-tray loading system",
      "Automatic tool changer for grippers and heater tools",
      "Vision system with barcode and RFID verification",
      "Recipe-controlled position, weld time, temperature and riser index",
      "PLC and touch-screen HMI with alarms, diagnostics and safety interlocks",
      "Direct fusion welding eliminates glue wax",
      "Repeatable placement and controlled joint quality",
    ],
    applications: [
      "Aerospace precision castings",
      "Medical components",
      "Turbine components",
      "Pump and valve components",
      "Defence components",
      "Automotive components",
      "Industrial precision castings",
    ],
    specs: [
      { label: "System", value: "Automatic wax pattern welding cell" },
      { label: "Technology", value: "Dual-robot fusion welding" },
      { label: "Robots", value: "2 × 6-axis industrial robots" },
      { label: "Pattern payload", value: "Up to 200 g per pattern" },
      { label: "Maximum tree size", value: "700 × 400 mm" },
      { label: "Riser handling", value: "Servo-controlled holding and indexing" },
      { label: "Pattern loading", value: "Dual-station tray system" },
      { label: "Verification", value: "Vision, barcode scanner and RFID" },
      { label: "Recipe parameters", value: "Position, weld time, temperature and riser index" },
      { label: "Control", value: "PLC with touch-screen HMI, alarms and diagnostics" },
      { label: "Safety", value: "Fully enclosed cell with safety interlocks" },
    ],
    specificationStatus: "verified",
    specificationNote:
      "Published values are taken from the Modtech KAWAS brochure dated 17 August 2026. Final tooling, robot selection and utilities are confirmed for the approved project configuration.",
    galleryCaptions: ["KAWAS 2 fully enclosed dual-robot fusion-welding cell"],
    datasheetUrl: "/datasheets/modtech-kawas-brochure.pdf",
  },

  // ---------- Shelling solutions ----------
  {
    code: "SH.01",
    slug: "high-shear-mixer",
    title: "High Shear Mixer",
    image: castingGalleryImage("high-shear-mixer", "front.webp"),
    images: [castingGalleryImage("high-shear-mixer", "front.webp")],
    category: "casting",
    group: "shelling",
    tagline: "Industrial slurry preparation for ceramic shells.",
    desc: "Industrial high-shear mixer for preparing, ageing and stabilising primary and backup ceramic slurries in single- or multi-station layouts.",
    highlights: [
      "Variable speed drive",
      "Multiple blade configurations",
      "Single or multiple stations",
      "Optional water-cooled drums",
      "Purpose-designed slurry preparation, ageing and stabilisation",
      "Purpose-made tanks available",
      "Motor and mixer power configurable to the application",
    ],
    applications: ["Primary & back-up slurries", "Ceramic core slurries"],
    specs: [
      { label: "Operation", value: "High-shear dispersion / low-speed hold mixing" },
      { label: "Standard speed", value: "35–110 RPM" },
      { label: "Special speed", value: "Up to 1,100 RPM available" },
      { label: "Main motor", value: "5 hp standard; other powers available" },
      { label: "Vessel", value: "Hemispherical bottom with tapered walls" },
      { label: "Tank arrangement", value: "Mobile or fixed" },
      { label: "Blade configuration", value: "Application-specific mixing blades" },
      { label: "Maintenance access", value: "Pivoting mixer arrangement" },
      { label: "Control options", value: "Analogue or digital; fixed or programmable PLC" },
      { label: "Slurry handling", value: "Optional slurry pumping and transfer; tilting tank" },
      { label: "Cooling", value: "Water-cooled mixing drums available" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=21",
  },
  {
    code: "SH.02",
    slug: "vertical-sander",
    title: "Vertical Sander",
    image: castingGalleryImage("rain-sander", "front.webp"),
    images: [
      castingGalleryImage("rain-sander", "front.webp"),
      castingGalleryImage("rain-sander", "interior.webp"),
    ],
    category: "casting",
    group: "shelling",
    tagline: "Precision vertical stucco application for aerospace and high-integrity shells.",
    desc: "Modtech's vertical sander uses an active upper reservoir, controlled multi-stage media flow and automatic stucco lifting to provide uniform, repeatable coverage with low material wastage across demanding shell recipes.",
    highlights: [
      "Controlled and uniform stucco flow",
      "Active-reservoir rainfall design",
      "Integrated auger or bucket elevator",
      "Sand-level monitoring and automatic filling",
      "Usage alarms and process indication",
      "Variable-speed operation",
      "Robotic shell-room compatibility",
      "Dust-extraction provision",
      "Automatic sand-cleaning option",
    ],
    applications: [
      "Aerospace shell production",
      "High-integrity castings",
      "Robotic shell rooms",
      "Recipe-controlled stucco application",
    ],
    specs: [
      { label: "Flow", value: "Multi-stage controlled rainfall" },
      { label: "Media lift", value: "Auger / bucket elevator" },
      { label: "Speed", value: "Variable" },
      { label: "Monitoring", value: "Level sensors and usage alarm" },
      {
        label: "Options",
        value: "Dust extraction, automatic filling, recipe-based flow, VFD, sand cleaning",
      },
    ],
    specificationTables: officialMachineSpecifications["vertical-sander"],
  },
  {
    code: "SH.03",
    slug: "fluidized-bed",
    title: "Fluidized Bed System",
    image: castingGalleryImage("fluidized-bed", "front.webp"),
    images: [
      castingGalleryImage("fluidized-bed", "front.webp"),
      castingGalleryImage("fluidized-bed", "blower.webp"),
      castingGalleryImage("fluidized-bed", "dust-collector-and-blower.webp"),
    ],
    category: "casting",
    group: "shelling",
    tagline: "Pressurised, uniform stucco coating with automatic process safeguards.",
    desc: "Fluidized bed stucco system with matched turbine blower, multi-zone air distribution and pressure monitoring for uniform primary and backup shell coats.",
    highlights: [
      "Multi-zone air distribution",
      "Pressure-monitored robot interlock",
      "Fixed or variable flow control",
      "Manual or automatic cleaning options",
      "Matched turbine blower on a base platform",
      "Built-in clean-out ports",
      "Sand filtration for agglomeration removal",
      "Reuse of decontaminated stucco",
      "Dust containment and extraction",
      "Automatic isolation and filling options",
      "Remote pressure and temperature monitoring options",
    ],
    applications: ["Primary coats", "Fine-finish shells"],
    specs: [
      { label: "Diameter", value: "600–1,400 mm" },
      { label: "Depth", value: "600–1,500 mm" },
      { label: "Blower", value: "Application-matched turbine" },
      { label: "Air control", value: "Fixed or variable volume" },
      { label: "Pressure protection", value: "No dip below correct pressure" },
      { label: "Cleaning", value: "Manual / automatic option" },
      { label: "Options", value: "Pressure indicators and alarms; automatic doors and covers" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=24",
  },
  {
    code: "SH.04",
    slug: "wash-rinse-prewet-tanks",
    title: "Wash, Rinse & Pre-Wet Tanks",
    image: castingProductImages.washRinseTanks,
    category: "casting",
    group: "shelling",
    tagline: "Stainless-steel pattern preparation tanks for clean, reliable shell builds.",
    desc: "Heavy-duty stainless-steel wash, rinse and pre-wet tanks for removing release agents and contaminants from wax patterns before shell making.",
    highlights: [
      "Heavy-duty stainless-steel construction",
      "Bottom waste plug",
      "Custom dimensions available",
      "Optional contaminant surface-clean device",
      "Release-agent and surface-contaminant removal",
      "Recirculation and air-agitation options",
      "Integrated heating option",
      "Controlled water infeed and overflow weir",
      "Spray-rinse and automatic-lid options",
    ],
    applications: ["Shell rooms", "Pattern preparation"],
    specs: [
      { label: "Wash / rinse diameter", value: "600–1,600 mm" },
      { label: "Wash / rinse depth", value: "600–1,500 mm" },
      { label: "Pre-wet diameter", value: "600–1,600 mm" },
      { label: "Pre-wet depth", value: "600–1,300 mm" },
      { label: "Construction", value: "Heavy-duty stainless steel" },
      { label: "Drain", value: "Bottom waste plug" },
      { label: "Options", value: "Recirculation · agitation · heating · spray rinse" },
      { label: "Automation", value: "Water infeed and automatic lid options" },
      {
        label: "Pre-wet options",
        value: "Agitation, surface-clean device, manual or automatic cover, edge protection",
      },
    ],
    specificationStatus: "source-review",
    specificationNote:
      "The supplied wash/rinse and pre-wet documents specify different maximum depths. Values are separated above; final dimensions are confirmed for the approved project configuration.",
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=26",
  },
  {
    code: "SH.05",
    slug: "slurry-preparation-tank",
    title: "Slurry Preparation Tank",
    image: castingGalleryImage("slurry-mixer", "front.webp"),
    images: [
      castingGalleryImage("slurry-mixer", "front.webp"),
      castingGalleryImage("slurry-mixer", "side.webp"),
    ],
    category: "casting",
    group: "shelling",
    tagline: "Dual-motion preparation for stable slurry viscosity and particle suspension.",
    desc: "The slurry preparation tank integrates an ST or LT-series stainless-steel tank with a high-efficiency power mixer. Synchronous tank and mixer motion disperses refractory, binder and additives while reducing sedimentation and simplifying cleaning access.",
    highlights: [
      "Dual-motion rotating mixer and tank",
      "Uniform refractory and binder dispersion",
      "Variable-frequency drive speed control",
      "Pivoting or lifting mixer arrangement",
      "Continuous or batch preparation",
      "Manual, semi-automatic or automatic operation",
      "PLC integration available",
      "Tank-stoppage and process monitoring options",
    ],
    applications: [
      "Primary slurry preparation",
      "Backup slurry preparation",
      "Automated shell rooms",
      "Continuous and batch mixing",
    ],
    specs: [
      { label: "Tank", value: "ST / LT stainless-steel series" },
      { label: "Mixing", value: "Dual motion" },
      { label: "Drive", value: "VFD controlled" },
      { label: "Control", value: "Fixed / programmable PLC" },
      { label: "Options", value: "Magnetic covers, tank liners, edge covers, stoppage alarm" },
    ],
    specificationTables: officialMachineSpecifications["slurry-preparation-tank"],
  },
  {
    code: "SH.06",
    slug: "automated-shelling-solution",
    title: "Automated Shelling Solution",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Full-line automation: dip · drain · stucco · dry.",
    desc: "Robotic shelling platform with Windows-based production software for recipe control, shell tracking, line planning and remote production oversight.",
    highlights: [
      "Unlimited recipes and production logs",
      "Part and shell tracking",
      "Local and remote line overview",
      "ERP integration capability",
      "Intuitive shell-planning system",
      "Multi-level user access",
      "Remote robot-program selection and planning",
      "Windows-based production software",
      "Modular project-specific line configuration",
    ],
    applications: ["Investment casting foundries", "Aero & defence shells"],
    specs: [
      { label: "Software", value: "Windows based" },
      { label: "Recipes", value: "Unlimited" },
      { label: "Shell tracking", value: "Online storage and tracking of shell part numbers" },
      { label: "Production logs", value: "Unlimited production logs" },
      { label: "Access", value: "Multi-level permissions" },
      { label: "Integration", value: "ERP ready" },
      { label: "System overview", value: "On-site and remote line overview" },
      {
        label: "Monitoring",
        value: "Real-time shell-room, equipment and I/O status with fault logging",
      },
      { label: "Traceability", value: "Per-part shell weight checks and quality reports" },
      { label: "Connectivity", value: "PLC, SCADA and cloud platforms; remote diagnostics" },
    ],
    videos: [{ youtubeId: "4FHmghBbwS4", title: "Modtech Shell Dip Line" }],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=32",
  },
  // ---------- Shell-room equipment (from the Modtech shell-room documents) ----------
  {
    code: "SH.07",
    slug: "rotary-rainfall-sander",
    title: "Rotary Rainfall Sander",
    image: castingProductImages.rainSander,
    images: [
      castingProductImages.rainSander,
      castingGalleryImage("rain-sander", "front.webp"),
      castingGalleryImage("rain-sander", "interior.webp"),
    ],
    category: "casting",
    group: "shelling",
    tagline: "Controlled, uniform stucco coverage for every shell coat.",
    desc: "Fully automatic rotary rainfall sander with a rotating sander head and lift-bucket feed for continuous, homogeneous stucco fall and even shell thickness.",
    highlights: [
      "Controlled and uniform stucco rainfall pattern",
      "Rotating sander head for homogeneous sand fall",
      "Lift-bucket feeding for a steady flow rate",
      "Variable-speed control for recipe flexibility",
      "Heavy-duty steel construction",
      "Removable drip trays and guarding",
      "On-line filling and base-level adjustment",
      "Compatible with robotic shelling lines",
    ],
    applications: ["Robotic shell rooms", "Automated dipping lines", "Backup and prime coats"],
    specs: [
      { label: "Diameter", value: "1,700–4,000 mm" },
      { label: "Depth", value: "1,400–3,000 mm" },
      { label: "Feed", value: "Lift-bucket system" },
      { label: "Speed", value: "Variable, recipe adjustable" },
      {
        label: "Options",
        value: "Auto filling, remote start/stop, dust hood, changeover trolley, multi-station",
      },
    ],
    specificationTables: officialMachineSpecifications["rain-sander"],
  },
  {
    code: "SH.08",
    slug: "stucco-elevator",
    title: "Stucco Elevator",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Continuous stucco handling for automated shell rooms.",
    desc: "Bucket-belt stucco elevator that lifts media from a ground-level hopper to rainfall sanders and fluidized beds, keeping robotic shell building running without interruption.",
    highlights: [
      "Continuous stucco replenishment",
      "Heavy-duty bucket-belt assembly",
      "Consistent, controlled discharge rate",
      "Self-contained, low-dust construction",
      "Low-maintenance design",
      "Compact footprint",
    ],
    applications: ["Rainfall sanders", "Fluidized beds", "Automated shell rooms"],
    specs: [
      { label: "Feed", value: "Ground-level hopper" },
      { label: "Transfer", value: "Vertical bucket belt" },
      { label: "Discharge height", value: "Custom to plant layout" },
      { label: "Options", value: "Variable-speed drive" },
    ],
    specificationTables: officialMachineSpecifications["stucco-elevator"],
  },
  {
    code: "SH.09",
    slug: "shell-drying-conveyor",
    title: "Shell Drying Conveyor",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "The material-handling backbone of an automated shell room.",
    desc: "Heavy-duty shell drying conveyor that moves shell clusters precisely through dipping, stuccoing, drying and unloading, in single, double or triple-tier layouts.",
    highlights: [
      "Heavy-duty enclosed track",
      "Encoder-based precision positioning",
      "Forward and reverse operation",
      "Low-maintenance sealed bearings",
      "Designed for continuous operation",
      "Modular for future expansion",
    ],
    applications: ["Automated shell rooms", "Shell drying", "Multi-cell shell lines"],
    specs: [
      { label: "Tiers", value: "Single, double or triple" },
      { label: "Positioning", value: "Encoder based" },
      { label: "Drive", value: "Intelligent / vector-controlled" },
      { label: "Carriers", value: "Rotating 360° hangers available" },
      { label: "Integration", value: "Environmental control, drying cabinet, M∫ppëk" },
    ],
    specificationTables: officialMachineSpecifications["shell-drying-conveyor"],
  },
  {
    code: "SH.10",
    slug: "enclosed-drying-cabinet",
    title: "Enclosed Drying Cabinet",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Insulated enclosures for controlled shell drying.",
    desc: "Modular insulated wall and roof enclosure for shell drying rooms, built from sealed galvanised-steel panels to hold stable temperature and humidity.",
    highlights: [
      "Insulated modular panel construction",
      "Thermal and acoustic insulation",
      "Airtight sealed interlocking joints",
      "Supports precise temperature and RH control",
      "Smooth, easy-to-clean surfaces",
      "Corrosion-resistant, long service life",
    ],
    applications: ["Shell drying rooms", "Automated shell lines"],
    specs: [
      { label: "Panels", value: "Insulated core, galvanised steel skins" },
      { label: "Joints", value: "Sealed interlocking" },
      { label: "Insulation", value: "Thermal and acoustic" },
      { label: "Options", value: "Doors, windows, lighting, cleanroom finish" },
    ],
    specificationTables: officialMachineSpecifications["enclosed-drying-cabinet"],
  },
  {
    code: "SH.11",
    slug: "environmental-control-system",
    title: "Environmental Control System",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Precise temperature and humidity for consistent shell drying.",
    desc: "PID-controlled environmental control system that keeps shell drying rooms at set temperature and humidity, reducing drying defects whatever the weather or load.",
    highlights: [
      "PID control with self-learning algorithm",
      "Independent temperature and humidity control",
      "Automatic heating, cooling, humidification and dehumidification",
      "Continuous monitoring with out-of-range alarms",
      "Energy-efficient, repeatable operation",
      "For manual and automated shell rooms",
    ],
    applications: ["Shell drying rooms", "Robotic shell lines", "Quality-critical castings"],
    specs: [
      { label: "Control", value: "PID, self-learning" },
      { label: "Parameters", value: "Temperature and RH" },
      { label: "Alarms", value: "Out-of-range, SMS / email" },
      { label: "Options", value: "PLC, HMI recipes, data logging, SCADA, remote diagnostics" },
    ],
    specificationTables: officialMachineSpecifications["environmental-control-system"],
  },
  {
    code: "SH.12",
    slug: "mappek-shell-management-system",
    title: "M∫ppëk Shell Management System",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Digital control, traceability and analysis for automated shell rooms.",
    desc: "Shell-room software that monitors equipment and process conditions, manages shell recipes and records every shell for quality assurance and traceability.",
    highlights: [
      "Real-time shell quality monitoring",
      "Individual shell weighing and quality reports",
      "Recipe management per part",
      "Single and multi-cell line coordination",
      "Diagnostics, fault logging and maintenance alerts",
      "Role-based user access",
      "Historical analysis and CSV / Excel export",
    ],
    applications: ["Automated shell rooms", "Multi-cell shell lines", "Traceable production"],
    specs: [
      { label: "Monitoring", value: "Temperature, humidity, slurry, shell weight" },
      { label: "Recipes", value: "Part-specific" },
      { label: "Cells", value: "Single and multi-cell" },
      { label: "Export", value: "CSV / Excel" },
      { label: "Options", value: "Slurry sensors, shell weighing, Industry 4.0, remote access" },
    ],
    specificationTables: officialMachineSpecifications["mappek-shell-management-system"],
  },
  {
    code: "SH.13",
    slug: "dust-extraction-system",
    title: "Dust Extraction System",
    image: castingGalleryImage("fluidized-bed", "dust-collector-and-blower.webp"),
    category: "casting",
    group: "shelling",
    tagline: "Clean, safe air in the shell room.",
    desc: "Cartridge dust collectors that capture stucco dust at rainfall sanders, vertical sanders and fluidized beds, with optional zone dampers for multi-sander rooms.",
    highlights: [
      "High-efficiency filter cartridges",
      "Integrated pulse-jet cleaning",
      "Compact design with minimal ductwork",
      "Single or multiple process stations",
      "Automatic zone dampers available",
      "Continuous, low-maintenance operation",
    ],
    applications: ["Rainfall and vertical sanders", "Fluidized beds", "Shell rooms"],
    specs: [
      { label: "Filtration", value: "Cartridge filters" },
      { label: "Cleaning", value: "Pulse jet" },
      { label: "Connection", value: "Hoods, canopies, dust shields" },
      { label: "Options", value: "Automatic zone dampers" },
    ],
    specificationTables: officialMachineSpecifications["dust-extraction-system"],
  },
  {
    code: "SH.14",
    slug: "power-mixers-and-controls",
    title: "Power Mixers & Mixer Controls",
    image: castingGalleryImage("slurry-mixer", "front.webp"),
    images: [
      castingGalleryImage("slurry-mixer", "front.webp"),
      castingGalleryImage("slurry-mixer", "side.webp"),
    ],
    category: "casting",
    group: "shelling",
    tagline: "Versatile ceramic-slurry mixing with precise control.",
    desc: "Direct-drive power mixers with a choice of impellers for high-shear, high-flow or gentle hold mixing, paired with fixed-speed to fully programmable controls.",
    highlights: [
      "High-shear, high-flow or hold mixing",
      "Heavy-duty direct drive without gearbox",
      "Stainless, cast or engineering-plastic impellers",
      "Adjustable support and pivoting brackets",
      "Variable-speed operation",
      "Programmable mixing cycles",
    ],
    applications: ["Ceramic slurry tanks", "Manual and automated shell rooms"],
    specs: [
      { label: "Drive", value: "Direct drive" },
      { label: "Control", value: "DOL, VFD or programmable digital" },
      { label: "Programming", value: "Cycles, ramps, dual presets" },
      { label: "Panel", value: "Freestanding or wall-mounted" },
    ],
    specificationTables: officialMachineSpecifications["power-mixers-and-controls"],
  },
  {
    code: "SH.15",
    slug: "ic-series-robots",
    title: "IC-Series Shell Robots",
    image: "/productsimg/robots/robot-6-axis.jpg",
    category: "casting",
    group: "shelling",
    tagline: "Repeatable robotic shell handling from 130 to 2,300 kg.",
    desc: "Shell-building robots that dip, drain and stucco clusters through slurry tanks, sanders, fluidized beds and drying stations, using KUKA, Kawasaki, FANUC, ABB or Yaskawa arms.",
    highlights: [
      "Payloads from 130 kg to 2,300 kg",
      "Large working envelope",
      "High-torque wrist for stable shell handling",
      "Smooth servo-controlled motion",
      "Recipe-based, user-friendly programming",
      "Excellent repeatability",
    ],
    applications: ["Robotic shell building", "Aerospace and IGT shells", "Large clusters"],
    specs: [
      { label: "Payload", value: "130–2,300 kg" },
      { label: "Brands", value: "KUKA, Kawasaki, FANUC, ABB, Yaskawa" },
      { label: "Motion", value: "Digital servo control" },
      { label: "Options", value: "Slurry-level calibration, 7th axis, robot covers" },
    ],
    specificationTables: officialMachineSpecifications["ic-series-robot"],
  },
  {
    code: "SH.16",
    slug: "robot-gripper",
    title: "Robot Gripper",
    image: "/productsimg/robots/robot-6-axis.jpg",
    category: "casting",
    group: "shelling",
    tagline: "Pneumatic end-of-arm tooling for secure shell handling.",
    desc: "Pneumatic gripper that clamps Modtech shell hangers to the robot and allows continuous 360° rotation during shell building.",
    highlights: [
      "Pneumatic actuation",
      "Continuous 360° rotation",
      "Rigid mechanical interface",
      "High payload capability",
      "Heavy-duty modular construction",
      "Excellent repeatability",
    ],
    applications: ["Robotic shell building", "Shell hanger and wax tree handling"],
    specs: [
      { label: "Actuation", value: "Pneumatic" },
      { label: "Rotation", value: "Continuous 360°" },
      { label: "Interface", value: "Shell-hanger T-bar" },
      { label: "Options", value: "Mechanical lock, position sensors" },
    ],
    specificationTables: officialMachineSpecifications["robot-gripper"],
  },
  {
    code: "SH.17",
    slug: "shell-hangers",
    title: "Shell Hangers",
    image: castingProductImages.shellingSolution,
    category: "casting",
    group: "shelling",
    tagline: "Secure, flexible shell handling for robotic shell building.",
    desc: "Heavy-duty steel shell hangers on a T-bar that locks into the robot gripper, in standard or custom designs for different shell weights and geometries.",
    highlights: [
      "Single or multi-position configurations",
      "Simple, reliable attachment",
      "Heavy-duty steel construction",
      "Secure robot-gripper interface",
      "High repeatability and stability",
      "Custom designs available",
    ],
    applications: ["Robotic shell rooms", "Wide range of shell weights"],
    specs: [
      { label: "Construction", value: "Heavy-duty steel" },
      { label: "Interface", value: "T-bar to robot gripper" },
      { label: "Configuration", value: "Single or multi-position" },
      { label: "Options", value: "Wax adaptors, lock rings, lynch pins, custom T-bars" },
    ],
    specificationTables: officialMachineSpecifications["shell-hangers"],
  },
  // ---------- Ceramic injectors ----------
  {
    code: "CI.01",
    slug: "4-pillar-ceramic-injector",
    title: "4-Pillar Ceramic Injector",
    image: castingGalleryImage("4-pillar-ceramic-injector", "100t-front.webp"),
    images: [
      castingGalleryImage("4-pillar-ceramic-injector", "100t-front.webp"),
      castingGalleryImage("4-pillar-ceramic-injector", "50t-front.webp"),
      castingGalleryImage("4-pillar-ceramic-injector", "50t-side.webp"),
    ],
    category: "casting",
    group: "ceramic-injector",
    tagline: "Rigid 4-pillar ceramic core injection in 30T, 50T and 100T configurations.",
    desc: "Heavy-duty 4-pillar ceramic core injector with guarded working area, hydraulic clamping and HMI control. The published range covers 30T, 50T and 100T configurations.",
    highlights: [
      "4-pillar rigidity",
      "Full ceramic recirculation",
      "Heavy-duty tank and agitator",
      "Modular digital servo hydraulics",
      "Specific-purpose injection system",
      "Quick seal replacement and push-button purge",
      "Tank and injection system move together",
      "Hardened ceramic-contact parts",
      "Platen cooling channels and multiple die mounts",
      "Optional PLCS platen laser centering",
      "Heat-zone design that minimises heat loss",
      "CE-marked guarding and electrical system",
    ],
    applications: ["Aerospace turbine cores", "Complex internal geometries"],
    specs: [
      { label: "Clamp force", value: "30T – 100T" },
      { label: "Single-shot capacity", value: "1,500 – 3,500 cc" },
      { label: "Injection pressure", value: "5–70 bar" },
      { label: "Control", value: '15.6" touch screen' },
    ],
    specificationTables: officialMachineSpecifications["4-pillar-ceramic-injector"],
  },
  {
    code: "CI.02",
    slug: "c-frame-ceramic-injector",
    title: "C-Frame Ceramic Core Injector",
    image: castingGalleryImage("c-frame-ceramic-injector", "front.webp"),
    images: [castingGalleryImage("c-frame-ceramic-injector", "front.webp")],
    category: "casting",
    group: "ceramic-injector",
    tagline: "Open-frame ceramic injector for accessibility.",
    desc: "C-frame ceramic core injector providing open access for fast mould changes on medium-tonnage runs.",
    highlights: [
      "Open C-frame mould access",
      "Full ceramic recirculation",
      "Heavy-duty tank and agitator",
      "Modular digital servo hydraulics",
      "Specific-purpose injection system",
      "Quick seal replacement and push-button purge",
      "Tank and injection system move together",
      "Hardened ceramic-contact parts",
      "Platen cooling channels and multiple die mounts",
      "Optional PLCS platen laser centering",
      "Heat-zone design that minimises heat loss",
      "CE-marked guarding and electrical system",
    ],
    applications: ["Turbine cores", "Industrial ceramics"],
    specs: [
      { label: "Clamp force", value: "30T – 100T" },
      { label: "Single-shot capacity", value: "1,500 – 3,500 cc" },
      { label: "Injection pressure", value: "5–70 bar" },
      { label: "Control", value: '15.6" touch screen' },
    ],
    specificationTables: officialMachineSpecifications["c-frame-ceramic-injector"],
  },

  // ---------- Fettling ----------
  {
    code: "FT.01",
    slug: "cut-off",
    title: "Cut-off Machine",
    image: castingProductImages.cutOff,
    category: "casting",
    group: "fettling",
    tagline: "Precision gate cut-off for cast trees.",
    desc: "Industrial cut-off machine for separating castings from gates and runners with repeatable cut quality and operator safety.",
    highlights: [
      "Variable-speed abrasive cutting",
      "Servo-driven X and Y cutting head",
      "Five-axis workpiece manipulator",
      "Z-axis lift, tilt and full 360-degree workpiece rotation",
      "Hydraulic, part-specific clamping",
      "HMI control of blade speed and cutting pressure",
      "Spark, dust and fume arrestment provision",
      "Manual, semi-automatic or fully automatic operation",
      "Fully interlocked acoustic enclosure",
    ],
    applications: ["Foundry fettling rooms", "Post-cast processing"],
    specs: [
      { label: "Abrasive blade", value: "600–750 mm" },
      { label: "Cutting speed", value: "1,800–3,200 rpm · variable" },
      { label: "Optional main drive", value: "50 hp" },
      { label: "Working envelope", value: "600 × 600 × 600 mm" },
      { label: "Maximum part weight", value: "200 kg" },
      { label: "Table size", value: "920 × 700 mm" },
      { label: "Manipulator accuracy", value: "±1 mm" },
      { label: "Axis speed", value: "0.1–150 mm/sec" },
      { label: "Operation", value: "Manual / semi / fully automatic" },
      { label: "Control", value: "Interactive HMI and PLC" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=33",
  },
  {
    code: "FT.02",
    slug: "shell-knock-off",
    title: "Shell Knock-off Machine",
    image: castingGalleryImage("shell-knock-off", "front.webp"),
    images: [
      castingGalleryImage("shell-knock-off", "front.webp"),
      castingGalleryImage("shell-knock-off", "side.webp"),
      castingGalleryImage("shell-knock-off", "type-2-front.png"),
      castingGalleryImage("shell-knock-off", "type-2-side.png"),
    ],
    galleryCaptions: ["Type 1", "Type 1", "Type 2", "Type 2"],
    category: "casting",
    group: "fettling",
    tagline: "Pneumatic shell breaking after casting.",
    desc: "Enclosed vertical shell knock-off station with downward clamping, an adjustable pneumatic hammer and integrated dust extraction.",
    highlights: [
      "Vertical chipping process",
      "Downward mould clamping",
      "Sound-deadened dual-skin cabinet",
      "Double-glazed observation windows",
      "Automatic knock-off sequence",
      "Pneumatic-valve hammer adjustment",
      "Integrated dust extraction",
    ],
    applications: ["Post-pour fettling", "Shell de-coring"],
    specs: [
      { label: "Maximum mould size", value: "700 H × 400 W × 400 D mm" },
      { label: "Minimum mould size", value: "200 H × 150 W × 150 D mm" },
      { label: "Maximum mould weight", value: "100 kg" },
      { label: "Loading height", value: "780 mm" },
      { label: "Clamp cylinder stroke", value: "500 mm" },
      { label: "Maximum clamp force", value: "200 kg" },
      { label: "Hammer", value: "Pneumatic · 1,000 BPM adjustable" },
      { label: "Dust extraction", value: "Included" },
      { label: "Hammer count", value: "1" },
      { label: "Cycle", value: "Automatic" },
      { label: "Cabinet", value: "Sound-deadened dual skin with observation windows" },
      { label: "Operating pressure", value: "7 bar" },
      { label: "Pneumatic requirement", value: "46 CFM" },
      { label: "Electrical load", value: "1 kVA · 13 A · 380 V · 3 phase · 50 Hz" },
      { label: "Operational noise at 1 m", value: "No more than 120 dBA" },
    ],
    officialSourceUrl: "https://www.modtechworld.com/product-detail.php?id=34",
  },
];

const automationMachines: Machine[] = [
  {
    code: "RA.01",
    slug: "robotic-case-erector",
    title: "Robotic Case Erector",
    image: automationImages.caseErector,
    images: [
      automationImages.caseErector,
      automationImages.caseErectorFloor,
      automationImages.caseErectorOpen,
    ],
    category: "automation",
    group: "robotic",
    tagline: "Automate corrugated case erection and bottom sealing.",
    desc: "A six-axis robotic cell that handles multiple case magazines, forms bottom flaps and seals cases for a dependable start-of-line operation.",
    highlights: [
      "Repeatable case erection with minimal SKU changeover",
      "Six-axis robot with multiple case magazines",
      "Bottom-flap folding and case sealing",
      "Small footprint, high uptime and low maintenance",
      "Recipe control for multiple SKUs and lines",
      "Industry 4.0-enabled controls",
      "Interlocked guarding and safety doors",
      "Custom vacuum or mechanical robot gripper",
      "Ethernet connectivity for remote support",
      "Fully integrated design, build, installation and training",
    ],
    applications: ["FMCG", "Food & beverage", "Pharmaceutical", "Consumer goods"],
    specs: [
      { label: "Configuration", value: "Custom by case format" },
      { label: "Robot", value: "6-axis" },
      { label: "Control", value: "Touchscreen control system" },
      { label: "Case handling", value: "Multiple magazines and conveyors" },
      { label: "Sealing", value: "Top / bottom taping integration" },
      { label: "Safety", value: "Interlocked guarding and doors" },
      { label: "Gripper", value: "Vacuum / mechanical, product specific" },
      { label: "Support", value: "Ethernet enabled" },
    ],
    videos: [
      {
        youtubeId: "BuX7PRm1Q-0",
        title: "Modtech Random Case Erector, 12 CPM Speed",
      },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "Case range, throughput, utilities and footprint are engineered against the approved line requirement.",
    officialSourceUrl: "https://www.modtechworld.com/product-robotic-detail.php?id=45",
  },
  {
    code: "RA.02",
    slug: "robotic-case-packer",
    title: "Robotic Case Packer",
    image: automationImages.casePacker,
    images: [
      automationImages.casePacker,
      automationImages.casePackerFloor,
      automationImages.casePackerLine,
    ],
    category: "automation",
    group: "robotic",
    tagline: "Flexible robotic packing for multiple products and cases.",
    desc: "A turnkey box-filling cell with six-axis handling, product infeed, case sealing and optional labelling or coding peripherals.",
    highlights: [
      "Repeatable robotic box filling across multiple SKUs",
      "Adjustable tooling for a wide product-size range",
      "Automatic tool changers",
      "Operator pendant for recipes, diagnostics and errors",
      "Precise servo-controlled six-axis robot",
      "Integrated sealing, labelling and inkjet options",
      "Industry 4.0-enabled controls",
      "Interlocked guarding and safety doors",
      "Custom vacuum or mechanical gripper",
      "Ethernet remote-support module",
    ],
    applications: ["Food & beverage", "Pharmaceutical", "Personal care", "Household products"],
    specs: [
      { label: "Robot", value: "6-axis, application selected" },
      { label: "Formats", value: "Multi-SKU capable" },
      { label: "Integration", value: "Sealing, labelling & coding" },
      { label: "Product handling", value: "Adjustable tooling / automatic tool change" },
      { label: "Control", value: "Touchscreen recipes and diagnostics" },
      { label: "Conveyors", value: "Product infeed and box handling" },
      { label: "Safety", value: "Interlocked guarding and doors" },
      { label: "Support", value: "Ethernet enabled" },
    ],
    videos: [{ youtubeId: "c7oYzftZA8Y", title: "Modtech Robotics Case Packer" }],
    specificationStatus: "project-specific",
    specificationNote:
      "Product and case ranges, payload, cycle rate, utilities and footprint are engineered per project.",
    officialSourceUrl: "https://www.modtechworld.com/product-robotic-detail.php?id=46",
  },
  {
    code: "RA.03",
    slug: "robotic-palletizing",
    title: "Robotic Palletizing",
    image: automationImages.palletizer,
    images: [
      automationImages.palletizer,
      automationImages.palletizingFloor,
      automationImages.palletizingCell,
    ],
    category: "automation",
    group: "robotic",
    tagline: "Automatic pallet feeding, stacking and finished-stack output.",
    desc: "A configurable palletizing system designed around product geometry, cycle time, plant layout and required pallet pattern.",
    highlights: [
      "Fully automatic pallet feeding and stacking",
      "Reduces repetitive lifting, injury and fatigue",
      "Higher throughput and repeatable stack quality",
      "Multiple SKUs and infeed lines",
      "Configurable product pick quantity and pallet pattern",
      "Very low maintenance",
      "Industry 4.0-enabled monitoring",
      "Interlocked guarding and custom gripper",
      "Ethernet connectivity for remote support",
    ],
    applications: ["Cases", "Bags", "Tins", "Bales & sacks"],
    specs: [
      { label: "Layout", value: "Custom cell design" },
      { label: "Feeding", value: "Automatic pallet feeder" },
      { label: "Control", value: "Touchscreen control system" },
      { label: "Formats", value: "Multi-SKU and multi-line" },
      { label: "Conveyors", value: "Pallet and product infeed" },
      { label: "Stack pattern", value: "Project configurable" },
      { label: "Safety", value: "Interlocked guarding and doors" },
      { label: "Support", value: "Ethernet enabled" },
    ],
    videos: [
      {
        youtubeId: "TUrfLrsIYtk",
        title: "Modtech EasyyRCPa - Palletizer for Multiple Lines",
      },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "Robot payload and reach, pallet size, stack height, cycle rate, utilities and footprint are confirmed for the approved layout.",
    officialSourceUrl: "https://www.modtechworld.com/product-robotic-detail.php?id=44",
  },
  {
    code: "RA.04",
    slug: "robotic-pick-and-place",
    title: "Robotic Pick & Place",
    image: automationImages.pickPlaceRobotCell,
    images: [
      automationImages.pickPlaceRobotCell,
      automationImages.pickPlaceFloor,
      automationImages.pickPlaceBottles,
    ],
    category: "robotics",
    group: "robotic",
    tagline: "Vision-ready high-speed picking, sorting and handling.",
    desc: "Flexible robotic handling for picking, packing, sorting, defect removal, inspection and assembly across variable product flows.",
    highlights: [
      "High picking accuracy and repeatability",
      "High-speed mixed-product handling",
      "Vision-guided sorting and orientation",
      "Defect identification and separation",
      "Bin picking, assembly, packaging and inspection",
      "Industry 4.0-enabled controls",
      "Custom vacuum or mechanical gripper",
      "Conveyor and product-station integration",
      "Interlocked guarding and safety doors",
    ],
    applications: ["Bin picking", "Sorting", "Assembly", "Inspection"],
    specs: [
      { label: "Vision", value: "Camera and lighting as required" },
      { label: "Handling", value: "Custom end-of-arm tooling" },
      { label: "Control", value: "Touchscreen + robot controller" },
      { label: "Tracking", value: "Conveyor encoder integration available" },
      { label: "Conveyor", value: "Basic infeed included as required" },
      { label: "Safety", value: "Interlocked guarding and doors" },
      { label: "Integration", value: "Design, build, commissioning and training" },
    ],
    videos: [
      {
        youtubeId: "pwUt_JBN3Gs",
        title: "Vials Pick & Place With Pharma Grade Robot",
      },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "Robot payload, reach, repeatability, cycle rate, tooling and utilities are selected for the application.",
    officialSourceUrl: "https://www.modtechworld.com/product-robotic-detail.php?id=47",
  },
  {
    code: "RA.05",
    slug: "robotic-vision-system",
    title: "Vision System",
    image: automationImages.visionInspectionCell,
    images: [automationImages.visionInspectionCell, automationImages.visionInspection],
    category: "robotics",
    group: "robotic",
    tagline: "Give production cells reliable eyes and real-time decisions.",
    desc: "Vision systems combine cameras, purpose-built lighting and software to guide robots, inspect product quality and track parts in motion.",
    highlights: [
      "Product orientation and fill-level checking",
      "Barcode-print inspection",
      "OCR and OCV label verification",
      "Dent, scratch and surface-defect detection",
      "Part detection and conveyor-volume calculation",
      "In-process quality monitoring",
      "Accurate assembly alignment",
      "Vision-guided pick and place",
      "Moving-product conveyor tracking",
    ],
    applications: ["Packaging", "Traceability", "Quality inspection", "Assembly"],
    specs: [
      { label: "Camera", value: "Fixed or robot mounted" },
      { label: "Lighting", value: "Application specific" },
      { label: "Tracking", value: "Encoder integrated" },
      { label: "Software", value: "Position, orientation and inspection processing" },
      { label: "Verification", value: "Barcode · OCR · OCV · defect checks" },
      { label: "Calibration", value: "Vision-to-robot coordinate calibration" },
    ],
    specificationStatus: "project-specific",
    specificationNote:
      "Inspection rate, field of view, camera resolution, conveyor speed and lighting are confirmed after sample and line trials.",
    officialSourceUrl: "https://www.modtechworld.com/product-robotic-detail.php?id=48",
  },
];

// Public catalogue: both company divisions, with each physical machine listed once.
// Alternate angles and configuration photos live in the machine's `images` gallery.
// The legacy Modtech pages sometimes publish one technical-value list instead of a
// multi-model comparison. Convert those values to the same structured table shape
// so every official machine page presents its details consistently.
export const functionalities: Machine[] = [...castingMachines, ...automationMachines].map(
  (machine) => {
    if (machine.specificationTables?.length || !machine.officialSourceUrl) return machine;

    return {
      ...machine,
      specificationTables: publishedMachineSpecification(machine.specs, machine.officialSourceUrl),
    };
  },
);

export const machineDivision = (machine: Machine): Mode =>
  machine.category === "casting" ? "casting" : "robotics";

// Casting process flow, in the same order and grouping as the Investment Casting menu.
export const castingProcessFlow: { label: string; hash: ProductSection; slugs: string[] }[] = [
  {
    label: "Wax injectors & soluble wax",
    hash: "wax-injection-machines",
    slugs: [
      "4-pillar-wax-injector",
      "c-frame-wax-injector",
      "4-pillar-soluble-wax-injector",
      "c-frame-soluble-wax-injector",
      "automode-wax-injector",
      "manual-wax-injection-machine",
      "igt-4-pillar-wax-injector",
      "igt-c-frame-wax-injector",
    ],
  },
  {
    label: "Wax preparation & conditioning",
    hash: "wax-processing-conditioning",
    slugs: [
      "wax-extruder-standard",
      "wax-extruder-heavy-duty",
      "wax-melting-tank",
      "wax-conditioning-tank",
    ],
  },
  {
    label: "Ceramic injectors",
    hash: "ceramic-injectors",
    slugs: ["4-pillar-ceramic-injector", "c-frame-ceramic-injector"],
  },
  {
    label: "Wax Automation Shell",
    hash: "wax-room-automation",
    slugs: ["kawas", "wax-injection-cell"],
  },
  {
    label: "Robotic shelling line",
    hash: "shelling-solutions",
    slugs: [
      "vertical-sander",
      "fluidized-bed",
      "slurry-preparation-tank",
      "automated-shelling-solution",
      "high-shear-mixer",
      "wash-rinse-prewet-tanks",
      "kawas-2",
      "rotary-rainfall-sander",
      "stucco-elevator",
      "shell-drying-conveyor",
      "enclosed-drying-cabinet",
      "environmental-control-system",
      "mappek-shell-management-system",
      "dust-extraction-system",
      "power-mixers-and-controls",
      "ic-series-robots",
      "robot-gripper",
      "shell-hangers",
    ],
  },
  {
    label: "Fettling & post-cast",
    hash: "fettling-equipment",
    slugs: ["cut-off", "shell-knock-off"],
  },
];

export const processSteps = [
  {
    code: "01",
    name: "Consult",
    desc: "Understand your requirements",
    Icon: MessagesSquare,
  },
  {
    code: "02",
    name: "Engineer",
    desc: "Design your solution",
    Icon: PencilRuler,
  },
  {
    code: "03",
    name: "Build",
    desc: "Fabricate and assemble",
    Icon: Hammer,
  },
  {
    code: "04",
    name: "Automate",
    desc: "Integrate, test and commission",
    Icon: Bot,
  },
  {
    code: "05",
    name: "Support",
    desc: "Maintain and optimise",
    Icon: Headphones,
  },
];

export const news: Array<{
  tag: string;
  date: string;
  title: string;
  excerpt: string;
  image: string;
  imageWebp: string;
  category: Category;
}> = [
  {
    tag: "Casting",
    date: "JAN 2025",
    title: "Investment casting process engineering",
    excerpt:
      "A look at the controlled pouring and process discipline that support consistent investment-casting quality.",
    image: castingProcessImage,
    imageWebp: castingProcessImage,
    category: "casting",
  },
  {
    tag: "Robotics",
    date: "MAR 2025",
    title: "Six-axis welding cell deployed for a Tier-1 supplier",
    excerpt:
      "How a robotic welding cell raised yield by 28% and cut cycle time across the wax-to-shell process.",
    image: automationImages.machineTendingCnc,
    imageWebp: automationImages.machineTendingCnc,
    category: "robotics",
  },
  {
    tag: "Automation",
    date: "FEB 2025",
    title: "PLC-driven shelling line with vision-based QC",
    excerpt:
      "Modular conveyor + vision pipeline delivers hands-off shell building with closed-loop process control.",
    image: automationImages.visionInspection,
    imageWebp: automationImages.visionInspection,
    category: "automation",
  },
];

// Exhibitions & events — sourced from modtechworld.com (rights confirmed by owner).
export const exhibitions: Array<{ title: string; date: string; location: string; image: string }> =
  [
    {
      title: "ICI 71st Technical Conference & Equipment Expo",
      date: "Oct 2024",
      location: "Covington, KY · USA",
      image: automationImages.facility,
    },
    {
      title: "Investment Casting Institute Expo",
      date: "May 2025",
      location: "Atlanta, GA · USA",
      image: automationImages.palletizingLine,
    },
  ];

// Confirmed 2027 show calendar. Deliberately kept in code as well as the CMS so
// the announcement bar and the blogs hub always have a live target to point at,
// even before an editor adds the rows in the admin panel.
export const upcomingEventsIntro =
  "Modtech will be participating in the following upcoming events in 2027:";

export const upcomingEvents: Array<{
  title: string;
  date: string;
  location: string;
  image?: string;
}> = [
  {
    title: "EICF Dresden",
    date: "May 18th – 21st, 2027",
    location: "ICD, Dresden · Germany",
    image: "/events/eicf-dresden-logo.png",
  },
  {
    title: "Metal China, Diecasting China & Nonferrous China",
    date: "May 19th – 22nd, 2027",
    location: "NCEC, Tianjin · China",
    image: "/events/metal-china-2027.png",
  },
  {
    title: "LITMASH.RUSSIA & METALLURGY.RUSSIA",
    date: "June 8th – 10th, 2027",
    location: "VDNH Expo, Moscow · Russia",
    image: "/events/litmash-russia-2027.png",
  },
  {
    title: "GIFA, Dusseldorf",
    date: "June 21st – 25th, 2027",
    location: "Messe Düsseldorf · Germany",
    image: "/events/gifa-2027-poster.png",
  },
];

// Same announcement, shaped like a news row so the blogs hub can feature it
// alongside CMS posts without a second card component.
export const upcomingEventsStory: {
  tag: string;
  date: string;
  title: string;
  excerpt: string;
  body: string;
  image: string;
  imageWebp: string;
  category: Category;
} = {
  tag: "Events",
  date: "UPCOMING · 2027",
  title: "Meet Modtech at EICF Dresden and GIFA 2027",
  excerpt:
    "Modtech will be participating in EICF Dresden in Germany (May 18th – 21st, 2027) and GIFA, Dusseldorf (June 21st – 25th, 2027).",
  body: [
    "## Upcoming events",
    upcomingEventsIntro,
    upcomingEvents.map((event) => `- **${event.title}**: ${event.date}`).join("\n"),
    "Our engineers will be on the floor with investment casting machines, robotic automation cells and turnkey line integration — bring your part drawings and cycle-time targets and we will walk through the options with you.",
    "[Book a meeting with our team](/contact) ahead of the show, or see the full exhibition calendar on the [blogs hub](/blog#upcoming-events).",
  ].join("\n\n"),
  image: "/events/gifa-2027-poster.png",
  imageWebp: "/events/gifa-2027-poster.png",
  category: "automation",
};
