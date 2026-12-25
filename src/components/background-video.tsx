import { useEffect, useState } from "react";
import { YouTubeBackground } from "@/components/youtube-background";
import { backgroundVideoSource } from "@/lib/media";

type BackgroundVideoProps = {
  /** A YouTube link or id, or an uploaded MP4/WebM URL, as saved in the admin. */
  video: string;
  title: string;
  posterSrc?: string;
  startAt?: number | string;
  className?: string;
  fallbackClassName?: string;
  fallbackImageClassName?: string;
  priority?: boolean;
  playingClassName?: string;
};

/**
 * Admin-editable background film. YouTube links use the existing muted YouTube
 * player; uploaded files play as a native muted loop. Both fall back to the
 * poster for reduced-motion and Data Saver visitors.
 */
export function BackgroundVideo({
  video,
  title,
  posterSrc,
  startAt = 0,
  className = "",
  fallbackClassName = "",
  fallbackImageClassName = "object-cover",
  priority = false,
  playingClassName = "opacity-80",
}: BackgroundVideoProps) {
  const source = backgroundVideoSource(video);
  const start = Math.max(0, Number(startAt) || 0);

  if (source.type === "youtube") {
    return (
      <YouTubeBackground
        key={source.id}
        videoId={source.id}
        title={title}
        className={className}
        fallbackImageSrc={posterSrc}
        fallbackClassName={fallbackClassName}
        fallbackImageClassName={fallbackImageClassName}
        priority={priority}
        startAt={start}
        playingClassName={playingClassName}
      />
    );
  }

  return (
    <NativeBackgroundVideo
      src={source.type === "file" ? source.src : undefined}
      posterSrc={posterSrc}
      className={className}
      fallbackClassName={fallbackClassName}
      fallbackImageClassName={fallbackImageClassName}
      priority={priority}
      playingClassName={playingClassName}
    />
  );
}

function NativeBackgroundVideo({
  src,
  posterSrc,
  className,
  fallbackClassName,
  fallbackImageClassName,
  priority,
  playingClassName,
}: {
  src?: string;
  posterSrc?: string;
  className: string;
  fallbackClassName: string;
  fallbackImageClassName: string;
  priority: boolean;
  playingClassName: string;
}) {
  const [canPlay, setCanPlay] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection;
      setCanPlay(!reducedMotion.matches && connection?.saveData !== true);
    };
    update();
    reducedMotion.addEventListener("change", update);
    return () => reducedMotion.removeEventListener("change", update);
  }, []);

  useEffect(() => setPlaying(false), [src]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden bg-carbon ${className}`}
      aria-hidden="true"
    >
      {posterSrc && (
        <div
          className={`absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none ${playing ? "opacity-0" : "opacity-100"} ${fallbackClassName}`}
        >
          <img
            src={posterSrc}
            alt=""
            loading={priority ? "eager" : "lazy"}
            className={`absolute inset-0 h-full w-full ${fallbackImageClassName}`}
          />
        </div>
      )}
      {src && canPlay && (
        <video
          key={src}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          controls={false}
          preload={priority ? "auto" : "metadata"}
          poster={posterSrc}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? playingClassName : "opacity-0"}`}
          src={src}
        />
      )}
    </div>
  );
}
