import type {
  VoiceConfig,
  VoiceResult,
  VoiceEventMap,
  VoiceEventName,
  VoiceState,
  AudioSnapshot,
} from './types.js';
import {
  DEFAULT_ANALYSIS_INTERVAL_MS,
  DEFAULT_VOICE_WINDOW_SECONDS,
  DEFAULT_VAD_THRESHOLD,
  DEFAULT_FFT_SIZE,
  RING_BUFFER_DEFAULT_CAPACITY,
} from './constants.js';
import { createAudioPipeline, disposeAudioPipeline } from './audioCapture.js';
import type { AudioPipeline } from './audioCapture.js';
import { calculateRMS, calculateVolumeConsistency } from './volume.js';
import { isVoiceActive } from './vad.js';
import { estimateF0, calculatePitchVariance } from './pitch.js';
import { estimateSyllableRate } from './pace.js';
import { PauseDetector } from './pause.js';

type Handler<T> = (data: T) => void;

/**
 * VoiceProcessor captures microphone audio and emits VoiceResult at regular intervals.
 *
 * Usage:
 *   const vp = new VoiceProcessor(micStream, { analysisIntervalMs: 200 });
 *   vp.on('result', (r) => console.log(r));
 *   vp.start();
 *   // later
 *   vp.destroy();
 */
export class VoiceProcessor {
  private readonly config: Required<VoiceConfig>;
  private pipeline: AudioPipeline | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private state: VoiceState = 'idle';
  private readonly stream: MediaStream;

  // History ring buffer (simple array with pruning)
  private history: AudioSnapshot[] = [];
  private readonly maxHistory: number;

  // Pause detection
  private pauseDetector: PauseDetector;

  // Event listeners
  private listeners: {
    [K in VoiceEventName]?: Set<Handler<VoiceEventMap[K]>>;
  } = {};

  constructor(stream: MediaStream, config?: VoiceConfig) {
    this.stream = stream;
    this.config = {
      analysisIntervalMs: config?.analysisIntervalMs ?? DEFAULT_ANALYSIS_INTERVAL_MS,
      windowSizeSeconds: config?.windowSizeSeconds ?? DEFAULT_VOICE_WINDOW_SECONDS,
      vadThreshold: config?.vadThreshold ?? DEFAULT_VAD_THRESHOLD,
      pauseThresholdMs: config?.pauseThresholdMs ?? 2000,
      fftSize: config?.fftSize ?? DEFAULT_FFT_SIZE,
    };
    this.maxHistory = RING_BUFFER_DEFAULT_CAPACITY;
    this.pauseDetector = new PauseDetector(this.config.pauseThresholdMs);
  }

  /** Start audio capture and analysis */
  start(): void {
    if (this.state === 'running') return;
    if (this.state === 'disposed') {
      throw new Error('VoiceProcessor has been disposed');
    }

    try {
      this.pipeline = createAudioPipeline(this.stream, this.config.fftSize);
    } catch (err) {
      this.emit('error', {
        code: 'AUDIO_CONTEXT_FAILED',
        message: err instanceof Error ? err.message : 'Failed to create AudioContext',
      });
      this.setState('idle');
      return;
    }

    this.intervalId = setInterval(() => {
      this.analyze();
    }, this.config.analysisIntervalMs);

    this.setState('running');
  }

  /** Pause analysis (keeps AudioContext alive) */
  pause(): void {
    if (this.state !== 'running') return;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.setState('paused');
  }

  /** Resume analysis */
  resume(): void {
    if (this.state !== 'paused') return;

    this.intervalId = setInterval(() => {
      this.analyze();
    }, this.config.analysisIntervalMs);

    this.setState('running');
  }

  /** Destroy all resources */
  destroy(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.pipeline) {
      disposeAudioPipeline(this.pipeline);
      this.pipeline = null;
    }
    this.history = [];
    this.pauseDetector.reset();
    this.setState('disposed');

    // Clear all listeners
    for (const key of Object.keys(this.listeners) as VoiceEventName[]) {
      this.listeners[key]?.clear();
    }
    this.listeners = {};
  }

  /** Register event listener */
  on<K extends VoiceEventName>(event: K, callback: Handler<VoiceEventMap[K]>): void {
    if (!this.listeners[event]) {
      (this.listeners as Record<string, Set<unknown>>)[event] = new Set();
    }
    this.listeners[event]!.add(callback);
  }

  /** Remove event listener */
  off<K extends VoiceEventName>(event: K, callback: Handler<VoiceEventMap[K]>): void {
    this.listeners[event]?.delete(callback);
  }

  /** Current state */
  getState(): VoiceState {
    return this.state;
  }

  // ─── Internal ──────────────────────────────────────────

  private analyze(): void {
    if (!this.pipeline) return;

    const { analyser, timeDomainBuffer } = this.pipeline;
    const ts = performance.now();
    const sampleRate = this.pipeline.context.sampleRate;

    // Read time-domain data
    analyser.getFloatTimeDomainData(timeDomainBuffer);

    // Volume
    const rms = calculateRMS(timeDomainBuffer);

    // VAD
    const isSpeaking = isVoiceActive(rms, this.config.vadThreshold);

    // Pitch
    const pitchHz = isSpeaking ? estimateF0(timeDomainBuffer, sampleRate) : 0;

    // Push to history
    const snapshot: AudioSnapshot = { ts, rms, isSpeaking, pitchHz };
    this.history.push(snapshot);

    // Prune history outside window
    const windowMs = this.config.windowSizeSeconds * 1000;
    const cutoff = ts - windowMs;
    while (this.history.length > 0 && this.history[0].ts < cutoff) {
      this.history.shift();
    }
    if (this.history.length > this.maxHistory) {
      this.history = this.history.slice(-this.maxHistory);
    }

    // Pause detection
    const currentSilenceMs = this.pauseDetector.update(isSpeaking, ts);
    this.pauseDetector.prune(windowMs, ts);
    const longPauseCount = this.pauseDetector.getLongPauseCount(windowMs, ts);

    // Volume consistency
    const rmsHistory = this.history.map((s) => s.rms);
    const volumeConsistency = calculateVolumeConsistency(rmsHistory);

    // Pitch variance
    const pitchHistory = this.history.map((s) => s.pitchHz);
    const pitchVariance = calculatePitchVariance(pitchHistory);

    // Syllable rate
    const syllableRate = estimateSyllableRate(this.history, windowMs);

    // Speaking ratio
    const speakingFrames = this.history.filter((s) => s.isSpeaking).length;
    const speakingRatio =
      this.history.length > 0 ? speakingFrames / this.history.length : 0;

    const result: VoiceResult = {
      ts,
      isSpeaking,
      volume: rms,
      volumeConsistency,
      pitchHz,
      pitchVariance,
      syllableRate,
      currentSilenceMs,
      longPauseCount,
      speakingRatio,
    };

    this.emit('result', result);
  }

  private setState(newState: VoiceState): void {
    if (this.state === newState) return;
    this.state = newState;
    this.emit('stateChange', newState);
  }

  private emit<K extends VoiceEventName>(event: K, data: VoiceEventMap[K]): void {
    const handlers = this.listeners[event];
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(data);
      } catch {
        // Swallow listener errors
      }
    }
  }
}
