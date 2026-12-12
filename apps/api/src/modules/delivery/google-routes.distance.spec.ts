import { Logger } from '@nestjs/common';
import { distanceServiceFor } from './distance.provider';
import {
  AddressNotFoundError,
  DistanceUnavailableError,
  UnconfiguredDistanceService,
} from './distance.service';
import { GOOGLE_ROUTES_URL, GoogleRoutesDistanceService } from './google-routes.distance';

const SHOP = '1 Bạch Đằng, Hải Châu, Đà Nẵng';
const HOTEL = '12 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng';

/** A fetch that records its call and answers with `status` and `body`, or fails with `error`. */
function fakeFetch(answer: { status?: number; body?: unknown; error?: Error }) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn: typeof fetch = (url, init) => {
    calls.push({ url: url instanceof Request ? url.url : url.toString(), init: init ?? {} });
    if (answer.error) return Promise.reject(answer.error);
    return Promise.resolve(
      new Response(JSON.stringify(answer.body ?? {}), { status: answer.status ?? 200 }),
    );
  };
  return { calls, fetchFn };
}

describe('GoogleRoutesDistanceService', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  it('asks Routes for the driving distance between the two addresses, and nothing else', async () => {
    const { calls, fetchFn } = fakeFetch({ body: { routes: [{ distanceMeters: 3_400 }] } });
    const service = new GoogleRoutesDistanceService('test-key', fetchFn);
    await expect(service.roadDistanceMeters(SHOP, HOTEL)).resolves.toBe(3_400);
    const [call] = calls;
    expect(call?.url).toBe(GOOGLE_ROUTES_URL);
    expect(call?.init.method).toBe('POST');
    expect(call?.init.headers).toMatchObject({
      'X-Goog-Api-Key': 'test-key',
      'X-Goog-FieldMask': 'routes.distanceMeters',
    });
    const body = call?.init.body;
    expect(JSON.parse(typeof body === 'string' ? body : '')).toEqual({
      origin: { address: SHOP },
      destination: { address: HOTEL },
      travelMode: 'DRIVE',
      regionCode: 'vn',
      languageCode: 'vi',
    });
  });

  it('is unavailable, not a server error, when Routes answers a body it cannot read', async () => {
    const fetchFn: typeof fetch = () => Promise.resolve(new Response('<html>', { status: 200 }));
    const service = new GoogleRoutesDistanceService('test-key', fetchFn);
    await expect(service.roadDistanceMeters(SHOP, HOTEL)).rejects.toBeInstanceOf(
      DistanceUnavailableError,
    );
  });

  it('says the address was not found when Routes finds no road to it', async () => {
    const { fetchFn } = fakeFetch({ body: {} });
    const service = new GoogleRoutesDistanceService('test-key', fetchFn);
    await expect(service.roadDistanceMeters(SHOP, 'nowhere')).rejects.toBeInstanceOf(
      AddressNotFoundError,
    );
  });

  it.each([
    ['a refused key', { status: 403 }],
    ['a server error', { status: 500 }],
    ['a network failure', { error: new TypeError('fetch failed') }],
    ['a timeout', { error: new DOMException('The operation timed out.', 'TimeoutError') }],
  ])('is unavailable on %s', async (_name, answer) => {
    const { fetchFn } = fakeFetch(answer);
    const service = new GoogleRoutesDistanceService('test-key', fetchFn);
    await expect(service.roadDistanceMeters(SHOP, HOTEL)).rejects.toBeInstanceOf(
      DistanceUnavailableError,
    );
  });
});

describe('distanceServiceFor', () => {
  it('uses Google Routes only when a key is set', () => {
    expect(distanceServiceFor('test-key')).toBeInstanceOf(GoogleRoutesDistanceService);
    expect(distanceServiceFor('')).toBeInstanceOf(UnconfiguredDistanceService);
  });
});
