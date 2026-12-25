import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Film,
  ImageOff,
  ImagePlus,
  Link2,
  Loader2,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  Youtube,
} from "lucide-react";
import { toast } from "sonner";
import {
  backgroundVideoSource,
  isMediaUrl,
  MEDIA_ACCEPT,
  uploadMedia,
  type MediaKind,
} from "@/lib/media";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none ring-brand/30 transition focus:border-brand focus:ring-2";
const chipButton =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50";

function useUploader(kind: MediaKind, folder: string, onUploaded: (url: string) => void) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: FileList | File[] | null) {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    setUploading(true);
    try {
      for (const file of list) {
        const url = await uploadMedia(file, kind, folder);
        onUploaded(url);
      }
      toast.success(
        list.length === 1
          ? `${kind === "image" ? "Image" : "Video"} uploaded.`
          : `${list.length} images uploaded.`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    void uploadFiles(event.dataTransfer.files);
  }

  return { uploading, inputRef, uploadFiles, onDrop };
}

function FieldLabel({
  htmlFor,
  label,
  required,
  badge,
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="block font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
      >
        {label}
        {required && (
          <span className="ml-1 text-brand" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {badge}
    </div>
  );
}

function DefaultBadge({ isDefault }: { isDefault: boolean }) {
  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] ${isDefault ? "border-border text-muted-foreground" : "border-brand/40 bg-brand/10 text-brand"}`}
    >
      {isDefault ? "Default" : "Customized"}
    </span>
  );
}

type ImageFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  folder: string;
  defaultValue?: string;
  hint?: string;
  required?: boolean;
  allowClear?: boolean;
};

/** Single image picker: upload (click or drop), paste a URL, or reset to default. */
export function ImageField({
  label,
  value,
  onChange,
  folder,
  defaultValue,
  hint,
  required,
  allowClear = false,
}: ImageFieldProps) {
  const id = useId();
  const [broken, setBroken] = useState(false);
  const { uploading, inputRef, uploadFiles, onDrop } = useUploader("image", folder, (url) => {
    setBroken(false);
    onChange(url);
  });
  const current = value.trim();
  const showPreview = current && isMediaUrl(current) && !broken;
  const isDefault = defaultValue !== undefined && (!current || current === defaultValue);

  return (
    <div className="min-w-0">
      <FieldLabel
        htmlFor={id}
        label={label}
        required={required}
        badge={defaultValue !== undefined ? <DefaultBadge isDefault={isDefault} /> : undefined}
      />
      <div className="mt-2 grid gap-3 rounded-2xl border border-border bg-card/60 p-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
          disabled={uploading}
          className="group relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-[repeating-conic-gradient(hsl(0_0%_50%/0.08)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] text-muted-foreground transition hover:border-brand"
          aria-label={`Upload ${label}`}
        >
          {showPreview ? (
            <img
              src={current}
              alt=""
              onError={() => setBroken(true)}
              className="absolute inset-0 h-full w-full object-contain p-1"
            />
          ) : (
            <span className="grid justify-items-center gap-1.5 p-3 text-center text-[11px]">
              {broken ? <ImageOff className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}
              {broken ? "Image could not load" : "Click or drop image"}
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-carbon/75 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Upload className="h-3 w-3" /> Replace
          </span>
          {uploading && (
            <span className="absolute inset-0 grid place-items-center bg-carbon/60 text-white">
              <Loader2 className="h-6 w-6 animate-spin" />
            </span>
          )}
        </button>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              id={id}
              type="text"
              inputMode="url"
              value={isDefault ? "" : value}
              placeholder={
                defaultValue !== undefined
                  ? "Using the default image. Upload or paste a URL to replace it."
                  : "https://… or /path/to/image.webp"
              }
              onChange={(event) => {
                setBroken(false);
                const next = event.target.value;
                onChange(!next.trim() && defaultValue !== undefined ? defaultValue : next);
              }}
              className={`${inputClass} pl-9 font-mono text-xs`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className={`${chipButton} border-brand/50 text-brand`}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Upload image
            </button>
            {defaultValue !== undefined && !isDefault && (
              <button type="button" onClick={() => onChange(defaultValue)} className={chipButton}>
                <RotateCcw className="h-3.5 w-3.5" /> Use default
              </button>
            )}
            {allowClear && current && (
              <button type="button" onClick={() => onChange("")} className={chipButton}>
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {hint ? `${hint} ` : ""}JPG, PNG, WebP or AVIF up to 8 MB. Landscape images work best.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={MEDIA_ACCEPT.image}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void uploadFiles(event.target.files)}
        />
      </div>
    </div>
  );
}

type VideoFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  folder: string;
  defaultValue?: string;
  hint?: string;
};

/** Background video: a YouTube link/id, or an uploaded MP4/WebM file. */
export function VideoField({
  label,
  value,
  onChange,
  folder,
  defaultValue,
  hint,
}: VideoFieldProps) {
  const id = useId();
  const { uploading, inputRef, uploadFiles, onDrop } = useUploader("video", folder, onChange);
  const source = backgroundVideoSource(value);
  const isDefault = defaultValue !== undefined && (!value.trim() || value.trim() === defaultValue);

  return (
    <div className="min-w-0">
      <FieldLabel
        htmlFor={id}
        label={label}
        badge={defaultValue !== undefined ? <DefaultBadge isDefault={isDefault} /> : undefined}
      />
      <div
        className="mt-2 grid gap-3 rounded-2xl border border-border bg-card/60 p-3 sm:grid-cols-[14rem_minmax(0,1fr)]"
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-carbon">
          {source.type === "youtube" ? (
            <>
              <img
                src={`https://i.ytimg.com/vi/${source.id}/hqdefault.jpg`}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
              <a
                href={`https://www.youtube.com/watch?v=${source.id}`}
                target="_blank"
                rel="noreferrer"
                className="absolute inset-0 grid place-items-center bg-carbon/30 text-white transition hover:bg-carbon/10"
                aria-label="Open video on YouTube"
              >
                <Youtube className="h-9 w-9 drop-shadow" />
              </a>
            </>
          ) : source.type === "file" ? (
            <video
              key={source.src}
              src={source.src}
              muted
              controls
              playsInline
              preload="metadata"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center p-3 text-center text-[11px] text-white/70">
              <span className="grid justify-items-center gap-1.5">
                <Film className="h-5 w-5" />
                {value.trim() ? "Not a valid YouTube link or video file" : "No video"}
              </span>
            </span>
          )}
          {uploading && (
            <span className="absolute inset-0 grid place-items-center bg-carbon/70 text-white">
              <Loader2 className="h-6 w-6 animate-spin" />
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="relative">
            <Youtube className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              id={id}
              type="text"
              inputMode="url"
              value={value}
              placeholder="YouTube link or uploaded .mp4 URL"
              onChange={(event) => onChange(event.target.value)}
              className={`${inputClass} pl-9 font-mono text-xs`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className={`${chipButton} border-brand/50 text-brand`}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Upload MP4
            </button>
            {defaultValue !== undefined && !isDefault && (
              <button type="button" onClick={() => onChange(defaultValue)} className={chipButton}>
                <RotateCcw className="h-3.5 w-3.5" /> Use default
              </button>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {hint ? `${hint} ` : ""}Paste any YouTube link (watch, share or Shorts), or upload a
            silent MP4/WebM up to 50 MB. Videos always play muted and looped.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={MEDIA_ACCEPT.video}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void uploadFiles(event.target.files)}
        />
      </div>
    </div>
  );
}

export type GalleryItem = { url: string; caption: string };

type GalleryFieldProps = {
  label: string;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  folder: string;
  mainImage?: string;
  onSetMain?: (url: string) => void;
  isDefault?: boolean;
  onReset?: () => void;
  hint?: string;
};

/** Ordered image gallery with captions, upload, reorder and remove. */
export function GalleryField({
  label,
  items,
  onChange,
  folder,
  mainImage,
  onSetMain,
  isDefault,
  onReset,
  hint,
}: GalleryFieldProps) {
  const id = useId();
  const [urlDraft, setUrlDraft] = useState("");
  const latest = useRef(items);
  latest.current = items;
  const { uploading, inputRef, uploadFiles, onDrop } = useUploader("image", folder, (url) => {
    const next = [...latest.current, { url, caption: "" }];
    latest.current = next;
    onChange(next);
  });

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function addUrl() {
    const url = urlDraft.trim();
    if (!isMediaUrl(url)) {
      toast.error("Enter a site path (/…) or an http(s) image URL.");
      return;
    }
    onChange([...items, { url, caption: "" }]);
    setUrlDraft("");
  }

  return (
    <div className="min-w-0">
      <FieldLabel
        htmlFor={id}
        label={label}
        badge={isDefault !== undefined ? <DefaultBadge isDefault={isDefault} /> : undefined}
      />
      <div
        className="mt-2 rounded-2xl border border-border bg-card/60 p-3"
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
            No gallery images. The main image is shown on its own.
          </p>
        ) : (
          <ol className="grid gap-3 sm:grid-cols-2">
            {items.map((item, index) => {
              const isMain = Boolean(mainImage) && item.url === mainImage;
              return (
                <li
                  key={`${item.url}-${index}`}
                  className={`overflow-hidden rounded-xl border bg-background ${isMain ? "border-brand/60" : "border-border"}`}
                >
                  <div className="relative aspect-[4/3] bg-[repeating-conic-gradient(hsl(0_0%_50%/0.08)_0%_25%,transparent_0%_50%)] bg-[length:16px_16px]">
                    {isMediaUrl(item.url) ? (
                      <img
                        src={item.url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-contain p-1"
                      />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center text-muted-foreground">
                        <ImageOff className="h-5 w-5" />
                      </span>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-carbon/75 px-2 py-0.5 font-mono text-[9px] text-white">
                      {index + 1}
                    </span>
                    {isMain && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-brand-foreground">
                        <Star className="h-2.5 w-2.5" /> Main
                      </span>
                    )}
                  </div>
                  <div className="grid gap-2 p-2.5">
                    <input
                      type="text"
                      value={item.caption}
                      placeholder="Caption (optional)"
                      aria-label={`Caption for image ${index + 1}`}
                      onChange={(event) =>
                        onChange(
                          items.map((current, itemIndex) =>
                            itemIndex === index
                              ? { ...current, caption: event.target.value }
                              : current,
                          ),
                        )
                      }
                      className={`${inputClass} py-2 text-xs`}
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-30"
                        aria-label={`Move image ${index + 1} earlier`}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === items.length - 1}
                        onClick={() => move(index, 1)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-brand hover:text-brand disabled:opacity-30"
                        aria-label={`Move image ${index + 1} later`}
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      {onSetMain && !isMain && (
                        <button
                          type="button"
                          onClick={() => onSetMain(item.url)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-2.5 font-mono text-[8px] uppercase tracking-[0.12em] text-muted-foreground transition hover:border-brand hover:text-brand"
                        >
                          <Star className="h-3 w-3" /> Set main
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onChange(items.filter((_, itemIndex) => itemIndex !== index))
                        }
                        className="ml-auto grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-destructive hover:text-destructive"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className={`${chipButton} justify-center border-brand/50 text-brand`}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Upload images
          </button>
          <div className="flex min-w-0 flex-1 gap-2">
            <input
              id={id}
              type="text"
              inputMode="url"
              value={urlDraft}
              placeholder="…or paste an image URL"
              onChange={(event) => setUrlDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addUrl();
                }
              }}
              className={`${inputClass} min-w-0 py-2 font-mono text-xs`}
            />
            <button
              type="button"
              onClick={addUrl}
              disabled={!urlDraft.trim()}
              className={chipButton}
            >
              Add
            </button>
          </div>
          {onReset && isDefault === false && (
            <button type="button" onClick={onReset} className={chipButton}>
              <RotateCcw className="h-3.5 w-3.5" /> Use default
            </button>
          )}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          {hint ? `${hint} ` : ""}Drop several images here to upload them at once. The order here is
          the order on the product page.
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={MEDIA_ACCEPT.image}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => void uploadFiles(event.target.files)}
        />
      </div>
    </div>
  );
}
