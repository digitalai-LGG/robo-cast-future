import { CalendarDays } from "lucide-react";
import { parseAnnouncement } from "@/lib/announcement";

/** Renders an announcement with its event names and dates emphasised. */
export function AnnouncementMessage({ message }: { message: string }) {
  return (
    <span className="announcement-message">
      {parseAnnouncement(message).map((part, index) => {
        switch (part.kind) {
          case "intro":
            return (
              <span key={index} className="announcement-intro">
                {part.text}
              </span>
            );
          case "event":
          case "strong":
            return (
              <span key={index} className="announcement-event">
                {part.text}
              </span>
            );
          case "date":
            return (
              <span key={index} className="announcement-date">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                {part.text}
              </span>
            );
          case "separator":
            return <span key={index} className="announcement-separator" aria-hidden="true" />;
          default:
            return <span key={index}>{part.text}</span>;
        }
      })}
    </span>
  );
}
