import { CrossRegionInferenceProfileRegion } from '@aws-cdk/aws-bedrock-alpha';
import { parseGeoRegion } from '../../lib/geo-region';

describe('parseGeoRegion', () => {
  it('defaults to the EU profile', () => {
    expect(parseGeoRegion(undefined)).toBe(CrossRegionInferenceProfileRegion.EU);
  });

  it.each(['eu', 'us', 'au', 'jp', 'global'])('accepts %s', (value) => {
    expect(parseGeoRegion(value)).toBe(value);
  });

  it.each(['apac', 'us-gov', 'eu-west-2', 42])(
    'rejects %s, which has no Claude Haiku 5.5 profile',
    (value) => {
      expect(() => parseGeoRegion(value)).toThrow(/geoRegion must be one of/);
    },
  );
});
