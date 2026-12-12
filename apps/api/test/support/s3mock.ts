import { GenericContainer, Wait, type StartedTestContainer } from 'testcontainers';

const S3MOCK_IMAGE = 'adobe/s3mock:5.2.3';
const S3MOCK_PORT = 9090;
export const TEST_PRIVATE_BUCKET = 'motorent-private-test';
export const TEST_PUBLIC_BUCKET = 'motorent-public-test';

export interface S3Mock {
  endpoint: string;
  stop(): Promise<void>;
}

/** An S3 stand-in with the two test buckets, for the suites that store photos. */
export async function startS3Mock(): Promise<S3Mock> {
  const container: StartedTestContainer = await new GenericContainer(S3MOCK_IMAGE)
    .withExposedPorts(S3MOCK_PORT)
    .withEnvironment({
      COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS: `${TEST_PRIVATE_BUCKET},${TEST_PUBLIC_BUCKET}`,
    })
    .withWaitStrategy(Wait.forHttp('/', S3MOCK_PORT))
    .start();
  const endpoint = `http://${container.getHost()}:${container.getMappedPort(S3MOCK_PORT)}`;
  return {
    endpoint,
    stop: async () => {
      await container.stop();
    },
  };
}

/** The S3 settings of the app under test, pointing at `endpoint`. */
export function s3Env(endpoint: string): Record<string, string> {
  return {
    S3_ENDPOINT: endpoint,
    S3_BROWSER_ENDPOINT: endpoint,
    S3_FORCE_PATH_STYLE: 'true',
    S3_PRIVATE_BUCKET: TEST_PRIVATE_BUCKET,
    S3_PUBLIC_BUCKET: TEST_PUBLIC_BUCKET,
    S3_PUBLIC_BASE_URL: `${endpoint}/${TEST_PUBLIC_BUCKET}`,
    AWS_ACCESS_KEY_ID: 'test',
    AWS_SECRET_ACCESS_KEY: 'test',
  };
}
