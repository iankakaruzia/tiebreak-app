import { Button } from "@tiebreak-app/ui/components/button";

import { getAvatarUrl } from "../../p/[pollId]/vote-helpers";

const focusRing =
  "focus-visible:outline-[3px] focus-visible:outline-teal focus-visible:outline-offset-2";

export type PendingSuggestionData = {
  id: string;
  label: string;
  suggestedBy: { name: string; avatar: { seed: string; tint: string } };
};

export function PendingSuggestion({
  suggestion,
  busy,
  onApprove,
  onDecline,
}: {
  suggestion: PendingSuggestionData;
  busy: boolean;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const { name, avatar } = suggestion.suggestedBy;

  return (
    <section
      id={`pending-${suggestion.id}`}
      tabIndex={-1}
      aria-label={`Suggestion from ${name}`}
      className={`relative mt-[22px] rounded-[22px] border-[2.5px] border-cocoa bg-card px-6 py-5 ${focusRing}`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-[13px] left-[34px] size-[22px] rotate-45 rounded-tl-[3px] border-cocoa border-t-[2.5px] border-l-[2.5px] bg-card"
      />
      <div className="flex flex-wrap items-center gap-[18px]">
        {/* biome-ignore lint/performance/noImgElement: DiceBear SVG avatar */}
        <img
          alt=""
          width={50}
          height={50}
          className="size-[50px] flex-none rounded-full border-[2.5px] border-cocoa"
          style={{ backgroundColor: `#${avatar.tint}` }}
          src={getAvatarUrl(avatar.seed, avatar.tint)}
        />
        <div className="min-w-0 flex-[1_1_15rem]">
          <p className="font-body font-extrabold text-[1.0625rem]">
            {name} suggested: “{suggestion.label}”
          </p>
          <p className="mt-[5px] text-pretty font-body text-[0.9375rem] text-cocoa-soft">
            Approve it and it joins with 0 votes — your call, house rules
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            disabled={busy}
            focusableWhenDisabled
            className={`min-h-11 border-[2.5px] bg-teal px-[26px] font-body font-bold text-[0.9375rem] text-cream shadow-press-teal hover:bg-teal-deep ${focusRing}`}
            onClick={onApprove}
          >
            Add it
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            focusableWhenDisabled
            className={`min-h-11 border-[2.5px] px-[22px] font-body font-bold text-[0.9375rem] ${focusRing}`}
            onClick={onDecline}
          >
            Not this time
          </Button>
        </div>
      </div>
    </section>
  );
}
