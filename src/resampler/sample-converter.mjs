import mapChannels from "../channel-mix.mjs";
import getFilterCoefficients from "../filter.mjs";

function convertSample(resampler) {
  const position = resampler.phase;
  const baseIndex = Math.floor(position);
  const fraction = position - baseIndex;
  const { coefficients, hit } = getFilterCoefficients(
    resampler.coefficientCache,
    fraction,
    resampler.cutoff,
    resampler.filterWindow,
  );
  if (hit) resampler.cacheHits++;
  else resampler.cacheMisses++;

  const channelValues = [];
  for (let channel = 0; channel < resampler.inChannels; channel++) {
    let sum = 0;
    for (const [offset, weight] of coefficients) {
      const sampleIndex = baseIndex + offset + resampler.bufferOffset;
      sum += (resampler.buffers[channel][sampleIndex] || 0) * weight;
    }
    channelValues.push(sum / coefficients.weightSum);
  }

  return mapChannels(channelValues, resampler.inChannels, resampler.outChannels);
}

export default convertSample;
