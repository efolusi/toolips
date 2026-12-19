// The numbers the terms page quotes about the hosted service, in one place.
//
// The hosted service (web tools, accounts, a paid plan) is not available; the
// terms page keeps its text and opens with a note that says so. This module,
// the catalogue behind it (src/lib/core) and their tests stay only so that text
// keeps reading the same until the company decides how to rewrite it. The
// landing page quotes none of it: it says only what the command line does
// (src/lib/cli.ts).

import { PRO_PRICES } from "~/lib/core/plan-limits";
import { RUNNABLE_TOOLS } from "~/lib/tools";

/** Tools a reader can run today. A coming-soon tool is not counted. */
export const TOOL_COUNT = RUNNABLE_TOOLS.length;

/** Pro, monthly, in USD: what the checkout charges (tool-core PRO_PRICES). */
export const PRO_MONTHLY_USD = PRO_PRICES.monthly.usd;

/** Pro, one year paid at once, in USD. */
export const PRO_ANNUAL_USD = PRO_PRICES.annual.usd;

/** Pro on the annual plan, expressed per month, in USD. */
export const PRO_ANNUAL_MONTHLY_USD = PRO_ANNUAL_USD / 12;

/** What the annual plan saves against paying monthly, as a whole percent. */
export const ANNUAL_SAVINGS_PERCENT = Math.round((1 - PRO_ANNUAL_USD / (PRO_MONTHLY_USD * 12)) * 100);

/** Whether the annual plan is offered: a public build flag the terms read. */
export function annualBillingEnabled(
  env: Record<string, string | undefined> = { NEXT_PUBLIC_ANNUAL_BILLING: process.env.NEXT_PUBLIC_ANNUAL_BILLING },
): boolean {
  return env.NEXT_PUBLIC_ANNUAL_BILLING === "true";
}

/**
 * The price sentence of the (English-only) terms. It names the yearly plan
 * only when the plan is offered.
 */
export function proPriceTerms(annualEnabled: boolean): string {
  const monthly = `Pro is $${PRO_MONTHLY_USD}/month`;
  return annualEnabled
    ? `${monthly}, or $${PRO_ANNUAL_USD}/year billed annually (about ${ANNUAL_SAVINGS_PERCENT}% off).`
    : `${monthly}.`;
}

/**
 * The refund window the terms promise, in days. There is no free trial: the
 * Pro button starts a paid checkout and Pay charges the first period at once.
 */
export const REFUND_WINDOW_DAYS = 14;
