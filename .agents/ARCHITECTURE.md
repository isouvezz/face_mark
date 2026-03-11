# ARCHITECTURE - 전체 아키텍처 가이드

## 1. 시스템 개요

face-mark는 웹캠 영상에서 얼굴/행동 신호를 실시간으로 추출하는 프론트엔드 SDK이다.
"감정을 판정하는 AI"가 아니라 "관측 가능한 신호를 안정적으로 뽑아내는 엔진"이다.

```
┌─────────────────────────────────────────────────────┐
│  소비자 앱 (glob-jam, demo 등)                        │
│  fm.on('result', (r) => sendToServer(r))             │
└──────────────────────┬──────────────────────────────┘
                       │ npm install
┌──────────────────────▼──────────────────────────────┐
│  @face-mark/react    │  useFaceMark() hook          │
├──────────────────────┼──────────────────────────────┤
│  @face-mark/core     │  FaceMark 엔진 (오케스트레이터) │
│                      │  - EventBus                   │
│                      │  - WorkerBridge               │
│                      │  - Calibrator                 │
│                      │  - AnalyzerRunner             │
├──────────────────────┼──────────────────────────────┤
│  Provider Layer      │  @face-mark/provider-mediapipe│
│  (교체 가능)          │  → FaceLandmarker in Worker   │
├──────────────────────┼──────────────────────────────┤
│  Analyzer Layer      │  analyzer-drowsiness          │
│  (플러그인)           │  analyzer-attention           │
│                      │  analyzer-expression          │
│                      │  plugin-human (opt-in)        │
└──────────────────────┴──────────────────────────────┘
```

## 2. 패키지 의존 관계 (단방향)

```
react → core
core → (provider 인터페이스만, 구현은 주입)
provider-mediapipe → core (타입만)
analyzer-* → core (타입만)
plugin-human → core (타입만)
demo-chrome → core, react, provider-mediapipe, analyzer-*
```

핵심 규칙: **analyzer와 provider는 서로를 모른다.** core가 중개한다.

## 3. 데이터 흐름

```
카메라/비디오
  → core: 프레임 캡처 (ImageCapture API, 200ms 간격 = 5fps)
  → WorkerBridge: ImageBitmap을 Worker로 전송
  → Provider (Worker 내부): MediaPipe FaceLandmarker.detectForVideo()
  → FrameFeatures 추출 (landmarks, blendshapes, faceRect)
  → core로 postMessage
  → AnalyzerRunner: 등록된 분석기에 순차 실행
     → QualityGate.analyze(features, history)  [항상 첫 번째]
     → DrowsinessAnalyzer.analyze(features, history)
     → AttentionAnalyzer.analyze(features, history)
     → ExpressionAnalyzer.analyze(features, history)
  → 결과 병합 → FaceAnalysisResult
  → EventBus.emit('result', result)
  → 소비자 앱의 콜백
```

## 4. 핵심 인터페이스

### 4.1 Provider 인터페이스

```typescript
interface FaceProvider {
  readonly name: string;
  initialize(config: ProviderConfig): Promise<void>;
  detect(frame: ImageBitmap, timestampMs: number): FrameFeatures;
  dispose(): void;
}

interface FrameFeatures {
  ts: number;
  landmarks: NormalizedLandmark[][];   // 478 points, 정규화 좌표
  blendshapes?: Blendshape[];          // 52 coefficients
  faceRect?: FaceRect;                 // bounding box
  transformMatrix?: Float32Array;      // 4x4 변환 행렬
}
```

### 4.2 Analyzer 인터페이스

```typescript
interface Analyzer<TResult> {
  readonly name: string;
  readonly version: string;

  // 캘리브레이션 데이터 수신 (optional)
  onCalibrated?(baseline: CalibrationData): void;

  // 매 프레임 분석
  analyze(features: FrameFeatures, history: RingBuffer<FrameFeatures>): TResult | null;

  // 리셋
  reset(): void;

  // 정리
  dispose(): void;
}
```

핵심 계약:
- analyze()는 **순수 함수에 가깝게** 작성. 외부 IO 금지.
- null 반환 = 이 프레임은 분석 불가 (예: 얼굴 미검출)
- history는 RingBuffer<FrameFeatures>로, 슬라이딩 윈도우 접근 제공

### 4.3 결과 타입

```typescript
interface FaceAnalysisResult {
  ts: number;

  quality: {
    valid: boolean;
    faceDetected: boolean;
    frontalScore: number;      // 0-1, 정면 유지 정도
    occlusionScore: number;    // 0-1, 가려짐 정도
    lightingScore: number;     // 0-1, 조명 적정 정도
    confidence: number;        // 0-1, 종합 신뢰도
  };

  drowsiness?: {
    score: number;             // 0-100
    perclos: number;           // 0-1, 눈 감김 비율
    blinkRate: number;         // blinks/min
    blinkDurationMs: number;   // 평균 깜빡임 지속시간
    eyeClosureDurationMs: number; // 현재 눈 감은 시간
    yawning: boolean;
    headNodding: boolean;
  };

  attention?: {
    score: number;             // 0-100
    gazeOffscreenRatio: number; // 0-1
    headYaw: number;           // degrees
    headPitch: number;         // degrees
    headRoll: number;          // degrees
    frontalMaintained: boolean;
  };

  expression?: {
    smile: number;             // 0-1
    browTension: number;       // 0-1
    mouthOpen: number;         // 0-1
    jawClench: number;         // 0-1
    variance: number;          // 표정 변화량
    blendshapes?: Record<string, number>;
  };

  // opt-in, 기본 off
  emotion?: {
    dominant?: string;
    scores?: Record<string, number>;
  };
}
```

## 5. Worker 아키텍처

```
Main Thread                          Worker Thread
┌──────────────┐                    ┌──────────────────┐
│ FaceMark     │  postMessage       │ WorkerRuntime     │
│  .start()    │ ──ImageBitmap──→  │                    │
│  .pause()    │                    │  FaceProvider      │
│  .resume()   │  postMessage       │   .detect()        │
│  .destroy()  │ ←─FrameFeatures── │                    │
│              │                    │  (MediaPipe here)  │
│ Analyzers    │                    │                    │
│  run here    │                    │                    │
└──────────────┘                    └──────────────────┘
```

결정 사항:
- **Provider(ML 추론)는 Worker에서** 실행 → 메인 스레드 블로킹 방지
- **Analyzer는 메인 스레드에서** 실행 → DOM 접근 불필요하지만, 디버깅 용이성과 상태 관리 단순화
- 프레임 전송은 ImageBitmap (transferable, zero-copy)
- Worker는 인라인 번들 (별도 파일 배포 불필요)

## 6. 캘리브레이션

- 시작 후 최초 N초 동안 baseline 수집 (기본 25초, 설정 가능)
- 수집 항목: 개인별 EAR 평균, 깜빡임 빈도, 깜빡임 지속시간
- 캘리브레이션 완료 시 모든 Analyzer에 onCalibrated(baseline) 호출
- pause/resume 시 캘리브레이션 데이터 유지
- destroy 시에만 초기화

## 7. 모델/WASM 로딩 전략

기본값: **로컬 정적 경로** (앱 내부 public/ 또는 static/)
```typescript
const fm = new FaceMark({
  provider: {
    // 기본: 로컬 경로
    modelPath: '/models/face_landmarker.task',
    wasmPath: '/wasm/mediapipe/',
    // 또는 CDN override
    // modelPath: 'https://storage.googleapis.com/mediapipe-models/...',
    // wasmPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
  }
});
```

배포 시 모델 파일을 앱의 정적 자산으로 복사하는 postinstall 스크립트 또는 CLI 제공.

## 8. 빌드 규칙

- 각 패키지는 독립 빌드 (Rollup)
- 출력: ESM (.mjs) + CJS (.cjs) + 타입 선언 (.d.ts)
- Worker는 인라인 번들 (rollup-plugin-web-worker 또는 동등)
- tree-shaking 가능하도록 side-effect-free 유지
- pnpm workspace로 패키지 간 로컬 링크

## 9. 테스트 전략

- 순수 함수 (EAR 계산, MAR 계산 등): Vitest 단위 테스트
- Analyzer: 미리 녹화된 FrameFeatures fixture로 테스트
- Provider: 실제 MediaPipe 로드 필요 → integration 테스트 (CI에서 headless Chrome)
- E2E: demo-chrome 앱으로 수동 검증 + Playwright (향후)

## 10. 버전 관리

- 시맨틱 버저닝 (semver)
- 모든 패키지 동일 버전 유지 (lockstep)
- v1.0 기준: core + provider-mediapipe + drowsiness + attention + expression + react
- plugin-human, plugin-pose 등은 별도 마일스톤
