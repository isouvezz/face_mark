import type { FaceAnalysisResult } from '@face-mark/core';
import type { VoiceResult } from '@face-mark/analyzer-voice';
import type { TimelineEntry } from './types.js';
import { DEFAULT_BUCKET_SECONDS } from './constants.js';

interface BucketAccumulator {
  ts: number;
  count: number;
  attentionSum: number;
  expressionVarianceSum: number;
  smileSum: number;
  browTensionSum: number;
  volumeSum: number;
  speakingCount: number;
  voiceCount: number;
  pitchSum: number;
  pitchVarianceSum: number;
  longPauseMax: number;
  headYawSum: number;
  headPitchSum: number;
  questionId?: string;
}

function createBucket(ts: number, questionId?: string): BucketAccumulator {
  return {
    ts,
    count: 0,
    attentionSum: 0,
    expressionVarianceSum: 0,
    smileSum: 0,
    browTensionSum: 0,
    volumeSum: 0,
    speakingCount: 0,
    voiceCount: 0,
    pitchSum: 0,
    pitchVarianceSum: 0,
    longPauseMax: 0,
    headYawSum: 0,
    headPitchSum: 0,
    questionId,
  };
}

/**
 * Accumulates face + voice results into time-bucketed timeline entries.
 */
export class Timeline {
  private readonly bucketMs: number;
  private entries: TimelineEntry[] = [];
  private current: BucketAccumulator | null = null;
  private sessionStartTs: number | null = null;

  constructor(bucketSeconds: number = DEFAULT_BUCKET_SECONDS) {
    this.bucketMs = bucketSeconds * 1000;
  }

  /**
   * Add a tick of data. Returns a completed TimelineEntry if the bucket is full, or null.
   */
  addTick(
    face: FaceAnalysisResult | null,
    voice: VoiceResult | null,
    ts: number,
    questionId?: string,
  ): TimelineEntry | null {
    if (this.sessionStartTs === null) {
      this.sessionStartTs = ts;
    }

    // Check if we need to finalize current bucket and start a new one
    let completed: TimelineEntry | null = null;
    if (this.current && ts - this.current.ts >= this.bucketMs) {
      completed = this.finalizeBucket(this.current);
      this.entries.push(completed);
      this.current = null;
    }

    if (!this.current) {
      this.current = createBucket(ts, questionId);
    }

    // Accumulate face data
    if (face) {
      this.current.count++;
      if (face.attention) {
        this.current.attentionSum += face.attention.score;
        this.current.headYawSum += Math.abs(face.attention.headYaw);
        this.current.headPitchSum += Math.abs(face.attention.headPitch);
      }
      if (face.expression) {
        this.current.expressionVarianceSum += face.expression.variance;
        this.current.smileSum += face.expression.smile;
        this.current.browTensionSum += face.expression.browTension;
      }
    }

    // Accumulate voice data
    if (voice) {
      this.current.voiceCount++;
      this.current.volumeSum += voice.volume;
      if (voice.isSpeaking) this.current.speakingCount++;
      if (voice.pitchHz > 0) this.current.pitchSum += voice.pitchHz;
      this.current.pitchVarianceSum += voice.pitchVariance;
      this.current.longPauseMax = Math.max(
        this.current.longPauseMax,
        voice.longPauseCount,
      );
    }

    return completed;
  }

  /** Get all finalized timeline entries */
  getEntries(): TimelineEntry[] {
    return [...this.entries];
  }

  /** Finalize everything including the current partial bucket */
  finalizeAll(): TimelineEntry[] {
    if (this.current && this.current.count + this.current.voiceCount > 0) {
      const last = this.finalizeBucket(this.current);
      this.entries.push(last);
      this.current = null;
    }
    return [...this.entries];
  }

  /** Total session duration */
  getDurationMs(): number {
    if (this.entries.length === 0) return 0;
    return this.entries[this.entries.length - 1].tsEnd - this.entries[0].ts;
  }

  reset(): void {
    this.entries = [];
    this.current = null;
    this.sessionStartTs = null;
  }

  private finalizeBucket(bucket: BucketAccumulator): TimelineEntry {
    const faceN = Math.max(bucket.count, 1);
    const voiceN = Math.max(bucket.voiceCount, 1);
    const pitchVoiced = bucket.pitchSum > 0 ? voiceN : 1;

    return {
      ts: bucket.ts,
      tsEnd: bucket.ts + this.bucketMs,
      attentionScore: bucket.attentionSum / faceN,
      expressionVariance: bucket.expressionVarianceSum / faceN,
      smile: bucket.smileSum / faceN,
      browTension: bucket.browTensionSum / faceN,
      volume: bucket.volumeSum / voiceN,
      speakingRatio: bucket.voiceCount > 0
        ? bucket.speakingCount / bucket.voiceCount
        : 0,
      pitchHz: bucket.pitchSum / pitchVoiced,
      pitchVariance: bucket.pitchVarianceSum / voiceN,
      longPauseCount: bucket.longPauseMax,
      headYaw: bucket.headYawSum / faceN,
      headPitch: bucket.headPitchSum / faceN,
      questionId: bucket.questionId,
    };
  }
}
