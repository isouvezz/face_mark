# CORE 패키지 에이전트 가이드

## 역할

`@face-mark/core`는 SDK의 오케스트레이터이다.
카메라 입력 → Provider(Worker) → Analyzer 파이프라인을 조율하고,
소비자 앱에 이벤트 기반 결과를 전달한다.

## 담당 범위

- `packages/core/src/` 내 모든 파일
- Provider와 Analyzer의 **인터페이스 정의** (구현은 각 패키지)
- 소비자가 직접 import하는 Public API

## 핵심 모듈

### 1. FaceMark (메인 클래스)

```typescript
// packages/core/src/FaceMark.ts
class FaceMark {
  constructor(options: FaceMarkOptions)

  // 생명주기
  start(source: HTMLVideoElement | MediaStream): Promise<void>
  pause(): void
  resume(): void
  destroy(): void

  // 이벤트
  on(event: 'result', cb: (result: FaceAnalysisResult) => void): void
  on(event: 'calibrated', cb: (baseline: CalibrationData) => void): void
  on(event: 'error', cb: (error: FaceMarkError) => void): void
  on(event: 'stateChange', cb: (state: EngineState) => void): void
  off(event: string, cb: Function): void

  // 상태 조회
  readonly state: EngineState  // 'idle' | 'initializing' | 'calibrating' | 'running' | 'paused' | 'error'
  readonly isCalibrated: boolean
}

interface FaceMarkOptions {
  provider: ProviderConfig;
  analyzers: AnalyzerConfig[];      // 사용할 분석기 목록
  fps?: number;                      // 기본 5
  calibrationSeconds?: number;       // 기본 25
  windowSizeSeconds?: number;        // 슬라이딩 윈도우 기본 60
  bufferSize?: number;               // RingBuffer 크기, 기본 fps * windowSize
}
```

### 2. EventBus

```typescript
// packages/core/src/EventBus.ts
// 타입 안전한 이벤트 발행/구독
// 외부 의존성 없이 직접 구현 (mitt 패턴 참고)
// 메모리 누수 방지: destroy 시 모든 리스너 정리
```

### 3. WorkerBridge

```typescript
// packages/core/src/WorkerBridge.ts
// Main ↔ Worker 통신 추상화
// - ImageBitmap transferable 전송
// - 메시지 타입 기반 라우팅
// - Provider 초기화/해제 명령 전달
// - 에러 핸들링 (Worker crash 감지)
```

메시지 프로토콜:
```typescript
type WorkerMessage =
  | { type: 'init'; config: ProviderConfig }
  | { type: 'detect'; frame: ImageBitmap; ts: number }
  | { type: 'dispose' }

type WorkerResponse =
  | { type: 'ready' }
  | { type: 'features'; data: FrameFeatures }
  | { type: 'error'; message: string; stack?: string }
```

### 4. AnalyzerRunner

```typescript
// packages/core/src/AnalyzerRunner.ts
// 등록된 Analyzer를 순서대로 실행
// 1. QualityGate (항상 첫 번째, core에 내장)
// 2. 사용자가 등록한 분석기들
// quality.valid === false 이면 나머지 분석기 스킵 가능 (설정)
```

### 5. QualityGate (내장 분석기)

```typescript
// packages/core/src/QualityGate.ts
// 얼굴 품질 검증 (모든 분석보다 먼저 실행)
// - faceDetected: landmarks 배열 비어있지 않은지
// - frontalScore: head yaw/pitch로 정면 정도 계산
// - occlusionScore: 필수 랜드마크 가시성 확인
// - lightingScore: 프레임 밝기 분석 (향후)
// - confidence: 위 지표들의 가중 평균
```

### 6. RingBuffer

```typescript
// packages/core/src/RingBuffer.ts
// glob-jam의 기존 구현 참고하여 재작성
// 고정 크기 순환 버퍼
// 시간 기반 쿼리: getInWindow(lastNSeconds)
// 통계 헬퍼: count, filter, reduce
```

### 7. Calibrator

```typescript
// packages/core/src/Calibrator.ts
// 캘리브레이션 로직
// - 시작 후 N초간 FrameFeatures 수집
// - baseline 계산: EAR 평균, 깜빡임 빈도/지속시간
// - 완료 시 각 Analyzer에 onCalibrated() 호출
// - 데이터 구조:
interface CalibrationData {
  earBaseline: number;          // 개인별 눈 크기 기준
  blinkFrequencyBaseline: number;  // 분당 깜빡임 기준
  blinkDurationBaseline: number;   // ms 단위 깜빡임 지속시간 기준
  headPoseBaseline: { yaw: number; pitch: number; roll: number };
  collectedFrames: number;
  durationMs: number;
}
```

### 8. 타입 정의

```typescript
// packages/core/src/types.ts
// 모든 공유 타입을 여기에 정의
// - FaceAnalysisResult (최종 출력)
// - FrameFeatures (Provider → Core)
// - Analyzer 인터페이스
// - FaceProvider 인터페이스
// - 설정 타입들
// - 에러 타입들
```

## 파일 구조

```
packages/core/
├── src/
│   ├── index.ts              # Public exports
│   ├── FaceMark.ts           # 메인 엔진 클래스
│   ├── EventBus.ts           # 이벤트 시스템
│   ├── WorkerBridge.ts       # Worker 통신
│   ├── AnalyzerRunner.ts     # 분석기 실행기
│   ├── QualityGate.ts        # 얼굴 품질 검증
│   ├── RingBuffer.ts         # 순환 버퍼
│   ├── Calibrator.ts         # 캘리브레이션
│   ├── types.ts              # 공유 타입
│   ├── errors.ts             # 에러 클래스
│   └── constants.ts          # 기본값, 상수
├── __tests__/
│   ├── RingBuffer.test.ts
│   ├── QualityGate.test.ts
│   ├── Calibrator.test.ts
│   └── EventBus.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 구현 규칙

1. **외부 런타임 의존성 0개**. 타입만 import, 구현은 주입받는다.
2. **Provider/Analyzer 구현을 직접 import하지 않는다.** 인터페이스만 정의.
3. **에러는 삼킨지 않는다.** try-catch 후 반드시 EventBus로 emit.
4. **상태 전이는 명시적으로.** idle → initializing → calibrating → running ↔ paused → idle.
5. **메모리 누수 방지.** destroy() 시 Worker terminate, 리스너 전부 해제, 버퍼 클리어.

## glob-jam에서 가져올 것

| glob-jam 파일 | 가져올 로직 | 변경사항 |
|--------------|-----------|---------|
| `DrowsinessDetector.ts` | 프레임 캡처 루프, ImageCapture API 사용법 | Worker 통신 분리, Redux 제거 |
| `workerFunctions.ts` | `calculateEAR()`, `calculateMAR()`, `estimateHeadPose()` | 순수 함수로 추출, analyzer 패키지로 이동 |
| `drowsinessWorker.ts` | Worker 초기화, MediaPipe 로딩 패턴 | provider-mediapipe로 이동 |
| `types.ts` | 상태/결과 타입 정의 | 확장하여 새 타입 체계로 |

## 레퍼런스

- glob-jam DrowsinessDetector: `/Users/likelion/Desktop/glob-jam/react/features/drowsiness-detection/DrowsinessDetector.ts`
- glob-jam workerFunctions: `/Users/likelion/Desktop/glob-jam/react/features/drowsiness-detection/workerFunctions.ts`
- MediaPipe FaceLandmarker Web API: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
