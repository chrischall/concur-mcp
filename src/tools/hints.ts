// Context-group hints, published on each tool as `_meta.mint` (the mcp-host
// context-groups contract). The vocabulary and builder come from
// `@chrischall/mcp-utils/mint`; this file only binds them to the `work` domain.
//
// `when` names THIS tool's own argument names (the host fills them), never
// values. No tool here declares a `subject`: every call acts on the signed-in
// employee (CONTEXT_ROLE), so there is no listable set of subjects to offer.

import { briefFlat } from '@chrischall/mcp-utils';
import { mintMeta } from '@chrischall/mcp-utils/mint';
import type { GraphqlWarning } from '../client.js';

/** `_meta` for a Concur tool: every tool here is in the `work` domain. */
export const workMeta = mintMeta('work');

/** A read of the user's own Concur records, a list or reference data. */
export const LOOKUP = workMeta('lookup');
/** A write that creates, edits or removes a record in Concur. */
export const CHANGE = workMeta('change');
/** A tool that fits no intent: the raw GraphQL escape hatch. */
export const OTHER = workMeta('other');
/** A write that reaches another person (an approver, an email recipient). */
export const SEND = workMeta('send');

/**
 * The text of one `-- error:` brief note per partial error Concur sent beside
 * the data, for `briefResult`'s `errors` (which adds the `-- error: ` prefix,
 * flattens and caps the line).
 */
export function briefErrors(warnings: readonly GraphqlWarning[]): string[] {
  return warnings.map(
    (w) => `Concur could not read ${w.path || 'part of the answer'}: ${briefFlat(w.message) ?? 'no reason given'}`,
  );
}
