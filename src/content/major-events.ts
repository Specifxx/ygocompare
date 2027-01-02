// The big events, typed by hand from Konami's own pages (read 2 January 2027). Add one only with the page that says it; an event
// leaves the page by itself the day after it ends.
import type { MajorEvent } from "@/lib/events/kit";

export const MAJOR_EVENTS: MajorEvent[] = [
  { name: "YCS Lima", start: "2027-02-05", end: "2027-02-07", city: "Lima", country: "PE", url: "https://www.yugioh-card.com/en/events-item/2027-ycs-lima/" },
  { name: "YCS Sydney", start: "2027-02-05", end: "2027-02-07", city: "Sydney", country: "AU", venue: "Grand Pavilion, Rosehill", url: "https://www.yugioh-card.com/eu/event/yu-gi-oh-championship-series-sydney-2027/" },
  { name: "YCS Santo Domingo", start: "2027-02-26", end: "2027-02-28", city: "Santo Domingo", country: "DO", url: "https://www.yugioh-card.com/en/events-item/2027-ycs-santo-domingo/" },
  { name: "Team YCS Veracruz", start: "2027-03-26", end: "2027-03-28", city: "Veracruz", country: "MX", url: "https://www.yugioh-card.com/en/events-item/2027-teamycs-veracruz/" },
];
