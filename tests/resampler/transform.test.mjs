import transformResampler from "../../src/resampler/transform.mjs";
import { Resampler } from "../../src/resampler.mjs";
import { once } from "node:events";

test("transforms PCM samples and calls the stream callback", () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 24000, filterWindow: 1 });
  let callCount = 0;
  const callback = () => {
    callCount++;
  };

  transformResampler(resampler, Buffer.alloc(12), callback);

  expect(callCount).toBe(1);
  expect(resampler.read()).toBeInstanceOf(Buffer);
});

test("writes a final partial output batch", () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 24000, filterWindow: 1 });
  transformResampler(resampler, Buffer.alloc(8), () => {});
  expect(resampler.read()).toBeInstanceOf(Buffer);
});

test("finishes without output when the filter has no complete sample", () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 24000 });
  let calls = 0;
  const callback = () => calls++;
  transformResampler(resampler, Buffer.alloc(2), callback);
  expect(calls).toBe(1);
  expect(resampler.read()).toBeNull();
});

test("resumes a large transform when the readable side requests more data", () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 48000 });
  let writeComplete = false;
  let backpressureCount = 0;
  const push = resampler.push.bind(resampler);
  resampler.push = (chunk) => {
    const accepted = push(chunk);
    if (!accepted) backpressureCount++;
    return accepted;
  };

  resampler.write(Buffer.alloc(40000), () => {
    writeComplete = true;
  });

  expect(writeComplete).toBe(false);
  expect(resampler.resumeTransform).toEqual(expect.any(Function));
  while (resampler.read() !== null) {}
  expect(writeComplete).toBe(true);
  expect(backpressureCount).toBeGreaterThan(1);
  expect(resampler.resumeTransform).toBeNull();
});

test("completes a large transform during incremental asynchronous reads", async () => {
  const resampler = new Resampler({ inRate: 24000, outRate: 48000 });
  const input = Buffer.alloc(40000);
  const writeComplete = new Promise((resolve) => resampler.end(input, resolve));
  let outputBytes = 0;

  for await (const chunk of resampler) outputBytes += chunk.length;

  await writeComplete;
  expect(outputBytes).toBeGreaterThan(0);
});

test("compacts processed input while the readable side applies backpressure", () => {
  const resampler = new Resampler({ inRate: 48000, outRate: 4800 });
  let writeComplete = false;

  resampler.write(Buffer.alloc(1000000), () => {
    writeComplete = true;
  });

  expect(writeComplete).toBe(false);
  expect(resampler.resumeTransform).toEqual(expect.any(Function));
  expect(resampler.bufferBase).toBeGreaterThanOrEqual(4096);
  expect(resampler.bufferOffset).toBe(0);

  while (resampler.read() !== null) {}
  expect(writeComplete).toBe(true);
});

test("preserves sample positions across chunks during large downsampling", async () => {
  const input = Buffer.alloc(40000);
  for (let i = 0; i < 20000; i++) input.writeInt16LE(i, i * 2);
  async function convert(chunks) {
    const stream = new Resampler({ inRate: 10000, outRate: 1 });
    const output = [];
    stream.on("data", (chunk) => output.push(chunk));
    for (const chunk of chunks) stream.write(chunk);
    stream.end();
    await once(stream, "end");
    return Buffer.concat(output);
  }
  const whole = await convert([input]);
  const split = await convert([input.subarray(0, 32), input.subarray(32)]);
  expect(split).toEqual(whole);
});
