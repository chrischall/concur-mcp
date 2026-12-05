import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPackaging, checkReleaseFiles } from '@chrischall/mcp-utils/test';
import { VERSION } from '../src/version.js';

const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const readText = (p: string) => readFileSync(join(ROOT, p), 'utf8');

// These only fail once a tag exists (npm provenance validates repository.url,
// the registry validates the scoped name), so assert them up front.
describe('packaging', () => {
  const pkg = read('package.json');

  it('meets the fleet packaging contract (package.json, plugin, .mcp.json, server.json, manifest schema)', () => {
    expect(
      checkPackaging({ root: ROOT, requireFiles: ['.claude-plugin', '.mcp.json', 'manifest.json', 'server.json'] }),
    ).toEqual([]);
  });

  it('release-please bumps every version-bearing file, and they agree with package.json', () => {
    expect(checkReleaseFiles({ root: ROOT, versionFiles: ['src/version.ts'] })).toEqual([]);
    expect(VERSION).toBe(pkg.version);
  });

  it('publishes as @chrischall/concur-mcp with a single unscoped bin at the tsc entry', () => {
    expect(pkg.name).toBe('@chrischall/concur-mcp');
    expect(pkg.repository?.url).toBe('git+https://github.com/chrischall/concur-mcp.git');
    expect(pkg.bin).toEqual({ 'concur-mcp': 'dist/index.js' });
  });

  it('a brand-new package stays 0.x on breaking changes', () => {
    // Config only — never pin the manifest version here: release PRs bump it.
    expect(read('release-please-config.json').packages['.']['bump-minor-pre-major']).toBe(true);
  });

  it('mint.yaml keeps the bridge identity across restarts and declares the env it reads', () => {
    const mint = readText('mint.yaml');
    expect(mint).toMatch(/slug: concur\n/);
    expect(mint).toMatch(/dataDir:\s*true/);
    for (const name of [
      'CONCUR_DC',
      'CONCUR_WS_PORT',
      'CONCUR_OUTPUT_DIR',
      'CONCUR_UPLOAD_ROOTS',
      'CONCUR_INLINE_RECEIPTS',
      'CONCUR_DEBUG',
      'MCP_CONFIRM_MODE',
      'MCP_CONFIRM_ELICITATION',
    ]) {
      expect(mint, name).toMatch(new RegExp(`- name: ${name}\\n`));
    }
    // Egress is tenant-derived (www-<dc>.api…), so no fixed allow-list is declared.
    expect(mint).not.toMatch(/^egress:/m);
  });

  it('mint.yaml summary fits the catalog limit (200 UTF-16 units) and ends a sentence', () => {
    // `summary: >-` is a folded scalar: its indented lines join with spaces.
    const block = readText('mint.yaml').match(/^summary: >-\n((?: {2}.*\n)+)/m);
    expect(block, 'summary must be a folded >- scalar').not.toBeNull();
    const summary = block![1]
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join(' ');
    expect(summary.length).toBeLessThanOrEqual(200);
    expect(summary).toMatch(/[.!?]$/);
  });

  it('the vitest pair is grouped first in dependabot so a major never splits it', () => {
    const dependabot = readText('.github/dependabot.yml');
    const groups = dependabot.slice(dependabot.indexOf('groups:'));
    expect(groups.indexOf('vitest:')).toBeGreaterThan(-1);
    expect(groups.indexOf('vitest:')).toBeLessThan(groups.indexOf('dev-dependencies:'));
    expect(groups).toMatch(/- "@vitest\/coverage-v8"/);
  });
});
