import type { Race } from "@tiebreak-app/api/race";

export type RaceVariant = "creator" | "voter";

/**
 * One tick per voter, lit for each voter behind the lead. Past the tick limit
 * the same share is drawn as one meter. Decorative: the numbers are in text.
 */
export function Tally({ race, variant }: { race: Race; variant: RaceVariant }) {
  if (race.lead.kind === "none") return null;
  const { backers } = race.lead;
  const height = variant === "creator" ? "h-3.5" : "h-3";

  if (race.tally === "meter") {
    return (
      <div
        aria-hidden="true"
        data-testid="tally"
        className={`overflow-hidden rounded-full bg-tangerine-deep ${height} ${variant === "creator" ? "mt-4" : "mt-3.5"}`}
      >
        <div
          className="h-full rounded-full bg-butter transition-[width] duration-300 motion-reduce:transition-none"
          style={{ width: `${(backers / race.totalVoters) * 100}%` }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="tally"
      className={`flex ${variant === "creator" ? "mt-4 gap-1.5" : "mt-3.5 gap-1"}`}
    >
      {Array.from({ length: race.totalVoters }, (_, index) => (
        <span
          key={index}
          className={`flex-1 transition-colors duration-300 motion-reduce:transition-none ${height} ${variant === "creator" ? "rounded" : "rounded-[3px]"} ${index < backers ? "bg-butter" : "bg-tangerine-deep"}`}
        />
      ))}
    </div>
  );
}
