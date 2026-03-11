# face-mark 사용 가이드

> 마지막 업데이트: 2026-03-10 | SDK 버전: 0.1.0

## 목차

1. [설치](#설치)
2. [빠른 시작 (Vanilla JS/TS)](#빠른-시작-vanilla-jsts)
3. [React 사용법](#react-사용법)
4. [모델 파일 준비](#모델-파일-준비)
5. [설정 옵션](#설정-옵션)
6. [분석기 (Analyzers)](#분석기-analyzers)
7. [이벤트](#이벤트)
8. [결과 타입](#결과-타입)
9. [캘리브레이션](#캘리브레이션)
10. [에러 처리](#에러-처리)
11. [성능 최적화](#성능-최적화)
12. [EU AI Act 준수 가이드](#eu-ai-act-준수-가이드)

---

## 설치

```bash
# 코어 + MediaPipe 프로바이더 (필수)
npm install @face-mark/core @face-mark/provider-mediapipe

# 필요한 분석기 선택 설치
npm install @face-mark/analyzer-drowsiness
npm install @face-mark/analyzer-attention
npm install @face-mark/analyzer-expression

# React 바인딩 (React 프로젝트인 경우)
npm install @face-mark/react
```

> pnpm, yarn도 동일하게 사용 가능합니다.

---

## 빠른 시작 (Vanilla JS/TS)

```typescript
import { FaceMark } from '@face-mark/core';
import { createMediaPipeWorker } from '@face-mark/provider-mediapipe';
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';
import { ExpressionAnalyzer } from '@face-mark/analyzer-expression';

// 1. 엔진 생성
const fm = new FaceMark({
  provider: {
    modelPath: '/models/face_landmarker.task',
    wasmPath: '/wasm/',
    delegate: 'GPU',
  },
  workerFactory: createMediaPipeWorker,
  analyzers: [
    new DrowsinessAnalyzer(),
    new AttentionAnalyzer(),
    new ExpressionAnalyzer(),
  ],
  fps: 5,                    // 초당 5프레임 (기본값)
  calibrationSeconds: 25,    // 캘리브레이션 25초 (기본값)
});

// 2. 이벤트 구독
fm.on('result', (result) => {
  console.log('졸음 점수:', result.drowsiness?.score);
  console.log('집중도 점수:', result.attention?.score);
  console.log('미소 강도:', result.expression?.smile);
});

fm.on('calibrated', (data) => {
  console.log('캘리브레이션 완료:', data);
});

fm.on('stateChange', (state) => {
  console.log('엔진 상태:', state);
  // 'idle' → 'initializing' → 'calibrating' → 'running'
});

fm.on('error', (error) => {
  console.error(`[${error.code}] ${error.message}`);
});

// 3. 카메라 스트림 시작
const stream = await navigator.mediaDevices.getUserMedia({
  video: { width: 640, height: 480, facingMode: 'user' },
});

// HTMLVideoElement 또는 MediaStream 둘 다 가능
await fm.start(stream);

// 4. 제어
fm.pause();   // 일시 정지 (캘리브레이션 유지)
fm.resume();  // 재개
fm.destroy(); // 완전 종료 및 리소스 해제
```

---

## React 사용법

### Provider 설정

```tsx
import { FaceMarkProvider } from '@face-mark/react';
import { createMediaPipeWorker } from '@face-mark/provider-mediapipe';
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';

const config = {
  provider: {
    modelPath: '/models/face_landmarker.task',
    wasmPath: '/wasm/',
    delegate: 'GPU' as const,
  },
  workerFactory: createMediaPipeWorker,
  analyzers: [
    new DrowsinessAnalyzer(),
    new AttentionAnalyzer(),
  ],
};

function App() {
  return (
    <FaceMarkProvider config={config}>
      <MyFaceAnalysisUI />
    </FaceMarkProvider>
  );
}
```

### 엔진 제어 (`useFaceMark`)

```tsx
import { useFaceMark } from '@face-mark/react';

function Controls() {
  const { state, isCalibrated, start, pause, resume, destroy } = useFaceMark();

  const handleStart = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
    });
    await start(stream);
  };

  return (
    <div>
      <p>상태: {state} | 캘리브레이션: {isCalibrated ? '완료' : '미완'}</p>
      <button onClick={handleStart} disabled={state !== 'idle'}>시작</button>
      <button onClick={pause} disabled={state !== 'running'}>일시정지</button>
      <button onClick={resume} disabled={state !== 'paused'}>재개</button>
      <button onClick={destroy}>종료</button>
    </div>
  );
}
```

### 결과 구독 (`useFaceResult`)

```tsx
import { useFaceResult } from '@face-mark/react';

// 방법 1: 전체 결과 (매 프레임 리렌더)
function FullResult() {
  const result = useFaceResult();
  return <pre>{JSON.stringify(result, null, 2)}</pre>;
}

// 방법 2: selector로 필요한 값만 구독 (성능 최적화)
function DrowsinessScore() {
  const score = useFaceResult((r) => r?.drowsiness?.score ?? 0);
  return <div>졸음 점수: {score}</div>;
}

function AttentionScore() {
  const score = useFaceResult((r) => r?.attention?.score ?? 0);
  return <div>집중도 점수: {score}</div>;
}

function SmileIntensity() {
  const smile = useFaceResult((r) => r?.expression?.smile ?? 0);
  return <div>미소: {(smile * 100).toFixed(0)}%</div>;
}
```

> **성능 팁**: `useFaceResult(selector)`는 `Object.is` 비교로 값이 변경된 경우에만 리렌더합니다. 가능하면 항상 selector를 사용하세요.

### 이벤트 구독 (`useFaceEvent`)

```tsx
import { useFaceEvent } from '@face-mark/react';

function ErrorHandler() {
  useFaceEvent('error', (error) => {
    alert(`에러: ${error.message}`);
  });

  useFaceEvent('calibrated', (data) => {
    console.log('캘리브레이션 완료, 기준 EAR:', data.earBaseline);
  });

  return null;
}
```

---

## 모델 파일 준비

MediaPipe Face Landmarker 실행에 두 가지 파일이 필요합니다:

### 1. face_landmarker.task

```bash
# 다운로드
curl -o public/models/face_landmarker.task \
  https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
```

### 2. WASM 파일셋

```bash
# @mediapipe/tasks-vision에서 WASM 복사
cp -r node_modules/@mediapipe/tasks-vision/wasm/ public/wasm/
```

### CDN 사용 (다운로드 불필요)

로컬 대신 CDN을 사용할 수도 있습니다. 단, 네트워크 의존성이 생깁니다:

```typescript
const config = {
  provider: {
    modelPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    wasmPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
    delegate: 'GPU',
  },
  // ...
};
```

### 디렉토리 구조 예시

```
public/
  models/
    face_landmarker.task     # ~5MB
  wasm/
    vision_wasm_internal.js
    vision_wasm_internal.wasm
    vision_wasm_nosimd_internal.js
    vision_wasm_nosimd_internal.wasm
```

---

## 설정 옵션

### `FaceMarkOptions`

| 옵션 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `provider` | `ProviderConfig` | 필수 | 모델/WASM 경로 및 delegate 설정 |
| `workerFactory` | `() => Worker` | 필수 | Web Worker 생성 팩토리 |
| `analyzers` | `Analyzer[]` | 필수 | 등록할 분석기 배열 |
| `fps` | `number` | `5` | 초당 프레임 캡처 수 |
| `calibrationSeconds` | `number` | `25` | 캘리브레이션 수집 시간(초) |
| `windowSizeSeconds` | `number` | `60` | 슬라이딩 윈도우 크기(초) |
| `bufferSize` | `number` | `fps × windowSizeSeconds` | 링 버퍼 용량 |
| `skipOnInvalidQuality` | `boolean` | `true` | 품질 미달 프레임 시 분석기 스킵 |

### `ProviderConfig`

| 옵션 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `modelPath` | `string` | 필수 | face_landmarker.task 파일 경로 |
| `wasmPath` | `string` | 필수 | WASM 파일셋 디렉토리 경로 |
| `delegate` | `'GPU' \| 'CPU'` | `'GPU'` | 처리 위임 (WebGL 가속 or CPU) |

---

## 분석기 (Analyzers)

분석기는 독립적으로 설치/등록합니다. 필요한 것만 선택하면 번들 크기를 줄일 수 있습니다.

### DrowsinessAnalyzer (졸음 감지)

```typescript
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';

const analyzer = new DrowsinessAnalyzer();
```

**출력 (DrowsinessResult)**:
| 필드 | 타입 | 설명 |
|------|------|------|
| `score` | `number` (0-100) | 종합 졸음 점수 |
| `perclos` | `number` (0-1) | 눈 감김 비율 (PERCLOS P80) |
| `blinkRate` | `number` | 분당 깜빡임 횟수 |
| `blinkDurationMs` | `number` | 평균 깜빡임 지속시간(ms) |
| `eyeClosureDurationMs` | `number` | 현재 연속 눈 감김 시간(ms) |
| `yawning` | `boolean` | 하품 중 여부 |
| `headNodding` | `boolean` | 고개 끄덕임 감지 여부 |

**알고리즘**: EAR(Soukupová & Čech 2016), PERCLOS(NHTSA P80), MAR, Head Nod 조합. 가중치: PERCLOS 35%, blink duration 20%, head nod 20%, yawn 15%, blink frequency 10%.

### AttentionAnalyzer (집중도 분석)

```typescript
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';

const analyzer = new AttentionAnalyzer();
```

**출력 (AttentionResult)**:
| 필드 | 타입 | 설명 |
|------|------|------|
| `score` | `number` (0-100) | 종합 집중도 점수 |
| `gazeOffscreenRatio` | `number` (0-1) | 화면 이탈 시선 비율 |
| `headYaw` | `number` (deg) | 좌우 회전각 |
| `headPitch` | `number` (deg) | 상하 회전각 |
| `headRoll` | `number` (deg) | 틸트 각도 |
| `frontalMaintained` | `boolean` | 정면 유지 여부 |

**알고리즘**: 정면 점수 40% + 시선 방향 40% + 머리 안정성 20%.

### ExpressionAnalyzer (표정 신호)

```typescript
import { ExpressionAnalyzer } from '@face-mark/analyzer-expression';

const analyzer = new ExpressionAnalyzer();
```

**출력 (ExpressionResult)**:
| 필드 | 타입 | 설명 |
|------|------|------|
| `smile` | `number` (0-1) | 미소 강도 |
| `browTension` | `number` (0-1) | 눈썹 긴장도 |
| `mouthOpen` | `number` (0-1) | 입 벌림 정도 |
| `jawClench` | `number` (0-1) | 턱 긴장도 |
| `variance` | `number` | 표정 변화량 |
| `blendshapes` | `Record<string, number>` | 원시 블렌드셰이프 (노이즈 필터링 적용) |

> **중요**: 이 분석기는 물리적 근육 움직임만 측정합니다. "행복", "슬픔" 같은 감정 라벨을 추론하지 않습니다. 이는 EU AI Act 준수를 위한 설계 원칙입니다.

---

## 이벤트

| 이벤트 | 데이터 타입 | 발생 시점 |
|--------|------------|----------|
| `result` | `FaceAnalysisResult` | 매 프레임 분석 완료 시 (~200ms 간격) |
| `calibrated` | `CalibrationData` | 캘리브레이션 완료 시 (1회) |
| `stateChange` | `EngineState` | 엔진 상태 변경 시 |
| `error` | `FaceMarkError` | 에러 발생 시 |

### EngineState 흐름

```
idle → initializing → calibrating → running ⇄ paused
                                        ↓
                                      error
```

- `idle`: 초기 상태, `start()` 호출 전
- `initializing`: Worker/MediaPipe 모델 로딩 중
- `calibrating`: 사용자 기준선(baseline) 수집 중 (기본 25초)
- `running`: 정상 분석 중 (result 이벤트 발생)
- `paused`: `pause()` 호출됨. `resume()`으로 재개
- `error`: 복구 불가 에러. `destroy()` 후 재시작 필요

---

## 결과 타입

### FaceAnalysisResult (통합 결과)

```typescript
interface FaceAnalysisResult {
  ts: number;                       // 타임스탬프 (ms)
  quality: QualityResult;           // 항상 포함
  drowsiness?: DrowsinessResult;    // DrowsinessAnalyzer 등록 시
  attention?: AttentionResult;      // AttentionAnalyzer 등록 시
  expression?: ExpressionResult;    // ExpressionAnalyzer 등록 시
}
```

### QualityResult (프레임 품질)

매 프레임마다 자동으로 평가됩니다. `skipOnInvalidQuality: true`(기본)일 때 `valid: false`이면 다른 분석기는 실행되지 않습니다.

```typescript
interface QualityResult {
  valid: boolean;          // 분석 가능 프레임 여부
  faceDetected: boolean;   // 얼굴 감지 여부
  frontalScore: number;    // 정면 정도 (0-1)
  occlusionScore: number;  // 가림 정도 (0=없음, 1=완전)
  lightingScore: number;   // 조명 품질 (0-1)
  confidence: number;      // 종합 신뢰도 (0-1)
}
```

---

## 캘리브레이션

엔진은 시작 시 자동으로 캘리브레이션을 수행합니다 (기본 25초).

### 캘리브레이션 중 사용자에게 안내할 내용

1. 카메라를 정면으로 바라봐 주세요
2. 자연스러운 상태를 유지해 주세요
3. 약 25초 동안 기준선을 수집합니다

### CalibrationData

```typescript
interface CalibrationData {
  earBaseline: number;               // 개인 EAR 기준값
  blinkFrequencyBaseline: number;    // 기준 깜빡임/분
  blinkDurationBaseline: number;     // 기준 깜빡임 지속시간(ms)
  headPoseBaseline: HeadPose;        // 기준 머리 자세
  collectedFrames: number;           // 수집 프레임 수
  durationMs: number;                // 수집 시간(ms)
}
```

캘리브레이션이 완료되면 각 분석기의 `onCalibrated()`가 호출되어 개인 기준선이 적용됩니다.

---

## 에러 처리

### FaceMarkError

```typescript
interface FaceMarkError {
  code: FaceMarkErrorCode;
  message: string;
  cause?: unknown;
}
```

### 에러 코드

| 코드 | 원인 | 대응 |
|------|------|------|
| `PROVIDER_INIT_FAILED` | 모델/WASM 로딩 실패 | modelPath, wasmPath 확인 |
| `PROVIDER_DETECT_FAILED` | 프레임 분석 중 에러 | 일시적일 수 있음 — 로그 확인 |
| `WORKER_CRASHED` | Web Worker 비정상 종료 | `destroy()` 후 재시작 |
| `CAMERA_ACCESS_DENIED` | 카메라 권한 거부 | 사용자에게 권한 요청 안내 |
| `CAMERA_NOT_FOUND` | 카메라 장치 없음 | 카메라 연결 확인 |
| `INVALID_SOURCE` | 잘못된 소스 전달 | HTMLVideoElement 또는 MediaStream 확인 |
| `CALIBRATION_FAILED` | 캘리브레이션 실패 | 카메라 앞 얼굴 확인, 재시작 |

---

## 성능 최적화

### FPS 설정

- **기본 5fps**: 대부분의 교육/면접 시나리오에 충분
- **3fps**: 저사양 디바이스에서 CPU 부담 줄이기
- **10fps**: 더 세밀한 blink 감지 (배터리 소모 증가)

```typescript
new FaceMark({ fps: 3, /* ... */ });
```

### React 렌더링 최적화

```tsx
// ❌ 매 프레임 전체 리렌더
const result = useFaceResult();

// ✅ 필요한 값만 구독 — 값 변경 시에만 리렌더
const drowsinessScore = useFaceResult((r) => r?.drowsiness?.score ?? 0);
```

### Web Worker 격리

ML 추론은 자동으로 Web Worker에서 실행됩니다. 메인 스레드는 UI에 집중할 수 있습니다.
프레임 전송은 `ImageBitmap` + `transferable`로 제로 카피 전송됩니다.

---

## EU AI Act 준수 가이드

이 SDK는 EU AI Act Article 5(1)(f)를 준수하도록 설계되었습니다.

### 허용되는 사용

- 물리적 신호 측정 (눈 깜빡임, 하품, 머리 기울기, 표정 근육)
- 집중도/졸음 수치 제공 (0-100 점수)
- 운전자/학습자 안전 모니터링
- 사용자에게 데이터 투명하게 제공

### 금지되는 사용

- 감정 추론 ("이 사람은 행복하다/슬프다")
- 합격/불합격 판정
- 성격/적성 점수 생성
- 사용자 동의 없는 비밀 모니터링

### 코드 레벨 준수 사항

```typescript
// ✅ 올바른 사용: 물리적 신호만 기록
const score = result.drowsiness?.score;
log(`졸음 점수: ${score}`);

// ❌ 금지: 감정 추론
const emotion = inferEmotion(result.expression); // 절대 금지
```

---

## 패키지 버전 호환성

| 패키지 | 현재 버전 | peer dependencies |
|--------|----------|-------------------|
| `@face-mark/core` | 0.1.0 | - |
| `@face-mark/provider-mediapipe` | 0.1.0 | `@face-mark/core`, `@mediapipe/tasks-vision` |
| `@face-mark/analyzer-drowsiness` | 0.1.0 | `@face-mark/core` |
| `@face-mark/analyzer-attention` | 0.1.0 | `@face-mark/core` |
| `@face-mark/analyzer-expression` | 0.1.0 | `@face-mark/core` |
| `@face-mark/react` | 0.1.0 | `@face-mark/core`, `react >=18` |

---

## 변경 이력

| 날짜 | 변경 내용 |
|------|----------|
| 2026-03-10 | 최초 작성 (v0.1.0) |
