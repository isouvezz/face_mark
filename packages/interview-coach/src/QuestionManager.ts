import type { InterviewQuestion } from './types.js';

interface QuestionRecord {
  question: InterviewQuestion;
  startTs: number;
  endTs: number | null;
}

/**
 * Manages the question queue and tracks per-question timestamps.
 */
export class QuestionManager {
  private readonly questions: InterviewQuestion[];
  private currentIndex = -1;
  private records: QuestionRecord[] = [];

  constructor(questions: InterviewQuestion[] = []) {
    this.questions = [...questions];
  }

  /** Total number of questions */
  get total(): number {
    return this.questions.length;
  }

  /** Whether there are questions to manage */
  get hasQuestions(): boolean {
    return this.questions.length > 0;
  }

  /** Current question index (0-based), -1 if not started */
  get index(): number {
    return this.currentIndex;
  }

  /** Current question or null */
  getCurrentQuestion(): InterviewQuestion | null {
    if (this.currentIndex < 0 || this.currentIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentIndex];
  }

  /** Current question ID or undefined */
  getCurrentQuestionId(): string | undefined {
    return this.getCurrentQuestion()?.id;
  }

  /** Whether there is a next question */
  hasNext(): boolean {
    return this.currentIndex < this.questions.length - 1;
  }

  /**
   * Move to the next question. Returns the question or null if none left.
   */
  next(ts: number): InterviewQuestion | null {
    // Close previous question
    if (this.currentIndex >= 0 && this.records[this.currentIndex]) {
      this.records[this.currentIndex].endTs = ts;
    }

    this.currentIndex++;
    if (this.currentIndex >= this.questions.length) {
      return null;
    }

    const question = this.questions[this.currentIndex];
    this.records.push({ question, startTs: ts, endTs: null });
    return question;
  }

  /**
   * End the current question (e.g., when session ends).
   */
  endCurrent(ts: number): void {
    if (this.currentIndex >= 0 && this.records[this.currentIndex]) {
      this.records[this.currentIndex].endTs = ts;
    }
  }

  /**
   * Get all question records with their time ranges.
   */
  getRecords(): Array<{
    question: InterviewQuestion;
    startTs: number;
    endTs: number;
    durationMs: number;
  }> {
    return this.records
      .filter((r): r is QuestionRecord & { endTs: number } => r.endTs !== null)
      .map((r) => ({
        question: r.question,
        startTs: r.startTs,
        endTs: r.endTs,
        durationMs: r.endTs - r.startTs,
      }));
  }

  reset(): void {
    this.currentIndex = -1;
    this.records = [];
  }
}
