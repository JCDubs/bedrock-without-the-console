/**
 * The prompt versions this stack keeps, oldest first.
 *
 * A PromptVersion snapshots the prompt's DRAFT at the moment CloudFormation
 * creates it, and never changes afterwards. So:
 *
 * - Roll forward: change the template in release-note-summariser-prompt.ts,
 *   append a new entry here and point ACTIVE_PROMPT_VERSION at it, then deploy.
 * - Roll back: point ACTIVE_PROMPT_VERSION at an older entry and deploy.
 *
 * Never edit or remove an existing entry. Changing its description replaces the
 * version (taking a fresh snapshot of today's draft) and removing it deletes the
 * version, along with your way back to it.
 */
export const PROMPT_VERSIONS = [
  { id: 'v1', description: 'Three bullet summary with a one-line why it matters' },
] as const;

export type PromptVersionId = (typeof PROMPT_VERSIONS)[number]['id'];

export const ACTIVE_PROMPT_VERSION: PromptVersionId = 'v1';
