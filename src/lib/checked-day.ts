// The day a page's prices were read, in the words its first line uses (lib/answer-lines.ts). One place, so no page dates itself.
import { meta } from "@/lib/data";

/** "22 December 2026", from the import's own time (UTC); null when there is none, never guessed. */
export function checkedDay(): string | null {
  const at = Date.parse(meta()?.updatedAt ?? "");
  return Number.isFinite(at) ? new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
}
