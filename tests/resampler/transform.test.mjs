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
