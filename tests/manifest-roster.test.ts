/**
 * `manifest.json`'s `tools` array is what an `.mcpb` host shows the user — and
 * nothing else reads it, so a tool missing from it is callable by name, boots
 * fine, and is simply never offered. Guard the roster in BOTH directions
 * against the REAL registrars (the same list `src/index.ts` registers), and
 * keep the README's tools table honest the same way.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkManifestRoster } from '@chrischall/mcp-utils/test';
import { DENIED_MUTATIONS } from '../src/graphql-guard.js';
import { registeredTools } from './helpers.js';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

describe('manifest.json and README tool roster', () => {
  it('lists exactly the registered tools in manifest.json and the README — none missing, none stale', async () => {
    expect(checkManifestRoster({ root: ROOT, registered: await registeredTools(), readme: true, prefix: 'concur' })).toEqual([]);
  });

  it('every registered tool has a non-blank description', async () => {
    expect((await registeredTools()).filter((t) => !t.description?.trim()).map((t) => t.name)).toEqual([]);
  });
});

describe('README out-of-scope refusal list', () => {
  // The README promises a safety guard; it must name exactly the operations
  // DENIED_MUTATIONS refuses — no more (a promise the guard does not keep), no
  // fewer. The list is the one line beginning "Refused by `concur_graphql_mutation`".
  it('names exactly the operations the deny-list refuses', () => {
    const line = read('README.md')
      .split('\n')
      .find((l) => l.startsWith('Refused by `concur_graphql_mutation`'));
    expect(line, 'refusal line missing from README').toBeDefined();
    const named = new Set([...line!.matchAll(/`([A-Za-z]+)`/g)].map((m) => m[1]!));
    named.delete('concur_graphql_mutation');
    const denied = new Set(DENIED_MUTATIONS.flatMap((d) => d.operationNames));
    expect([...named].filter((n) => !denied.has(n)), 'named but not refused').toEqual([]);
    expect([...denied].filter((n) => !named.has(n)), 'refused but not named').toEqual([]);
  });
});
