import {
  HeadObjectCommand,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Inject, Injectable } from '@nestjs/common';
import { s3Config, type S3Config } from './s3.config';

/** Every object is encrypted at rest by S3 (§6.8). */
const SERVER_SIDE_ENCRYPTION = 'AES256';
/** For an object stored with no type of its own. */
const FALLBACK_CONTENT_TYPE = 'application/octet-stream';

function clientFor(config: S3Config, endpoint: string): S3Client {
  return new S3Client({
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    ...(endpoint === '' ? {} : { endpoint }),
  });
}

/**
 * The two photo buckets: private (documents, contracts, bike condition; opened only by a signed
 * link the api hands out after checking rights) and public (model photos for the site).
 * Clients connect on first use, so the api starts without reaching S3.
 */
@Injectable()
export class StorageService {
  private readonly client: S3Client;
  /** Signs links for the host the browser reaches (S3Mock's published port on a dev machine). */
  private readonly signer: S3Client;

  constructor(@Inject(s3Config.KEY) private readonly config: S3Config) {
    this.client = clientFor(config, config.endpoint);
    this.signer = clientFor(config, config.browserEndpoint || config.endpoint);
  }

  putPrivate(key: string, body: Buffer, contentType: string): Promise<void> {
    return this.put(this.config.privateBucket, key, body, contentType);
  }

  putPublic(key: string, body: Buffer, contentType: string): Promise<void> {
    return this.put(this.config.publicBucket, key, body, contentType);
  }

  /** A public object's bytes, for the api to hand back itself; null when there is none. */
  async getPublic(key: string): Promise<{ body: Buffer; contentType: string } | null> {
    try {
      const object = await this.client.send(
        new GetObjectCommand({ Bucket: this.config.publicBucket, Key: key }),
      );
      if (!object.Body) return null;
      return {
        body: Buffer.from(await object.Body.transformToByteArray()),
        contentType: object.ContentType ?? FALLBACK_CONTENT_TYPE,
      };
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  /** A link to a private object that works for `expiresInSeconds`. */
  privateViewUrl(key: string, expiresInSeconds: number): Promise<string> {
    return getSignedUrl(
      this.signer,
      new GetObjectCommand({ Bucket: this.config.privateBucket, Key: key }),
      { expiresIn: expiresInSeconds },
    );
  }

  publicUrl(key: string): string {
    return `${this.config.publicBaseUrl.replace(/\/+$/, '')}/${key}`;
  }

  async hasPrivate(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.config.privateBucket, Key: key }),
      );
      return true;
    } catch (error) {
      if (error instanceof NotFound) return false;
      throw error;
    }
  }

  private async put(bucket: string, key: string, body: Buffer, contentType: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ServerSideEncryption: SERVER_SIDE_ENCRYPTION,
      }),
    );
  }
}
