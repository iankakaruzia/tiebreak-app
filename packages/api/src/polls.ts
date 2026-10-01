import { options, polls } from "@tiebreak-app/db/schema/polls";
import { z } from "zod";

import { protectedProcedure } from "./index";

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
