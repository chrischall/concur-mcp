// Tax pick lists (e.g. a VAT Rate) set through `fields` travel as `taxFields`
// entries, in the shape the web app's serializer builds: {id, taxAuthorityId,
// taxFormId, value, listItemId}. Live-verified on eu2 (an Austrian public-
// transport expense at 10% → Concur computed the VAT). No network here.

import { afterEach, describe, expect, it } from 'vitest';
import { parseToolResult, type TestHarness } from '@chrischall/mcp-utils/test';
import { CREATE_EXPENSE, EXPENSE_FORM, NEW_EXPENSE_FORM, UPDATE_EXPENSE } from '../src/graphql/expense-writes.js';
import { GET_EXPENSE } from '../src/graphql/expenses.js';
import { registerExpenseWriteTools } from '../src/tools/expense-writes.js';
import { isSettable, isSettableTax, isTaxKey, whyNotSettable } from '../src/tools/expense-fields.js';
import type { FormField } from '../src/tools/forms.js';
import { SUB, toolHarness } from './helpers.js';

const RID = '0123456789ABCDEF0123';
const E1 = '0123456789abcdef0123456789abcdef';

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

const rw = (f: FormField): FormField => ({ accessMode: 'READ_WRITE', value: null, ...f });

const VAT: FormField = rw({
  id: 'tax_0_custom1',
  label: 'VAT Rate',
  dataType: 'LIST',
  control: 'PICK_LIST',
  isRequired: true,
  taxAuthorityId: 'AUTH-AT',
  taxFormId: 'TAXFORM-1',
  options: [
    { id: 'ITEM10', code: 'Reduced', value: '10%' },
    { id: 'ITEM20', code: 'Standard', value: '20%' },
  ],
});
const PAYMENT = rw({ id: 'paymentTypeId', label: 'Payment Type', defaultValue: { value: 'Cash', code: 'CASH', listItemId: 'CASH' } });
const TICKET = rw({ id: 'ticketNumber', label: 'Ticket Number', dataType: 'STRING', control: 'EDIT', maximumLength: 32 });
const FORM: FormField[] = [PAYMENT, TICKET, VAT];

const header = () => ({
  employee: {
    userId: SUB,
    expenseReport: {
      reportId: RID,
      reportDetails: {
        id: RID,
        name: 'Wien',
        currencyCode: 'EUR',
        policy: { id: 'POL1', expenseListDetailFormId: 'FORM1' },
        expenseTypes: [{ id: 'TRAIN', code: 'TRAIN', name: 'Public Transport', parentName: 'Transportation' }],
        meta: { isSubmitted: false, canAddExpense: true },
      },
    },
  },
});
const newForm = () => ({ ...header(), newExpenseForm: { mainForm: { fields: FORM } } });
const existing = (fields: FormField[] = FORM) => ({
  employee: {
    userId: SUB,
    expenseReport: {
      reportId: RID,
      reportDetails: { id: RID, name: 'Wien', currencyCode: 'EUR', policy: { id: 'POL1', expenseListDetailFormId: 'FORM1' } },
      entry: {
        id: E1,
        transactionDate: '2026-12-03',
        paymentType: { id: 'CASH', name: 'Cash' },
        transactionAmount: { value: 2.4, currencyCode: 'EUR' },
        isPersonalExpense: false,
      },
    },
  },
  existingExpenseForm: { expenseId: E1, expenseTypeId: 'TRAIN', mainForm: { isFormEditable: true, fields } },
});
const expenseData = () => ({
  entryExceptions: { entryExceptions: [], itemizationsExceptions: [] },
  ...existing(),
});

async function confirmed(name: string, args: Record<string, unknown>, script: unknown[]) {
  const t = await toolHarness(registerExpenseWriteTools, script);
  harness = t.harness;
  const first = parseToolResult<Preview>(await t.harness.callTool(name, args));
  expect(first.status).toBe('confirmation-required');
  const phase1 = t.sent.length;
  const result = await t.harness.callTool(name, { ...args, confirmToken: first.confirmToken });
  return { preview: first, result, sent: t.sent.slice(phase1) };
}

const ENTRY = { id: 'tax_0_custom1', taxAuthorityId: 'AUTH-AT', taxFormId: 'TAXFORM-1', value: 'ITEM10', listItemId: 'ITEM10' };

describe('tax fields — catalogue', () => {
  it('a tax pick list with its authority and form is settable; other tax fields are not', () => {
    expect(isTaxKey('tax_0_custom1')).toBe(true);
    expect(isTaxKey('custom1')).toBe(false);
    expect(isSettable(VAT)).toBe(true);
    const noForm = { ...VAT, taxFormId: null };
    expect(isSettableTax(noForm)).toBe(false);
    const amount = rw({ id: 'tax_0_amount', label: 'Tax Amount', dataType: 'AMOUNT', control: 'EDIT' });
    expect(isSettable(amount)).toBe(false);
    expect(whyNotSettable(amount)).toMatch(/only tax pick lists/);
  });
});

describe('concur_create_expense — VAT Rate', () => {
  it('sends the VAT rate as a taxFields entry, not in fields', async () => {
    const args = { reportId: RID, expenseType: 'TRAIN', date: '2026-12-03', amount: 2.4, fields: { 'VAT Rate': '10%' } };
    const { preview: p, sent } = await confirmed('concur_create_expense', args, [
      header(),
      newForm(),
      header(),
      newForm(),
      { createExpense: { id: E1 } },
      expenseData(),
    ]);
    expect(p.preview.willSend.taxFields).toEqual([ENTRY]);
    expect(p.preview.willSend.fields).not.toHaveProperty('tax_0_custom1');
    expect(p.preview.missingRequired).toBeUndefined();
    expect(sent.map((s) => s.query)).toEqual([NEW_EXPENSE_FORM, NEW_EXPENSE_FORM, CREATE_EXPENSE, GET_EXPENSE]);
    expect(sent[2]!.variables.taxFields).toEqual([ENTRY]);
  });

  it('without a VAT rate: taxFields stays null and the rate is reported as missing', async () => {
    const args = { reportId: RID, expenseType: 'TRAIN', date: '2026-12-03', amount: 2.4 };
    const t = await toolHarness(registerExpenseWriteTools, [header(), newForm()]);
    harness = t.harness;
    const p = parseToolResult<Preview>(await t.harness.callTool('concur_create_expense', args));
    expect(p.preview.willSend.taxFields).toBeNull();
    expect(p.preview.missingRequired).toEqual([{ label: 'VAT Rate', field: 'tax_0_custom1' }]);
  });
});

describe('concur_update_expense — VAT Rate', () => {
  const ids = { reportId: RID, expenseId: E1 };

  it('sets the VAT rate on an existing expense: empty fields, one taxFields entry', async () => {
    const { preview: p, sent } = await confirmed('concur_update_expense', { ...ids, fields: { 'VAT Rate': '10%' } }, [
      existing(),
      existing(),
      { updateExpense: { id: E1 } },
      expenseData(),
    ]);
    expect(p.preview.willSend.fields).toEqual({});
    expect(p.preview.willSend.taxFields).toEqual([ENTRY]);
    expect(p.preview.changes).toEqual([{ label: 'VAT Rate', field: 'tax_0_custom1', from: null, to: '10%' }]);
    expect(sent.map((s) => s.query)).toEqual([EXPENSE_FORM, UPDATE_EXPENSE, GET_EXPENSE]);
  });

  it('a change that does not touch tax sends taxFields null', async () => {
    const withVat = [PAYMENT, TICKET, { ...VAT, value: { id: 'ITEM10', listItemValue: '10%', code: 'Reduced' } }];
    const { preview: p } = await confirmed('concur_update_expense', { ...ids, fields: { 'Ticket Number': 'T-1' } }, [
      existing(withVat),
      existing(withVat),
      { updateExpense: { id: E1 } },
      expenseData(),
    ]);
    expect(p.preview.willSend.fields).toEqual({ ticketNumber: 'T-1' });
    expect(p.preview.willSend.taxFields).toBeNull();
  });

  it('setting the rate it already has is "nothing to change"', async () => {
    const withVat = [PAYMENT, TICKET, { ...VAT, value: { id: 'ITEM10', listItemValue: '10%', code: 'Reduced' } }];
    const t = await toolHarness(registerExpenseWriteTools, [existing(withVat)]);
    harness = t.harness;
    const result = await t.harness.callTool('concur_update_expense', { ...ids, fields: { 'VAT Rate': '10%' } });
    expect(JSON.stringify(result)).toMatch(/Nothing to change/);
  });
});
