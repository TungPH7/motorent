// @vitest-environment node
import { ImageResponse } from 'next/og';
import { describe, expect, it } from 'vitest';
import { ogAssets } from '~/lib/seo/og-assets';
import { OG_IMAGE_SIZE } from '~/lib/seo/og-style';
import { OgCard } from './og-card';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe('OgCard', () => {
  it('draws a 1200×630 PNG with the brand font and logo, even for a very long name', async () => {
    const assets = await ogAssets();
    const image = new ImageResponse(
      <OgCard
        shopName="Tiệm cho thuê xe máy Đà Nẵng Hải Châu Sơn Trà Ngũ Hành Sơn Liên Chiểu"
        host="motorent.test"
        logo={assets.logo}
        title="Honda Air Blade 160 ABS Phiên bản Đặc biệt Thể thao Đen Nhám Kèm Mũ Bảo Hiểm"
      />,
      { ...OG_IMAGE_SIZE, fonts: assets.fonts },
    );
    const png = Buffer.from(await image.arrayBuffer());
    expect([...png.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    // IHDR: width and height, big-endian, right after the signature and the chunk header.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  }, 30_000);
});
