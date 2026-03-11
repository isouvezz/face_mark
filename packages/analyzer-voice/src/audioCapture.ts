import { DEFAULT_FFT_SIZE } from './constants.js';

export interface AudioPipeline {
  context: AudioContext;
  analyser: AnalyserNode;
  source: MediaStreamAudioSourceNode;
  timeDomainBuffer: Float32Array;
  frequencyBuffer: Float32Array;
}

/**
 * Create an AudioContext + AnalyserNode pipeline from a MediaStream.
 * The AnalyserNode provides real-time time-domain and frequency data.
 */
export function createAudioPipeline(
  stream: MediaStream,
  fftSize: number = DEFAULT_FFT_SIZE,
): AudioPipeline {
  const context = new AudioContext();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();

  analyser.fftSize = fftSize;
  analyser.smoothingTimeConstant = 0.3;

  source.connect(analyser);
  // Do NOT connect analyser to destination (avoid feedback)

  const timeDomainBuffer = new Float32Array(analyser.fftSize);
  const frequencyBuffer = new Float32Array(analyser.frequencyBinCount);

  return { context, analyser, source, timeDomainBuffer, frequencyBuffer };
}

/**
 * Dispose the audio pipeline, releasing all resources.
 */
export function disposeAudioPipeline(pipeline: AudioPipeline): void {
  pipeline.source.disconnect();
  pipeline.analyser.disconnect();
  void pipeline.context.close();
}
