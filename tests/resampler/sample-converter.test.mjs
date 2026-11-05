import { createFilterCache } from "../../src/filter.mjs";
import { convertSample } from "../../src/resampler/sample-converter.mjs";

function makeResampler({ buffers, inChannels, outChannels }) {
  return {
    phase: 1,
    filterWindow: 1,
    cutoff: 1,
    bufferOffset: 0,
    buffers,
    inChannels,
    outChannels,
    coefficientCache: createFilterCache(),
    cacheHits: 0,
    cacheMisses: 0,
  };
}

test("filters the current phase and tracks cache results", () => {
  const resampler = makeResampler({ buffers: [[0, 0.5]], inChannels: 1, outChannels: 1 });

  expect(convertSample(resampler)[0]).toBeCloseTo(0.5);
  expect(convertSample(resampler)[0]).toBeCloseTo(0.5);
  expect(resampler.cacheMisses).toBe(1);
  expect(resampler.cacheHits).toBe(1);
});

test("maps stereo samples to their mono average", () => {
  const resampler = makeResampler({
    buffers: [
      [0, 0.25],
      [0, -0.5],
    ],
    inChannels: 2,
    outChannels: 1,
  });

  expect(convertSample(resampler)[0]).toBeCloseTo(-0.125);
});

test("copies a mono sample to both output channels", () => {
  const resampler = makeResampler({ buffers: [[0, 0.5]], inChannels: 1, outChannels: 2 });

  const samples = convertSample(resampler);
  expect(samples[0]).toBeCloseTo(0.5);
  expect(samples[1]).toBeCloseTo(0.5);
});
