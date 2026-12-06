# Bedrock Without the Console: Inference Profiles, Prompts and Converse in CDK 🧱

[![ci](https://github.com/JCDubs/bedrock-without-the-console/actions/workflows/ci.yml/badge.svg)](https://github.com/JCDubs/bedrock-without-the-console/actions/workflows/ci.yml)

Companion code for my blog post **[Bedrock Without the Console: Inference Profiles, Prompts and Converse in CDK](https://jcdubs.com/blog/bedrock-without-the-console)**.

The Amazon Bedrock Model access page is gone, so this repo puts the rest of Bedrock in code too. One CDK app deploys:

- **A cross-Region inference profile** for Claude Haiku 5.5. It uses the EU geo profile by default, so requests stay within EU Regions.
- **A versioned prompt** in Bedrock Prompt management (`release-note-summariser`) with `{{audience}}` and `{{releaseNote}}` variables, a British English system prompt and a low temperature.
- **A Lambda function** that runs the active prompt version through the Converse API to summarise an AWS release note for a given audience.
- **Least-privilege IAM** for all of it, checked by cdk-nag on every synth.

## What's in here

- **An AWS CDK v2 app in TypeScript** using `@aws-cdk/aws-bedrock-alpha` for the inference profile, prompt and prompt versions.
- **Ports and adapters**: input rules in `src/domain`, the summarise use case in `src/application`, the `TextGenerator` port in `src/ports` and the Bedrock Converse adapter in `src/adapters`.
- **Tests**: Jest unit tests with an in-memory fake of the port, an adapter test with `aws-sdk-client-mock` that checks the `ConverseCommand` input, and CDK assertion tests for the prompt, version, function and IAM.
- **cdk-nag** AWS Solutions checks, which fail the synth on any unacknowledged finding.
- **CI** with GitHub Actions: format, lint, type check, test and `cdk synth` on every push and pull request.

## Project layout

```text
bin/app.ts                                   # CDK app entry point (cdk-nag applied here)
lib/bedrock-without-the-console-stack.ts     # the stack: wires the prompt to the function
lib/release-note-summariser-prompt.ts        # inference profile, prompt and prompt versions
lib/prompt-versions.ts                       # the version list and the active version pointer
lib/summariser-function.ts                   # the Converse Lambda and its IAM
lib/geo-region.ts                            # reads the geoRegion context value
src/domain/                                  # input and output rules, no AWS or I/O
src/application/                             # the SummariseReleaseNote use case
src/ports/                                   # the TextGenerator port
src/adapters/primary/                        # the Lambda handler (composition root)
src/adapters/secondary/                      # the Bedrock Converse adapter
examples/                                    # payloads for aws lambda invoke
test/unit/                                   # domain and use case tests
test/adapters/                               # Converse adapter test
test/infra/                                  # CDK assertion and cdk-nag tests
```

## How the pieces fit

The function never names a model. Its `PROMPT_VERSION_ARN` environment variable points at a prompt version, and the adapter passes that ARN to Converse as the `modelId`, along with the variables:

```typescript
new ConverseCommand({
  modelId: this.promptVersionArn,
  promptVariables: toPromptVariables(variables),
});
```

Bedrock fills `{{audience}}` and `{{releaseNote}}` into the prompt version's messages, then sends it to the model that version was snapshotted with (here, the EU inference profile for Claude Haiku 5.5), using its system prompt and inference config. Change the prompt, model or temperature, and the Lambda code doesn't change at all.

## Model access

Since October 2025 there's no Model access page to visit. Serverless foundation models are enabled automatically, and IAM policies and SCPs decide who can invoke what. See [Simplified Amazon Bedrock model access](https://aws.amazon.com/blogs/security/simplified-amazon-bedrock-model-access) for the details.

Anthropic models are the exception. Each account (or the organisation's management account, which covers its member accounts) has to submit a one-time use case form before the first call. You can do that from a Claude model in the Bedrock console's model catalogue, or with the `PutUseCaseForModelAccess` API. If you skip it, the first invoke fails with an access error.

## Prompt versions: rolling forward and back

A `PromptVersion` is a snapshot of the prompt's draft taken when CloudFormation creates it. It never changes after that. Two versions created in the same deploy would be identical, so the repo keeps an explicit list of versions and a pointer to the active one in `lib/prompt-versions.ts`:

```typescript
export const PROMPT_VERSIONS = [
  { id: 'v1', description: 'Three bullet summary with a one-line why it matters' },
] as const;

export const ACTIVE_PROMPT_VERSION: PromptVersionId = 'v1';
```

**Roll forward:** change the prompt in `lib/release-note-summariser-prompt.ts`, add `{ id: 'v2', description: '...' }` to the list, set `ACTIVE_PROMPT_VERSION` to `'v2'` and deploy. CloudFormation updates the draft first, then creates v2 from it, then points the function at v2. v1 keeps its original snapshot.

**Roll back:** set `ACTIVE_PROMPT_VERSION` back to `'v1'` and deploy. Only the function's environment variable and its prompt permission change, and v1 keeps its original snapshot.

Never edit or delete an existing entry. Changing a version's description replaces it with a new snapshot of today's draft, and removing it deletes the version.

The alpha `Prompt` also has a `createVersion()` method. It names the version after a hash of the prompt, so every prompt change creates a new version and deletes the old one. That's handy for "always run the latest", but it throws away the version you'd want to roll back to, which is why this repo doesn't use it.

## Prerequisites

- Node.js 24 or later (`nvm use` picks up `.nvmrc`)
- An AWS account and credentials configured for the AWS CLI
- The Anthropic use case form submitted for the account (see [Model access](#model-access))
- The account and Region bootstrapped for the CDK: `npx cdk bootstrap`

## Getting started

```bash
git clone https://github.com/JCDubs/bedrock-without-the-console.git
cd bedrock-without-the-console
npm ci
npm run verify   # format, lint, type check, test and synth
```

## Deploy and try it

The stack deploys to the account and Region of your current AWS CLI profile. I deploy to London (`eu-west-2`), which works with the EU inference profile:

```bash
export AWS_REGION=eu-west-2
npm run deploy
```

To use a different inference profile, pass the `geoRegion` context value (`eu`, `us`, `au`, `jp` or `global`). Pick one that includes the Region you deploy to:

```bash
npx cdk deploy -c geoRegion=global
```

Grab the function name from the stack outputs, then summarise the example release note:

```bash
FUNCTION_NAME=$(aws cloudformation describe-stacks \
  --stack-name BedrockWithoutTheConsoleStack \
  --query "Stacks[0].Outputs[?OutputKey=='FunctionName'].OutputValue" \
  --output text)

aws lambda invoke \
  --function-name "$FUNCTION_NAME" \
  --cli-binary-format raw-in-base64-out \
  --payload file://examples/release-note.json \
  response.json && cat response.json
```

A successful call returns `{"ok":true,"summary":{"audience":"...","text":"..."}}`. Invalid input is rejected before Bedrock is called:

```bash
aws lambda invoke \
  --function-name "$FUNCTION_NAME" \
  --cli-binary-format raw-in-base64-out \
  --payload file://examples/invalid-request.json \
  response.json && cat response.json
```

That one returns `{"ok":false,"error":"audience needs some text"}`.

## IAM and cdk-nag

The function's role gets three statements:

- **The inference profile**, from `inferenceProfile.grantInvoke(fn)`: `bedrock:GetInferenceProfile` and `bedrock:InvokeModel*` on the EU profile ARN.
- **The model in every destination Region**, also from `grantInvoke`: `bedrock:GetFoundationModel` and `bedrock:InvokeModel*` on `arn:aws:bedrock:*::foundation-model/anthropic.claude-haiku-5-5`. The profile can route to any of its destination Regions, so the Region is a wildcard. It's still one model.
- **The prompt**: `bedrock:RenderPrompt` and `bedrock:InvokeModel` on the prompt and its active version only.

cdk-nag flags the two wildcards from `grantInvoke` (the `InvokeModel*` action and the `*` Region). They're acknowledged on the function alone, with a reason, in `lib/summariser-function.ts`. So is the `AWSLambdaBasicExecutionRole` managed policy, which only grants CloudWatch Logs access.

## Clean up

Everything in the stack is deleted with it, including the prompt, its versions and the log group:

```bash
npm run destroy
```

## Cost

You pay for the Claude Haiku 5.5 tokens each invoke uses, plus the Lambda invocations, so light experimentation should cost very little. Check [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) for current prices, and destroy the stack when you're finished.

## Licence

[MIT](LICENSE). Feel free to fork the repo and use it in your own projects 🚀.
