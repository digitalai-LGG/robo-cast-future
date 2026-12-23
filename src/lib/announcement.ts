import { supabase } from "@/integrations/supabase/client";
import { DEMO_MODE, getDemoRows } from "@/lib/demo-admin";

export type Announcement = {
  id: number;
  message: string;
  redirect_url: string;
  is_visible: boolean;
  active_until: string | null;
  updated_at?: string;
};

export const DEFAULT_ANNOUNCEMENT: Announcement = {
  id: 1,
  message:
    "Modtech will be participating in the following upcoming events in 2027: EICF Dresden in Germany: May 10th – 13th, 2027 | GIFA, Dusseldorf: June 21st – 25th, 2027",
  redirect_url: "/blog#upcoming-events",
  is_visible: true,
  active_until: null,
};

export function isAnnouncementActive(
  announcement: Announcement | null | undefined,
  now = Date.now(),
) {
  if (!announcement?.is_visible || !announcement.message.trim()) return false;
  if (!announcement.active_until) return true;
  const end = new Date(announcement.active_until).getTime();
  return Number.isFinite(end) && end > now;
}

export type AnnouncementPart =
  | { kind: "intro"; text: string }
  | { kind: "event"; text: string }
  | { kind: "date"; text: string }
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "separator" };

const DATE_PATTERN =
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\b|\b\d{1,2}(st|nd|rd|th)?\b|\b(19|20)\d{2}\b/i;

/**
 * Splits an announcement into styled parts so the bar can emphasise the key
 * words without the editor writing any markup:
 *   "Intro: Event one: May 10th – 13th, 2027 | Event two: June 21st – 25th, 2027"
 * becomes intro → event → date → separator → event → date.
 * Text wrapped in **double asterisks** is always emphasised, so editors can
 * highlight other words by hand.
 */
export function parseAnnouncement(message: string): AnnouncementPart[] {
  const text = message.trim();
  if (!text) return [];

  if (text.includes("**")) {
    return text
      .split(/(\*\*[^*]+\*\*)/g)
      .filter(Boolean)
      .map((chunk) =>
        chunk.startsWith("**") && chunk.endsWith("**") && chunk.length > 4
          ? { kind: "strong" as const, text: chunk.slice(2, -2).trim() }
          : { kind: "text" as const, text: chunk },
      );
  }

  const parts: AnnouncementPart[] = [];
  text.split(/\s*\|\s*/).forEach((segment, index) => {
    if (!segment) return;
    if (index > 0) parts.push({ kind: "separator" });

    const pieces = segment.split(":");
    const last = pieces.length > 1 ? pieces[pieces.length - 1].trim() : "";
    if (pieces.length < 2 || !DATE_PATTERN.test(last)) {
      // No "name: date" shape; an intro ending in a colon is still an intro.
      parts.push({ kind: segment.trim().endsWith(":") ? "intro" : "text", text: segment.trim() });
      return;
    }

    const name = pieces[pieces.length - 2].trim();
    const intro = pieces.slice(0, -2).join(":").trim();
    if (intro) parts.push({ kind: "intro", text: intro });
    if (name) parts.push({ kind: "event", text: name });
    parts.push({ kind: "date", text: last });
  });
  return parts;
}

export function safeAnnouncementUrl(value: string) {
  const url = value.trim();
  if (!url) return undefined;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return undefined;
}

export async function fetchPublicAnnouncement(): Promise<Announcement | null> {
  if (DEMO_MODE) {
    const row = getDemoRows("announcement_bar")[0] as unknown as Announcement | undefined;
    const announcement = row ?? DEFAULT_ANNOUNCEMENT;
    return isAnnouncementActive(announcement) ? announcement : null;
  }

  const { data, error } = await supabase
    .from("announcement_bar")
    .select("id, message, redirect_url, is_visible, active_until, updated_at")
    .eq("id", 1)
    .maybeSingle();

  if (error) return DEFAULT_ANNOUNCEMENT;
  return data && isAnnouncementActive(data) ? data : null;
}
