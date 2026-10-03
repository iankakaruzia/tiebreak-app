import type { RaceOption } from "@tiebreak-app/api/race";

import { getAvatarUrl } from "@/app/p/[pollId]/vote-helpers";

export function SuggesterFace({
  suggestedBy,
  className,
}: {
  suggestedBy: NonNullable<RaceOption["suggestedBy"]>;
  className: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 rounded-full border-cocoa bg-center bg-cover ${className}`}
      style={{
        backgroundColor: `#${suggestedBy.avatar.tint}`,
        backgroundImage: `url(${getAvatarUrl(suggestedBy.avatar.seed, suggestedBy.avatar.tint)})`,
      }}
    />
  );
}

export function YourVote({ className = "" }: { className?: string }) {
  return (
    <p
      className={`inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 font-display font-extrabold text-[0.75rem] text-cocoa uppercase tracking-[0.06em] ${className}`}
    >
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-teal"
      >
        <path d="M4 13l5 5L20 6" />
      </svg>
      Your vote
    </p>
  );
}
