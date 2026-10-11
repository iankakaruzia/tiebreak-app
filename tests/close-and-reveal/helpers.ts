import type { APIRequestContext, Locator, Page } from "@playwright/test";
import type { SeededPoll } from "../fixtures";

export const SETTLED_HEADING = "It’s settled.";

export function backerChip(root: Locator | Page, name: string) {
  return root.getByText(name, { exact: true });
}

export function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export async function focusIsInsideDialog(page: Page) {
  return page.evaluate(() => {
    const focused = document.activeElement;
    const dialog = document.querySelector("[role='dialog']");
    return dialog ? dialog.contains(focused) : false;
  });
}

export function getVoterToken(poll: SeededPoll, index: number): string {
  const voter = poll.voters[index];
  if (!voter) {
    throw new Error(`Expected seeded voter at index ${index}`);
  }
  return voter.token;
}

export async function callEndVoting(
  request: APIRequestContext,
  baseURL: string,
  pollId: string,
) {
  return request.post(`${baseURL}/api/trpc/polls.endVoting`, {
    headers: { "Content-Type": "application/json" },
    data: { pollId },
  });
}

export async function callReopenVoting(
  request: APIRequestContext,
  baseURL: string,
  pollId: string,
  closesAt: string,
) {
  return request.post(`${baseURL}/api/trpc/polls.reopenVoting`, {
    headers: { "Content-Type": "application/json" },
    data: { pollId, closesAt },
  });
}

export async function callCastVote(
  request: APIRequestContext,
  baseURL: string,
  body: {
    pollId: string;
    optionId: string;
    voterName: string;
    voterAvatar: { seed: string; tint: string };
    voterToken: string;
  },
) {
  return request.post(`${baseURL}/api/trpc/polls.castVote`, {
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}

export async function callSuggest(
  request: APIRequestContext,
  baseURL: string,
  body: {
    pollId: string;
    label: string;
    voterName: string;
    voterAvatar: { seed: string; tint: string };
    voterToken: string;
  },
) {
  return request.post(`${baseURL}/api/trpc/polls.suggest`, {
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}

type TrpcErrorShape = {
  error?: { message?: string; data?: { code?: string } };
};

export function parseTrpcError(body: unknown): {
  message: string | undefined;
  code: string | undefined;
} {
  const item: TrpcErrorShape = Array.isArray(body)
    ? ((body[0] as TrpcErrorShape) ?? {})
    : (body as TrpcErrorShape);
  return {
    message: item?.error?.message,
    code: item?.error?.data?.code,
  };
}

export function isoFuture(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

export function isoPast(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}
