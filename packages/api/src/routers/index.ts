import { settlePollIfDue } from "@tiebreak-app/db/poll-writes";

import { buildDashboardViewModel } from "../dashboard";
import { protectedProcedure, publicProcedure, router } from "../index";
import {
  castVote,
  createPoll,
  endVoting,
  getVotePage,
  reopenVoting,
} from "../polls";
import { getCreatorPoll, moderateSuggestion, suggest } from "../suggestions";

export const appRouter = router({
  polls: router({
    create: createPoll,
    getVotePage,
    castVote,
    endVoting,
    reopenVoting,
    suggest,
    getCreatorPoll,
    moderateSuggestion,
  }),
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  dashboard: protectedProcedure.query(async ({ ctx }) => {
    let polls = await ctx.db.query.polls.findMany({
      where: (polls, { eq }) => eq(polls.creatorId, ctx.session.user.id),
      with: { options: true, votes: true },
    });

    const expired = polls.filter(
      (poll) => poll.status === "open" && poll.closesAt <= new Date(),
    );
    if (expired.length) {
      await Promise.all(
        expired.map((poll) => settlePollIfDue(ctx.db, poll.id)),
      );
      polls = await ctx.db.query.polls.findMany({
        where: (polls, { eq }) => eq(polls.creatorId, ctx.session.user.id),
        with: { options: true, votes: true },
      });
    }

    return buildDashboardViewModel(polls);
  }),
});
export type AppRouter = typeof appRouter;
