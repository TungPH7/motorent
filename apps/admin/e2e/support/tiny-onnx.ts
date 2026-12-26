/**
 * Tiny ONNX models (a few hundred bytes) that stand in for the living photo maker's real ones
 * (hundreds of MB) in the e2e. Each has the shape of the real model's input and output, so the
 * built worker, onnxruntime and its WebAssembly run them exactly as they run the real files:
 * - mask (BiRefNet): float32 [1, 3, H, W] in, logits [1, 1, H, W] out;
 * - depth (Depth Anything): float32 [1, 3, H, W] in, relative depth [1, H, W] out.
 * Both average the three channels of the ImageNet-normalised input. The mask negates the average,
 * so the darker pixels are the bike: the test's photo is a red bike on white. H and W are free,
 * so one mask file serves both mask sizes (1024 px on WebGPU, 512 px on WebAssembly).
 * Written as protobuf by hand, from the field numbers of onnx.proto, so the test needs no package.
 */

/** Protobuf wire types (protobuf.dev/programming-guides/encoding). */
const WIRE_VARINT = 0;
const WIRE_LENGTH_DELIMITED = 2;
/** A field's key is its number shifted left by three bits, over the wire type. */
const FIELD_NUMBER_SHIFT = 8;
const VARINT_PAYLOAD = 0x80;

/** Field numbers of onnx.proto (github.com/onnx/onnx/blob/main/onnx/onnx.proto). */
const MODEL = { irVersion: 1, graph: 7, opsetImport: 8 } as const;
const OPSET_ID = { version: 2 } as const;
const GRAPH = { node: 1, name: 2, input: 11, output: 12 } as const;
const NODE = { input: 1, output: 2, opType: 4, attribute: 5 } as const;
const ATTRIBUTE = { name: 1, i: 3, ints: 8, type: 20 } as const;
const ATTRIBUTE_TYPE = { int: 2, ints: 7 } as const;
const VALUE_INFO = { name: 1, type: 2 } as const;
const TYPE = { tensor: 1 } as const;
const TENSOR_TYPE = { elemType: 1, shape: 2 } as const;
const SHAPE = { dim: 1 } as const;
const DIMENSION = { value: 1, param: 2 } as const;
/** TensorProto.DataType.FLOAT. */
const ELEM_FLOAT = 1;

/** IR version 8 (ONNX 1.10) with opset 13, where ReduceMean still takes `axes` as an attribute. */
const IR_VERSION = 8;
const OPSET_VERSION = 13;
const CHANNEL_AXIS = 1;
const BATCH = 1;
const CHANNELS = 3;

type Bytes = number[];
/** A tensor dimension: a fixed size, or a name for a size the model leaves free. */
type Dim = number | string;

function varint(value: number): Bytes {
  const bytes: Bytes = [];
  let rest = value;
  while (rest >= VARINT_PAYLOAD) {
    bytes.push((rest % VARINT_PAYLOAD) | VARINT_PAYLOAD);
    rest = Math.floor(rest / VARINT_PAYLOAD);
  }
  bytes.push(rest);
  return bytes;
}

const key = (field: number, wire: number): Bytes => varint(field * FIELD_NUMBER_SHIFT + wire);
const int = (field: number, value: number): Bytes => [...key(field, WIRE_VARINT), ...varint(value)];

function embedded(field: number, ...parts: Bytes[]): Bytes {
  const body = parts.flat();
  return [...key(field, WIRE_LENGTH_DELIMITED), ...varint(body.length), ...body];
}

const text = (field: number, value: string): Bytes =>
  embedded(field, [...new TextEncoder().encode(value)]);

const dimension = (dim: Dim): Bytes =>
  embedded(
    SHAPE.dim,
    typeof dim === 'number' ? int(DIMENSION.value, dim) : text(DIMENSION.param, dim),
  );

/** A float32 tensor of the graph (an input or an output) with its shape. */
const tensor = (field: number, name: string, dims: readonly Dim[]): Bytes =>
  embedded(
    field,
    text(VALUE_INFO.name, name),
    embedded(
      VALUE_INFO.type,
      embedded(
        TYPE.tensor,
        int(TENSOR_TYPE.elemType, ELEM_FLOAT),
        embedded(TENSOR_TYPE.shape, ...dims.map(dimension)),
      ),
    ),
  );

const intAttribute = (name: string, value: number): Bytes =>
  embedded(
    NODE.attribute,
    text(ATTRIBUTE.name, name),
    int(ATTRIBUTE.type, ATTRIBUTE_TYPE.int),
    int(ATTRIBUTE.i, value),
  );

const intsAttribute = (name: string, values: readonly number[]): Bytes =>
  embedded(
    NODE.attribute,
    text(ATTRIBUTE.name, name),
    int(ATTRIBUTE.type, ATTRIBUTE_TYPE.ints),
    ...values.map((value) => int(ATTRIBUTE.ints, value)),
  );

const node = (opType: string, input: string, output: string, ...attributes: Bytes[]): Bytes =>
  embedded(
    GRAPH.node,
    text(NODE.input, input),
    text(NODE.output, output),
    text(NODE.opType, opType),
    ...attributes,
  );

/** The mean over the three colour channels, kept as a channel of one or dropped. */
const channelMean = (input: string, output: string, keepChannel: boolean): Bytes =>
  node(
    'ReduceMean',
    input,
    output,
    intsAttribute('axes', [CHANNEL_AXIS]),
    intAttribute('keepdims', keepChannel ? 1 : 0),
  );

function model(name: string, graph: Bytes[]): Buffer {
  const bytes = [
    ...int(MODEL.irVersion, IR_VERSION),
    ...embedded(MODEL.opsetImport, int(OPSET_ID.version, OPSET_VERSION)),
    ...embedded(MODEL.graph, text(GRAPH.name, name), ...graph),
  ];
  return Buffer.from(bytes);
}

const IMAGE: readonly Dim[] = [BATCH, CHANNELS, 'height', 'width'];

/** Stands in for BiRefNet: `input_image` [1, 3, H, W] → `output_image` logits [1, 1, H, W]. */
export function tinyMaskModel(): Buffer {
  return model('tiny-mask', [
    channelMean('input_image', 'mean', true),
    node('Neg', 'mean', 'output_image'),
    tensor(GRAPH.input, 'input_image', IMAGE),
    tensor(GRAPH.output, 'output_image', [BATCH, 1, 'height', 'width']),
  ]);
}

/** Stands in for Depth Anything: `pixel_values` [1, 3, H, W] → `predicted_depth` [1, H, W]. */
export function tinyDepthModel(): Buffer {
  return model('tiny-depth', [
    channelMean('pixel_values', 'predicted_depth', false),
    tensor(GRAPH.input, 'pixel_values', IMAGE),
    tensor(GRAPH.output, 'predicted_depth', [BATCH, 'height', 'width']),
  ]);
}
