// @vitest-environment node
import { HttpResponse, http } from 'msw';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bikeUnitFixture, modelPhotoFixture } from '~/testing/msw/public-api';
import { server } from '~/testing/msw/server';

const BASE = 'https://photos.test/public';
const MAP = `${BASE}/bike-models/m1/p1.depth.png`;

/** A clear map of 40 × 30 with a solid bike of 20 × 10, 8 from the left and 15 from the top. */
async function depthMap(): Promise<ArrayBuffer> {
  const bike = await sharp({
    create: { width: 20, height: 10, channels: 4, background: '#808080' },
  })
    .png()
    .toBuffer();
  const map = await sharp({
    create: { width: 40, height: 30, channels: 4, background: '#00000000' },
  })
    .composite([{ input: bike, left: 8, top: 15 }])
    .png()
    .toBuffer();
  return new Uint8Array(map).buffer;
}

async function loadModule(base: string = BASE) {
  vi.resetModules();
  vi.stubEnv('S3_PUBLIC_BASE_URL', base);
  return import('./bike-box');
}

const load = async (base?: string) => (await loadModule(base)).bikeBox;

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('bikeBox', () => {
  it('finds the bike in the map, and reads each map once', async () => {
    const asked = vi.fn();
    const map = await depthMap();
    server.use(http.get(MAP, () => (asked(), HttpResponse.arrayBuffer(map))));
    const bikeBox = await load();
    const box = { width: 40, height: 30, left: 8, top: 15, boxWidth: 20, boxHeight: 10 };
    expect(await bikeBox(MAP)).toEqual(box);
    expect(await bikeBox(MAP)).toEqual(box);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('is null without a map, for a map from elsewhere, and while the map cannot be read', async () => {
    server.use(http.get(MAP, () => new HttpResponse(null, { status: 503 })));
    const bikeBox = await load();
    expect(await bikeBox(null)).toBeNull();
    expect(await bikeBox('https://elsewhere.test/x.png')).toBeNull();
    expect(await bikeBox(MAP)).toBeNull();
    expect(await (await load(''))(MAP)).toBeNull();
  });
});

describe('bikeBoxes', () => {
  const BOX = { width: 40, height: 30, left: 8, top: 15, boxWidth: 20, boxHeight: 10 };
  const photo = (name: string, color: 'RED' | 'BLUE' | null) => ({
    ...modelPhotoFixture(`${BASE}/bike-models/evo/${name}.jpg`),
    depthUrl: `${BASE}/bike-models/evo/${name}.depth.png`,
    color,
  });

  it('measures the cover and the photos the bikes show, by photo, and no other map', async () => {
    const asked: string[] = [];
    const map = await depthMap();
    server.use(
      http.get(`${BASE}/bike-models/evo/:file`, ({ params }) => {
        asked.push(String(params.file));
        return HttpResponse.arrayBuffer(map);
      }),
    );
    const { bikeBoxes } = await loadModule();
    const boxes = await bikeBoxes([
      {
        photos: [
          photo('cover', null),
          photo('red', 'RED'),
          photo('red-again', 'RED'),
          photo('blue', 'BLUE'),
        ],
        units: [
          bikeUnitFixture({ color: 'RED' }),
          bikeUnitFixture({ plate: '43T1-000.02', color: 'WHITE' }),
        ],
      },
    ]);
    expect(boxes).toEqual({
      '/photos/bike-models/evo/cover.jpg': BOX,
      '/photos/bike-models/evo/red.jpg': BOX,
    });
    expect(asked.sort()).toEqual(['cover.depth.png', 'red.depth.png']);
  });

  it('measures the cover alone when the api lists no bikes, and nothing without a photo', async () => {
    const map = await depthMap();
    server.use(http.get(`${BASE}/bike-models/evo/:file`, () => HttpResponse.arrayBuffer(map)));
    const { bikeBoxes } = await loadModule();
    expect(
      await bikeBoxes([
        { photos: [photo('cover', null), photo('red', 'RED')], units: [] },
        { photos: [], units: [bikeUnitFixture()] },
      ]),
    ).toEqual({ '/photos/bike-models/evo/cover.jpg': BOX });
  });

  it('takes the first photo the site may serve as the cover, and says when it has no map', async () => {
    const { bikeBoxes } = await loadModule();
    expect(
      await bikeBoxes([
        {
          photos: [
            modelPhotoFixture('https://elsewhere.test/x.jpg'),
            { ...photo('cover', null), depthUrl: null },
          ],
          units: [],
        },
      ]),
    ).toEqual({ '/photos/bike-models/evo/cover.jpg': null });
  });
});
