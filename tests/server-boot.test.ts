/**
 * End-to-end boot guard: spawn the REAL built artifacts (`dist/index.js` with
 * node_modules, `dist/bundle.js` copied ALONE into an empty dir, as a .mcpb
 * install unpacks it) and run `initialize` → `tools/list`. Catches an eager
 * import of an esbuild-externalised / optional dependency and a `bin` path tsc
 * never emitted. Both boot with no Concur session, which also proves the
 * deferred-config-error pattern: the server lists its tools before any
 * credential exists.
 */

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';
import { SERVER_INSTRUCTIONS } from '../src/instructions.js';

defineServerBootSuite({
  root: join(import.meta.dirname, '..'),
  // A LOWER BOUND, never an exact count — the manifest roster test owns the list.
  minTools: 42,
  mustInclude: ['concur_healthcheck', 'concur_list_reports'],
  blankEnv: ['CONCUR_DC', 'CONCUR_WS_PORT'],
  // A throwaway HOME so a boot never reads or writes the developer's real
  // fetchproxy identity / pairing.
  env: { HOME: mkdtempSync(join(tmpdir(), 'concur-boot-home-')) },
  instructions: SERVER_INSTRUCTIONS,
});
