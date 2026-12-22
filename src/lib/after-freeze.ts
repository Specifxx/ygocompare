import { todayIso } from "@/lib/preorders";

/**
 * Google is still judging the December core update until the 25th, and until then no page of ours changes its template or its links.
 * What waits for that (the lists in release order, the links to the sale pages and the widgets, a release's launch board and alert) is in the
 * code and shows by itself from this day. Nothing before it. Once the day is past, this file and its uses can go.
 */
export const AFTER_FREEZE_FROM = "2026-12-26";

export const afterFreeze = (today: string = todayIso()): boolean => today >= AFTER_FREEZE_FROM;
