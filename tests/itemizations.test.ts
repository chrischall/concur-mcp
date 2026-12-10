// concur_add_itemization — one receipt split into lines with their own type,
// amount and VAT rate, saved through createExpense with fields.parentExpenseId
// (the web app's itemization save path). Live-verified on eu2: a 150 EUR hotel
// expense → Lodging 120 @10 % (VAT 10.91) + Individual Meals 30 @20 % (VAT 5.00).

import { afterEach, describe, expect, it } from 'vitest';
import { parseToolResult, type TestHarness } from '@chrischall/mcp-utils/test';
import { NEW_EXPENSE_FORM } from '../src/graphql/expense-writes.js';
import { GET_EXPENSE } from '../src/graphql/expenses.js';
import { NEW_ITEMIZATION_FORM, SAVE_ITEMIZATION } from '../src/graphql/itemizations.js';
import { registerItemizationTools } from '../src/tools/expense-writes.js';
import type { FormField } from '../src/tools/forms.js';
import { SUB, fieldError, textOf, toolHarness, untrustedPayload } from './helpers.js';

const RID = '0123456789ABCDEF0123';
const PARENT = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const ITEM = 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';

let harness: TestHarness | undefined;
afterEach(async () => {
  await harness?.close();
  harness = undefined;
});

interface Preview {
  status: string;
  confirmToken: string;
  preview: Record<string, unknown> & { willSend: Record<string, unknown> & { fields: Record<string, unknown> } };
}

const TYPES = [
  { id: 'TRAVEL', code: 'TRAVEL', name: '01. Travel Expenses', parentName: null },
  { id: '01235', code: 'OTHER', name: 'Hotel Costs', parentName: '01. Travel Expenses' },
  { id: '01056', code: 'OTHER', name: 'Lodging', parentName: '01. Travel Expenses' },
  { id: 'MEALS', code: 'MEALS', name: '03. Meals', parentName: null },
  { id: '01028', code: 'MEALS', name: 'Individual Meals', parentName: '03. Meals' },
];

const header = (over: Record<string, unknown> = {}) => ({
  employee: {
    userId: SUB,
    expenseReport: {
      reportId: RID,
      reportDetails: {
        id: RID,
        name: 'Wien',
        currencyCode: 'EUR',
        policy: { id: 'POL1', expenseListDetailFormId: 'FORM1' },
        expenseTypes: TYPES,
        meta: { isSubmitted: false, canAddExpense: true },
        ...over,
      },
    },
  },
});

const parent = (itemizations: Array<{ id: string; amount: number | null }> | null = [], over: Record<string, unknown> = {}) => ({
  entryExceptions: { entryExceptions: [], itemizationsExceptions: [] },
  employee: {
    userId: SUB,
    expenseReport: {
      reportId: RID,
      reportDetails: { id: RID, name: 'Wien', currencyCode: 'EUR', policy: { id: 'POL1', expenseListDetailFormId: 'FORM1' } },
      entry: {
        id: PARENT,
        transactionDate: '2026-12-03',
        expenseType: { id: '01235', name: 'Hotel Costs' },
        transactionAmount: { value: 150, currencyCode: 'EUR' },
        itemizations:
          itemizations?.map((i) => ({
            id: i.id,
            expenseType: { name: 'Lodging' },
            transactionAmount: i.amount === null ? null : { value: i.amount, currencyCode: 'EUR' },
            transactionDate: '2026-12-03',
          })) ?? null,
        ...over,
      },
    },
  },
  existingExpenseForm: { expenseTypeId: '01235', mainForm: { isFormEditable: true, fields: [] } },
});

const rw = (f: FormField): FormField => ({ accessMode: 'READ_WRITE', value: null, ...f });
const itemForm = (drop: string[] = [], replace: FormField[] = []) => ({
  newExpenseForm: {
    mainForm: {
      fields: [
        rw({ id: 'transactionDate', label: 'Transaction Date', value: { dateValue: '2026-12-03' } }),
        rw({
          id: 'location',
          label: 'City of Purchase',
          accessMode: 'READ_ONLY',
          value: { locationValue: { id: 'LOC-WIEN', name: 'Wien, AUSTRIA' } },
        }),
        rw({ id: 'exchangeRate', label: 'Exchange Rate', accessMode: 'READ_ONLY', value: { value: 1, operation: 'MULTIPLY' } }),
        rw({ id: 'foreignOrDomestic', label: 'Foreign or Domestic', accessMode: 'HIDDEN', value: { listValue: { id: 'HOME', code: 'HOME' } } }),
        rw({ id: 'comment', label: 'Comment', dataType: 'STRING', control: 'TEXT_AREA', maximumLength: 500 }),
        rw({
          id: 'tax_0_custom1',
          label: 'VAT Rate',
          dataType: 'LIST',
          control: 'PICK_LIST',
          isRequired: true,
          taxAuthorityId: 'AUTH-AT',
          taxFormId: 'TAXFORM-LODGING',
          options: [
            { id: 'ITEM10', code: 'Reduced', value: '10%' },
            { id: 'ITEM0', code: 'Zero', value: '0%' },
          ],
        }),
      ]
        .filter((f) => !drop.includes(f.id) && !replace.some((r) => r.id === f.id))
        .concat(replace),
    },
  },
});

const args = { reportId: RID, expenseId: PARENT, expenseType: 'Lodging', amount: 120, fields: { 'VAT Rate': '10%' } };

describe('concur_add_itemization', () => {
  it('previews, then saves one itemization with the parent link and the VAT rate as taxFields', async () => {
    const t = await toolHarness(registerItemizationTools, [
      header(),
      parent(),
      itemForm(),
      header(),
      parent(),
      itemForm(),
      { createExpense: { id: ITEM } },
      parent([{ id: ITEM, amount: 120 }]),
    ]);
    harness = t.harness;
    const first = parseToolResult<Preview>(await t.harness.callTool('concur_add_itemization', args));
    expect(first.status).toBe('confirmation-required');
    expect(t.sent.map((s) => s.query)).toEqual([NEW_EXPENSE_FORM, GET_EXPENSE, NEW_ITEMIZATION_FORM]);
    expect(t.sent[2]!.variables).toMatchObject({ parentExpenseId: PARENT, expenseTypeId: '01056', reportId: RID });

    const send = first.preview.willSend;
    expect(send.fields).toMatchObject({
      parentExpenseId: PARENT,
      expenseTypeId: '01056',
      transactionDate: '2026-12-03',
      locationId: 'LOC-WIEN',
      transactionAmount: { value: 120, currencyCode: 'EUR' },
      exchangeRate: { operation: 'MULTIPLY', value: 1 },
      taxRateLocation: 'HOME',
    });
    expect(send.fields).not.toHaveProperty('tax_0_custom1');
    expect(send.taxFields).toEqual([
      { id: 'tax_0_custom1', taxAuthorityId: 'AUTH-AT', taxFormId: 'TAXFORM-LODGING', value: 'ITEM10', listItemId: 'ITEM10' },
    ]);
    expect(first.preview.parent).toEqual({ amount: '150 EUR', alreadyItemized: '0 EUR', remainingAfter: '30 EUR' });

    const phase1 = t.sent.length;
    const done = parseToolResult<Record<string, unknown>>(
      await t.harness.callTool('concur_add_itemization', { ...args, confirmToken: first.confirmToken }),
    );
    expect(t.sent.slice(phase1).map((s) => s.query)).toEqual([NEW_EXPENSE_FORM, GET_EXPENSE, NEW_ITEMIZATION_FORM, SAVE_ITEMIZATION, GET_EXPENSE]);
    expect(done).toMatchObject({ created: true, parentExpenseId: PARENT, itemizationId: ITEM, remainingToItemize: '30 EUR' });
  });

  it('refuses an amount above what is not itemized yet, before reading the form', async () => {
    const t = await toolHarness(registerItemizationTools, [header(), parent([{ id: ITEM, amount: 120 }])]);
    harness = t.harness;
    const result = await t.harness.callTool('concur_add_itemization', { ...args, amount: 31 });
    expect(textOf(result)).toMatch(/31 EUR is more than the 30 EUR/);
    expect(t.sent.map((s) => s.query)).toEqual([NEW_EXPENSE_FORM, GET_EXPENSE]);
  });

  it('refuses to itemize an itemization, naming its parent, before reading the form', async () => {
    const t = await toolHarness(registerItemizationTools, [header(), parent([], { id: ITEM, parentExpenseId: PARENT })]);
    harness = t.harness;
    const result = await t.harness.callTool('concur_add_itemization', { ...args, expenseId: ITEM });
    expect(textOf(result)).toContain(`Expense ${ITEM} is itself an itemization`);
    expect(textOf(result)).toContain(`expenseId: "${PARENT}"`);
    expect(t.sent.map((s) => s.query)).toEqual([NEW_EXPENSE_FORM, GET_EXPENSE]);
  });

  it('reports a still-empty required VAT rate as missingRequired', async () => {
    const t = await toolHarness(registerItemizationTools, [header(), parent(), itemForm()]);
    harness = t.harness;
    const p = parseToolResult<Preview>(await t.harness.callTool('concur_add_itemization', { ...args, fields: undefined }));
    expect(p.preview.willSend.taxFields).toBeNull();
    expect(p.preview.missingRequired).toEqual([{ label: 'VAT Rate', field: 'tax_0_custom1' }]);
  });
});

describe('concur_add_itemization — edges', () => {
  /** Phase 1 only. */
  async function preview(over: Record<string, unknown>, script: unknown[]) {
    const t = await toolHarness(registerItemizationTools, script);
    harness = t.harness;
    const result = await t.harness.callTool('concur_add_itemization', { ...args, ...over });
    return { result, text: textOf(result), sent: t.sent, parsed: () => parseToolResult<Preview>(result) };
  }

  it.each([
    [[{ employee: { expenseReport: null } }], 'no report with that id'],
    [[header({ meta: { canAddExpense: false } })], 'cannot be changed'],
    [[header({ policy: null })], 'no expense policy'],
    [[header({ expenseTypes: null })], "not an expense type this report's policy allows"],
    [[header(), parent([], { transactionAmount: null })], 'no amount for that expense'],
    [[header(), parent([], { transactionAmount: { value: 150, currencyCode: null } })], 'no amount for that expense'],
    [[header(), parent(), { newExpenseForm: null }], 'no itemization form'],
  ])('refuses before any write (%#)', async (script, message) => {
    const { text, sent } = await preview({}, script);
    expect(text).toContain(message);
    expect(sent.map((s) => s.query)).not.toContain(SAVE_ITEMIZATION);
  });

  it('refuses more than the parent amount with a hint at the parent when nothing is itemized yet', async () => {
    const { text } = await preview({ amount: 151 }, [header(), parent(null)]);
    expect(text).toMatch(/151 EUR is more than the 150 EUR/);
    expect(text).toContain('Check the parent amount');
  });

  it('counts an itemization without an amount as zero', async () => {
    const { parsed } = await preview({ amount: 150 }, [header(), parent([{ id: ITEM, amount: null }]), itemForm()]);
    expect(parsed().preview.parent).toEqual({ amount: '150 EUR', alreadyItemized: '0 EUR', remainingAfter: '0 EUR' });
  });

  it('takes an explicit date, a foreign tax location, and sends no location or form id when there is none', async () => {
    const foreign = rw({ id: 'foreignOrDomestic', label: 'Foreign or Domestic', accessMode: 'HIDDEN', value: { listValue: { id: 'FOREIGN', code: 'FOREIGN' } } });
    const { parsed } = await preview({ date: '2026-12-04' }, [
      header({ policy: { id: 'POL1' } }),
      parent(),
      itemForm(['location'], [foreign]),
    ]);
    const send = parsed().preview.willSend;
    expect(send.fields).toMatchObject({ transactionDate: '2026-12-04', locationId: null, taxRateLocation: 'FOREIGN' });
    expect(send.expenseListDetailFormId).toBeNull();
  });

  it("falls back to the parent's date when the form has none, and refuses when neither has one", async () => {
    const { parsed } = await preview({}, [header(), parent(), itemForm(['transactionDate'])]);
    expect(parsed().preview.willSend.fields.transactionDate).toBe('2026-12-03');
    const { text } = await preview({}, [header(), parent([], { transactionDate: null }), itemForm(['transactionDate'])]);
    expect(text).toContain('pass `date`');
  });

  it('reports a save that returned no id instead of claiming success', async () => {
    const t = await toolHarness(registerItemizationTools, [header(), parent(), itemForm(), header(), parent(), itemForm(), { createExpense: null }]);
    harness = t.harness;
    const first = parseToolResult<Preview>(await t.harness.callTool('concur_add_itemization', args));
    const result = await t.harness.callTool('concur_add_itemization', { ...args, confirmToken: first.confirmToken });
    expect(textOf(result)).toContain('returned no id');
  });

  it('an itemization whose re-read fails is STILL a success, with the new itemizationId', async () => {
    const failedReRead = new Response(JSON.stringify({ data: null, errors: [fieldError(['employee', 'expenseReport'], 'corr-reread')] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    const t = await toolHarness(registerItemizationTools, [
      header(),
      parent(),
      itemForm(),
      header(),
      parent(),
      itemForm(),
      { createExpense: { id: ITEM } },
      failedReRead,
    ]);
    harness = t.harness;
    const first = parseToolResult<Preview>(await t.harness.callTool('concur_add_itemization', args));
    const result = await t.harness.callTool('concur_add_itemization', { ...args, confirmToken: first.confirmToken });
    expect((result as { isError?: boolean }).isError).toBeFalsy();
    const out = untrustedPayload(textOf(result));
    expect(out).toMatchObject({ created: true, itemizationId: ITEM });
    expect(out.verified).toBeUndefined();
    expect(out.verificationError).toMatch(/The change was made, but re-reading it failed: .*correlationId=corr-reread/);
  });
});
