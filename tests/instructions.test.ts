/**
 * The server's MCP `instructions` (sent once, at `initialize`) map how the
 * expense tools fit together. They name tools, so they rot the moment a tool
 * is renamed or removed: every `concur_*` name in them must be a registered
 * tool. The built server carrying them end to end is pinned in
 * `tests/server-boot.test.ts`.
 */

import { describe, expect, it } from 'vitest';
import { createTestHarness } from '@chrischall/mcp-utils/test';
import { ConcurClient } from '../src/client.js';
import { SERVER_INSTRUCTIONS } from '../src/instructions.js';
import { TOOL_REGISTRARS } from '../src/tools/index.js';

async function harness() {
  const client = new ConcurClient({ env: {}, readCookies: async () => ({ JWT: 'unused' }) });
  return createTestHarness(
    (server) => {
      for (const register of TOOL_REGISTRARS) register(server, client);
    },
    { instructions: SERVER_INSTRUCTIONS },
  );
}

describe('SERVER_INSTRUCTIONS', () => {
  it('names only registered tools', async () => {
    const registered = new Set((await (await harness()).listTools()).map((t) => t.name));
    const named = [...new Set(SERVER_INSTRUCTIONS.match(/\bconcur_[a-z_]+/g) ?? [])];
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((n) => !registered.has(n)), 'named in the instructions but not registered').toEqual([]);
  });

  it('maps the expense flow end to end', () => {
    for (const tool of [
      'concur_list_reports',
      'concur_create_report',
      'concur_list_available_expenses',
      'concur_move_available_expenses_to_report',
      'concur_create_expense',
      'concur_upload_slots',
      'concur_upload_receipt',
      'concur_list_available_receipts',
      'concur_attach_receipt',
      'concur_get_report',
      'concur_submit_report',
    ]) {
      expect(SERVER_INSTRUCTIONS).toContain(tool);
    }
  });

  it('stays short enough to be read once per session', () => {
    expect(SERVER_INSTRUCTIONS.length).toBeLessThanOrEqual(1_500);
  });

  it('reaches the client at initialize', async () => {
    expect((await harness()).client.getInstructions()).toBe(SERVER_INSTRUCTIONS);
  });
});
