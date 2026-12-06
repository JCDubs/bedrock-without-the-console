import {
  ChatMessage,
  CrossRegionInferenceProfile,
  type CrossRegionInferenceProfileRegion,
  Prompt,
  PromptInferenceConfiguration,
  PromptVariant,
  PromptVersion,
} from '@aws-cdk/aws-bedrock-alpha';
import { Construct } from 'constructs';
import { AMAZON_ERGO_1_0 } from './model';
import { ACTIVE_PROMPT_VERSION, PROMPT_VERSIONS, type PromptVersionId } from './prompt-versions';

export interface ReleaseNoteSummariserPromptProps {
  readonly geoRegion: CrossRegionInferenceProfileRegion;
}

/**
 * The model, the prompt and its versions. Everything a caller needs to invoke
 * the prompt lives here, so the stack only has to wire it to a function.
 */
export class ReleaseNoteSummariserPrompt extends Construct {
  readonly inferenceProfile: CrossRegionInferenceProfile;
  readonly prompt: Prompt;
  readonly versions: ReadonlyMap<PromptVersionId, PromptVersion>;
  readonly activeVersion: PromptVersion;

  constructor(scope: Construct, id: string, props: ReleaseNoteSummariserPromptProps) {
    super(scope, id);

    // Amazon Ergo-1.0 is only offered through cross-Region inference profiles.
    this.inferenceProfile = CrossRegionInferenceProfile.fromConfig({
      geoRegion: props.geoRegion,
      model: AMAZON_ERGO_1_0,
    });

    const summariseVariant = PromptVariant.chat({
      variantName: 'default',
      model: this.inferenceProfile,
      promptVariables: ['audience', 'releaseNote'],
      system:
        'You summarise AWS release notes. Write in British English. Reply with no more ' +
        'than three short bullet points, then one line starting "Why it matters:". ' +
        "Only use facts from the release note and don't invent features.",
      messages: [
        ChatMessage.user(
          'Summarise this AWS release note for {{audience}}.\n\n' +
            '<release_note>\n{{releaseNote}}\n</release_note>',
        ),
      ],
      // Ergo always reasons, and its reasoning counts towards maxTokens, so
      // AWS recommends at least 8192.
      inferenceConfiguration: PromptInferenceConfiguration.text({
        maxTokens: 8192,
      }),
    });

    this.prompt = new Prompt(this, 'Prompt', {
      promptName: 'release-note-summariser',
      description: 'Summarises an AWS release note for a given audience',
      defaultVariant: summariseVariant,
      variants: [summariseVariant],
    });

    this.versions = new Map(
      PROMPT_VERSIONS.map(({ id: versionId, description }) => [
        versionId,
        new PromptVersion(this, `Version-${versionId}`, { prompt: this.prompt, description }),
      ]),
    );
    this.activeVersion = this.versionFor(ACTIVE_PROMPT_VERSION);
  }

  private versionFor(versionId: PromptVersionId): PromptVersion {
    const version = this.versions.get(versionId);
    if (!version) {
      throw new Error(`Prompt version ${versionId} isn't in PROMPT_VERSIONS`);
    }
    return version;
  }
}
