import { validateEnv } from './env.validation';

// Smallest valid environment (required fields only); tests spread extra fields on top.
const BASE = {
  DATABASE_URL: 'postgresql://u:p@localhost:5433/db?schema=public',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  S3_PRIVATE_BUCKET: 'motorent-private',
  S3_PUBLIC_BUCKET: 'motorent-public',
  S3_PUBLIC_BASE_URL: 'https://motorent-public.s3.ap-southeast-1.amazonaws.com',
};

describe('validateEnv', () => {
  it('accepts a valid environment and turns PORT into a number', () => {
    const result = validateEnv({ ...BASE, NODE_ENV: 'production', PORT: '8080' });
    expect(result.NODE_ENV).toBe('production');
    expect(result.PORT).toBe(8080);
  });

  it('uses the defaults for optional fields', () => {
    const result = validateEnv(BASE);
    expect(result).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      JWT_ACCESS_EXPIRES_IN: '15m',
      SESSION_TTL_DAYS: 30,
      REFRESH_GRACE_SECONDS: 30,
      COOKIE_SECURE: true,
      TRUST_PROXY: 'loopback,uniquelocal',
      LOGIN_THROTTLE_LIMIT: 5,
      GOOGLE_ROUTES_API_KEY: '',
      S3_REGION: 'ap-southeast-1',
      S3_ENDPOINT: '',
      S3_BROWSER_ENDPOINT: '',
      S3_FORCE_PATH_STYLE: false,
    });
  });

  it.each(['S3_PRIVATE_BUCKET', 'S3_PUBLIC_BUCKET', 'S3_PUBLIC_BASE_URL'])(
    'does not start without %s: photos would have nowhere to go',
    (name) => {
      const env: Record<string, unknown> = { ...BASE };
      delete env[name];
      expect(() => validateEnv(env)).toThrow(name);
    },
  );

  it('starts without a Google Routes key, and reads one when set', () => {
    expect(validateEnv(BASE).GOOGLE_ROUTES_API_KEY).toBe('');
    expect(validateEnv({ ...BASE, GOOGLE_ROUTES_API_KEY: 'k' }).GOOGLE_ROUTES_API_KEY).toBe('k');
  });

  it('starts without SITE_URL, and accepts an http or https address', () => {
    expect(validateEnv(BASE).SITE_URL).toBe('');
    expect(validateEnv({ ...BASE, SITE_URL: 'https://motorent.example' }).SITE_URL).toBe(
      'https://motorent.example',
    );
    expect(validateEnv({ ...BASE, SITE_URL: 'http://127.0.0.1:3000' }).SITE_URL).toBe(
      'http://127.0.0.1:3000',
    );
  });

  it.each(['motorent.example', 'ftp://motorent.example', 'javascript:alert(1)'])(
    'refuses SITE_URL=%s',
    (value) => {
      expect(() => validateEnv({ ...BASE, SITE_URL: value })).toThrow(/SITE_URL/);
    },
  );

  it('reads COOKIE_SECURE=false as false', () => {
    expect(validateEnv({ ...BASE, COOKIE_SECURE: 'false' }).COOKIE_SECURE).toBe(false);
  });

  it('throws without DATABASE_URL', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET: BASE.JWT_ACCESS_SECRET })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('throws when the access secret is shorter than 32 characters', () => {
    expect(() => validateEnv({ ...BASE, JWT_ACCESS_SECRET: 'a'.repeat(31) })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('reads LOGIN_THROTTLE_LIMIT and keeps it within 1–100', () => {
    expect(validateEnv({ ...BASE, LOGIN_THROTTLE_LIMIT: '30' }).LOGIN_THROTTLE_LIMIT).toBe(30);
    expect(() => validateEnv({ ...BASE, LOGIN_THROTTLE_LIMIT: '0' })).toThrow(
      /LOGIN_THROTTLE_LIMIT/,
    );
    expect(() => validateEnv({ ...BASE, LOGIN_THROTTLE_LIMIT: '101' })).toThrow(
      /LOGIN_THROTTLE_LIMIT/,
    );
  });

  it('throws when SESSION_TTL_DAYS is outside 1–90', () => {
    expect(() => validateEnv({ ...BASE, SESSION_TTL_DAYS: '91' })).toThrow(/SESSION_TTL_DAYS/);
  });

  it('throws when REFRESH_GRACE_SECONDS is outside 0–120', () => {
    expect(() => validateEnv({ ...BASE, REFRESH_GRACE_SECONDS: '121' })).toThrow(
      /REFRESH_GRACE_SECONDS/,
    );
  });

  it('throws when JWT_ACCESS_EXPIRES_IN is not a duration such as 15m', () => {
    expect(() => validateEnv({ ...BASE, JWT_ACCESS_EXPIRES_IN: '15 minutes' })).toThrow(
      /JWT_ACCESS_EXPIRES_IN/,
    );
  });

  it('throws on an unknown NODE_ENV', () => {
    expect(() => validateEnv({ ...BASE, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('throws when PORT is out of range', () => {
    expect(() => validateEnv({ ...BASE, PORT: '99999' })).toThrow(/PORT/);
  });

  it('throws on an unknown LOG_LEVEL', () => {
    expect(() => validateEnv({ ...BASE, LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });
});
