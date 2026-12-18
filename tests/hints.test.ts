/**
 * Context-group hints (`_meta.mint`, the mcp-host context-groups contract),
 * read off what a host sees: the served `tools/list`. Every tool except the
 * mcp-utils healthcheck carries `domain: 'work'` and an intent; the canonical
 * reads answer `view: 'brief'` one line per item.
 */

import { afterEach, describe, expect, it } from 'vitest';
import type { CallToolResult } from '@modelcontextprotocol/server';
import {
  expectCanonicalReadContract,
  expectMintHintContract,
  mintHintReport,
  type CanonicalReadDecision,
  type ListedTool,
  type TestHarness,
} from '@chrischall/mcp-utils/test';
import { briefAvailable, registerExpenseTools } from '../src/tools/expenses.js';
import { briefErrors } from '../src/tools/hints.js';
import { briefTrip, registerTravelTools } from '../src/tools/travel.js';
import { SUB, fieldError, gqlPartial, registeredTools, textOf, toolHarness, untrustedPayload } from './helpers.js';

/** The intent every tool declares — this table is the assertion. */
const EXPECTED_INTENT: Record<string, string> = {
  concur_whoami: 'lookup',
  concur_list_expense_types: 'lookup',
  concur_list_payment_types: 'lookup',
  concur_list_currencies: 'lookup',
  concur_search_locations: 'lookup',
  concur_list_reports: 'lookup',
  concur_get_report: 'lookup',
  concur_get_report_timeline: 'lookup',
  concur_get_expense: 'lookup',
  concur_list_available_expenses: 'whats-due',
  concur_create_report: 'change',
  concur_update_report: 'change',
  concur_delete_report: 'change',
  concur_add_report_comment: 'send',
  concur_submit_report: 'send',
  concur_recall_report: 'change',
  concur_create_expense: 'change',
  concur_update_expense: 'change',
  concur_delete_expenses: 'change',
  concur_copy_expense: 'change',
  concur_add_itemization: 'change',
  concur_move_available_expenses_to_report: 'change',
  concur_delete_available_expenses: 'change',
  concur_search_attendees: 'lookup',
  concur_set_attendees: 'change',
  concur_list_available_receipts: 'lookup',
  concur_get_receipt: 'lookup',
  concur_upload_receipt: 'change',
  concur_upload_slots: 'lookup',
  concur_attach_receipt: 'change',
  concur_append_receipt: 'change',
  concur_detach_receipt: 'change',
  concur_delete_receipt: 'change',
  concur_add_missing_receipt_declaration: 'change',
  concur_list_trips: 'whats-on',
  concur_get_trip: 'lookup',
  concur_get_trip_history: 'lookup',
  concur_send_itinerary: 'send',
  concur_graphql_query: 'other',
  concur_graphql_mutation: 'other',
  concur_list_operations: 'lookup',
};

/**
 * Whether each canonical read answers for a date range or with everything open.
 *
 * `concur_list_available_expenses` is STANDING on purpose, though its lines
 * carry a date: that is the day the money was spent, not a day anything is due
 * (Concur gives these rows no due date). Each one waits until it is filed, so
 * a range would answer "due tomorrow" with nothing and "due this week" without
 * the older charges that have waited longest.
 */
const CANONICAL_READS: Record<string, CanonicalReadDecision> = {
  concur_list_available_expenses: 'standing',
  concur_list_trips: 'ranged',
};

/** `EXPECTED_INTENT` turned round: the tools of each intent, in a stable order. */
function byIntent(table: Record<string, string>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [name, intent] of Object.entries(table)) (out[intent] ??= []).push(name);
  for (const names of Object.values(out)) names.sort();
  return out;
}

const sortedByIntent = (report: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(report).map(([intent, names]) => [intent, [...names].sort()]));

describe('_meta.mint on every served tool', () => {
  it('meets the host contract: work domain, valid shape, canonical only on read-only whats-* reads, healthcheck alone unhinted', async () => {
    expectMintHintContract(await registeredTools(), { prefix: 'concur', domain: 'work' });
  });

  it('names every served tool with the intent this table decides, so a new tool cannot skip the decision', async () => {
    const report = mintHintReport(await registeredTools(), { prefix: 'concur', domain: 'work' });
    expect(report.missing).toEqual([]);
    expect(sortedByIntent(report.byIntent)).toEqual(byIntent(EXPECTED_INTENT));
    expect(report.canonical.sort()).toEqual(['concur_list_available_expenses', 'concur_list_trips']);
  });

  it('declares no subject anywhere: the signed-in user is the only subject Concur has', async () => {
    const mint = (t: ListedTool) => (t._meta as { mint?: { subject?: string } } | undefined)?.mint;
    expect((await registeredTools()).filter((t) => mint(t)?.subject !== undefined).map((t) => t.name)).toEqual([]);
  });

  it('the trips read names its range arguments; available expenses take no range', async () => {
    const tools = await registeredTools();
    expect(tools.find((t) => t.name === 'concur_list_trips')?._meta?.mint).toEqual({
      domain: 'work',
      intent: 'whats-on',
      canonical: true,
      when: { start: 'from', end: 'to' },
      aliases: ['trip', 'trips', 'travel', 'business trip', 'flight', 'hotel', 'itinerary'],
    });
    expect(tools.find((t) => t.name === 'concur_list_available_expenses')?._meta?.mint).toEqual({
      domain: 'work',
      intent: 'whats-due',
      canonical: true,
      aliases: ['expenses', 'receipts', 'card charges', 'expense report', 'reimbursement', 'concur'],
    });
  });

  it('every canonical read has a recorded decision, ranged or standing, that its hint and arguments keep', async () => {
    expectCanonicalReadContract(await registeredTools(), CANONICAL_READS);
  });

  it('every canonical read offers view: brief', async () => {
    const { canonical } = mintHintReport(await registeredTools(), { prefix: 'concur' });
    for (const t of (await registeredTools()).filter((x) => canonical.includes(x.name))) {
      const props = (t.inputSchema as { properties?: Record<string, { enum?: unknown[] }> }).properties;
      expect(props?.view?.enum, t.name).toContain('brief');
    }
  });
});

// ── brief views ─────────────────────────────────────────────────────────────

const BRIEF_LINE = /^.+ — (\d{4}-\d{2}-\d{2}\S*|no date) — \S.*$/;
let harness: TestHarness | undefined;
afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

const usd = (value: number) => ({ value, currencyCode: 'USD' });

/** A brief answer's lines, after checking it is the minified untrusted-data envelope. */
function briefOf(result: CallToolResult): { note: string; lines: string[] } {
  const text = textOf(result);
  expect(text).toBe(JSON.stringify(JSON.parse(text))); // minified
  const parsed = JSON.parse(text) as { note: string };
  expect(Object.keys(parsed)).toEqual(['untrusted_content', 'note', 'data']); // the marker and note come first
  const { data } = untrustedPayload(text) as { data: unknown };
  expect(Array.isArray(data)).toBe(true);
  return { note: parsed.note, lines: data as string[] };
}

const available = (availableExpenses: unknown[], pagination: unknown) => ({
  employee: { userId: SUB, availableExpensesWithPagination: { availableExpenses, pagination } },
});
const trips = (list: unknown) => ({ travel: { trips: { list } } });

describe('concur_list_available_expenses view: brief', () => {
  it('answers one line per expense: title — date — status, each ≤ 120 chars', async () => {
    const t = await toolHarness(registerExpenseTools, [
      {
        employee: {
          userId: SUB,
          availableExpensesWithPagination: {
            availableExpenses: [
              { id: 'AV1', transactionDate: '2026-10-04', vendor: 'Coffee Co', transactionAmount: usd(4.5), meta: { missingData: [] } },
              { id: 'AV2', transactionDate: null, vendor: null, receiptImageId: 'IMG2', meta: { missingData: ['vendor'] } },
              { id: 'AV3', transactionDate: '2026-10-05', vendor: `A\nvery ${'long '.repeat(40)}vendor`, expenseType: { name: 'Taxi' } },
            ],
            pagination: { number: 1, size: 50, totalElements: 3, totalPages: 1 },
          },
        },
      },
    ]);
    harness = t.harness;
    const result = await harness.callTool('concur_list_available_expenses', { view: 'brief' });
    const { note, lines } = briefOf(result);
    expect(note).toMatch(/merchants/);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('Coffee Co (4.5 USD) — 2026-10-04 — not on a report');
    expect(lines[1]).toBe('(receipt being read) — no date — receipt being read');
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(120);
      expect(line).toMatch(BRIEF_LINE);
    }
    expect(lines[2]).toMatch(/^A very long/);
  });

  it('answers an empty list as the single note line `-- none`', async () => {
    const t = await toolHarness(registerExpenseTools, [
      { employee: { availableExpensesWithPagination: { availableExpenses: [], pagination: null } } },
    ]);
    harness = t.harness;
    expect(briefOf(await harness.callTool('concur_list_available_expenses', { view: 'brief' })).lines).toEqual(['-- none']);
  });

  it('says how many of the total a partial page shows', async () => {
    const row = { transactionDate: '2026-10-04', vendor: 'Cab', transactionAmount: usd(9) };
    const t = await toolHarness(registerExpenseTools, [
      available([row, row], { number: 1, size: 2, totalElements: 5, totalPages: 3 }),
      available([row], { number: 3, size: 2, totalElements: 5, totalPages: 3 }),
      available([row, row], { number: 1, size: 2, totalPages: 3 }),
      available([row], { number: 1, size: 2, totalPages: 1 }),
    ]);
    harness = t.harness;
    const call = (page: number) =>
      harness!.callTool('concur_list_available_expenses', { view: 'brief', page, size: 2 }).then((r) => briefOf(r).lines);
    expect(await call(1)).toEqual(['Cab (9 USD) — 2026-10-04 — not on a report', 'Cab (9 USD) — 2026-10-04 — not on a report', '-- 2 of 5 shown']);
    expect(await call(3)).toEqual(['Cab (9 USD) — 2026-10-04 — not on a report']); // the last page: nothing more
    expect(await call(1)).toEqual([
      'Cab (9 USD) — 2026-10-04 — not on a report',
      'Cab (9 USD) — 2026-10-04 — not on a report',
      '-- more',
    ]); // no total, but more pages
    expect(await call(1)).toEqual(['Cab (9 USD) — 2026-10-04 — not on a report']);
  });

  it("carries Concur's partial errors as `-- error:` notes rather than dropping them", async () => {
    const t = await toolHarness(registerExpenseTools, [
      gqlPartial(
        available([], null),
        fieldError(['employee', 'availableExpensesWithPagination', 'availableExpenses', 0, 'location']),
      ),
    ]);
    harness = t.harness;
    const { lines } = briefOf(await harness.callTool('concur_list_available_expenses', { view: 'brief' }));
    // No `-- none`: a read that partly failed cannot know there is nothing (the mcp-utils brief contract).
    expect(lines[0]).toMatch(/^-- error: Concur could not read employee\.availableExpensesWithPagination\.availableExpenses\.0\.location/);
    expect(lines).toHaveLength(1);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(120);
  });
});

describe('concur_list_trips view: brief', () => {
  it('answers one line per trip: name — start date — status', async () => {
    const t = await toolHarness(registerTravelTools, [
      {
        travel: {
          trips: {
            list: {
              meta: { nextToken: null },
              trips: [
                { id: 'T1', name: 'Client visit', startDate: '2026-11-10', endDate: '2026-11-12', displayStatus: 'Confirmed' },
                { id: 'T2', name: null, recordLocator: 'ABC123', startDate: null, status: 'HELD' },
                { id: 'T3' },
              ],
            },
          },
        },
      },
    ]);
    harness = t.harness;
    const result = await harness.callTool('concur_list_trips', { view: 'brief', from: '2026-11-01', to: '2026-11-30' });
    const { note, lines } = briefOf(result);
    expect(note).toMatch(/Trip names/);
    expect(lines).toEqual([
      'Client visit — 2026-11-10 — Confirmed',
      'ABC123 — no date — HELD',
      '(unnamed trip) — no date — no status',
    ]);
    expect(t.sent[0]!.variables.filter).toMatchObject({ fromDate: '2026-11-01', toDate: '2026-11-30' });
    for (const line of lines) expect(line).toMatch(BRIEF_LINE);
  });

  it('says `-- more` when Concur hands back a next-page token', async () => {
    const t = await toolHarness(registerTravelTools, [
      trips({ meta: { nextToken: 'tok' }, trips: [{ name: 'Offsite', startDate: '2026-11-10', status: 'CONFIRMED' }] }),
    ]);
    harness = t.harness;
    expect(briefOf(await harness.callTool('concur_list_trips', { view: 'brief' })).lines).toEqual([
      'Offsite — 2026-11-10 — CONFIRMED',
      '-- more',
    ]);
  });

  it("carries Concur's partial errors as `-- error:` notes", async () => {
    const t = await toolHarness(registerTravelTools, [
      gqlPartial(
        trips({ meta: null, trips: [{ name: 'Offsite', startDate: '2026-11-10', status: 'CONFIRMED' }] }),
        { message: 'x'.repeat(300), path: ['travel', 'trips', 'list', 'trips', 0, 'bookings'] },
      ),
    ]);
    harness = t.harness;
    const { lines } = briefOf(await harness.callTool('concur_list_trips', { view: 'brief' }));
    expect(lines[0]).toBe('Offsite — 2026-11-10 — CONFIRMED');
    expect(lines[1]).toMatch(/^-- error: Concur could not read travel\.trips\.list\.trips\.0\.bookings: x+…$/);
    expect(lines[1]!.length).toBeLessThanOrEqual(120);
  });
});

describe('brief line helpers', () => {
  it('escapes a title that would read as a note, or that starts with a backslash, with one backslash', () => {
    expect(briefTrip({ name: '-- none', startDate: '2026-11-04', status: 'CONFIRMED' })).toBe('\\-- none — 2026-11-04 — CONFIRMED');
    expect(briefTrip({ name: '\\x', status: 'HELD' })).toBe('\\\\x — no date — HELD');
    expect(briefTrip({ name: '--none', status: 'HELD' })).toBe('--none — no date — HELD');
    expect(briefAvailable({ vendor: '-- more' })).toBe('\\-- more — no date — not on a report');
  });

  it('an error note says so even when Concur names no path or reason', () => {
    expect(briefErrors([{ path: '', message: ' \n' }])).toEqual(['Concur could not read part of the answer: no reason given']);
    expect(briefErrors([])).toEqual([]);
  });

  it('an escaped long title is still cut to 120 as a whole line', () => {
    const line = briefAvailable({ vendor: `-- ${'y'.repeat(200)}`, transactionDate: '2026-11-04' });
    expect(line).toHaveLength(120);
    expect(line.startsWith('\\-- y')).toBe(true);
    expect(line.endsWith('… — 2026-11-04 — not on a report')).toBe(true);
  });

  it('folds control characters and whitespace in a title, and treats a blank one as absent', () => {
    expect(briefTrip({ name: 'a\n\tb\u2028c', status: 'HELD' })).toBe('a b c — no date — HELD');
    expect(briefTrip({ name: '  ', status: 'HELD' })).toBe('(unnamed trip) — no date — HELD');
  });

  it('shortens the title, never the date or status', () => {
    const line = briefAvailable({ vendor: 'x'.repeat(200), transactionDate: '2026-11-04' });
    expect(line).toHaveLength(120);
    expect(line.endsWith('… — 2026-11-04 — not on a report')).toBe(true);
  });

  it('reads a timestamped date as its calendar date', () => {
    expect(briefTrip({ name: 'Offsite', startDate: '2026-11-10T09:00:00', status: 'CONFIRMED' })).toBe(
      'Offsite — 2026-11-10 — CONFIRMED',
    );
  });

  it('an available expense falls back to its type, then a placeholder, and to the posted or estimated amount', () => {
    expect(briefAvailable({ vendor: ' ', expenseType: { name: 'Taxi' }, postedAmount: usd(12) })).toBe(
      'Taxi (12 USD) — no date — not on a report',
    );
    expect(briefAvailable({ estimatedAmount: usd(3) })).toBe('(unnamed expense) (3 USD) — no date — not on a report');
    expect(briefAvailable({})).toBe('(unnamed expense) — no date — not on a report');
  });

  it('a trip falls back to its record locator, then a placeholder', () => {
    expect(briefTrip({ recordLocator: 'XYZ9', startDate: '2026-12-01', status: 'CONFIRMED' })).toBe(
      'XYZ9 — 2026-12-01 — CONFIRMED',
    );
  });
});

describe('concur_list_trips view: brief with no trips', () => {
  it('answers a list that carries no trips array as the single note line `-- none`', async () => {
    const t = await toolHarness(registerTravelTools, [{ travel: { trips: { list: { meta: null, trips: null } } } }]);
    harness = t.harness;
    expect(briefOf(await harness.callTool('concur_list_trips', { view: 'brief' })).lines).toEqual(['-- none']);
  });
});
