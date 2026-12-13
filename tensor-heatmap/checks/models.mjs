// Writes small ONNX models byte for byte, with no dependencies (a minimal protobuf writer).
//
//   node models.mjs <dir>   writes <dir>/fixture.onnx and <dir>/demo.onnx
//
// fixture.onnx (committed as checks/fixture.onnx; this script reproduces it exactly):
//   Y = Relu(Gemm(X[1,4], W[4,4], b[4]))
//   W = [[ 0.5, -2.0,  1.0,  0.0 ],
//        [ 1.5,  0.25, -0.5, 2.0 ],
//        [-1.0,  3.0,  0.75, -0.25],
//        [ 0.0,  1.25, -1.5, 2.5 ]]       min -2 at row 0 col 1, max 3 at row 2 col 1
//   b = [0.125, -0.25, 0.5, 1]            min -0.25 at index 1, max 1 at index 3
//
// demo.onnx: a made-up small image classifier with deterministic, synthetic weights
//   (no training data, no third-party weights): Conv 8x1x5x5 (oriented stripe filters),
//   Relu, Conv 16x8x3x3, Relu, Flatten, Gemm 320x600 (smooth pattern; downsampled by the view),
//   Gemm 600x10 and their biases.
import fs from "node:fs";
import path from "node:path";

const varint = (n) => {
  let v = BigInt(n);
  if (v < 0n) v += 1n << 64n;
  const out = [];
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v) b |= 0x80;
    out.push(b);
  } while (v);
  return Buffer.from(out);
};
const key = (field, wire) => varint((field << 3) | wire);
const int = (field, n) => Buffer.concat([key(field, 0), varint(n)]);
const bytes = (field, buf) => Buffer.concat([key(field, 2), varint(buf.length), buf]);
const str = (field, s) => bytes(field, Buffer.from(s, "utf8"));
const msg = (field, ...parts) => bytes(field, Buffer.concat(parts));

const FLOAT = 1;
const tensor = (field, name, dims, values) => {
  const raw = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => raw.writeFloatLE(v, i * 4));
  return msg(field, ...dims.map((d) => int(1, d)), int(2, FLOAT), str(8, name), bytes(9, raw));
};
const valueInfo = (field, name, dims) =>
  msg(field, str(1, name), msg(2, msg(1, int(1, FLOAT), msg(2, ...dims.map((d) => msg(1, int(1, d)))))));
const attrInt = (name, v) => msg(5, str(1, name), int(3, v), int(20, 2));
const attrInts = (name, vs) => msg(5, str(1, name), ...vs.map((v) => int(8, v)), int(20, 7));
const node = (op, name, inputs, outputs, ...attrs) =>
  msg(1, ...inputs.map((i) => str(1, i)), ...outputs.map((o) => str(2, o)), str(3, name), str(4, op), ...attrs);
const model = (graphName, parts) =>
  Buffer.concat([int(1, 8), str(2, "modjolt-fixture"), msg(7, ...parts, str(2, graphName)), msg(8, str(1, ""), int(2, 13))]);

export const fixtureW = [0.5, -2.0, 1.0, 0.0, 1.5, 0.25, -0.5, 2.0, -1.0, 3.0, 0.75, -0.25, 0.0, 1.25, -1.5, 2.5];
export const fixtureB = [0.125, -0.25, 0.5, 1];

export const fixture = () => model("gemm_fixture", [
  node("Gemm", "gemm", ["X", "W", "b"], ["H"]),
  node("Relu", "relu", ["H"], ["Y"]),
  tensor(5, "W", [4, 4], fixtureW),
  tensor(5, "b", [4], fixtureB),
  valueInfo(11, "X", [1, 4]),
  valueInfo(12, "Y", [1, 4]),
]);

const round = (v) => Math.round(v * 1e4) / 1e4;
export const demo = () => {
  // Conv1: 8 oriented stripe filters (Gabor-like), 1 input channel, 5x5
  const conv1 = [];
  for (let o = 0; o < 8; o++) {
    const theta = (Math.PI * o) / 8;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
      const u = x * Math.cos(theta) + y * Math.sin(theta);
      conv1.push(round(Math.exp(-(x * x + y * y) / 6) * Math.cos(1.6 * u)));
    }
  }
  // Conv2: 16x8x3x3, smooth deterministic pattern
  const conv2 = [];
  for (let o = 0; o < 16; o++) for (let i = 0; i < 8; i++) for (let k = 0; k < 9; k++)
    conv2.push(round(0.3 * Math.sin(0.7 * o + 1.3 * i) * Math.cos(0.9 * k - 0.2 * o)));
  // fc1: 320 x 600 (Gemm with transB=0: [K, N] = [320, 600])
  const fc1 = [];
  for (let r = 0; r < 320; r++) for (let c = 0; c < 600; c++)
    fc1.push(round(0.05 * Math.sin(r / 23) * Math.cos(c / 41) + 0.02 * Math.sin((r + c) / 7)));
  const fc2 = [];
  for (let r = 0; r < 600; r++) for (let c = 0; c < 10; c++) fc2.push(round(0.1 * Math.sin(r / 60 + c)));
  const bias = (n, s) => Array.from({ length: n }, (_, i) => round(s * Math.cos(i / 2)));
  return model("tiny_classifier", [
    node("Conv", "conv1", ["image", "conv1.weight", "conv1.bias"], ["c1"], attrInts("kernel_shape", [5, 5]), attrInts("pads", [2, 2, 2, 2])),
    node("Relu", "relu1", ["c1"], ["r1"]),
    node("Conv", "conv2", ["r1", "conv2.weight", "conv2.bias"], ["c2"], attrInts("kernel_shape", [3, 3]), attrInts("strides", [4, 4])),
    node("Relu", "relu2", ["c2"], ["r2"]),
    node("Flatten", "flatten", ["r2"], ["f"], attrInt("axis", 1)),
    node("Gemm", "fc1", ["f", "fc1.weight", "fc1.bias"], ["h"]),
    node("Relu", "relu3", ["h"], ["r3"]),
    node("Gemm", "fc2", ["r3", "fc2.weight", "fc2.bias"], ["logits"]),
    tensor(5, "conv1.weight", [8, 1, 5, 5], conv1),
    tensor(5, "conv1.bias", [8], bias(8, 0.1)),
    tensor(5, "conv2.weight", [16, 8, 3, 3], conv2),
    tensor(5, "conv2.bias", [16], bias(16, 0.05)),
    tensor(5, "fc1.weight", [320, 600], fc1),
    tensor(5, "fc1.bias", [600], bias(600, 0.02)),
    tensor(5, "fc2.weight", [600, 10], fc2),
    tensor(5, "fc2.bias", [10], bias(10, 0.1)),
    valueInfo(11, "image", [1, 1, 20, 15]),
    valueInfo(12, "logits", [1, 10]),
  ]);
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const dir = process.argv[2];
  if (!dir) { console.error("usage: node models.mjs <dir>"); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "fixture.onnx"), fixture());
  fs.writeFileSync(path.join(dir, "demo.onnx"), demo());
  console.log(`wrote ${dir}/fixture.onnx and ${dir}/demo.onnx`);
}
