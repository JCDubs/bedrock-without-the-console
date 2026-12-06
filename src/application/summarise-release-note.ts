import { createSummary, createSummaryRequest, type Summary } from '../domain/release-note';
import type { TextGenerator } from '../ports/text-generator';

export interface SummariseReleaseNoteInput {
  readonly audience: unknown;
  readonly releaseNote: unknown;
}

/**
 * Use case: summarise an AWS release note for a given audience. It validates
 * the input, asks the text generator for a summary and checks what came back.
 */
export class SummariseReleaseNote {
  constructor(private readonly textGenerator: TextGenerator) {}

  async execute(input: SummariseReleaseNoteInput): Promise<Summary> {
    const request = createSummaryRequest(input.audience, input.releaseNote);
    const generatedText = await this.textGenerator.generate({
      audience: request.audience,
      releaseNote: request.releaseNote,
    });
    return createSummary(request.audience, generatedText);
  }
}
