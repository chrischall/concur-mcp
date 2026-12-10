/**
 * Truthful annotations on every tool, read off the REGISTERED config (the
 * wire), not a hand-kept list.
 *
 * `destructiveHint` DEFAULTS TO TRUE whenever `readOnlyHint` is false, so a
 * write that forgets it publishes as destructive and nothing fails — a
 * considered `false` and a forgotten one look identical. So every non-read
 * must set it explicitly, and no read may claim to destroy anything.
 */

import { describe, expect, it } from 'vitest';
import { annotationProblems } from '@chrischall/mcp-utils/test';
import { registeredTools } from './helpers.js';

interface Ann {
  readOnlyHint?: unknown;
  destructiveHint?: unknown;
  openWorldHint?: unknown;
}

async function annotations(): Promise<Record<string, Ann | undefined>> {
  return Object.fromEntries((await registeredTools()).map((t) => [t.name, t.annotations as Ann | undefined]));
}

/**
 * The tools with NO inverse in this tool set (or that reach another person).
 * Pinned so a reclassification is a deliberate, reviewed edit.
 */
const DESTRUCTIVE = [
  'concur_add_itemization', // no tool removes a single itemization; deleting the parent takes them all
  'concur_add_missing_receipt_declaration', // an employee certification; no tool (or UI action) removes it
  'concur_add_report_comment', // permanent, seen by approvers — no delete
  'concur_append_receipt', // no tool removes a single appended page; detach takes the whole receipt
  'concur_delete_available_expenses',
  'concur_delete_expenses',
  'concur_delete_receipt',
  'concur_delete_report',
  'concur_graphql_mutation', // arbitrary — cannot know it is reversible
  'concur_move_available_expenses_to_report', // no move-back operation
  'concur_send_itinerary', // real email to third parties
  'concur_set_attendees', // replaces the attendee list; no tool reads the old list back (or clears it)
  'concur_submit_report', // reaches the approver
  'concur_upload_receipt', // `append: true` is the same irreversible append
].sort();

/**
 * The only tools that never reach Concur (or any other server): concur_list_operations reads the
 * bundled operation index; concur_upload_slots only signs blob-store PUT URLs.
 */
const LOCAL_ONLY = ['concur_list_operations', 'concur_upload_slots'];

describe('tool annotations', () => {
  it('covers the whole surface (a meta-test that silently covers half is worse than none)', async () => {
    expect(Object.keys(await annotations()).length).toBeGreaterThanOrEqual(40);
  });

  it('meets the fleet annotation rules: explicit boolean hints, destructiveHint on every write, no destructive read', async () => {
    expect(annotationProblems(await registeredTools(), { requireOpenWorld: true })).toEqual([]);
  });

  it('marks exactly the irreversible writes destructive', async () => {
    const destructive = Object.entries(await annotations())
      .filter(([, a]) => a?.readOnlyHint === false && a?.destructiveHint === true)
      .map(([name]) => name)
      .sort();
    expect(destructive).toEqual(DESTRUCTIVE);
  });

  it('sets an explicit boolean openWorldHint on every tool, false only for the local ones', async () => {
    const all = Object.entries(await annotations());
    expect(all.filter(([, a]) => typeof a?.openWorldHint !== 'boolean').map(([name]) => name)).toEqual([]);
    expect(all.filter(([, a]) => a?.openWorldHint === false).map(([name]) => name).sort()).toEqual(LOCAL_ONLY);
  });
});
