import { vi } from 'vitest';
import { createBlobStore, type BlobStore } from '@chrischall/mcp-utils/export';
import { createTestHarness, fakeJwt, listRegisteredTools, type ListedTool, type TestHarness } from '@chrischall/mcp-utils/test';
import type { McpServer } from '@modelcontextprotocol/server';
import { ConcurClient } from '../src/client.js';
import { TOOL_REGISTRARS } from '../src/tools/index.js';

// Shared test fixtures. No real credential: fake JWTs are unsigned base64url
// JSON with a dummy signature segment.

export const NOW = 1_800_000_000; // epoch seconds
export const SUB = '0a1b2c3d-0000-4000-8000-000000000001';

export { fakeJwt, textOf } from '@chrischall/mcp-utils/test';

export const goodClaims = (exp = NOW + 3600, dc = 'us2') => ({
  iss: `https://${dc}.api.concursolutions.com`,
  sub: SUB,
  exp,
  iat: exp - 3600,
});

/** Every tool the server registers (the same list `src/index.ts` serves), as `tools/list` shows them. */
export function registeredTools(): Promise<ListedTool[]> {
  const client = new ConcurClient({ env: {}, readCookies: async () => ({ JWT: 'unused' }) });
  return listRegisteredTools(TOOL_REGISTRARS.map((register) => (server: McpServer) => register(server, client)));
}

// ── tool-test harness ──────────────────────────────────────────────────────


export interface SentRequest {
  url: string;
  query: string;
  variables: Record<string, unknown>;
  /** The raw request (multipart uploads and downloads carry no GraphQL body). */
  init: RequestInit;
}

export const gqlOk = (data: unknown) =>
  new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });

/** A Concur field error (a 200's `errors[]` entry) at `path`. */
export const fieldError = (path: Array<string | number>, correlationId = 'corr-1') => ({
  message: 'An error occurred',
  path,
  extensions: { dataSource: 'LegacyService', response: { status: 500 }, correlationId },
});

/** A 200 with data AND errors[] — Concur's usual partial answer. */
export const gqlPartial = (data: unknown, ...errors: unknown[]) =>
  new Response(JSON.stringify({ data, errors }), { status: 200, headers: { 'content-type': 'application/json' } });

/**
 * A ConcurClient whose fetch answers each request with the next scripted
 * `data` payload (or Response), recording what was sent. No network.
 */
export async function toolHarness(
  register: (server: McpServer, client: ConcurClient) => void,
  script: Array<unknown | Response>,
): Promise<{ harness: TestHarness; sent: SentRequest[]; jwt: string }> {
  const jwt = fakeJwt(goodClaims(NOW + 45 * 60 + 30));
  const queue = [...script];
  const sent: SentRequest[] = [];
  const client = new ConcurClient({
    env: {},
    readCookies: async () => ({ JWT: jwt }),
    now: () => NOW * 1000,
    fetchImpl: (async (url: string, init: RequestInit) => {
      const body = (typeof init.body === 'string' ? JSON.parse(init.body) : { query: '' }) as {
        query: string;
        variables?: Record<string, unknown>;
      };
      sent.push({ url: String(url), query: body.query, variables: body.variables ?? {}, init });
      if (queue.length === 0) throw new Error('unexpected fetch');
      const next = queue.shift();
      return next instanceof Response ? next : gqlOk(next);
    }) as unknown as typeof fetch,
  });
  const harness = await createTestHarness((server) => register(server, client));
  return { harness, sent, jwt };
}

/** An untrusted-framed result's payload, after checking the markers are there. */
export function untrustedPayload(text: string): Record<string, unknown> {
  const { untrusted_content, note, ...rest } = JSON.parse(text) as Record<string, unknown>;
  if (untrusted_content !== true || typeof note !== 'string') throw new Error(`not untrusted-framed: ${text.slice(0, 80)}`);
  return rest;
}

// ── fake mcp-host blob store ───────────────────────────────────────────────

export const BLOB_BASE = 'https://blob.example.test/b/reg-test';

export interface FakeBlobStore {
  store: BlobStore;
  /** Objects by key. */
  objects: Map<string, { bytes: Uint8Array; contentType: string }>;
  /** Every exchange the store made, in order. */
  calls: Array<{ method: string; key: string }>;
  /** Make every DELETE answer HTTP 500. */
  failDeletes(): void;
  /** PUT a file the way a caller's curl would, to a slot's signed URL. */
  curlPut(uploadUrl: string, bytes: Uint8Array, contentType: string): Promise<Response>;
}

/**
 * A real mcp-utils BlobStore (real signing) whose gateway is an in-memory map
 * behind a stubbed global `fetch` — the Concur client has its own fetchImpl,
 * so the two never mix. Call `vi.unstubAllGlobals()` in afterEach.
 */
export function fakeBlobStore(): FakeBlobStore {
  const objects = new Map<string, { bytes: Uint8Array; contentType: string }>();
  const calls: Array<{ method: string; key: string }> = [];
  let deletesFail = false;
  const prefix = new URL(BLOB_BASE).pathname + '/';
  const gateway = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    if (!url.pathname.startsWith(prefix) || !url.searchParams.get('sig') || !url.searchParams.get('exp')) {
      return new Response('forbidden', { status: 403 });
    }
    const key = url.pathname.slice(prefix.length).split('/').map(decodeURIComponent).join('/');
    const method = init.method ?? 'GET';
    calls.push({ method, key });
    if (method === 'PUT') {
      const bytes = new Uint8Array(await new Response(init.body).arrayBuffer());
      objects.set(key, { bytes, contentType: new Headers(init.headers).get('content-type') ?? '' });
      return new Response(null, { status: 200 });
    }
    if (method === 'DELETE') {
      if (deletesFail) return new Response('boom', { status: 500 });
      objects.delete(key);
      return new Response(null, { status: 204 });
    }
    const obj = objects.get(key);
    if (!obj) return new Response('not found', { status: 404 });
    return new Response(obj.bytes as Uint8Array<ArrayBuffer>, { status: 200, headers: { 'content-type': obj.contentType } });
  };
  vi.stubGlobal('fetch', gateway);
  return {
    store: createBlobStore({ baseUrl: BLOB_BASE, signingKey: 'test-signing-key' }),
    objects,
    calls,
    failDeletes: () => {
      deletesFail = true;
    },
    curlPut: (uploadUrl, bytes, contentType) =>
      gateway(uploadUrl, { method: 'PUT', headers: { 'content-type': contentType }, body: bytes as Uint8Array<ArrayBuffer> }),
  };
}
