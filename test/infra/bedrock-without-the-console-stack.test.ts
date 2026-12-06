import { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';
import { App, Validations } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { AwsSolutionsChecks } from 'cdk-nag';
import { BedrockWithoutTheConsoleStack } from '../../lib/bedrock-without-the-console-stack';

const env = { account: '111122223333', region: 'eu-west-2' };

const synthTemplate = (geoRegion?: CrossRegionInferenceProfileRegion): Template =>
  Template.fromStack(new BedrockWithoutTheConsoleStack(new App(), 'TestStack', { env, geoRegion }));

const logicalIdOf = (template: Template, type: string): string => {
  const [logicalId] = Object.keys(template.findResources(type));
  if (!logicalId) {
    throw new Error(`No ${type} in the template`);
  }
  return logicalId;
};

describe('BedrockWithoutTheConsoleStack', () => {
  const template = synthTemplate();
  const promptId = logicalIdOf(template, 'AWS::Bedrock::Prompt');
  const versionId = logicalIdOf(template, 'AWS::Bedrock::PromptVersion');

  it('creates a chat prompt that runs on the global Amazon Ergo-1.0 inference profile', () => {
    template.hasResourceProperties('AWS::Bedrock::Prompt', {
      Name: 'release-note-summariser',
      DefaultVariant: 'default',
      Variants: [
        Match.objectLike({
          Name: 'default',
          TemplateType: 'CHAT',
        }),
      ],
    });
    const [prompt] = Object.values(template.findResources('AWS::Bedrock::Prompt'));
    expect(JSON.stringify(prompt)).toContain(':inference-profile/global.amazon.ergo-1.0');
  });

  it('declares the prompt variables and leaves room for Ergo to reason', () => {
    template.hasResourceProperties('AWS::Bedrock::Prompt', {
      Variants: [
        Match.objectLike({
          InferenceConfiguration: { Text: { MaxTokens: 8192 } },
          TemplateConfiguration: {
            Chat: Match.objectLike({
              InputVariables: [{ Name: 'audience' }, { Name: 'releaseNote' }],
              Messages: [
                {
                  Role: 'user',
                  Content: [
                    {
                      Text: Match.stringLikeRegexp(
                        '\\{\\{audience\\}\\}[\\s\\S]*\\{\\{releaseNote\\}\\}',
                      ),
                    },
                  ],
                },
              ],
              System: [{ Text: Match.stringLikeRegexp('British English') }],
            }),
          },
        }),
      ],
    });
  });

  it('keeps one prompt version per entry in PROMPT_VERSIONS', () => {
    template.resourceCountIs('AWS::Bedrock::PromptVersion', 1);
    template.hasResourceProperties('AWS::Bedrock::PromptVersion', {
      PromptArn: { 'Fn::GetAtt': [promptId, 'Arn'] },
    });
  });

  it('points the function at the active prompt version', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Runtime: 'nodejs26.x',
      Architectures: ['arm64'],
      Environment: {
        Variables: Match.objectLike({ PROMPT_VERSION_ARN: { 'Fn::GetAtt': [versionId, 'Arn'] } }),
      },
    });
  });

  it('lets the function render and invoke only this prompt and its active version', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          {
            Effect: 'Allow',
            Action: ['bedrock:InvokeModel', 'bedrock:RenderPrompt'],
            Resource: [{ 'Fn::GetAtt': [promptId, 'Arn'] }, { 'Fn::GetAtt': [versionId, 'Arn'] }],
          },
        ]),
      },
    });
  });

  it('lets the function invoke the inference profile and the model in its destination Regions', () => {
    const policy = JSON.stringify(template.findResources('AWS::IAM::Policy'));

    expect(policy).toContain(':inference-profile/global.amazon.ergo-1.0');
    expect(policy).toContain(':bedrock:*::foundation-model/amazon.ergo-1.0');
  });

  it('uses the geo region passed in', () => {
    const usTemplate = synthTemplate(CrossRegionInferenceProfileRegion.US);

    expect(JSON.stringify(usTemplate.toJSON())).toContain(':inference-profile/us.amazon.ergo-1.0');
  });

  it('deletes the log group with the stack', () => {
    template.hasResource('AWS::Logs::LogGroup', {
      DeletionPolicy: 'Delete',
      Properties: { RetentionInDays: 7 },
    });
  });

  it('passes the cdk-nag AWS Solutions checks', () => {
    const nagApp = new App();
    new BedrockWithoutTheConsoleStack(nagApp, 'NagStack', { env });
    Validations.of(nagApp).addPlugins(new AwsSolutionsChecks(nagApp));

    expect(() => nagApp.synth()).not.toThrow();
  });
});
