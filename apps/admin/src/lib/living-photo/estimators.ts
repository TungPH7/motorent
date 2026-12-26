import type { Backend } from './backend';
import { LivingPhotoError } from './living-photo-error';
import { MASK_INPUT_EDGE } from './model-files';
import { resizeMap, toChwTensor, type ChannelTriple, type Size } from './tensors';

/** A map of the photo, one value per pixel (row by row, `image.width × image.height`), in 0..1. */
export interface Estimator {
  run(image: ImageData): Promise<Float32Array>;
}

/** What a model answered: a float32 tensor and its dimensions. */
export interface ModelOutput {
  data: Float32Array;
  dims: readonly number[];
}

/**
 * The part of an onnxruntime session an estimator uses: one float32 image tensor in, one float32
 * tensor out. Keeps onnxruntime itself out of this module, so it loads only when a map is made.
 */
export interface ModelSession {
  run(input: Float32Array<ArrayBuffer>, dims: readonly number[]): Promise<ModelOutput>;
}

/** Both models were trained on ImageNet-normalised input (their preprocessor_config.json). */
const IMAGENET_MEAN: ChannelTriple = [0.485, 0.456, 0.406];
const IMAGENET_STD: ChannelTriple = [0.229, 0.224, 0.225];
/** Depth Anything V2 Small reads 518 px (a multiple of its 14 px patch). */
const DEPTH_INPUT: Size = { width: 518, height: 518 };
const BATCH = 1;
const CHANNELS = 3;

interface EstimatorSpec {
  input: Size;
  /** Turns the raw output into 0..1 values, in place or as a new map. */
  toUnit(raw: Float32Array): Float32Array;
}

/** The map size from the output dims ([…, height, width]); a mismatch means a different model. */
function outputSize(output: ModelOutput): Size {
  const [height, width] = output.dims.slice(-2);
  if (height === undefined || width === undefined || output.data.length !== height * width) {
    throw new LivingPhotoError('MODEL_FAILED');
  }
  return { width, height };
}

function createEstimator(session: ModelSession, spec: EstimatorSpec): Estimator {
  return {
    async run(image) {
      const input = toChwTensor(image, spec.input, IMAGENET_MEAN, IMAGENET_STD);
      const output = await session.run(input, [
        BATCH,
        CHANNELS,
        spec.input.height,
        spec.input.width,
      ]);
      const size = outputSize(output);
      return resizeMap(spec.toUnit(output.data), size, image);
    },
  };
}

const sigmoid = (raw: Float32Array): Float32Array => raw.map((value) => 1 / (1 + Math.exp(-value)));

/** Min–max stretch to 0..1; a flat map (no depth to tell) becomes all 0. */
function stretch(raw: Float32Array): Float32Array {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of raw) {
    if (!Number.isFinite(value)) continue;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const range = max - min;
  return raw.map((value) => (range > 0 && Number.isFinite(value) ? (value - min) / range : 0));
}

/**
 * Which pixels are the bike: BiRefNet's logits through a sigmoid (1 = bike, soft at the edge). Each
 * backend's mask file reads its own square (MASK_INPUT_EDGE); the mask is scaled to the photo.
 */
export function createMaskEstimator(session: ModelSession, backend: Backend): Estimator {
  const edge = MASK_INPUT_EDGE[backend];
  return createEstimator(session, { input: { width: edge, height: edge }, toUnit: sigmoid });
}

/**
 * How near each pixel is: Depth Anything answers relative inverse depth (larger = nearer), stretched
 * to 0..1 so the nearest point is 1.
 */
export function createDepthEstimator(session: ModelSession): Estimator {
  return createEstimator(session, { input: DEPTH_INPUT, toUnit: stretch });
}
