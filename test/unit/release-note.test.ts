import {
  createSummary,
  createSummaryRequest,
  EmptySummaryError,
  InvalidSummaryRequestError,
  MAX_AUDIENCE_LENGTH,
  MAX_RELEASE_NOTE_LENGTH,
} from '../../src/domain/release-note';

describe('createSummaryRequest', () => {
  it('trims the audience and release note', () => {
    expect(
      createSummaryRequest('  platform engineers ', '\nLambda now supports Node.js 26.\n'),
    ).toEqual({
      audience: 'platform engineers',
      releaseNote: 'Lambda now supports Node.js 26.',
    });
  });

  it('accepts text at the maximum lengths', () => {
    const audience = 'a'.repeat(MAX_AUDIENCE_LENGTH);
    const releaseNote = 'r'.repeat(MAX_RELEASE_NOTE_LENGTH);

    expect(createSummaryRequest(audience, releaseNote)).toEqual({ audience, releaseNote });
  });

  it.each([
    ['an empty audience', '   ', 'A release note', 'audience needs some text'],
    ['a missing audience', undefined, 'A release note', 'audience needs some text'],
    ['a non-string audience', 42, 'A release note', 'audience needs some text'],
    [
      'a long audience',
      'a'.repeat(MAX_AUDIENCE_LENGTH + 1),
      'A release note',
      `audience can't be longer than ${MAX_AUDIENCE_LENGTH} characters`,
    ],
    ['an empty release note', 'developers', '', 'releaseNote needs some text'],
    [
      'a long release note',
      'developers',
      'r'.repeat(MAX_RELEASE_NOTE_LENGTH + 1),
      `releaseNote can't be longer than ${MAX_RELEASE_NOTE_LENGTH} characters`,
    ],
  ])('rejects %s', (_case, audience, releaseNote, message) => {
    expect(() => createSummaryRequest(audience, releaseNote)).toThrow(
      new InvalidSummaryRequestError(message),
    );
  });
});

describe('createSummary', () => {
  it('trims the generated text', () => {
    expect(createSummary('developers', '\n- Faster cold starts\n')).toEqual({
      audience: 'developers',
      text: '- Faster cold starts',
    });
  });

  it('rejects an empty summary', () => {
    expect(() => createSummary('developers', '  ')).toThrow(EmptySummaryError);
  });
});
