"use client";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@tiebreak-app/ui/components/skeleton";

import { MAIN_CONTENT } from "@/components/main-content";
import type { authClient } from "@/lib/auth-client";
import { trpc } from "@/utils/trpc";

import DashboardView from "./dashboard-view";

export default function Dashboard({
  session,
}: {
  session: typeof authClient.$Infer.Session;
}) {
  const dashboard = useQuery(trpc.dashboard.queryOptions());

  if (dashboard.isPending) {
    return (
      <main
        aria-label="Loading your polls"
        className="min-h-full bg-cream px-5 pt-10 pb-16 sm:px-8 sm:pt-14"
        {...MAIN_CONTENT}
      >
        <div className="mx-auto flex w-full max-w-page flex-col gap-8">
          <div className="flex items-center justify-between gap-5">
            <Skeleton className="h-12 w-full max-w-72 rounded-full bg-cream-deep" />
            <Skeleton className="h-5 w-28 rounded-full bg-cream-deep" />
          </div>
          <Skeleton className="h-56 w-full rounded-[22px] bg-card" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-40 rounded-[22px] bg-card" />
            <Skeleton className="h-40 rounded-[22px] bg-card" />
          </div>
        </div>
      </main>
    );
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <main
        className="min-h-full bg-cream px-5 pt-10 pb-16 sm:px-8 sm:pt-14"
        {...MAIN_CONTENT}
      >
        <p
          className="mx-auto w-full max-w-page rounded-[22px] border-[2.5px] border-cocoa bg-card p-6 font-body text-cocoa"
          role="alert"
        >
          Your polls could not load. Try again.
        </p>
      </main>
    );
  }

  return (
    <DashboardView data={dashboard.data} creatorName={session.user.name} />
  );
}
