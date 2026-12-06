/**
 * Secondary (driven) port. The application asks for text to be generated from
 * a set of named variables and doesn't care which model, prompt or API does it.
 */
export type PromptVariables = Readonly<Record<string, string>>;

export interface TextGenerator {
  generate(variables: PromptVariables): Promise<string>;
}
