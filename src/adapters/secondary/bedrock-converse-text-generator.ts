import {
  ConverseCommand,
  type BedrockRuntimeClient,
  type ContentBlock,
  type PromptVariableValues,
} from '@aws-sdk/client-bedrock-runtime';
import type { PromptVariables, TextGenerator } from '../../ports/text-generator';

/**
 * Secondary adapter: implements the TextGenerator port with the Bedrock
 * Converse API. The model ID is a Prompt management version ARN, so the
 * model, system prompt, messages and inference config all come from the
 * prompt version. We only send the variables.
 */
export class BedrockConverseTextGenerator implements TextGenerator {
  constructor(
    private readonly client: BedrockRuntimeClient,
    private readonly promptVersionArn: string,
  ) {}

  async generate(variables: PromptVariables): Promise<string> {
    const response = await this.client.send(
      new ConverseCommand({
        modelId: this.promptVersionArn,
        promptVariables: toPromptVariables(variables),
      }),
    );
    return joinText(response.output?.message?.content ?? []);
  }
}

const toPromptVariables = (variables: PromptVariables): Record<string, PromptVariableValues> =>
  Object.fromEntries(Object.entries(variables).map(([name, text]) => [name, { text }]));

const joinText = (content: ContentBlock[]): string =>
  content
    .map((block) => block.text)
    .filter((text): text is string => text !== undefined)
    .join('');
