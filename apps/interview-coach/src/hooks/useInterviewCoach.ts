import { useRef, useState, useCallback, useEffect } from 'react';
import { InterviewCoach } from '@face-mark/interview-coach';
import type {
  SessionConfig,
  CoachState,
  CoachTick,
  SessionSummary,
  InterviewQuestion,
  TimelineEntry,
} from '@face-mark/interview-coach';

export interface UseInterviewCoachReturn {
  state: CoachState;
  latestTick: CoachTick | null;
  summary: SessionSummary | null;
  currentQuestion: InterviewQuestion | null;
  currentQuestionIndex: number;
  timelineEntries: TimelineEntry[];
  start: (video: HTMLVideoElement, audioStream: MediaStream) => Promise<void>;
  nextQuestion: () => void;
  pause: () => void;
  resume: () => void;
  endSession: () => SessionSummary | null;
  destroy: () => void;
}

export function useInterviewCoach(config: SessionConfig): UseInterviewCoachReturn {
  const coachRef = useRef<InterviewCoach | null>(null);
  const rafRef = useRef<number>(0);
  const pendingTickRef = useRef<CoachTick | null>(null);

  const [state, setState] = useState<CoachState>('idle');
  const [latestTick, setLatestTick] = useState<CoachTick | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
  const [timelineEntries, setTimelineEntries] = useState<TimelineEntry[]>([]);

  useEffect(() => {
    const coach = new InterviewCoach(config);
    coachRef.current = coach;

    // Throttle tick updates via rAF
    const handleTick = (tick: CoachTick): void => {
      pendingTickRef.current = tick;
      if (rafRef.current === 0) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = 0;
          if (pendingTickRef.current) {
            setLatestTick(pendingTickRef.current);
          }
        });
      }
    };

    const handleState = (s: CoachState): void => setState(s);
    const handleSessionEnd = (s: SessionSummary): void => setSummary(s);
    const handleQuestionChange = (data: { index: number; question: InterviewQuestion }): void => {
      setCurrentQuestion(data.question);
      setCurrentQuestionIndex(data.index);
    };
    const handleBucket = (entry: TimelineEntry): void => {
      setTimelineEntries((prev) => [...prev, entry]);
    };

    coach.on('tick', handleTick);
    coach.on('stateChange', handleState);
    coach.on('sessionEnd', handleSessionEnd);
    coach.on('questionChange', handleQuestionChange);
    coach.on('timelineBucket', handleBucket);

    return () => {
      if (rafRef.current !== 0) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      coach.off('tick', handleTick);
      coach.off('stateChange', handleState);
      coach.off('sessionEnd', handleSessionEnd);
      coach.off('questionChange', handleQuestionChange);
      coach.off('timelineBucket', handleBucket);
      coach.destroy();
      coachRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = useCallback(
    async (video: HTMLVideoElement, audioStream: MediaStream) => {
      await coachRef.current?.start(video, audioStream);
    },
    [],
  );

  const nextQuestion = useCallback(() => {
    const q = coachRef.current?.nextQuestion() ?? null;
    if (q) {
      setCurrentQuestion(q);
    }
  }, []);

  const pause = useCallback(() => coachRef.current?.pause(), []);
  const resume = useCallback(() => coachRef.current?.resume(), []);

  const endSession = useCallback(() => {
    const s = coachRef.current?.endSession() ?? null;
    if (s) setSummary(s);
    return s;
  }, []);

  const destroy = useCallback(() => coachRef.current?.destroy(), []);

  return {
    state,
    latestTick,
    summary,
    currentQuestion,
    currentQuestionIndex,
    timelineEntries,
    start,
    nextQuestion,
    pause,
    resume,
    endSession,
    destroy,
  };
}
