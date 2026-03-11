# ANALYZER-ATTENTION 에이전트 가이드

## 역할

`@face-mark/analyzer-attention`은 FrameFeatures를 입력받아
시선 이탈, 머리 방향, 정면 유지율 등 집중도 관련 신호를 추출하는 분석기이다.

## 담당 범위

- `packages/analyzer-attention/src/` 내 모든 파일
- 시선/머리 방향 기반 집중도 지표 계산

## 핵심 알고리즘

### 1. Head Pose 추출

MediaPipe FaceLandmarker의 `facialTransformationMatrixes`에서 4x4 변환 행렬을 받아
회전 성분(yaw, pitch, roll)을 추출한다.

```typescript
// 4x4 행렬에서 Euler angles 추출
function extractHeadPose(matrix: Float32Array): HeadPose {
  // rotation matrix → euler angles (ZYX convention)
  const r00 = matrix[0], r01 = matrix[1], r02 = matrix[2];
  const r10 = matrix[4], r11 = matrix[5], r12 = matrix[6];
  const r20 = matrix[8], r21 = matrix[9], r22 = matrix[10];

  const pitch = Math.asin(-r20) * (180 / Math.PI);         // 상하 (고개 숙임/들기)
  const yaw = Math.atan2(r21, r22) * (180 / Math.PI);      // 좌우 (고개 돌림)
  const roll = Math.atan2(r10, r00) * (180 / Math.PI);     // 기울임

  return { yaw, pitch, roll };
}

// 대체 방법: 변환 행렬 없을 때 랜드마크 기반 추정
// glob-jam의 estimateHeadPose() 사용
// nose tip(1), forehead(10), chin(152), left(234), right(454) 기반
```

### 2. 정면 판정 (Frontal Score)

```typescript
function calculateFrontalScore(pose: HeadPose): number {
  // yaw, pitch가 0에 가까울수록 정면
  const yawPenalty = Math.min(1, Math.abs(pose.yaw) / 45);    // 45도 이상 = 0점
  const pitchPenalty = Math.min(1, Math.abs(pose.pitch) / 30); // 30도 이상 = 0점

  return Math.max(0, 1 - (yawPenalty * 0.6 + pitchPenalty * 0.4));
}

// frontalMaintained: 최근 윈도우에서 frontalScore > 0.7인 프레임 비율 > 80%
```

### 3. 시선 방향 (Gaze Direction)

블렌드셰이프 기반 시선 추정:

```typescript
// 블렌드셰이프에서 시선 방향 추출
function estimateGazeDirection(blendshapes: Record<string, number>): GazeDirection {
  const lookLeft = (blendshapes.eyeLookOutLeft + blendshapes.eyeLookInRight) / 2;
  const lookRight = (blendshapes.eyeLookOutRight + blendshapes.eyeLookInLeft) / 2;
  const lookUp = (blendshapes.eyeLookUpLeft + blendshapes.eyeLookUpRight) / 2;
  const lookDown = (blendshapes.eyeLookDownLeft + blendshapes.eyeLookDownRight) / 2;

  return {
    horizontal: lookRight - lookLeft,  // -1 (왼쪽) ~ +1 (오른쪽)
    vertical: lookUp - lookDown,        // -1 (아래) ~ +1 (위)
  };
}
```

### 4. 화면 이탈 판정 (Off-Screen)

```typescript
// 머리 방향 + 시선 방향 결합하여 화면 밖 응시 판정
function isOffScreen(pose: HeadPose, gaze: GazeDirection): boolean {
  // 머리가 크게 돌아갔거나
  if (Math.abs(pose.yaw) > 30 || Math.abs(pose.pitch) > 25) return true;

  // 시선이 크게 벗어났거나
  if (Math.abs(gaze.horizontal) > 0.6 || Math.abs(gaze.vertical) > 0.6) return true;

  return false;
}

// gazeOffscreenRatio: 60초 윈도우 내 offScreen 프레임 비율
```

### 5. 집중도 점수 (Attention Score)

```typescript
function calculateAttentionScore(
  frontalRatio: number,       // 정면 유지 비율
  gazeOnscreenRatio: number,  // 화면 응시 비율
  headStability: number,      // 머리 움직임 안정성
): number {
  // 가중치
  const score =
    frontalRatio * 40 +        // 정면 유지 40%
    gazeOnscreenRatio * 40 +   // 화면 응시 40%
    headStability * 20;        // 안정성 20%

  return Math.min(100, Math.max(0, score));
}
```

## Analyzer 구현

```typescript
class AttentionAnalyzer implements Analyzer<AttentionResult> {
  readonly name = 'attention';
  readonly version = '1.0.0';

  private baseline: CalibrationData | null = null;

  onCalibrated(baseline: CalibrationData): void {
    this.baseline = baseline;
  }

  analyze(features: FrameFeatures, history: RingBuffer<FrameFeatures>): AttentionResult | null {
    if (!features.landmarks.length) return null;

    // Head pose
    const pose = features.transformMatrix
      ? extractHeadPose(features.transformMatrix)
      : estimateHeadPoseFromLandmarks(features.landmarks[0]);

    // Gaze
    const gaze = features.blendshapes
      ? estimateGazeDirection(features.blendshapes[0])
      : null;

    // Off-screen 판정
    const offScreen = gaze
      ? isOffScreen(pose, gaze)
      : Math.abs(pose.yaw) > 30;  // 블렌드셰이프 없으면 머리 방향만으로 판정

    // 윈도우 통계
    const windowFrames = history.getInWindow(60);
    const gazeOffscreenRatio = calculateOffscreenRatio(windowFrames);
    const frontalRatio = calculateFrontalRatio(windowFrames);
    const headStability = calculateHeadStability(windowFrames);

    const score = calculateAttentionScore(frontalRatio, 1 - gazeOffscreenRatio, headStability);

    return {
      score,
      gazeOffscreenRatio,
      headYaw: pose.yaw,
      headPitch: pose.pitch,
      headRoll: pose.roll,
      frontalMaintained: frontalRatio > 0.8,
    };
  }

  reset(): void { }
  dispose(): void { }
}
```

## 파일 구조

```
packages/analyzer-attention/
├── src/
│   ├── index.ts                # Public exports
│   ├── AttentionAnalyzer.ts    # Analyzer 구현
│   ├── headPose.ts             # 머리 자세 추출
│   ├── gaze.ts                 # 시선 방향 추정
│   ├── frontal.ts              # 정면 판정
│   ├── offscreen.ts            # 화면 이탈 판정
│   ├── stability.ts            # 머리 안정성
│   ├── score.ts                # 집중도 점수
│   └── types.ts                # 집중도 분석 타입
├── __tests__/
│   ├── headPose.test.ts
│   ├── gaze.test.ts
│   ├── frontal.test.ts
│   └── score.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 구현 규칙

1. **변환 행렬 우선, 랜드마크 폴백.** transformMatrix가 있으면 정확한 Euler angle 사용, 없으면 랜드마크 기반 추정.
2. **시선은 블렌드셰이프 기반.** 홍채 랜드마크 직접 사용보다 블렌드셰이프가 더 안정적.
3. **단위는 degree.** yaw/pitch/roll 모두 degree 단위로 통일.
4. **임계값은 보수적으로.** 오탐(false positive)보다 미탐(false negative)이 낫다.

## 제네시스랩 면접관 레퍼런스

제네시스랩의 면접 AI는 eye gaze와 head pose를 핵심 시그널로 사용.
면접 시나리오에서의 집중도 지표:
- 면접관(카메라) 응시 비율
- 시선 회피 빈도와 패턴
- 고개 돌림 빈도
- 이 분석기는 이런 원시 신호만 내보내고, "면접 점수"는 만들지 않는다.
