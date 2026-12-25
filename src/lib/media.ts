import { supabase } from "@/integrations/supabase/client";
import { DEMO_MODE } from "@/lib/demo-admin";

/** Public Supabase Storage bucket that holds admin-uploaded images and videos. */
export const MEDIA_BUCKET = "site-media";
export const MEDIA_MIGRATION = "0016_site_media_storage.sql";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_DEMO_IMAGE_BYTES = 2 * 1024 * 1024;

export type MediaKind = "image" | "video";

export const MEDIA_ACCEPT: Record<MediaKind, string> = {
  image: IMAGE_TYPES.join(","),
  video: VIDEO_TYPES.join(","),
};

function formatBytes(bytes: number) {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function safeFileName(name: string) {
  const base = name.replace(/\.[^.]+$/, "");
  return (
    base
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "file"
  );
}

function extensionFor(file: File) {
  const fromName = file.name.split(".").pop()?.toLowerCase();
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  return file.type.split("/")[1] ?? "bin";
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

export function validateMediaFile(file: File, kind: MediaKind) {
  const types = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES;
  if (!types.includes(file.type)) {
    return kind === "image"
      ? "Use a JPG, PNG, WebP, AVIF or GIF image."
      : "Use an MP4 or WebM video.";
  }
  const limit = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (file.size > limit) return `File is larger than ${formatBytes(limit)}. Compress it and retry.`;
  return null;
}

/**
 * Uploads a file to the public media bucket and returns its public URL.
 * In local demo mode small images are kept as data URLs in the browser.
 */
export async function uploadMedia(file: File, kind: MediaKind, folder: string) {
  const invalid = validateMediaFile(file, kind);
  if (invalid) throw new Error(invalid);

  if (DEMO_MODE) {
    if (kind === "video") throw new Error("Video upload needs the live Supabase connection.");
    if (file.size > MAX_DEMO_IMAGE_BYTES) {
      throw new Error("Local demo mode stores images in this browser: use an image under 2 MB.");
    }
    return readAsDataUrl(file);
  }

  const month = new Date().toISOString().slice(0, 7);
  const cleanFolder = folder.replace(/[^a-z0-9/_-]+/gi, "-").replace(/^\/+|\/+$/g, "") || "misc";
  const path = `${cleanFolder}/${month}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}.${extensionFor(file)}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("bucket not found")) {
      throw new Error(
        `Media storage is not set up yet. Apply migration ${MEDIA_MIGRATION} in Supabase, then retry.`,
      );
    }
    if (message.includes("row-level security") || message.includes("unauthorized")) {
      throw new Error("Your account is not allowed to upload media. Ask a Super Admin for access.");
    }
    throw new Error(`Upload failed: ${error.message}`);
  }
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** True for a site path, an http(s) URL or (demo only) an inline image. */
export function isMediaUrl(value: string) {
  return /^(\/[^/]|https?:\/\/|data:image\/)/i.test(value.trim());
}

export function isVideoFileUrl(value: string) {
  return /^(\/[^/]|https?:\/\/).+\.(mp4|webm)(\?.*)?$/i.test(value.trim());
}

/** Extracts an 11-character YouTube id from an id, watch, share, embed or shorts URL. */
export function parseYouTubeId(value: string) {
  const input = value.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return url.pathname.slice(1, 12) || null;
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const fromQuery = url.searchParams.get("v");
      if (fromQuery && /^[A-Za-z0-9_-]{11}$/.test(fromQuery)) return fromQuery;
      const match = url.pathname.match(/\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/);
      if (match) return match[1];
    }
  } catch {
    return null;
  }
  return null;
}

export type BackgroundVideoSource =
  { type: "youtube"; id: string } | { type: "file"; src: string } | { type: "none" };

export function backgroundVideoSource(value: string | undefined): BackgroundVideoSource {
  const input = (value ?? "").trim();
  if (!input) return { type: "none" };
  if (isVideoFileUrl(input)) return { type: "file", src: input };
  const id = parseYouTubeId(input);
  return id ? { type: "youtube", id } : { type: "none" };
}

function bundledAssetKey(url: string) {
  const path = url.split(/[?#]/)[0];
  const isBuilt = path.startsWith("/assets/");
  const isSource = path.includes("/src/assets/") || path.startsWith("/@fs/");
  if (!isBuilt && !isSource) return null;
  const fileName = path.split("/").pop() ?? "";
  const match = fileName.match(/^(.*)\.([a-z0-9]+)$/i);
  if (!match) return null;
  // Vite appends an 8-character content hash to built asset names.
  const name = isBuilt ? match[1].replace(/-[A-Za-z0-9_-]{8}$/, "") : match[1];
  return `${name}.${match[2].toLowerCase()}`;
}

/**
 * Bundled images get a new hashed URL on every build. A copy of such a URL
 * that was saved to the CMS breaks after the next deploy, so map it back to
 * the current URL of the same source file when one exists.
 */
export function resolveBundledAsset(url: string, candidates: readonly string[]) {
  if (!url || candidates.includes(url)) return url;
  const key = bundledAssetKey(url);
  if (!key) return url;
  const matches = candidates.filter((candidate) => bundledAssetKey(candidate) === key);
  return matches.length === 1 ? matches[0] : url;
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .filter((key) => (value as Record<string, unknown>)[key] !== undefined)
        .sort()
        .map((key) => [key, stableValue((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

/** Deep equality that ignores object key order (Postgres jsonb reorders keys). */
export function sameJson(left: unknown, right: unknown) {
  return JSON.stringify(stableValue(left)) === JSON.stringify(stableValue(right));
}
