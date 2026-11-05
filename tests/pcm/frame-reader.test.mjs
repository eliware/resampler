import { readPcmFrame } from "../../src/pcm/frame-reader.mjs";

function makeResampler(inChannels) {
  return {
    inChannels,
    buffers: Array.from({ length: inChannels }, () => []),
  };
}

test("decodes a signed little-endian mono sample", () => {
  const resampler = makeResampler(1);
  const bytes = Buffer.from([0, 64]);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  readPcmFrame(resampler, view, 0);

  expect(resampler.buffers).toEqual([[0.5]]);
});

test("decodes both channels in a stereo frame", () => {
  const resampler = makeResampler(2);
  const bytes = Buffer.from([0, 64, 0, 192]);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  readPcmFrame(resampler, view, 0);

  expect(resampler.buffers).toEqual([[0.5], [-0.5]]);
});
