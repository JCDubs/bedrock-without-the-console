import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { mockClient } from 'aws-sdk-client-mock';
import { BedrockConverseTextGenerator } from '../../src/adapters/secondary/bedrock-converse-text-generator';

const PROMPT_VERSION_ARN = 'arn:aws:bedrock:eu-west-2:111122223333:prompt/PROMPT12345:1';

describe('BedrockConverseTextGenerator', () => {
  const bedrock = mockClient(BedrockRuntimeClient);

  beforeEach(() => bedrock.reset());

  it('sends the prompt version ARN as the model ID with text prompt variables', async () => {
    bedrock.on(ConverseCommand).resolves({
      output: { message: { role: 'assistant', content: [{ text: 'A summary' }] } },
    });
    const generator = new BedrockConverseTextGenerator(
      new BedrockRuntimeClient({}),
      PROMPT_VERSION_ARN,
    );

    await generator.generate({ audience: 'developers', releaseNote: 'A release note' });

    expect(bedrock.commandCalls(ConverseCommand)[0]?.args[0].input).toEqual({
      modelId: PROMPT_VERSION_ARN,
      promptVariables: {
        audience: { text: 'developers' },
        releaseNote: { text: 'A release note' },
      },
    });
  });

  it('joins the text blocks in the reply', async () => {
    bedrock.on(ConverseCommand).resolves({
      output: {
        message: {
          role: 'assistant',
          content: [{ text: '- First point\n' }, { text: '- Second point' }],
        },
      },
    });
    const generator = new BedrockConverseTextGenerator(
      new BedrockRuntimeClient({}),
      PROMPT_VERSION_ARN,
    );

    await expect(generator.generate({ audience: 'a', releaseNote: 'b' })).resolves.toBe(
      '- First point\n- Second point',
    );
  });

  it('returns an empty string when the reply has no message', async () => {
    bedrock.on(ConverseCommand).resolves({});
    const generator = new BedrockConverseTextGenerator(
      new BedrockRuntimeClient({}),
      PROMPT_VERSION_ARN,
    );

    await expect(generator.generate({ audience: 'a', releaseNote: 'b' })).resolves.toBe('');
  });
});
