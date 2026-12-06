import type { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';
import { CfnOutput, Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';
import { DEFAULT_GEO_REGION } from './geo-region';
import { ReleaseNoteSummariserPrompt } from './release-note-summariser-prompt';
import { SummariserFunction } from './summariser-function';

export interface BedrockWithoutTheConsoleStackProps extends StackProps {
  /** Which cross-Region inference profile to use. Defaults to the global profile. */
  readonly geoRegion?: CrossRegionInferenceProfileRegion;
}

export class BedrockWithoutTheConsoleStack extends Stack {
  constructor(scope: Construct, id: string, props: BedrockWithoutTheConsoleStackProps = {}) {
    super(scope, id, props);

    const summariser = new ReleaseNoteSummariserPrompt(this, 'Summariser', {
      geoRegion: props.geoRegion ?? DEFAULT_GEO_REGION,
    });
    const summariserFunction = new SummariserFunction(this, 'SummariserFunction', { summariser });

    new CfnOutput(this, 'FunctionName', { value: summariserFunction.function.functionName });
    new CfnOutput(this, 'InferenceProfileId', {
      value: summariser.inferenceProfile.inferenceProfileId,
    });
    new CfnOutput(this, 'PromptId', { value: summariser.prompt.promptId });
    new CfnOutput(this, 'ActivePromptVersionArn', { value: summariser.activeVersion.versionArn });
  }
}
