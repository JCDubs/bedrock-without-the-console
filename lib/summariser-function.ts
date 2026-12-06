import { Duration, RemovalPolicy, Validations } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Architecture, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import * as path from 'node:path';
import type { ReleaseNoteSummariserPrompt } from './release-note-summariser-prompt';

export interface SummariserFunctionProps {
  readonly summariser: ReleaseNoteSummariserPrompt;
}

/**
 * The Converse Lambda and the least-privilege IAM it needs to run the active
 * prompt version through the inference profile.
 */
export class SummariserFunction extends Construct {
  readonly function: NodejsFunction;

  constructor(scope: Construct, id: string, props: SummariserFunctionProps) {
    super(scope, id);
    const { inferenceProfile, prompt, activeVersion } = props.summariser;

    this.function = new NodejsFunction(this, 'Function', {
      entry: path.join(__dirname, '../src/adapters/primary/summarise-release-note-handler.ts'),
      runtime: Runtime.NODEJS_26_X,
      architecture: Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(30),
      environment: {
        PROMPT_VERSION_ARN: activeVersion.versionArn,
        NODE_OPTIONS: '--enable-source-maps',
      },
      logGroup: new LogGroup(this, 'Logs', {
        retention: RetentionDays.ONE_WEEK,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
      // Bundle the AWS SDK rather than using the runtime's copy, so the
      // Converse promptVariables support is always there.
      bundling: { minify: true, sourceMap: true, externalModules: [] },
    });

    // The inference profile, plus the model in every Region it can route to.
    inferenceProfile.grantInvoke(this.function);

    // Running a Prompt management prompt through Converse needs RenderPrompt
    // and InvokeModel on the prompt itself.
    this.function.addToRolePolicy(
      new PolicyStatement({
        actions: ['bedrock:InvokeModel', 'bedrock:RenderPrompt'],
        resources: [prompt.promptArn, activeVersion.versionArn],
      }),
    );

    this.acknowledgeNagFindings(inferenceProfile.inferenceProfileModel.modelId);
  }

  private acknowledgeNagFindings(modelId: string): void {
    Validations.of(this.function).acknowledge(
      {
        id: 'AwsSolutions-IAM4[Policy::arn:<AWS::Partition>:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole]',
        reason: 'AWSLambdaBasicExecutionRole only grants CloudWatch Logs access.',
      },
      {
        id: `AwsSolutions-IAM5[Resource::arn:<AWS::Partition>:bedrock:*::foundation-model/${modelId}]`,
        reason:
          'A cross-Region inference profile can route to the model in any of its destination ' +
          'Regions, so the grant covers this one model in every Region. Foundation models have ' +
          'no account ID in their ARN.',
      },
      {
        id: 'AwsSolutions-IAM5[Action::bedrock:InvokeModel*]',
        reason:
          'Added by CrossRegionInferenceProfile.grantInvoke for the profile and this one model ' +
          'only. It covers InvokeModel and InvokeModelWithResponseStream.',
      },
    );
  }
}
