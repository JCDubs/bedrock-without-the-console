import { SummariseReleaseNote } from '../../src/application/summarise-release-note';
import { EmptySummaryError, InvalidSummaryRequestError } from '../../src/domain/release-note';
import type { PromptVariables, TextGenerator } from '../../src/ports/text-generator';

class FakeTextGenerator implements TextGenerator {
  readonly calls: PromptVariables[] = [];

  constructor(private readonly reply: string) {}

  async generate(variables: PromptVariables): Promise<string> {
    this.calls.push(variables);
    return this.reply;
  }
}

describe('SummariseReleaseNote', () => {
  it('passes the cleaned-up variables to the text generator and returns the summary', async () => {
    const generator = new FakeTextGenerator('- Node.js 26 is now available on Lambda\n');
    const useCase = new SummariseReleaseNote(generator);

    const summary = await useCase.execute({
      audience: ' serverless developers ',
      releaseNote: 'AWS Lambda now supports Node.js 26.',
    });

    expect(generator.calls).toEqual([
      { audience: 'serverless developers', releaseNote: 'AWS Lambda now supports Node.js 26.' },
    ]);
    expect(summary).toEqual({
      audience: 'serverless developers',
      text: '- Node.js 26 is now available on Lambda',
    });
  });

  it('rejects invalid input without calling the text generator', async () => {
    const generator = new FakeTextGenerator('unused');
    const useCase = new SummariseReleaseNote(generator);

    await expect(
      useCase.execute({ audience: 'developers', releaseNote: '' }),
    ).rejects.toBeInstanceOf(InvalidSummaryRequestError);
    expect(generator.calls).toHaveLength(0);
  });

  it('rejects an empty reply from the text generator', async () => {
    const useCase = new SummariseReleaseNote(new FakeTextGenerator(''));

    await expect(
      useCase.execute({ audience: 'developers', releaseNote: 'A release note' }),
    ).rejects.toBeInstanceOf(EmptySummaryError);
  });
});
