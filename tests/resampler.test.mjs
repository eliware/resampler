import { Readable, Transform } from "node:stream";
import { jest } from "@jest/globals";
import { Resampler } from "../src/resampler.mjs";

function collect(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on("data", (c) => chunks.push(c));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

function createPcm(frames, channels) {
  const input = Buffer.alloc(frames * channels * 2);
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < channels; channel++) {
      const value = Math.round(Math.sin((frame + channel) / 17) * 12000);
      input.writeInt16LE(value, (frame * channels + channel) * 2);
    }
  }
  return input;
}

function createLogger() {
  const records = [];
  const logger = Object.fromEntries(
    ["error", "warn", "info", "http", "verbose", "debug", "silly"].map((level) => [
      level,
      (message, fields) => records.push({ level, message, fields }),
    ]),
  );
  return { logger, records };
}

test("writes structured records through the injected logger", async () => {
  const { logger, records } = createLogger();
  const input = createPcm(64, 1);
  const output = await collect(
    Readable.from([input]).pipe(new Resampler({ inRate: 24000, outRate: 24000, logger })),
  );

  expect(output.length).toBeGreaterThan(0);
  expect(records.map(({ fields }) => fields.event)).toEqual(
    expect.arrayContaining([
      "resampler.created",
      "resampler.chunk",
      "resampler.filter_cache",
      "resampler.flushed",
    ]),
  );
  expect(records.find(({ fields }) => fields.event === "resampler.created").fields).toMatchObject({
    inRate: 24000,
    outRate: 24000,
    inChannels: 1,
    outChannels: 1,
  });
  expect(records.every(({ fields }) => !("audio" in fields) && !("error" in fields))).toBe(true);
});

test("logs an incomplete frame without logging its audio bytes", async () => {
  const { logger, records } = createLogger();
  const resampler = new Resampler({ inRate: 24000, outRate: 24000, logger });
  const error = new Promise((resolve) => resampler.once("error", resolve));
  resampler.end(Buffer.from([0xab]));

  await expect(error).resolves.toBeInstanceOf(Error);
  expect(records.find(({ fields }) => fields.event === "resampler.incomplete_frame")).toMatchObject(
    {
      level: "warn",
      fields: { pendingBytes: 1, inChannels: 1 },
    },
  );
  expect(JSON.stringify(records)).not.toContain("171");
});

test.each([
  [24000, 2, 48000, 24000, 1],
  [12000, 1, 24000, 48000, 2],
])(
  "resamples %s frames from %s input channels at %s Hz to %s output channels at %s Hz",
  async (frames, inChannels, inRate, outRate, outChannels) => {
    const inBuf = createPcm(frames, inChannels);
    const resampler = new Resampler({ inRate, outRate, inChannels, outChannels });
    const outBuf = await collect(Readable.from([inBuf]).pipe(resampler));
    const expected = (inBuf.length * (outRate * outChannels)) / (inRate * inChannels);
    const tolerance = 128; // bytes, up to 64 samples
    expect(Math.abs(outBuf.length - expected)).toBeLessThanOrEqual(tolerance);
  },
);

test("uses an anti-alias cutoff when downsampling", () => {
  const downsampler = new Resampler({ inRate: 48000, outRate: 24000 });
  const upsampler = new Resampler({ inRate: 24000, outRate: 48000 });
  expect(downsampler.cutoff).toBe(0.5);
  expect(upsampler.cutoff).toBe(1);
});

test("preserves DC level through resampling", async () => {
  const input = Buffer.alloc(2 * 256);
  for (let i = 0; i < 256; i++) input.writeInt16LE(10000, i * 2);
  const resampler = new Resampler({ inRate: 48000, outRate: 24000 });
  const outBuf = await collect(resampler.end(input));
  const values = [];
  for (let i = 16; i < outBuf.length / 2 - 16; i++) values.push(outBuf.readInt16LE(i * 2));
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  expect(mean).toBeGreaterThan(9900);
  expect(mean).toBeLessThan(10100);
});

test("attenuates frequencies above the downsampling Nyquist limit", async () => {
  const input = Buffer.alloc(2 * 2048);
  for (let i = 0; i < 2048; i++) {
    const sample = Math.round(Math.sin((2 * Math.PI * 18000 * i) / 48000) * 12000);
    input.writeInt16LE(sample, i * 2);
  }
  const resampler = new Resampler({ inRate: 48000, outRate: 24000 });
  const outBuf = await collect(resampler.end(input));
  let peak = 0;
  for (let i = 32; i < outBuf.length / 2 - 32; i++)
    peak = Math.max(peak, Math.abs(outBuf.readInt16LE(i * 2)));
  expect(peak).toBeLessThan(1200);
});

test.each([
  [48000, 24000, 4993],
  [24000, 48000, 19969],
  [44100, 48000, 10867],
  [48000, 44100, 9173],
])("emits the expected frame count for %sHz to %sHz", async (inRate, outRate, expectedFrames) => {
  const input = Buffer.alloc(2 * 10000);
  const output = await collect(new Resampler({ inRate, outRate }).end(input));
  expect(output.length).toBe(expectedFrames * 2);
});

test("emits no samples for empty input", async () => {
  const output = await collect(new Resampler({ inRate: 48000, outRate: 24000 }).end());
  expect(output).toHaveLength(0);
});

test("handles input shorter than the filter window", async () => {
  const input = Buffer.alloc(2 * 4);
  const output = await collect(new Resampler({ inRate: 48000, outRate: 24000 }).end(input));
  expect(output).toHaveLength(0);
});

test("calls the base read method after resuming output", () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 48000 });
  const resume = jest.fn();
  const baseRead = jest.spyOn(Transform.prototype, "_read");
  resampler.resumeTransform = resume;

  try {
    resampler._read(16384);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(baseRead).toHaveBeenCalledTimes(1);
    expect(resampler.resumeTransform).toBeNull();
  } finally {
    baseRead.mockRestore();
  }
});

test("volume option reduces amplitude", async () => {
  const inBuf = createPcm(12000, 1);
  // Use volume 0.5
  const resampler = new Resampler({
    inRate: 24000,
    outRate: 24000,
    inChannels: 1,
    outChannels: 1,
    volume: 0.5,
  });
  const outBuf = await collect(Readable.from([inBuf]).pipe(resampler));
  // Check that the max absolute value is about half the input's max
  function maxAbsPCM16(buf) {
    let max = 0;
    for (let i = 0; i < buf.length; i += 2) {
      const v = buf.readInt16LE(i);
      max = Math.max(max, Math.abs(v));
    }
    return max;
  }
  const inMax = maxAbsPCM16(inBuf);
  const outMax = maxAbsPCM16(outBuf);
  // Allow a little tolerance for rounding
  expect(outMax).toBeGreaterThan(0);
  expect(outMax).toBeLessThanOrEqual(Math.ceil(inMax * 0.51));
  expect(outMax).toBeGreaterThanOrEqual(Math.floor(inMax * 0.49));
});

test.each([
  [
    "high upsampling",
    4096,
    { inRate: 8000, outRate: 48000 },
    (i) => ((i * 37) % 20000) - 10000,
    [1, 7777],
  ],
  [
    "irregular boundaries",
    4096,
    { inRate: 44100, outRate: 48000 },
    (i) => Math.round(Math.sin(i / 17) * 12000),
    [1, 257, 8193],
  ],
])("keeps output stable for %s input", async (_, frames, options, sample, boundaries) => {
  const input = Buffer.alloc(2 * frames);
  for (let i = 0; i < frames; i++) input.writeInt16LE(sample(i), i * 2);

  const oneChunk = await collect(new Resampler(options).end(input));
  const resampler = new Resampler(options);
  const split = collect(resampler);
  let start = 0;
  for (const end of boundaries) {
    resampler.write(input.subarray(start, end));
    start = end;
  }
  resampler.end(input.subarray(start));

  expect(await split).toEqual(oneChunk);
});

test("handles chunks split at arbitrary byte boundaries", async () => {
  const input = Buffer.alloc(2 * 32);
  for (let i = 0; i < 32; i++) input.writeInt16LE(i * 100, i * 2);
  const resampler = new Resampler({ inRate: 24000, outRate: 24000 });
  const chunks = [];
  resampler.on("data", (chunk) => chunks.push(chunk));
  const ended = new Promise((resolve, reject) => {
    resampler.on("end", resolve);
    resampler.on("error", reject);
  });
  resampler.write(input.subarray(0, 1));
  resampler.write(input.subarray(1, 17));
  resampler.end(input.subarray(17));
  await ended;
  expect(Buffer.concat(chunks).length).toBeGreaterThan(0);
});

test.each([
  ["mono", { inRate: 24000, outRate: 24000 }, Buffer.from([0])],
  ["stereo", { inRate: 48000, outRate: 24000, inChannels: 2 }, Buffer.alloc(3)],
])("rejects an incomplete final %s frame", async (_name, options, input) => {
  const resampler = new Resampler(options);
  const error = new Promise((resolve) => resampler.once("error", resolve));
  resampler.end(input);
  await expect(error).resolves.toBeInstanceOf(Error);
});

test("volume zero produces silence", async () => {
  const input = Buffer.alloc(2 * 128, 0x7f);
  const output = await collect(
    new Resampler({
      inRate: 24000,
      outRate: 24000,
      volume: 0,
    }).end(input),
  );
  expect(output.every((byte) => byte === 0)).toBe(true);
});

test("propagates errors thrown while flushing", async () => {
  const { logger, records } = createLogger();
  class FailingResampler extends Resampler {
    _transform() {
      throw new Error("flush failure");
    }
  }

  const resampler = new FailingResampler({ inRate: 24000, outRate: 24000, logger });
  const error = new Promise((resolve) => resampler.once("error", resolve));
  resampler.end();
  await expect(error).resolves.toThrow("flush failure");
  expect(records.find(({ fields }) => fields.event === "resampler.flush_failed")).toMatchObject({
    level: "error",
    fields: { errorType: "Error" },
  });
});

test("logs and propagates errors returned while flushing", async () => {
  const { logger, records } = createLogger();
  class CallbackFailingResampler extends Resampler {
    _transform(_chunk, _encoding, callback) {
      callback(new Error("callback failure"));
    }
  }

  const resampler = new CallbackFailingResampler({ inRate: 24000, outRate: 24000, logger });
  const error = new Promise((resolve) => resampler.once("error", resolve));
  resampler.end();
  await expect(error).resolves.toThrow("callback failure");
  expect(records.find(({ fields }) => fields.event === "resampler.flush_failed")).toMatchObject({
    level: "error",
    fields: { errorType: "Error" },
  });
});
