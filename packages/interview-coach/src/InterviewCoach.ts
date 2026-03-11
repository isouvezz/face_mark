import { FaceMark } from '@face-mark/core';
import type { FaceAnalysisResult, EngineState, FaceMarkError } from '@face-mark/core';
import { VoiceProcessor } from '@face-mark/analyzer-voice';
import type { VoiceResult, VoiceError } from '@face-mark/analyzer-voice';

import type {
  SessionConfig,
  CoachEventMap,
  CoachEventName,
  CoachState,
  SessionSummary,
  InterviewQuestion,
  TimelineEntry,
} from './types.js';
import { Timeline } from './Timeline.js';
import { QuestionManager } from './QuestionManager.js';
import { generateSessionSummary } from './SummaryGenerator.js';

type Handler<T> = (data: T) => void;

/**
 * InterviewCoach orchestrates FaceMark (face pipeline) + VoiceProcessor (audio pipeline)
 * for a self-practice interview coaching session.
 *
 * Usage:
 *   const coach = new InterviewCoach(config);
 *   coach.on('tick', (t) => updateUI(t));
 *   coach.on('sessionEnd', (s) => showSummary(s));
 *   await coach.start(videoElement, audioStream);
 *   // practice...
 *   const summary = coach.endSession();
 */
export class InterviewCoach {
  private readonly config: SessionConfig;
  private faceMark: FaceMark | null = null;
  private voiceProcessor: VoiceProcessor | null = null;
  private timeline: Timeline;
  private questionManager: QuestionManager;
  private state: CoachState = 'idle';
  private sessionStartTs: number | null = null;

  // Latest results from each pipeline
  private latestFace: FaceAnalysisResult | null = null;
  private latestVoice: VoiceResult | null = null;

  // Event listeners
  private listeners: {
    [K in CoachEventName]?: Set<Handler<CoachEventMap[K]>>;
  } = {};

  // Bound handlers for cleanup
  private boundFaceHandler: ((r: FaceAnalysisResult) => void) | null = null;
  private boundVoiceHandler: ((r: VoiceResult) => void) | null = null;
  private boundStateHandler: ((s: EngineState) => void) | null = null;
  private boundFaceErrorHandler: ((e: FaceMarkError) => void) | null = null;
  private boundVoiceErrorHandler: ((e: VoiceError) => void) | null = null;

  constructor(config: SessionConfig) {
    this.config = config;
    this.timeline = new Timeline(config.timelineBucketSeconds);
    this.questionManager = new QuestionManager(config.questions);
  }

  /** Current state */
  getState(): CoachState {
    return this.state;
  }

  /** Question manager (for UI access) */
  getQuestionManager(): QuestionManager {
    return this.questionManager;
  }

  /**
   * Start the coaching session.
   * Face-mark begins calibration, voice processor starts immediately.
   */
  async start(
    video: HTMLVideoElement,
    audioStream: MediaStream,
  ): Promise<void> {
    if (this.state !== 'idle') {
      throw new Error(`Cannot start in state: ${this.state}`);
    }

    this.setState('setup');

    // Create face-mark engine
    this.faceMark = new FaceMark(this.config.faceMarkOptions);

    // Create voice processor
    this.voiceProcessor = new VoiceProcessor(audioStream, this.config.voiceConfig);

    // Bind face-mark events
    this.boundFaceHandler = (result: FaceAnalysisResult) => {
      this.latestFace = result;
      this.onTick(result.ts);
    };
    this.boundStateHandler = (engineState: EngineState) => {
      if (engineState === 'calibrating') {
        this.setState('calibrating');
      } else if (engineState === 'running' && this.state === 'calibrating') {
        this.setState('practicing');
        // Auto-start first question if available
        if (this.questionManager.hasQuestions) {
          this.nextQuestion();
        }
      }
    };
    this.boundFaceErrorHandler = (err: FaceMarkError) => {
      this.emit('error', {
        source: 'face',
        code: err.code,
        message: err.message,
      });
    };

    this.faceMark.on('result', this.boundFaceHandler);
    this.faceMark.on('stateChange', this.boundStateHandler);
    this.faceMark.on('error', this.boundFaceErrorHandler);

    // Bind voice events
    this.boundVoiceHandler = (result: VoiceResult) => {
      this.latestVoice = result;
    };
    this.boundVoiceErrorHandler = (err: VoiceError) => {
      this.emit('error', {
        source: 'voice',
        code: err.code,
        message: err.message,
      });
    };

    this.voiceProcessor.on('result', this.boundVoiceHandler);
    this.voiceProcessor.on('error', this.boundVoiceErrorHandler);

    // Start both pipelines
    this.sessionStartTs = performance.now();
    this.voiceProcessor.start();
    await this.faceMark.start(video);
  }

  /** Move to the next question */
  nextQuestion(): InterviewQuestion | null {
    const ts = performance.now();
    const question = this.questionManager.next(ts);
    if (question) {
      this.emit('questionChange', {
        index: this.questionManager.index,
        question,
      });
    }
    return question;
  }

  /** Pause both pipelines */
  pause(): void {
    this.faceMark?.pause();
    this.voiceProcessor?.pause();
  }

  /** Resume both pipelines */
  resume(): void {
    this.faceMark?.resume();
    this.voiceProcessor?.resume();
  }

  /**
   * End the session and generate summary.
   */
  endSession(): SessionSummary {
    const endTs = performance.now();
    const totalDurationMs = this.sessionStartTs
      ? endTs - this.sessionStartTs
      : 0;

    // Close current question
    this.questionManager.endCurrent(endTs);

    // Finalize timeline
    const timelineEntries = this.timeline.finalizeAll();

    // Generate summary
    const summary = generateSessionSummary(
      timelineEntries,
      this.questionManager,
      totalDurationMs,
    );

    this.setState('reviewing');
    this.emit('sessionEnd', summary);

    // Stop pipelines
    this.faceMark?.pause();
    this.voiceProcessor?.pause();

    return summary;
  }

  /** Destroy all resources */
  destroy(): void {
    // Unsubscribe face-mark
    if (this.faceMark) {
      if (this.boundFaceHandler) this.faceMark.off('result', this.boundFaceHandler);
      if (this.boundStateHandler) this.faceMark.off('stateChange', this.boundStateHandler);
      if (this.boundFaceErrorHandler) this.faceMark.off('error', this.boundFaceErrorHandler);
      this.faceMark.destroy();
      this.faceMark = null;
    }

    // Unsubscribe voice
    if (this.voiceProcessor) {
      if (this.boundVoiceHandler) this.voiceProcessor.off('result', this.boundVoiceHandler);
      if (this.boundVoiceErrorHandler) this.voiceProcessor.off('error', this.boundVoiceErrorHandler);
      this.voiceProcessor.destroy();
      this.voiceProcessor = null;
    }

    this.timeline.reset();
    this.questionManager.reset();
    this.latestFace = null;
    this.latestVoice = null;
    this.sessionStartTs = null;

    this.setState('idle');

    // Clear all listeners
    for (const key of Object.keys(this.listeners) as CoachEventName[]) {
      this.listeners[key]?.clear();
    }
    this.listeners = {};
  }

  // ─── Events ──────────────────────────────────────────

  on<K extends CoachEventName>(event: K, callback: Handler<CoachEventMap[K]>): void {
    if (!this.listeners[event]) {
      (this.listeners as Record<string, Set<unknown>>)[event] = new Set();
    }
    this.listeners[event]!.add(callback);
  }

  off<K extends CoachEventName>(event: K, callback: Handler<CoachEventMap[K]>): void {
    this.listeners[event]?.delete(callback);
  }

  // ─── Internal ──────────────────────────────────────────

  private onTick(ts: number): void {
    const face = this.latestFace;
    const voice = this.latestVoice;
    const questionId = this.questionManager.getCurrentQuestionId();

    // Emit tick
    this.emit('tick', { face, voice, ts });

    // Feed timeline
    const completed = this.timeline.addTick(face, voice, ts, questionId);
    if (completed) {
      this.emit('timelineBucket', completed);
    }
  }

  private setState(newState: CoachState): void {
    if (this.state === newState) return;
    this.state = newState;
    this.emit('stateChange', newState);
  }

  private emit<K extends CoachEventName>(event: K, data: CoachEventMap[K]): void {
    const handlers = this.listeners[event];
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(data);
      } catch {
        // Swallow
      }
    }
  }
}
