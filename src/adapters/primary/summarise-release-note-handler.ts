import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { SummariseReleaseNote } from '../../application/summarise-release-note';
import { InvalidSummaryRequestError, type Summary } from '../../domain/release-note';
import { BedrockConverseTextGenerator } from '../secondary/bedrock-converse-text-generator';

/**
 * Primary (driving) adapter: translates a Lambda invocation into a use case
 * call. This file is the composition root, the only place adapters are wired.
 */
export interface SummariseReleaseNoteEvent {
  readonly audience?: unknown;
  readonly releaseNote?: unknown;
}

export type SummariseReleaseNoteResult =
  { readonly ok: true; readonly summary: Summary } | { readonly ok: false; readonly error: string };

const promptVersionArn = process.env.PROMPT_VERSION_ARN;
if (!promptVersionArn) {
  throw new Error('PROMPT_VERSION_ARN must be set');
}

const useCase = new SummariseReleaseNote(
  new BedrockConverseTextGenerator(new BedrockRuntimeClient({}), promptVersionArn),
);

export const handler = async (
  event: SummariseReleaseNoteEvent,
): Promise<SummariseReleaseNoteResult> => {
  try {
    const summary = await useCase.execute({
      audience: event.audience,
      releaseNote: event.releaseNote,
    });
    return { ok: true, summary };
  } catch (error) {
    if (error instanceof InvalidSummaryRequestError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
};
