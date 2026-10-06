import {
  endPoll,
  insertPollWithOptions,
  insertVote,
  reopenPoll,
  settlePollIfDue,
} from "@tiebreak-app/db/poll-writes";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Context } from "./context";
import { protectedProcedure, publicProcedure } from "./index";
import { buildRace, buildSettledReveal, isOnBallot } from "./race";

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

    await insertPollWithOptions(
      ctx.db,
      {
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
      },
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
      with: {
        options: true,
        votes: {
          columns: {
            optionId: true,
            voterToken: true,
            voterName: true,
            voterAvatar: true,
          },
        },
      },
    });

    if (!poll) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
    }

    const isExpired = poll.closesAt <= new Date();
    if (isExpired && poll.status === "open") {
      await settlePollIfDue(ctx.db, poll.id);
    }
    const myVotes = poll.votes.filter(
      (vote) => vote.voterToken === input.voterToken,
    );
    const [myVote] = myVotes;
    const status =
      isExpired && poll.status === "open" ? ("settled" as const) : poll.status;

    return {
      poll: {
        id: poll.id,
        creatorName: poll.creatorName,
        creatorAvatar: poll.creatorAvatar,
        title: poll.title,
        type: poll.type,
        maxChoices: poll.maxChoices,
        suggestionsEnabled: poll.suggestionsEnabled,
        status,
        closesAt: poll.closesAt,
        options: poll.options.filter(isOnBallot).map((option) => ({
          id: option.id,
          label: option.label,
          displayOrder: option.displayOrder,
        })),
      },
      alreadyVoted: Boolean(myVote),
      // Counts stay on the server until this voter has voted.
      race: myVote
        ? buildRace(poll.options, poll.votes, input.voterToken)
        : null,
      reveal:
        status === "settled"
          ? buildSettledReveal(poll.options, poll.votes, input.voterToken, {
              title: poll.title,
              shareUrl: poll.shareUrl,
              creatorName: poll.creatorName,
              closesAt: poll.closesAt,
              settledAt: poll.settledAt,
            })
          : null,
      me: myVote
        ? {
            name: myVote.voterName,
            avatar: myVote.voterAvatar,
            choiceIds: myVotes.map((vote) => vote.optionId),
          }
        : null,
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

const lifecyclePollInput = z.object({
  pollId: z.string().min(1),
});

const reopenPollInput = lifecyclePollInput.extend({
  closesAt: z.string().datetime({ offset: true }),
});

const ownedPoll = async (ctx: Context, pollId: string) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  const poll = await ctx.db.query.polls.findFirst({
    where: (polls, { eq }) => eq(polls.id, pollId),
  });
  if (!poll || poll.creatorId !== ctx.session.user.id) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Poll not found" });
  }
  return poll;
};

export const endVoting = protectedProcedure
  .input(lifecyclePollInput)
  .mutation(async ({ ctx, input }) => {
    const poll = await ownedPoll(ctx, input.pollId);
    if (poll.status === "open") {
      await endPoll(ctx.db, poll.id);
    }
    return { pollId: poll.id, status: "settled" as const };
  });

export const reopenVoting = protectedProcedure
  .input(
    reopenPollInput.superRefine((value, context) => {
      if (new Date(value.closesAt) <= new Date()) {
        context.addIssue({
          code: "custom",
          path: ["closesAt"],
          message: "Closing time must be in the future",
        });
      }
    }),
  )
  .mutation(async ({ ctx, input }) => {
    const poll = await ownedPoll(ctx, input.pollId);
    if (poll.status !== "settled") {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Poll is already open",
      });
    }

    const closesAt = new Date(input.closesAt);
    const reopened = await reopenPoll(ctx.db, poll.id, closesAt);
    if (!reopened) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Poll changed. Try again.",
      });
    }
    return {
      pollId: poll.id,
      status: "open" as const,
      closesAt: closesAt.toISOString(),
    };
  });

const alreadyCast = () =>
  new TRPCError({ code: "CONFLICT", message: "Vote already cast" });

export const castVote = publicProcedure
  .input(castVoteInput)
  .mutation(async ({ ctx, input }) => {
    // These reads only pick the precise error. The guarded write in
    // insertVote is what holds under concurrent requests.
    const poll = await ctx.db.query.polls.findFirst({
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
        (value.source === "creator" || value.suggestionStatus === "approved"),
    );
    if (!option) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Option is not available for voting",
      });
    }

    const existingVote = await ctx.db.query.votes.findFirst({
      where: (votes, { and, eq }) =>
        and(
          eq(votes.pollId, input.pollId),
          eq(votes.voterToken, input.voterToken),
        ),
      columns: { id: true },
    });
    if (existingVote) throw alreadyCast();

    const voteId = crypto.randomUUID();
    const cast = await insertVote(ctx.db, {
      id: voteId,
      pollId: input.pollId,
      optionId: option.id,
      voterName: input.voterName,
      voterAvatar: input.voterAvatar,
      voterToken: input.voterToken,
    }).catch((error: unknown) => {
      if (isUniqueViolation(error)) throw alreadyCast();
      throw error;
    });
    if (!cast) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "The poll changed. Try again.",
      });
    }

    return { pollId: input.pollId, voteId };
  });
