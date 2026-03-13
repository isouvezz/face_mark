import type {
  EngineState,
  FaceAnalysisResult,
  FaceMarkEventMap,
  FaceMarkEventName,
  FaceMarkOptions,
  FrameFeatures,
  CalibrationData,
  WorkerResponse,
} from './types.js';
import { EventBus } from './EventBus.js';
import { RingBuffer } from './RingBuffer.js';
import { WorkerBridge } from './WorkerBridge.js';
import { Calibrator } from './Calibrator.js';
import { AnalyzerRunner } from './AnalyzerRunner.js';
import {
  DEFAULT_FPS,
  DEFAULT_CALIBRATION_SECONDS,
  DEFAULT_WINDOW_SIZE_SECONDS,
} from './constants.js';
import {
  invalidSource,
  calibrationFailed,
} from './errors.js';

/**
 * FaceMark — main engine class.
 *
 * Orchestrates:
 *   Camera/Video → Worker (Provider) → Analyzers → EventBus → Consumer
 *
 * Usage:
 * ```typescript
 * const fm = new FaceMark({
 *   provider: { modelPath: '/models/face_landmarker.task', wasmPath: '/wasm/' },
 *   workerFactory: createMediaPipeWorker,
 *   analyzers: [new DrowsinessAnalyzer(), new AttentionAnalyzer()],
 * });
 * await fm.start(videoElement);
 * fm.on('result', (result) => { ... });
 * ```
 */
export class FaceMark {
  // ─── Configuration ──────────────────────────────────────
  private readonly fps: number;
  private readonly intervalMs: number;
  private readonly calibrationMs: number;
  private readonly options: FaceMarkOptions;

  // ─── Internal modules ───────────────────────────────────
  private readonly eventBus = new EventBus();
  private readonly history: RingBuffer<FrameFeatures>;
  private readonly calibrator = new Calibrator();
  private readonly runner: AnalyzerRunner;
  private bridge: WorkerBridge | null = null;

  // ─── Capture state ──────────────────────────────────────
  private captureInterval: ReturnType<typeof setInterval> | null = null;
  private videoSource: HTMLVideoElement | null = null;
  private _state: EngineState = 'idle';
  private _isCalibrated = false;

  constructor(options: FaceMarkOptions) {
    this.options = options;
    this.fps = options.fps ?? DEFAULT_FPS;
    this.intervalMs = 1000 / this.fps;
    this.calibrationMs = (options.calibrationSeconds ?? DEFAULT_CALIBRATION_SECONDS) * 1000;

    const windowSize = options.windowSizeSeconds ?? DEFAULT_WINDOW_SIZE_SECONDS;
    const bufferSize = options.bufferSize ?? this.fps * windowSize;
    this.history = new RingBuffer<FrameFeatures>(bufferSize);

    this.runner = new AnalyzerRunner({
      skipOnInvalidQuality: options.skipOnInvalidQuality,
      speedDecimation: options.speedDecimation,
    });

    // Register analyzers
    for (const analyzer of options.analyzers) {
      this.runner.register(analyzer);
    }
  }

  // ─── Public API ─────────────────────────────────────────

  /** Current engine state */
  get state(): EngineState {
    return this._state;
  }

  /** Whether calibration has completed */
  get isCalibrated(): boolean {
    return this._isCalibrated;
  }

  /**
   * Start the engine.
   * Initializes the Worker/Provider, then begins calibration → detection loop.
   *
   * @param source - HTMLVideoElement (with active stream) or MediaStream
   */
  async start(source: HTMLVideoElement | MediaStream): Promise<void> {
    if (this._state !== 'idle') return;

    // Resolve video element
    this.videoSource = this.resolveVideoSource(source);

    this.setState('initializing');

    try {
      // Create worker and bridge
      this.bridge = new WorkerBridge(this.options.workerFactory);

      this.bridge.onError((error) => {
        this.eventBus.emit('error', error);
        this.setState('error');
      });

      // Wait for worker to be ready
      await this.initializeWorker();

      // Start calibration
      this.setState('calibrating');
      this.calibrator.start(this.calibrationMs);

      // Begin capture loop
      this.startCaptureLoop();
    } catch (err) {
      this.eventBus.emit('error', {
        code: 'PROVIDER_INIT_FAILED',
        message: 'Failed to start FaceMark engine.',
        cause: err,
      });
      this.setState('error');
      throw err;
    }
  }

  /** Pause detection (preserves calibration and state) */
  pause(): void {
    if (this._state !== 'running' && this._state !== 'calibrating') return;
    this.stopCaptureLoop();
    this.setState('paused');
  }

  /** Resume detection from paused state */
  resume(): void {
    if (this._state !== 'paused') return;

    if (this._isCalibrated) {
      this.setState('running');
    } else {
      this.setState('calibrating');
    }

    this.startCaptureLoop();
  }

  /** Stop and clean up all resources */
  destroy(): void {
    this.stopCaptureLoop();

    this.bridge?.dispose();
    this.bridge = null;

    this.runner.dispose();
    this.calibrator.reset();
    this.history.clear();

    this.videoSource = null;
    this._isCalibrated = false;

    this.setState('idle');
    this.eventBus.destroy();
  }

  /** Register an event listener */
  on<K extends FaceMarkEventName>(
    event: K,
    callback: (data: FaceMarkEventMap[K]) => void,
  ): void {
    this.eventBus.on(event, callback);
  }

  /** Remove an event listener */
  off<K extends FaceMarkEventName>(
    event: K,
    callback: (data: FaceMarkEventMap[K]) => void,
  ): void {
    this.eventBus.off(event, callback);
  }

  // ─── Private: Initialization ────────────────────────────

  /**
   * Resolve the input source to an HTMLVideoElement.
   */
  private resolveVideoSource(source: HTMLVideoElement | MediaStream): HTMLVideoElement {
    if (source instanceof HTMLVideoElement) {
      return source;
    }

    if (source instanceof MediaStream) {
      const video = document.createElement('video');
      video.srcObject = source;
      video.muted = true;
      video.playsInline = true;
      video.play();
      return video;
    }

    this.eventBus.emit('error', invalidSource());
    throw new Error('Invalid source: must be HTMLVideoElement or MediaStream');
  }

  /**
   * Send init message to worker and wait for 'ready' response.
   */
  private initializeWorker(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (!this.bridge) {
        reject(new Error('WorkerBridge not initialized'));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error('Worker initialization timed out (10s)'));
      }, 10_000);

      this.bridge.onMessage((response: WorkerResponse) => {
        if (response.type === 'ready') {
          clearTimeout(timeout);
          // Switch to the main message handler
          this.bridge!.onMessage((r) => this.handleWorkerResponse(r));
          resolve();
        } else if (response.type === 'error') {
          clearTimeout(timeout);
          reject(new Error(response.message));
        }
      });

      this.bridge.send({
        type: 'init',
        config: this.options.provider,
      });
    });
  }

  // ─── Private: Capture loop ──────────────────────────────

  private startCaptureLoop(): void {
    if (this.captureInterval) return;

    this.captureInterval = setInterval(() => {
      this.captureFrame();
    }, this.intervalMs);
  }

  private stopCaptureLoop(): void {
    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }
  }

  /**
   * Capture a frame from the video element and send to worker.
   */
  private captureFrame(): void {
    if (!this.videoSource || !this.bridge) return;

    const video = this.videoSource;

    // Video must be playing and have dimensions
    if (video.readyState < video.HAVE_CURRENT_DATA) return;
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    try {
      // Use OffscreenCanvas to capture frame as ImageBitmap
      const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0);
      const imageBitmap = canvas.transferToImageBitmap();

      this.bridge.send({
        type: 'detect',
        frame: imageBitmap,
        ts: performance.now(),
      });
    } catch {
      // Frame capture can fail if video is in a bad state; silently skip
    }
  }

  // ─── Private: Worker response handling ──────────────────

  private handleWorkerResponse(response: WorkerResponse): void {
    if (response.type === 'features') {
      // Deserialize — WorkerBridge already converts transformMatrix
      const features = response.data as unknown as FrameFeatures;
      this.processFrame(features);
    } else if (response.type === 'error') {
      this.eventBus.emit('error', {
        code: 'PROVIDER_DETECT_FAILED',
        message: response.message,
        cause: response.stack,
      });
    }
  }

  /**
   * Process a single frame through calibration or analysis pipeline.
   */
  private processFrame(features: FrameFeatures): void {
    // Always add to history
    this.history.push(features);

    // During calibration
    if (this._state === 'calibrating') {
      this.calibrator.addFrame(features);

      if (this.calibrator.isComplete) {
        const baseline = this.calibrator.getResult();
        if (baseline) {
          this.onCalibrationComplete(baseline);
        } else {
          // Calibration failed (e.g. no face detected during calibration)
          this.eventBus.emit('error', calibrationFailed());
          this.setState('error');
        }
      }
      return;
    }

    // During active detection
    if (this._state === 'running') {
      const result = this.runner.run(features, this.history);

      // Ensure required fields
      const fullResult: FaceAnalysisResult = {
        ts: features.ts,
        quality: result.quality ?? {
          valid: false,
          faceDetected: false,
          frontalScore: 0,
          occlusionScore: 1,
          lightingScore: 0.5,
          confidence: 0,
        },
        ...result,
      };

      this.eventBus.emit('result', fullResult);
    }
  }

  /**
   * Handle calibration completion.
   */
  private onCalibrationComplete(baseline: CalibrationData): void {
    this._isCalibrated = true;

    // Notify all analyzers
    this.runner.onCalibrated(baseline);

    // Emit event
    this.eventBus.emit('calibrated', baseline);

    // Transition to running
    this.setState('running');
  }

  // ─── Private: State management ──────────────────────────

  private setState(newState: EngineState): void {
    if (this._state === newState) return;
    this._state = newState;
    this.eventBus.emit('stateChange', newState);
  }
}
