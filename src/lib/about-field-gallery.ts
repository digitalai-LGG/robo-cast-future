export type AboutFieldPhoto = {
  id: string;
  title: string;
  description: string;
  image_url: string;
  alt_text: string;
};

const defaultPhotos: AboutFieldPhoto[] = [
  {
    id: "commissioning",
    title: "Commissioning together",
    description: "Hands-on support from installation to production readiness.",
    image_url: "/gallery/customer-visits/international-machine-commissioning.webp",
    alt_text: "Modtech engineers and customers beside a commissioned machine",
  },
  {
    id: "collaboration",
    title: "Technical collaboration",
    description: "Working alongside customers on practical factory solutions.",
    image_url: "/gallery/customer-visits/international-technical-collaboration.webp",
    alt_text: "Modtech team and international partners on a factory floor",
  },
  {
    id: "machine-visit",
    title: "Customer machine visits",
    description: "Real equipment and conversations where the systems are used.",
    image_url: "/gallery/customer-visits/uk-customer-machine-visit.webp",
    alt_text: "Modtech representatives with customers in front of a casting machine",
  },
  {
    id: "site-installation",
    title: "On-site installation",
    description: "Engineering teams bringing a new machine into service.",
    image_url: "/gallery/customer-visits/customer-site-installation.webp",
    alt_text: "Modtech and customer teams beside installed machinery",
  },
  {
    id: "global-partnerships",
    title: "Global partnerships",
    description: "Building long-term relationships through direct collaboration.",
    image_url: "/gallery/customer-visits/thailand-customer-visit.webp",
    alt_text: "Modtech representatives with a customer team in Thailand",
  },
  {
    id: "team-office-entrance",
    title: "Our team",
    description: "At the Modtech office entrance.",
    image_url: "/about/portrait/team-01.jpg",
    alt_text: "Modtech team standing at the office entrance under the Modtech sign",
  },
  {
    id: "team-machine-site",
    title: "On the machine",
    description: "Engineers beside a MOD-100T-4P machine on site.",
    image_url: "/about/portrait/team-02.jpg",
    alt_text: "Modtech and partner engineers in front of a MOD-100T-4P machine",
  },
  {
    id: "team-workshop",
    title: "Partner workshop",
    description: "Team beside a production machine at a partner workshop.",
    image_url: "/about/portrait/team-03.jpg",
    alt_text: "Team standing beside a green production machine in a workshop",
  },
  {
    id: "team-dinner",
    title: "Partner dinner",
    description: "Team dinner with international partners.",
    image_url: "/about/portrait/team-04.jpg",
    alt_text: "Modtech team and international partners at a dinner",
  },
  {
    id: "team-partner-facility",
    title: "Partner facility visit",
    description: "Team visit at a partner's facility.",
    image_url: "/about/portrait/team-05.jpg",
    alt_text: "Modtech team at a partner facility entrance",
  },
  {
    id: "team-trade-fair",
    title: "Trade fair",
    description: "Team at a trade-fair stand.",
    image_url: "/about/portrait/team-06.jpg",
    alt_text: "Modtech team at a trade-fair stand",
  },
  {
    id: "team-mod-50t",
    title: "MOD-50T press",
    description: "Team with a MOD-50T-4P-W press at a partner site.",
    image_url: "/about/portrait/team-07.jpg",
    alt_text: "Team standing in front of a MOD-50T-4P-W press",
  },
  {
    id: "team-msm-thailand",
    title: "Visit in Thailand",
    description: "Team visit at MSM Thailand.",
    image_url: "/about/portrait/team-08.jpg",
    alt_text: "Modtech team at the MSM Thailand welcome area",
  },
  {
    id: "team-partner-machine",
    title: "Partner machine",
    description: "Team with a Modtech machine at a partner facility.",
    image_url: "/about/portrait/team-09.jpg",
    alt_text: "Modtech team standing beside a Modtech machine at a partner facility",
  },
];

export function isAboutPhotoUrl(value: string) {
  // data:image is only produced by local demo uploads; live uploads return https URLs.
  return /^(\/[^/]|https:\/\/[^/]+|data:image\/)/i.test(value.trim());
}

export function parseAboutFieldGallery(content: Record<string, string>): AboutFieldPhoto[] {
  const raw = content.field_gallery;
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter(
            (item): item is Record<string, unknown> => Boolean(item) && typeof item === "object",
          )
          .map((item, index) => ({
            id: String(item.id || `field-photo-${index}`),
            title: String(item.title || ""),
            description: String(item.description || ""),
            image_url: String(item.image_url || ""),
            alt_text: String(item.alt_text || ""),
          }));
      }
    } catch {
      // Older content may not have a structured gallery yet.
    }
  }

  return defaultPhotos.map((photo, index) => ({
    ...photo,
    image_url: content[`about_photo_${index + 1}`] || photo.image_url,
  }));
}

/** The built-in gallery already has 14 photos, so the limit must stay above that. */
export const ABOUT_FIELD_GALLERY_MAX = 24;

export function validateAboutFieldGallery(photos: AboutFieldPhoto[]): string | null {
  if (photos.length > ABOUT_FIELD_GALLERY_MAX)
    return `Keep the field gallery to ${ABOUT_FIELD_GALLERY_MAX} images or fewer.`;
  if (new Set(photos.map((photo) => photo.id)).size !== photos.length)
    return "Each field gallery image needs a unique ID.";
  for (const [index, photo] of photos.entries()) {
    if (!photo.title.trim()) return `Image ${index + 1} needs a title.`;
    if (!isAboutPhotoUrl(photo.image_url))
      return `Image ${index + 1} needs a site path or an https URL.`;
    if (!photo.alt_text.trim()) return `Image ${index + 1} needs descriptive alt text.`;
    if (photo.title.length > 100 || photo.alt_text.length > 180 || photo.description.length > 240)
      return `Image ${index + 1} has text that is too long.`;
  }
  return null;
}

export function serializeAboutFieldGallery(photos: AboutFieldPhoto[]) {
  return JSON.stringify(
    photos.map((photo) => ({
      ...photo,
      title: photo.title.trim(),
      description: photo.description.trim(),
      image_url: photo.image_url.trim(),
      alt_text: photo.alt_text.trim(),
    })),
  );
}
