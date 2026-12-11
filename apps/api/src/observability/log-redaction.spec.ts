import { createServer, type Server } from 'node:http';
import { Writable } from 'node:stream';
import pino from 'pino';
import pinoHttp from 'pino-http';
import request from 'supertest';
import { LOG_REDACT_PATHS } from './log-redaction';

const SECRET = 'session-secret-value';

/** One request through pino-http with our redaction; returns what was logged. */
async function logOneRequest(): Promise<string> {
  const lines: string[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  const middleware = pinoHttp({ logger: pino({ redact: LOG_REDACT_PATHS }, sink) });
  const server: Server = createServer((req, res) => {
    middleware(req, res);
    res.setHeader('Set-Cookie', [`mr_at=${SECRET}; HttpOnly`, `mr_rt=${SECRET}; HttpOnly`]);
    res.end('ok');
  });
  await request(server).get('/').set('Cookie', `mr_rt=${SECRET}`).set('Authorization', SECRET);
  return lines.join('\n');
}

describe('log redaction', () => {
  it('keeps session tokens out of the request and response logs', async () => {
    const logged = await logOneRequest();
    expect(logged).toContain('"statusCode":200');
    expect(logged).not.toContain(SECRET);
  });
});
