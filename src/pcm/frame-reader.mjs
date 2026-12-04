function readPcmFrame(resampler, view, frameOffset) {
  for (let ch = 0; ch < resampler.inChannels; ch++) {
    const value = view.getInt16(frameOffset + ch * 2, true);
    resampler.buffers[ch].push(value / 32768);
  }
}

export default readPcmFrame;
