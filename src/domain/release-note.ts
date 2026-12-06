/**
 * The domain layer holds business rules only. It has no AWS SDK, no Lambda
 * types and no I/O, so it can be unit tested without mocks.
 */
export interface SummaryRequest {
  readonly audience: string;
  readonly releaseNote: string;
}

export interface Summary {
  readonly audience: string;
  readonly text: string;
}

export const MAX_AUDIENCE_LENGTH = 100;
export const MAX_RELEASE_NOTE_LENGTH = 10_000;

export class InvalidSummaryRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSummaryRequestError';
  }
}

export class EmptySummaryError extends Error {
  constructor() {
    super('The model returned an empty summary');
    this.name = 'EmptySummaryError';
  }
}

const requireText = (field: string, value: unknown, maxLength: number): string => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length === 0) {
    throw new InvalidSummaryRequestError(`${field} needs some text`);
  }
  if (trimmed.length > maxLength) {
    throw new InvalidSummaryRequestError(`${field} can't be longer than ${maxLength} characters`);
  }
  return trimmed;
};

export const createSummaryRequest = (audience: unknown, releaseNote: unknown): SummaryRequest => ({
  audience: requireText('audience', audience, MAX_AUDIENCE_LENGTH),
  releaseNote: requireText('releaseNote', releaseNote, MAX_RELEASE_NOTE_LENGTH),
});

export const createSummary = (audience: string, generatedText: string): Summary => {
  const text = generatedText.trim();
  if (text.length === 0) {
    throw new EmptySummaryError();
  }
  return { audience, text };
};
