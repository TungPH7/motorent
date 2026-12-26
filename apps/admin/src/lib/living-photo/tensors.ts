/** A width and height in pixels. */
export interface Size {
  width: number;
  height: number;
}

export type ChannelTriple = readonly [number, number, number];

const RGBA = 4;
const MAX_CHANNEL = 255;

/** One axis of a bilinear sample: the two source indices and the weight of the second. */
interface Tap {
  low: number;
  high: number;
  weight: number;
}

/**
 * Where each destination index samples the source, pixel centres aligned (as image resizers do):
 * the same size maps one to one; edges clamp instead of reading outside.
 */
function taps(from: number, to: number): Tap[] {
  const scale = from / to;
  return Array.from({ length: to }, (_, index) => {
    const position = Math.min(Math.max((index + 0.5) * scale - 0.5, 0), from - 1);
    const low = Math.floor(position);
    return { low, high: Math.min(low + 1, from - 1), weight: position - low };
  });
}

/** Bilinear sampling of `read(x, y)` at every pixel of `to`, written by `write(index, value)`. */
function resample(
  from: Size,
  to: Size,
  read: (x: number, y: number) => number,
  write: (index: number, value: number) => void,
): void {
  const columns = taps(from.width, to.width);
  const rows = taps(from.height, to.height);
  rows.forEach((row, y) => {
    columns.forEach((column, x) => {
      const top = read(column.low, row.low) * (1 - column.weight);
      const topRight = read(column.high, row.low) * column.weight;
      const bottom = read(column.low, row.high) * (1 - column.weight);
      const bottomRight = read(column.high, row.high) * column.weight;
      const value = (top + topRight) * (1 - row.weight) + (bottom + bottomRight) * row.weight;
      write(y * to.width + x, value);
    });
  });
}

/**
 * A model input from canvas pixels: resized (bilinear) to `size`, red-green-blue planes one after
 * the other (CHW), each value `(v / 255 − mean) / std`.
 */
export function toChwTensor(
  image: ImageData,
  size: Size,
  mean: ChannelTriple,
  std: ChannelTriple,
): Float32Array<ArrayBuffer> {
  const plane = size.width * size.height;
  const tensor = new Float32Array(plane * mean.length);
  mean.forEach((channelMean, channel) => {
    const channelStd = std[channel] ?? 1;
    resample(
      image,
      size,
      (x, y) => image.data[(y * image.width + x) * RGBA + channel] ?? 0,
      (index, value) => {
        tensor[channel * plane + index] = (value / MAX_CHANNEL - channelMean) / channelStd;
      },
    );
  });
  return tensor;
}

/** A one-channel map (row by row) resized with bilinear sampling, e.g. a model output to the photo. */
export function resizeMap(map: Float32Array, from: Size, to: Size): Float32Array<ArrayBuffer> {
  const resized = new Float32Array(to.width * to.height);
  resample(
    from,
    to,
    (x, y) => map[y * from.width + x] ?? 0,
    (index, value) => {
      resized[index] = value;
    },
  );
  return resized;
}
