import { HttpRatesSource, RATES_TIMEOUT_MS, UnconfiguredRatesSource } from './rates-source';

const URL = 'https://rates.example/v6/latest/VND';

/** A fetch that records its call and answers with `status` and `body`, or fails with `error`. */
function fakeFetch(answer: { status?: number; body?: unknown; text?: string; error?: Error }) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn: typeof fetch = (url, init) => {
    calls.push({ url: url instanceof Request ? url.url : url.toString(), init: init ?? {} });
    if (answer.error) return Promise.reject(answer.error);
    return Promise.resolve(
      new Response(answer.text ?? JSON.stringify(answer.body ?? {}), {
        status: answer.status ?? 200,
      }),
    );
  };
  return { calls, fetchFn };
}

const GOOD = {
  result: 'success',
  base_code: 'VND',
  rates: {
    VND: 1,
    USD: 0.0000393,
    EUR: 0.0000362,
    KRW: 0.0551,
    JPY: 0.00598,
    CNY: 0.000285,
    THB: 0.0013,
  },
};

describe('HttpRatesSource', () => {
  it('reads the five currencies the site shows from the source, with a time limit', async () => {
    const { calls, fetchFn } = fakeFetch({ body: GOOD });
    const source = new HttpRatesSource(URL, fetchFn);
    await expect(source.fetchPerVnd()).resolves.toEqual({
      USD: 0.0000393,
      EUR: 0.0000362,
      KRW: 0.0551,
      JPY: 0.00598,
      CNY: 0.000285,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(URL);
    expect(calls[0]?.init.signal).toBeInstanceOf(AbortSignal);
    expect(RATES_TIMEOUT_MS).toBe(5_000);
  });

  it.each([
    ['an error answer', { body: { result: 'error', 'error-type': 'unsupported-code' } }],
    ['a missing currency', { body: { ...GOOD, rates: { USD: 0.0000393 } } }],
    ['a rate of zero', { body: { ...GOOD, rates: { ...GOOD.rates, JPY: 0 } } }],
    ['text that is not JSON', { text: '<html>busy</html>' }],
    ['HTTP 500', { status: 500, body: GOOD }],
    ['a network failure', { error: new Error('socket hang up') }],
  ])('refuses %s', async (_, answer) => {
    const { fetchFn } = fakeFetch(answer);
    await expect(new HttpRatesSource(URL, fetchFn).fetchPerVnd()).rejects.toThrow();
  });

  it('never fetches when no source is set', async () => {
    const source = new UnconfiguredRatesSource();
    expect(source.configured).toBe(false);
    await expect(source.fetchPerVnd()).rejects.toThrow();
  });
});
