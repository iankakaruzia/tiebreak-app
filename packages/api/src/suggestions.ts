import type { Option, Poll } from "@tiebreak-app/db/schema/polls";
import { insertPendingSuggestion } from "@tiebreak-app/db/suggestions";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import type { Context } from "./context";
import { protectedProcedure, publicProcedure } from "./index";
import { isUniqueViolation } from "./polls";

const suggestInput = z.object({
  pollId: z.string().min(1),
  label: z.string().trim().min(1).max(80),
  voterName: z.string().trim().min(1),
  voterAvatar: z.object({ seed: z.string().min(1), tint: z.string().min(1) }),
  voterToken: z.string().min(1),
});

const isClosed = (poll: Pick<Poll, "status" | "closesAt">) =>
  poll.status === "settled" || poll.closesAt <= new Date();

const isOnBallot = (option: Option) =>
  option.source === "creator" || option.suggestionStatus === "approved";

const sameLabel = (left: string, right: string) =>
  left.trim().toLowerCase() === right.trim().toLowerCase();

const alreadyWaiting = () =>
  new TRPCError({
    code: "CONFLICT",
    message: "You already have a suggestion waiting.",
  });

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
      throw new TRPCError({ code: "CONFLICT", message: "Voting has closed." });
    }
    if (
      poll.options.some(
        (option) =>
          (isOnBallot(option) || option.suggestionStatus === "pending") &&
          sameLabel(option.label, input.label),
      )
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "That one is already on the ballot.",
      });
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
      throw new TRPCError({
        code: "CONFLICT",
        message: "The poll changed. Try again.",
      });
    }

    return { optionId, label: input.label };
  });

const notFound = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });

async function findOwnedPoll(ctx: Context, userId: string, pollId: string) {
  const poll = await ctx.db.query.polls.findFirst({
    where: (polls, { eq }) => eq(polls.id, pollId),
    with: { options: true, votes: { columns: { optionId: true } } },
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
    const inOrder = poll.options.toSorted(
      (left, right) => left.displayOrder - right.displayOrder,
    );

    return {
      id: poll.id,
      title: poll.title,
      status: isClosed(poll) ? ("settled" as const) : poll.status,
      closesAt: poll.closesAt.toISOString(),
      options: inOrder.filter(isOnBallot).map((option) => ({
        id: option.id,
        label: option.label,
        voteCount: poll.votes.filter((vote) => vote.optionId === option.id)
          .length,
        suggestedBy: credit(option),
      })),
      pending: inOrder.flatMap((option) => {
        const suggestedBy = credit(option);
        return option.suggestionStatus === "pending" && suggestedBy
          ? [{ id: option.id, label: option.label, suggestedBy }]
          : [];
      }),
    };
  });
