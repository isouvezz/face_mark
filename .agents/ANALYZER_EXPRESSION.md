# ANALYZER-EXPRESSION 에이전트 가이드

## 역할

`@face-mark/analyzer-expression`은 FrameFeatures의 블렌드셰이프 데이터를 정규화하여
표정 신호(smile, brow tension, mouth open 등)와 표정 변화량을 추출하는 분석기이다.

**중요: 이 분석기는 "감정 이름"을 출력하지 않는다.**
"happy", "sad" 같은 감정 라벨은 plugin-human의 영역이며, 기본 off이다.
여기서는 관측 가능한 표정 특징값만 내보낸다.

## 담당 범위

- `packages/analyzer-expression/src/` 내 모든 파일
- 블렌드셰이프 → 표정 특징 정규화
- 표정 변화량(variance) 계산

## 핵심 알고리즘

### 1. 블렌드셰이프 → 표정 특징 매핑

MediaPipe의 52개 블렌드셰이프를 의미 있는 표정 특징으로 그룹핑한다.

```typescript
interface ExpressionFeatures {
  smile: number;        // 0-1, 미소 정도
  browTension: number;  // 0-1, 눈썹 긴장도 (찡그림)
  mouthOpen: number;    // 0-1, 입 벌림 정도
  jawClench: number;    // 0-1, 턱 긴장도
  eyeWide: number;      // 0-1, 눈 크게 뜬 정도
  lipPurse: number;     // 0-1, 입술 오므림
}

function extractExpressionFeatures(blendshapes: Record<string, number>): ExpressionFeatures {
  return {
    smile: (
      (blendshapes.mouthSmileLeft ?? 0) +
      (blendshapes.mouthSmileRight ?? 0)
    ) / 2,

    browTension: (
      (blendshapes.browDownLeft ?? 0) +
      (blendshapes.browDownRight ?? 0)
    ) / 2,

    mouthOpen: blendshapes.jawOpen ?? 0,

    jawClench: Math.max(0,
      1 - (blendshapes.jawOpen ?? 0) -
      ((blendshapes.mouthClose ?? 0) > 0.3 ? 0 : 0.5)
    ),

    eyeWide: (
      (blendshapes.eyeWideLeft ?? 0) +
      (blendshapes.eyeWideRight ?? 0)
    ) / 2,

    lipPurse: blendshapes.mouthPucker ?? 0,
  };
}
```

### 2. 표정 변화량 (Expression Variance)

일정 시간 윈도우 내에서 표정이 얼마나 변했는지 측정.
면접 시나리오에서 "무표정 유지" vs "활발한 표정 변화"를 구분하는 데 사용.

```typescript
function calculateExpressionVariance(
  history: ExpressionFeatures[],
  windowSeconds: number
): number {
  if (history.length < 2) return 0;

  // 각 특징별 표준편차 계산
  const features = ['smile', 'browTension', 'mouthOpen', 'jawClench', 'eyeWide'] as const;
  const variances = features.map(f => {
    const values = history.map(h => h[f]);
    return standardDeviation(values);
  });

  // 전체 variance = 각 특징 variance의 평균
  return variances.reduce((a, b) => a + b, 0) / variances.length;
}
```

### 3. 표정 전이 감지 (Expression Transition)

표정이 급격히 변하는 순간을 감지. 프레임 간 특징값 변화량이 임계값 초과 시.

```typescript
function detectTransition(
  current: ExpressionFeatures,
  previous: ExpressionFeatures,
  threshold: number = 0.3
): boolean {
  const delta = Math.sqrt(
    Math.pow(current.smile - previous.smile, 2) +
    Math.pow(current.browTension - previous.browTension, 2) +
    Math.pow(current.mouthOpen - previous.mouthOpen, 2)
  );
  return delta > threshold;
}
```

## Analyzer 구현

```typescript
class ExpressionAnalyzer implements Analyzer<ExpressionResult> {
  readonly name = 'expression';
  readonly version = '1.0.0';

  private previousFeatures: ExpressionFeatures | null = null;
  private expressionHistory: Array<{ ts: number; features: ExpressionFeatures }> = [];

  analyze(features: FrameFeatures, history: RingBuffer<FrameFeatures>): ExpressionResult | null {
    if (!features.blendshapes?.length) return null;

    const bs = features.blendshapes[0];
    const expr = extractExpressionFeatures(bs);

    // 히스토리 업데이트 (60초 윈도우 유지)
    this.expressionHistory.push({ ts: features.ts, features: expr });
    this.pruneHistory(features.ts, 60_000);

    // 변화량 계산
    const variance = calculateExpressionVariance(
      this.expressionHistory.map(h => h.features),
      60
    );

    const result: ExpressionResult = {
      smile: expr.smile,
      browTension: expr.browTension,
      mouthOpen: expr.mouthOpen,
      jawClench: expr.jawClench,
      variance,
      // 원시 블렌드셰이프도 옵션으로 포함 (소비자가 직접 해석 가능)
      blendshapes: Object.fromEntries(
        Object.entries(bs).filter(([_, v]) => v > 0.01)  // 노이즈 필터링
      ),
    };

    this.previousFeatures = expr;
    return result;
  }

  reset(): void {
    this.previousFeatures = null;
    this.expressionHistory = [];
  }

  dispose(): void {
    this.reset();
  }
}
```

## 파일 구조

```
packages/analyzer-expression/
├── src/
│   ├── index.ts                  # Public exports
│   ├── ExpressionAnalyzer.ts     # Analyzer 구현
│   ├── features.ts               # 블렌드셰이프 → 표정 특징 매핑
│   ├── variance.ts               # 표정 변화량 계산
│   ├── transition.ts             # 표정 전이 감지
│   ├── math.ts                   # 통계 유틸 (표준편차 등)
│   └── types.ts                  # 표정 분석 타입
├── __tests__/
│   ├── features.test.ts
│   ├── variance.test.ts
│   └── transition.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 구현 규칙

1. **감정 라벨 금지.** "happy", "sad", "angry" 같은 감정 이름을 출력하지 않는다.
2. **블렌드셰이프가 없으면 null 반환.** 이 분석기는 블렌드셰이프 필수.
3. **노이즈 필터링.** 블렌드셰이프 값이 0.01 미만이면 무시 (센서 노이즈).
4. **캘리브레이션 불필요.** 표정 특징은 절대값 기반으로 비교해도 의미 있음.

## EU AI Act 관련

EU AI Act Article 5(1)(f)는 workplace/education에서 감정 추론(emotion inference)을 금지한다.
이 분석기는 "감정"이 아닌 "표정 근육의 물리적 상태"를 측정한다.
- smile = 입꼬리 올라감 정도 (물리적 관측)
- browTension = 눈썹 내려감 정도 (물리적 관측)
- variance = 표정 변화량 (통계적 측정)

"이 사람은 행복하다/슬프다"는 이 패키지의 범위 밖이다.
