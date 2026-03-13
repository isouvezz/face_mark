# ANALYZER-DROWSINESS 에이전트 가이드

## 역할

`@face-mark/analyzer-drowsiness`는 FrameFeatures를 입력받아
졸음 관련 지표(EAR, MAR, PERCLOS, 깜빡임, 하품, 고개 떨굼)를 계산하는 분석기이다.

## 담당 범위

- `packages/analyzer-drowsiness/src/` 내 모든 파일
- Analyzer 인터페이스 구현
- 졸음 점수 산출 알고리즘

## 핵심 알고리즘 (glob-jam 검증 완료)

### 1. EAR (Eye Aspect Ratio)

눈의 개폐 정도를 수치화. Soukupová & Čech (2016) 논문 기반.

```
EAR = (|p2 - p6| + |p3 - p5|) / (2 * |p1 - p4|)
```

- 눈이 열려있으면 EAR ≈ 0.25~0.35 (개인차 있음)
- 눈이 감기면 EAR → 0에 수렴
- 임계값: 캘리브레이션 baseline의 70% 이하 = 눈 감김

```typescript
// 랜드마크 인덱스
const LEFT_EYE = [33, 160, 158, 133, 153, 144];  // p1~p6
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

function calculateEAR(eyeLandmarks: Point3D[]): number {
  const vertical1 = distance(eyeLandmarks[1], eyeLandmarks[5]);
  const vertical2 = distance(eyeLandmarks[2], eyeLandmarks[4]);
  const horizontal = distance(eyeLandmarks[0], eyeLandmarks[3]);
  return (vertical1 + vertical2) / (2 * horizontal);
}
```

### 2. PERCLOS (Percentage of Eye Closure)

60초 윈도우 내에서 눈이 감긴 프레임의 비율.
졸음 판별의 핵심 지표. NHTSA 연구에서 검증됨.

```typescript
function calculatePERCLOS(history: RingBuffer<FrameFeatures>, earThreshold: number): number {
  const frames = history.getInWindow(60); // 최근 60초
  if (frames.length === 0) return 0;

  const closedFrames = frames.filter(f => {
    const ear = (calculateEAR(leftEye(f)) + calculateEAR(rightEye(f))) / 2;
    return ear < earThreshold;
  });

  return closedFrames.length / frames.length;  // 0~1
}
```

### 3. 깜빡임 분석 (Blink Detection)

```typescript
interface BlinkState {
  isBlinking: boolean;
  blinkStartTs: number | null;
  blinks: Array<{ startTs: number; endTs: number; durationMs: number }>;
}

// 깜빡임 판정:
// - EAR이 threshold 이하로 떨어지면 blink 시작
// - EAR이 threshold 이상으로 올라오면 blink 종료
// - blink duration이 50ms~500ms 범위면 정상 깜빡임
// - 500ms 이상이면 extended closure (졸음 징후)

// 출력:
// - blinkRate: 분당 깜빡임 횟수 (정상 15~20회/분)
// - blinkDurationMs: 평균 깜빡임 지속시간 (정상 100~400ms)
// - eyeClosureDurationMs: 현재 눈 감은 시간 (연속)
```

### 4. MAR (Mouth Aspect Ratio) - 하품 감지

```typescript
const MOUTH = { upper: 13, lower: 14, left: 61, right: 291 };

function calculateMAR(landmarks: Point3D[]): number {
  const vertical = distance(landmarks[MOUTH.upper], landmarks[MOUTH.lower]);
  const horizontal = distance(landmarks[MOUTH.left], landmarks[MOUTH.right]);
  return vertical / horizontal;
}

// MAR > 0.6 = 하품 (glob-jam 기준)
// 하품 빈도: 60초 윈도우 내 하품 횟수
```

### 5. 고개 떨굼 (Head Nodding)

```typescript
// head pitch 변화 감지
// pitch가 급격히 변한 후 빠르게 복원되는 패턴 = 졸아서 고개 떨굼
// glob-jam: headNodFrequency로 60초 윈도우 내 빈도 계산
```

### 6. 졸음 점수 (Drowsiness Score)

glob-jam 검증 가중치 (0~100):

| 지표 | 가중치 | 설명 |
|------|--------|------|
| PERCLOS | 35% | 눈 감김 비율 (NHTSA 최우선 지표) |
| Blink Duration | 20% | 깜빡임 지속시간 변화 |
| Head Nod Frequency | 20% | 고개 떨굼 빈도 (명확한 졸음 신호, 15%→20% 상향) |
| Yawn Frequency | 15% | 하품 빈도 |
| Blink Frequency Delta | 10% | 깜빡임 빈도 변화 (한계적 변화 16.3→15.8/min, 15%→10% 하향) |

```typescript
function calculateDrowsinessScore(metrics: DrowsinessMetrics, baseline: CalibrationData): number {
  const perclosScore = normalize(metrics.perclos, 0, 0.3) * 35;
  const blinkDurScore = normalize(
    metrics.blinkDurationMs - baseline.blinkDurationBaseline,
    0, 200
  ) * 20;
  const blinkFreqScore = normalize(
    Math.abs(metrics.blinkRate - baseline.blinkFrequencyBaseline),
    0, 10
  ) * 10;
  const yawnScore = normalize(metrics.yawnFrequency, 0, 3) * 15;
  const nodScore = normalize(metrics.headNodFrequency, 0, 5) * 20;

  return Math.min(100, perclosScore + blinkDurScore + blinkFreqScore + yawnScore + nodScore);
}
```

## Analyzer 구현

```typescript
class DrowsinessAnalyzer implements Analyzer<DrowsinessResult> {
  readonly name = 'drowsiness';
  readonly version = '1.0.0';

  private blinkState: BlinkState;
  private earThreshold: number;
  private baseline: CalibrationData | null = null;

  onCalibrated(baseline: CalibrationData): void {
    this.baseline = baseline;
    this.earThreshold = baseline.earBaseline * 0.7;  // baseline의 70%
  }

  analyze(features: FrameFeatures, history: RingBuffer<FrameFeatures>): DrowsinessResult | null {
    if (!features.landmarks.length) return null;
    if (!this.baseline) return null;  // 캘리브레이션 전에는 분석하지 않음

    const earLeft = calculateEAR(getLeftEye(features));
    const earRight = calculateEAR(getRightEye(features));
    const earAvg = (earLeft + earRight) / 2;

    // 깜빡임 상태 업데이트
    this.updateBlinkState(earAvg, features.ts);

    // MAR 계산
    const mar = calculateMAR(features.landmarks[0]);
    const yawning = mar > 0.6;

    // 슬라이딩 윈도우 통계
    const perclos = calculatePERCLOS(history, this.earThreshold);
    const blinkStats = this.getBlinkStats(60_000); // 최근 60초
    const headNodFreq = calculateHeadNodFrequency(history, 60_000);

    // 종합 점수
    const score = calculateDrowsinessScore({
      perclos,
      blinkRate: blinkStats.rate,
      blinkDurationMs: blinkStats.avgDuration,
      yawnFrequency: this.getYawnFrequency(60_000),
      headNodFrequency: headNodFreq,
    }, this.baseline);

    return {
      score,
      perclos,
      blinkRate: blinkStats.rate,
      blinkDurationMs: blinkStats.avgDuration,
      eyeClosureDurationMs: this.getCurrentClosureDuration(features.ts),
      yawning,
      headNodding: headNodFreq > 0,
    };
  }

  reset(): void { /* 상태 초기화 */ }
  dispose(): void { /* 리소스 정리 */ }
}
```

## 파일 구조

```
packages/analyzer-drowsiness/
├── src/
│   ├── index.ts                  # Public exports
│   ├── DrowsinessAnalyzer.ts     # Analyzer 구현
│   ├── ear.ts                    # EAR 계산
│   ├── mar.ts                    # MAR 계산
│   ├── perclos.ts                # PERCLOS 계산
│   ├── blink.ts                  # 깜빡임 감지/분석
│   ├── yawn.ts                   # 하품 감지
│   ├── headNod.ts                # 고개 떨굼 감지
│   ├── score.ts                  # 종합 점수 계산
│   └── types.ts                  # 졸음 분석 타입
├── __tests__/
│   ├── ear.test.ts
│   ├── mar.test.ts
│   ├── perclos.test.ts
│   ├── blink.test.ts
│   └── score.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 구현 규칙

1. **모든 계산 함수는 순수 함수.** 외부 상태 참조 금지 (Analyzer 클래스 내부 상태는 예외).
2. **캘리브레이션 전에는 분석하지 않는다.** baseline 없이 절대값으로 판단하면 개인차에 의한 오류 발생.
3. **단위를 명시한다.** ms, degrees, ratio(0-1), score(0-100).
4. **매직넘버 금지.** 모든 임계값은 상수로 정의하고 주석으로 출처 표기.

## 학술 레퍼런스

- EAR: Soukupová & Čech, "Real-Time Eye Blink Detection using Facial Landmarks" (2016)
- PERCLOS: Wierwille et al., NHTSA research on drowsiness measures
- 졸음 점수 가중치: glob-jam 실측 테스트 기반 조정값
- MediaPipe EAR 기반 졸음 감지: arXiv:2511.13618 (2025)
