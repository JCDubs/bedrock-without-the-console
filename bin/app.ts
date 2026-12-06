#!/usr/bin/env node
import { App, Validations } from 'aws-cdk-lib';
import { AwsSolutionsChecks } from 'cdk-nag';
import { BedrockWithoutTheConsoleStack } from '../lib/bedrock-without-the-console-stack';
import { parseGeoRegion } from '../lib/geo-region';

const app = new App();

new BedrockWithoutTheConsoleStack(app, 'BedrockWithoutTheConsoleStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
  // Override with `npx cdk deploy -c geoRegion=global` (or us, au, jp).
  geoRegion: parseGeoRegion(app.node.tryGetContext('geoRegion')),
});

// Fail synth on any unacknowledged AWS Solutions finding.
Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
