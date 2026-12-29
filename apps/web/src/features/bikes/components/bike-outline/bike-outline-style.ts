import type { CSSProperties } from 'react';
import type { MaskBox } from '~/lib/photos/mask-box';

const percent = (share: number) => `${(share * 100).toFixed(2)}%`;
/** A percentage places a mask by the room left beside it: none where the bike fills its photo. */
const place = (offset: number, room: number) => percent(room === 0 ? 0 : offset / room);

/** Lays a photo's depth map over the bike's own box, so that the bike in the map fills it. */
export const bikeOutlineStyle = ({
  width,
  height,
  left,
  top,
  boxWidth,
  boxHeight,
}: MaskBox): CSSProperties =>
  ({
    '--outline-mask-size': `${percent(width / boxWidth)} ${percent(height / boxHeight)}`,
    '--outline-mask-place': `${place(left, width - boxWidth)} ${place(top, height - boxHeight)}`,
  }) as CSSProperties;
