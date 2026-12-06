import { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';

/**
 * The cross-Region inference profiles that offer Amazon Ergo-1.0: US geo and
 * global. From a European Region, global is the only option.
 */
const SUPPORTED_GEO_REGIONS: readonly CrossRegionInferenceProfileRegion[] = [
  CrossRegionInferenceProfileRegion.GLOBAL,
  CrossRegionInferenceProfileRegion.US,
];

export const DEFAULT_GEO_REGION = CrossRegionInferenceProfileRegion.GLOBAL;

const isSupportedGeoRegion = (value: unknown): value is CrossRegionInferenceProfileRegion =>
  SUPPORTED_GEO_REGIONS.some((region) => region === value);

/** Reads the `geoRegion` CDK context value, falling back to the global profile. */
export const parseGeoRegion = (value: unknown): CrossRegionInferenceProfileRegion => {
  if (value === undefined) {
    return DEFAULT_GEO_REGION;
  }
  if (!isSupportedGeoRegion(value)) {
    throw new Error(
      `geoRegion must be one of ${SUPPORTED_GEO_REGIONS.join(', ')}, but got ${String(value)}`,
    );
  }
  return value;
};
