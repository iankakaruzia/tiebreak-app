import { settlePollIfDue } from "@tiebreak-app/db/poll-writes";
import type { Option, Poll } from "@tiebreak-app/db/schema/polls";
import {
  insertPendingSuggestion,
  transitionSuggestion,
} from "@tiebreak-app/db/suggestions";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import type { Context } from "./context";
import { protectedProcedure, publicProcedure } from "./index";
import { isUniqueViolation } from "./polls";
import { buildCrew, buildRace, buildSettledReveal, isOnBallot } from "./race";

const suggestInput = z.object({
  pollId: z.string().min(1),
  label: z.string().trim().min(1).max(80),
  voterName: z.string().trim().min(1).max(60),
  voterAvatar: z.object({
    seed: z.string().min(1).max(60),
    tint: z.string().min(1).max(16),
  }),
  voterToken: z.string().min(1),
});

const isClosed = (poll: Pick<Poll, "status" | "closesAt">) =>
  poll.status === "settled" || poll.closesAt <= new Date();

const sameLabel = (left: string, right: string) =>
  left.trim().toLowerCase() === right.trim().toLowerCase();

const conflict = (message: string) =>
  new TRPCError({ code: "CONFLICT", message });

const alreadyWaiting = () => conflict("You already have a suggestion waiting.");

export const suggest = publicProcedure
  .input(suggestInput)
  .mutation(async ({ ctx, input }) => {
    const poll = await ctx.db.query.polls.findFirst({
      where: (polls, { eq }) => eq(polls.id, input.pollId),
      with: { options: true },
    });

    if (!poll) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
    }
    if (!poll.suggestionsEnabled) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Suggestions are off for this poll.",
      });
    }
    if (isClosed(poll)) {
      throw conflict("Voting has closed.");
    }
    if (
      poll.options.some(
        (option) =>
          (isOnBallot(option) || option.suggestionStatus === "pending") &&
          sameLabel(option.label, input.label),
      )
    ) {
      throw conflict("That one is already on the ballot.");
    }
    if (
      poll.options.some(
        (option) =>
          option.suggestionStatus === "pending" &&
          option.suggestedByToken === input.voterToken,
      )
    ) {
      throw alreadyWaiting();
    }

    const optionId = crypto.randomUUID();
    const inserted = await insertPendingSuggestion(ctx.db, {
      id: optionId,
      pollId: input.pollId,
      label: input.label,
      suggestedByName: input.voterName,
      suggestedByAvatar: input.voterAvatar,
      suggestedByToken: input.voterToken,
    }).catch((error: unknown) => {
      if (isUniqueViolation(error)) throw alreadyWaiting();
      throw error;
    });
    if (!inserted) {
      throw conflict("The poll changed. Try again.");
    }

    return { optionId, label: input.label };
  });

const notFound = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });

async function findOwnedPoll(ctx: Context, userId: string, pollId: string) {
  const poll = await ctx.db.query.polls.findFirst({
    where: (polls, { eq }) => eq(polls.id, pollId),
    with: {
      options: true,
      votes: {
        columns: {
          optionId: true,
          voterToken: true,
          voterName: true,
          voterAvatar: true,
          castAt: true,
        },
      },
    },
  });
  if (!poll || poll.creatorId !== userId) throw notFound();
  return poll;
}

const credit = (option: Option) =>
  option.suggestedByName && option.suggestedByAvatar
    ? { name: option.suggestedByName, avatar: option.suggestedByAvatar }
    : null;

export const getCreatorPoll = protectedProcedure
  .input(z.object({ pollId: z.string().min(1) }))
  .query(async ({ ctx, input }) => {
    const poll = await findOwnedPoll(ctx, ctx.session.user.id, input.pollId);
    if (poll.status === "open" && poll.closesAt <= new Date()) {
      await settlePollIfDue(ctx.db, poll.id);
    }
    const inOrder = poll.options.toSorted(
      (left, right) => left.displayOrder - right.displayOrder,
    );
    const status = isClosed(poll) ? ("settled" as const) : poll.status;

    return {
      id: poll.id,
      title: poll.title,
      status,
      closesAt: poll.closesAt.toISOString(),
      race: buildRace(poll.options, poll.votes),
      reveal:
        status === "settled"
          ? buildSettledReveal(poll.options, poll.votes, undefined, {
              title: poll.title,
              shareUrl: poll.shareUrl,
              creatorName: poll.creatorName,
              closesAt: poll.closesAt,
              settledAt: poll.settledAt,
            })
          : null,
      crew: buildCrew(poll.votes),
      pending: inOrder.flatMap((option) => {
        const suggestedBy = credit(option);
        return option.suggestionStatus === "pending" && suggestedBy
          ? [{ id: option.id, label: option.label, suggestedBy }]
          : [];
      }),
    };
  });

const TRANSITIONS = {
  approve: { from: "pending", to: "approved", requireOpenPoll: true },
  decline: { from: "pending", to: "declined", requireOpenPoll: false },
  restore: { from: "declined", to: "pending", requireOpenPoll: false },
} as const;

export const moderateSuggestion = protectedProcedure
  .input(
    z.object({
      pollId: z.string().min(1),
      optionId: z.string().min(1),
      action: z.enum(["approve", "decline", "restore"]),
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const poll = await findOwnedPoll(ctx, ctx.session.user.id, input.pollId);
    const option = poll.options.find(
      (item) => item.id === input.optionId && item.source === "suggestion",
    );
    if (!option) throw notFound();

    const transition = TRANSITIONS[input.action];
    const result = {
      optionId: option.id,
      label: option.label,
      suggestionStatus: transition.to,
    };
    if (option.suggestionStatus === transition.to) return result;
    if (option.suggestionStatus !== transition.from) {
      throw conflict("That suggestion was already ruled on.");
    }
    if (transition.requireOpenPoll && isClosed(poll)) {
      throw conflict("Voting has closed.");
    }

    const moved = await transitionSuggestion(ctx.db, {
      pollId: poll.id,
      optionId: option.id,
      ...transition,
    }).catch((error: unknown) => {
      if (isUniqueViolation(error)) {
        throw conflict(
          `${option.suggestedByName} has sent a newer suggestion.`,
        );
      }
      throw error;
    });
    if (!moved) throw conflict("That suggestion was already ruled on.");

    return result;
  });
