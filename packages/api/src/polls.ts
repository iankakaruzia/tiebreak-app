import { options, polls, votes } from "@tiebreak-app/db/schema/polls";
import { TRPCError } from "@trpc/server";
import { sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure, publicProcedure } from "./index";

const createPollInput = z
  .object({
    title: z.string().trim().min(1),
    options: z
      .array(z.string().trim().min(1))
      .min(2)
      .max(10)
      .refine(
        (values) =>
          new Set(values.map((value) => value.toLowerCase())).size ===
          values.length,
        "Options must be unique",
      ),
    closesAt: z.string().datetime({ offset: true }),
    type: z.enum(["single", "multi"]),
    maxChoices: z.number().int().positive(),
    suggestionsEnabled: z.boolean(),
  })
  .superRefine((value, context) => {
    const closesAt = new Date(value.closesAt);
    if (closesAt <= new Date()) {
      context.addIssue({
        code: "custom",
        path: ["closesAt"],
        message: "Closing time must be in the future",
      });
    }

    if (value.type === "single" && value.maxChoices !== 1) {
      context.addIssue({
        code: "custom",
        path: ["maxChoices"],
        message: "Single-choice polls allow one choice",
      });
    }

    if (value.type === "multi" && value.maxChoices > value.options.length) {
      context.addIssue({
        code: "custom",
        path: ["maxChoices"],
        message: "Choice limit cannot exceed the option count",
      });
    }

    if (value.type === "multi" && value.maxChoices < 2) {
      context.addIssue({
        code: "custom",
        path: ["maxChoices"],
        message: "Pick-up-to-N polls require at least two choices",
      });
    }
  });

export const createPoll = protectedProcedure
  .input(createPollInput)
  .mutation(async ({ ctx, input }) => {
    const id = crypto.randomUUID();
    const createdAt = new Date();
    const closesAt = new Date(input.closesAt);
    const shareUrl = new URL(`/p/${id}`, ctx.origin).toString();
    const creatorAvatar = { seed: ctx.session.user.name, tint: "cbe2d8" };

    await ctx.db.transaction(async (transaction) => {
      await transaction.insert(polls).values({
        id,
        creatorId: ctx.session.user.id,
        creatorName: ctx.session.user.name,
        creatorAvatar,
        title: input.title,
        type: input.type,
        maxChoices: input.maxChoices,
        suggestionsEnabled: input.suggestionsEnabled,
        status: "open",
        createdAt,
        closesAt,
        settledAt: null,
        shareUrl,
      });

      await transaction.insert(options).values(
        input.options.map((label, displayOrder) => ({
          id: crypto.randomUUID(),
          pollId: id,
          label,
          source: "creator" as const,
          displayOrder,
          suggestionStatus: null,
          suggestedByName: null,
          suggestedByAvatar: null,
        })),
      );
    });

    return {
      id,
      title: input.title,
      shareUrl,
      closesAt: closesAt.toISOString(),
    };
  });

const votePageInput = z.object({
  pollId: z.string().min(1),
  voterToken: z.string().min(1),
});

const voterAvatarInput = z.object({
  seed: z.string().min(1),
  tint: z.string().min(1),
});

const castVoteInput = z.object({
  pollId: z.string().min(1),
  optionId: z.string().min(1),
  voterName: z.string().trim().min(1),
  voterAvatar: voterAvatarInput,
  voterToken: z.string().min(1),
});

export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const candidate = error as { code?: unknown; cause?: unknown };
  return candidate.code === "23505" || isUniqueViolation(candidate.cause);
}

export const getVotePage = publicProcedure
  .input(votePageInput)
  .query(async ({ ctx, input }) => {
    const poll = await ctx.db.query.polls.findFirst({
      where: (polls, { eq }) => eq(polls.id, input.pollId),
      with: { options: true },
    });

    if (!poll) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
    }

    const alreadyVoted = Boolean(
      await ctx.db.query.votes.findFirst({
        where: (votes, { and, eq }) =>
          and(
            eq(votes.pollId, input.pollId),
            eq(votes.voterToken, input.voterToken),
          ),
        columns: { id: true },
      }),
    );
    const isExpired = poll.closesAt <= new Date();

    return {
      poll: {
        id: poll.id,
        creatorName: poll.creatorName,
        creatorAvatar: poll.creatorAvatar,
        title: poll.title,
        type: poll.type,
        maxChoices: poll.maxChoices,
        suggestionsEnabled: poll.suggestionsEnabled,
        status: isExpired && poll.status === "open" ? "settled" : poll.status,
        closesAt: poll.closesAt,
        options: poll.options
          .filter(
            (option) =>
              option.source === "creator" ||
              option.suggestionStatus === "approved",
          )
          .map((option) => ({
            id: option.id,
            label: option.label,
            displayOrder: option.displayOrder,
          })),
      },
      alreadyVoted,
      mySuggestion:
        poll.options
          .filter(
            (option) =>
              option.suggestionStatus === "pending" &&
              option.suggestedByToken === input.voterToken,
          )
          .map((option) => ({ label: option.label }))[0] ?? null,
    };
  });

export const castVote = publicProcedure
  .input(castVoteInput)
  .mutation(async ({ ctx, input }) => {
    const voteId = crypto.randomUUID();
    try {
      await ctx.db.transaction(async (transaction) => {
        await transaction.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${input.pollId}, 0))`,
        );

        const poll = await transaction.query.polls.findFirst({
          where: (polls, { eq }) => eq(polls.id, input.pollId),
          with: { options: true },
        });

        if (!poll) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
        }

        if (poll.status === "settled" || poll.closesAt <= new Date()) {
          throw new TRPCError({ code: "CONFLICT", message: "Poll is closed" });
        }

        const option = poll.options.find(
          (value) =>
            value.id === input.optionId &&
            (value.source === "creator" ||
              value.suggestionStatus === "approved"),
        );
        if (!option) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Option is not available for voting",
          });
        }

        const existingVote = await transaction.query.votes.findFirst({
          where: (votes, { and, eq }) =>
            and(
              eq(votes.pollId, input.pollId),
              eq(votes.voterToken, input.voterToken),
            ),
          columns: { id: true },
        });
        if (existingVote) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Vote already cast",
          });
        }

        await transaction.insert(votes).values({
          id: voteId,
          pollId: input.pollId,
          optionId: option.id,
          voterName: input.voterName,
          voterAvatar: input.voterAvatar,
          voterToken: input.voterToken,
          castAt: new Date(),
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new TRPCError({ code: "CONFLICT", message: "Vote already cast" });
      }
      throw error;
    }

    return { pollId: input.pollId, voteId };
  });
