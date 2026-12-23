# Bedrock Without the Console: Inference Profiles, Prompts and Converse in CDK 🧱

[![ci](https://github.com/JCDubs/bedrock-without-the-console/actions/workflows/ci.yml/badge.svg)](https://github.com/JCDubs/bedrock-without-the-console/actions/workflows/ci.yml)

Companion code for my blog post [Bedrock Without the Console: Inference Profiles, Prompts and Converse in CDK](https://jcdubs.com/blog/bedrock-without-the-console). The post explains how it all works. This README just gets it running.

One CDK app deploys a cross-Region inference profile for Amazon Ergo-1.0, a versioned Bedrock prompt and a Lambda function that runs the prompt through the Converse API to summarise an AWS release note.

## Project layout

```text
lib/release-note-summariser-prompt.ts   # inference profile, prompt and prompt versions
lib/prompt-versions.ts                  # the version list and the active version
lib/summariser-function.ts              # the Converse Lambda and its IAM
src/                                    # ports and adapters: domain, use case, port, adapters
examples/                               # payloads for aws lambda invoke
test/                                   # unit, adapter, CDK assertion and cdk-nag tests
```

## Prerequisites

- Node.js 24 or later (`nvm use` picks up `.nvmrc`)
- AWS credentials for the AWS CLI, and the account and Region bootstrapped with `npx cdk bootstrap`

## Getting started

```bash
git clone https://github.com/JCDubs/bedrock-without-the-console.git
cd bedrock-without-the-console
npm ci
npm run verify   # format, lint, type check, test and synth with cdk-nag
```

## Deploy and try it

The stack deploys to your current AWS CLI Region using Ergo's global inference profile. Add `-c geoRegion=us` to use the US profile from a US Region.

```bash
export AWS_REGION=eu-west-1
npm run deploy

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

You get back `{"ok":true,"summary":{...}}`. Try `examples/invalid-request.json` to see input rejected before Bedrock is called.

To roll the prompt forward or back, see the comment in `lib/prompt-versions.ts`.

## Clean up

```bash
npm run destroy
```

You pay for the Ergo tokens and Lambda invocations you use, so destroy the stack when you're done. See [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/).

## Licence

[MIT](LICENSE). Feel free to fork the repo and use it in your own projects 🚀.
