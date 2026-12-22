import readPcmInput from "../pcm/input.mjs";
import writePcmOutput from "../pcm/output.mjs";
import convertSample from "./sample-converter.mjs";

const OUTPUT_BATCH_SAMPLES = 1024;

function transformResampler(resampler, chunk, callback) {
  const completeBytes = readPcmInput(resampler, chunk);
  const inputBytes = completeBytes;
  if (completeBytes === 0) {
    resampler.logger.silly("Resampler received no complete input frame", {
      component: "@eliware/resampler",
      event: "resampler.input_pending",
      inputBytes: chunk.length,
      pendingBytes: resampler.pending.length,
    });
    callback();
    return;
  }

  let outSamples = [];
  const hasOutput = () =>
    resampler.phase + resampler.filterWindow <=
    resampler.buffers[0].length - resampler.bufferOffset + Number.EPSILON;

  const compactBuffers = () => {
    const drop = Math.min(
      Math.floor(resampler.phase) - resampler.filterWindow,
      resampler.buffers[0].length - resampler.bufferOffset,
    );
    if (drop > 0) {
      resampler.bufferOffset += drop;
      resampler.phase -= drop;
      if (resampler.bufferOffset >= 4096) {
        resampler.buffers = resampler.buffers.map((buf) => buf.slice(resampler.bufferOffset));
        resampler.bufferBase += resampler.bufferOffset;
        resampler.bufferOffset = 0;
        resampler.phase =
          resampler.filterWindow + resampler.outputIndex * resampler.ratio - resampler.bufferBase;
      }
    }
  };

  const finish = () => {
    compactBuffers();
    resampler.logger.verbose("Resampler processed input", {
      component: "@eliware/resampler",
      event: "resampler.chunk",
      inputBytes,
      outputSamples,
      pendingBytes: resampler.pending.length,
    });
    resampler.logger.silly("Resampler filter cache status", {
      component: "@eliware/resampler",
      event: "resampler.filter_cache",
      hits: resampler.cacheHits,
      misses: resampler.cacheMisses,
    });
    callback();
  };

  let outputSamples = 0;
  const processOutput = () => {
    while (hasOutput()) {
      outSamples.push(...convertSample(resampler));
      outputSamples += resampler.outChannels;
      resampler.outputIndex++;
      resampler.phase =
        resampler.filterWindow +
        resampler.outputIndex * resampler.ratio -
        resampler.bufferBase -
        resampler.bufferOffset;

      if (outSamples.length >= OUTPUT_BATCH_SAMPLES) {
        const output = writePcmOutput(resampler, outSamples);
        outSamples = [];
        if (!resampler.push(output)) {
          compactBuffers();
          resampler.resumeTransform = processOutput;
          return;
        }
      }
    }

    if (outSamples.length) resampler.push(writePcmOutput(resampler, outSamples));
    finish();
  };

  processOutput();
}

export default transformResampler;
