import { BedrockFoundationModel } from '@aws-cdk/aws-bedrock-alpha';

/**
 * Amazon Ergo-1.0 isn't in the alpha library's list of models yet, so we
 * describe it ourselves. It's only offered through cross-Region inference
 * profiles (US geo and global), never in a single Region.
 */
export const AMAZON_ERGO_1_0 = new BedrockFoundationModel('amazon.ergo-1.0', {
  supportsCrossRegion: true,
});
