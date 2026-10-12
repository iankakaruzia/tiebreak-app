/// <reference lib="dom" />
import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { expect, type OptionSpec, test } from "../fixtures";

export const PHONE_320 = { width: 320, height: 640 };
export const PHONE_320_SHORT = { width: 320, height: 568 };
export const PHONE_375 = { width: 375, height: 812 };
export const TABLET = { width: 768, height: 1024 };
export const DESKTOP = { width: 1280, height: 800 };

export const UNKNOWN_POLL_PATH = "/p/does-not-exist";
export const MISSING_POLL_HEADING = "This poll isn’t here.";
export const QUERY_RETRIES_DELAY_ERROR_STATE_MS = 30_000;
export const LATECOMER_NOTE = "You didn’t vote this time.";
export const TEAL_FOCUS_RING = {
  width: "3px",
  style: "solid",
  color: "rgb(31, 115, 103)",
};
export const MIN_TOUCH_TARGET_PX = 44;

const DEV_SERVER_WIDGETS = [
  "nextjs-portal",
  ".tsqd-parent-container",
  "next-route-announcer",
];
const WCAG_22_AA_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

export const FIFTEEN_WORD_TITLE =
  "Where should the whole crew go for the long weekend away trip this coming autumn";
export const UNBROKEN_60_CHARACTER_LABEL = "Supercalifragilisticexpialidocious"
  .repeat(2)
  .slice(0, 60);
const FORTY_CHARACTER_LABELS = Array.from(
  { length: 9 },
  (_, index) => `Cabin by the northern lake, sleeps ${index + 1} ok`,
);
export const LONG_BALLOT_LABELS = [
  UNBROKEN_60_CHARACTER_LABEL,
  ...FORTY_CHARACTER_LABELS,
];

export function longOptions(
  votes: Record<string, string[]> = {},
): OptionSpec[] {
  return LONG_BALLOT_LABELS.map((label) => ({
    label,
    votes: votes[label] ?? [],
  }));
}

function runsKnownBugs() {
  // biome-ignore lint/suspicious/noUndeclaredEnvVars: Playwright runs outside turbo
  return !!process.env.RUN_KNOWN_BUGS;
}

export const knownBugTest = runsKnownBugs() ? test : test.fixme;

export function knownBug(reason: string) {
  return { annotation: { type: "bug", description: reason } };
}

export function knownBugFromHereOn(reason: string, reproducesHere: boolean) {
  test.fixme(reproducesHere && !runsKnownBugs(), reason);
}

export function horizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
}

export async function expectNoHorizontalOverflow(page: Page, where: string) {
  expect
    .soft(await horizontalOverflow(page), `horizontal overflow on ${where}`)
    .toBeLessThanOrEqual(0);
}

export async function expectInsideViewportWidth(target: Locator, name: string) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  const viewport = target.page().viewportSize();
  if (!box || !viewport) throw new Error(`${name} has no bounding box`);
  expect.soft(box.x, `${name} left edge`).toBeGreaterThanOrEqual(0);
  expect
    .soft(box.x + box.width, `${name} right edge`)
    .toBeLessThanOrEqual(viewport.width);
}

export async function expectFullyOnScreen(target: Locator, name: string) {
  await target.scrollIntoViewIfNeeded();
  await expect(target, `${name} fully on screen`).toBeInViewport({ ratio: 1 });
}

export function clippedText(targets: Locator) {
  return targets.evaluateAll((elements) =>
    elements
      .filter((element) => element.scrollWidth > element.clientWidth + 1)
      .map(
        (element) =>
          `${element.textContent?.trim().slice(0, 40)} (${element.scrollWidth} > ${element.clientWidth})`,
      ),
  );
}

export function undersizedControls(root: Locator) {
  return root.evaluate(
    (element, { min, ignored }) =>
      [
        ...element.querySelectorAll<HTMLElement>(
          'a[href], button, input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"]',
        ),
      ]
        .filter((control) => !control.closest(ignored))
        .map((control) => ({
          control,
          box: control.getBoundingClientRect(),
        }))
        .filter(
          ({ control, box }) =>
            box.width > 1 &&
            box.height > 1 &&
            getComputedStyle(control).visibility !== "hidden",
        )
        .filter(({ box }) => box.width < min || box.height < min)
        .map(
          ({ control, box }) =>
            `${control.getAttribute("aria-label") ?? control.textContent?.trim()} ${box.width.toFixed(1)}x${box.height.toFixed(1)}`,
        ),
    { min: MIN_TOUCH_TARGET_PX, ignored: DEV_SERVER_WIDGETS.join(", ") },
  );
}

export async function tabTo(page: Page, target: Locator, maxPresses = 40) {
  for (let presses = 0; presses < maxPresses; presses++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement))
      return;
  }
  throw new Error(`Tab never reached ${target} in ${maxPresses} presses`);
}

export function focusedOutline(page: Page) {
  return page.evaluate(() => {
    const focused = document.activeElement;
    const labelWrappingHiddenRadio = focused?.closest("label");
    const ringOwners = [focused, labelWrappingHiddenRadio].filter(
      (element): element is Element => !!element,
    );
    const owner =
      ringOwners.find(
        (element) => getComputedStyle(element).outlineStyle !== "none",
      ) ?? focused;
    if (!owner) return null;
    const style = getComputedStyle(owner);
    return {
      width: style.outlineWidth,
      style: style.outlineStyle,
      color: style.outlineColor,
    };
  });
}

export async function expectTealFocusRing(page: Page, control: string) {
  await expect.soft
    .poll(() => focusedOutline(page), {
      message: `focus ring on ${control}, once its colour transition ends`,
    })
    .toEqual(TEAL_FOCUS_RING);
}

export async function expectVisibleFocusIndicator(page: Page, control: string) {
  const outline = await focusedOutline(page);
  expect.soft(outline?.style, `focus indicator on ${control}`).not.toBe("none");
  expect
    .soft(Number.parseFloat(outline?.width ?? "0"), `focus width on ${control}`)
    .toBeGreaterThan(0);
}

export function focusIsInside(scope: Locator) {
  return scope.evaluate((element) => element.contains(document.activeElement));
}

export async function expectFocusTrappedIn(dialog: Locator, keys: string[]) {
  for (const key of keys) {
    await dialog.page().keyboard.press(key);
    await expect
      .poll(() => focusIsInside(dialog), {
        message: `focus stays in the dialog after ${key}`,
      })
      .toBe(true);
  }
}

export function pageStructure(page: Page) {
  return page.evaluate(() => ({
    mains: document.querySelectorAll("main, [role='main']").length,
    headingLevels: [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].map(
      (heading) => Number(heading.tagName.slice(1)),
    ),
    lang: document.documentElement.lang,
  }));
}

export async function expectSoundPageStructure(page: Page, where: string) {
  const { mains, headingLevels, lang } = await pageStructure(page);
  expect.soft(mains, `main landmarks on ${where}`).toBe(1);
  expect
    .soft(
      headingLevels.filter((level) => level === 1),
      `h1 count on ${where}`,
    )
    .toHaveLength(1);
  const skipped = headingLevels.filter(
    (level, index) => level > (headingLevels[index - 1] ?? 0) + 1,
  );
  expect
    .soft(skipped, `skipped heading levels on ${where}: ${headingLevels}`)
    .toEqual([]);
  expect.soft(lang, `lang on ${where}`).toBe("en");
}

export async function expectNoAxeViolations(page: Page, where: string) {
  const builder = DEV_SERVER_WIDGETS.reduce(
    (scan, widget) => scan.exclude(widget),
    new AxeBuilder({ page }).withTags(WCAG_22_AA_TAGS),
  );
  const { violations } = await builder.analyze();
  expect
    .soft(
      violations.map(
        (violation) =>
          `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(" | ")}`,
      ),
      `axe violations on ${where}`,
    )
    .toEqual([]);
}

function hexToRgb(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}

function designTokens() {
  const css = readFileSync(
    path.resolve(
      import.meta.dirname,
      "../../packages/ui/src/styles/globals.css",
    ),
    "utf8",
  );
  return new Map(
    [...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(
      ([, name, hex]) => [name as string, hexToRgb(hex as string)],
    ),
  );
}

export function tokenColour(name: string) {
  const colour = designTokens().get(name);
  if (!colour) throw new Error(`No --color-${name} token in globals.css`);
  return colour;
}

export function tangerineColours() {
  return [...designTokens()]
    .filter(([name]) => name.startsWith("tangerine"))
    .map(([, colour]) => colour);
}

export function nonDecorativeTangerineFills(page: Page) {
  return page.evaluate(
    ({ tangerines, ignored }) =>
      [...document.body.querySelectorAll<HTMLElement>("*")]
        .filter(
          (element) =>
            !element.closest(ignored) &&
            !element.closest("[aria-hidden='true']") &&
            tangerines.includes(getComputedStyle(element).backgroundColor) &&
            element.getBoundingClientRect().width > 0 &&
            getComputedStyle(element).visibility !== "hidden",
        )
        .map(
          (element) =>
            element.getAttribute("aria-label") ??
            element.textContent?.trim().slice(0, 40) ??
            element.tagName,
        ),
    { tangerines: tangerineColours(), ignored: DEV_SERVER_WIDGETS.join(", ") },
  );
}

export function coloursOf(targets: Locator) {
  return targets.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const style = getComputedStyle(element);
      return [
        style.color,
        style.backgroundColor,
        style.borderTopColor,
        style.fill,
      ];
    }),
  );
}

export function lowContrastText(root: Locator) {
  return root.evaluate((container) => {
    type Rgba = [number, number, number, number];
    const WCAG_AA_NORMAL_TEXT_RATIO = 4.5;
    const WCAG_AA_LARGE_TEXT_RATIO = 3;
    const LARGE_TEXT_PX = 24;
    const LARGE_BOLD_TEXT_PX = 18.66;
    const BOLD_WEIGHT = 700;
    const parse = (colour: string): Rgba => {
      const parts = colour.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0];
      return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
    };
    const over = (top: Rgba, bottom: Rgba): Rgba => [
      top[0] * top[3] + bottom[0] * (1 - top[3]),
      top[1] * top[3] + bottom[1] * (1 - top[3]),
      top[2] * top[3] + bottom[2] * (1 - top[3]),
      1,
    ];
    const backgroundBehind = (element: Element): Rgba => {
      const layers: Rgba[] = [];
      for (
        let node: Element | null = element;
        node;
        node = node.parentElement
      ) {
        const layer = parse(getComputedStyle(node).backgroundColor);
        if (layer[3] > 0) layers.push(layer);
        if (layer[3] === 1) break;
      }
      return layers.reduceRight<Rgba>(
        (below, layer) => over(layer, below),
        [255, 255, 255, 1],
      );
    };
    const luminance = ([red, green, blue]: Rgba) => {
      const [r, g, b] = [red, green, blue].map((channel) => {
        const value = channel / 255;
        return value <= 0.03928
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
    };

    return [container, ...container.querySelectorAll("*")]
      .filter(
        (element) =>
          !element.closest("[aria-hidden='true'], .sr-only") &&
          [...element.childNodes].some(
            (node) =>
              node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
          ),
      )
      .flatMap((element) => {
        const style = getComputedStyle(element);
        const background = backgroundBehind(element);
        const text = over(parse(style.color), background);
        const [lighter, darker] = [luminance(text), luminance(background)].sort(
          (a, b) => b - a,
        );
        const ratio = ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
        const size = Number.parseFloat(style.fontSize);
        const large =
          size >= LARGE_TEXT_PX ||
          (size >= LARGE_BOLD_TEXT_PX &&
            Number(style.fontWeight) >= BOLD_WEIGHT);
        return ratio <
          (large ? WCAG_AA_LARGE_TEXT_RATIO : WCAG_AA_NORMAL_TEXT_RATIO)
          ? [
              `"${element.textContent?.trim().slice(0, 30)}" ${ratio.toFixed(2)}:1 at ${size}px`,
            ]
          : [];
      });
  });
}

export function undescribedGraphics(page: Page) {
  return page.evaluate((ignored) => {
    const hidden = (element: Element) =>
      !!element.closest("[aria-hidden='true']");
    const images = [...document.querySelectorAll("img")]
      .filter(
        (image) =>
          !image.closest(ignored) && !hidden(image) && image.alt !== "",
      )
      .map((image) => `img alt="${image.alt}"`);
    const vectors = [...document.querySelectorAll("svg")]
      .filter(
        (svg) =>
          !svg.closest(ignored) &&
          !hidden(svg) &&
          !svg.getAttribute("aria-label") &&
          !svg.querySelector("title"),
      )
      .map((svg) => `svg in ${svg.parentElement?.tagName}`);
    return [...images, ...vectors];
  }, DEV_SERVER_WIDGETS.join(", "));
}

export function brokenImages(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("img")]
      .filter(
        (image) =>
          image.getBoundingClientRect().width > 0 &&
          image.complete &&
          image.naturalWidth === 0,
      )
      .map((image) => image.src),
  );
}

export const confirmDialog = (page: Page) =>
  page.getByRole("dialog", { name: /lock in your vote/i });
export const suggestDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Suggest something else" });
export const castButton = (page: Page) =>
  page.getByRole("button", { name: /cast my vote/i });
export const voteReceipt = (page: Page) =>
  page.getByRole("region", { name: "Your vote" });
export const toasts = (page: Page) =>
  page.getByRole("region", { name: /notifications/i }).getByRole("listitem");

export async function openConfirmDialog(
  page: Page,
  { name, option }: { name: string; option: string },
) {
  await page.getByRole("textbox", { name: "Your name" }).fill(name);
  await page
    .getByRole("radiogroup", { name: "Pick a face" })
    .getByRole("radio", { name: "Face 2" })
    .click();
  await page
    .getByRole("radiogroup", { name: "Pick a colour" })
    .getByRole("radio", { name: "Lilac" })
    .click();
  await page
    .getByRole("group", { name: "Pick one" })
    .getByRole("radio", { name: option, exact: true })
    .check();
  await castButton(page).click();
  await expect(confirmDialog(page)).toBeVisible();
  return confirmDialog(page);
}

export async function castVote(
  page: Page,
  ballot: { name: string; option: string },
) {
  const dialog = await openConfirmDialog(page, ballot);
  await dialog.getByRole("button", { name: "Yes, cast it" }).click();
  await expect(voteReceipt(page)).toBeVisible();
}

export async function cancelSuggestDialog(page: Page) {
  await suggestDialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(suggestDialog(page)).toHaveCount(0);
}

export async function openSuggestDialog(page: Page) {
  await page.getByRole("button", { name: "Suggest something else" }).click();
  await expect(suggestDialog(page)).toBeVisible();
  return suggestDialog(page);
}

export function trpcError500() {
  return {
    status: 500,
    contentType: "application/json",
    body: JSON.stringify([
      {
        error: {
          message: "Internal server error",
          code: -32603,
          data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
        },
      },
    ]),
  };
}

export async function holdRequests(page: Page, url: string) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(url, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}
