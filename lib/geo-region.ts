import { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';

/**
 * The geographies that offer a cross-Region inference profile for Claude
 * Haiku 5.5. There's no `apac` profile for this model.
 */
const SUPPORTED_GEO_REGIONS: readonly CrossRegionInferenceProfileRegion[] = [
  CrossRegionInferenceProfileRegion.EU,
  CrossRegionInferenceProfileRegion.US,
  CrossRegionInferenceProfileRegion.AU,
  CrossRegionInferenceProfileRegion.JP,
  CrossRegionInferenceProfileRegion.GLOBAL,
];

export const DEFAULT_GEO_REGION = CrossRegionInferenceProfileRegion.EU;

const isSupportedGeoRegion = (value: unknown): value is CrossRegionInferenceProfileRegion =>
  SUPPORTED_GEO_REGIONS.some((region) => region === value);

/** Reads the `geoRegion` CDK context value, falling back to the EU profile. */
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
