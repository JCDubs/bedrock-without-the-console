import { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';
import { parseGeoRegion } from '../../lib/geo-region';

describe('parseGeoRegion', () => {
  it('defaults to the global profile', () => {
    expect(parseGeoRegion(undefined)).toBe(CrossRegionInferenceProfileRegion.GLOBAL);
  });

  it.each(['global', 'us'])('accepts %s', (value) => {
    expect(parseGeoRegion(value)).toBe(value);
  });

  it.each(['eu', 'apac', 'eu-west-2', 42])(
    'rejects %s, which has no Amazon Ergo-1.0 profile',
    (value) => {
      expect(() => parseGeoRegion(value)).toThrow(/geoRegion must be one of/);
    },
  );
});
