import { registerAs } from '@nestjs/config';

/** Typed "s3" config namespace. Values were validated by validateEnv at boot. */
export interface S3Config {
  region: string;
  /** Where the api reaches S3; empty: AWS's own endpoint for the region. */
  endpoint: string;
  /** Host signed links are made for, the one the browser reaches; empty: `endpoint`. */
  browserEndpoint: string;
  forcePathStyle: boolean;
  privateBucket: string;
  publicBucket: string;
  publicBaseUrl: string;
}

export const s3Config = registerAs('s3', (): S3Config => ({
  region: process.env.S3_REGION ?? 'ap-southeast-1',
  endpoint: process.env.S3_ENDPOINT ?? '',
  browserEndpoint: process.env.S3_BROWSER_ENDPOINT ?? '',
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  privateBucket: process.env.S3_PRIVATE_BUCKET ?? '',
  publicBucket: process.env.S3_PUBLIC_BUCKET ?? '',
  publicBaseUrl: process.env.S3_PUBLIC_BASE_URL ?? '',
}));
