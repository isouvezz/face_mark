# PROVIDER-MEDIAPIPE 에이전트 가이드

## 역할

`@face-mark/provider-mediapipe`는 MediaPipe Face Landmarker를 Web Worker 안에서 실행하여
프레임을 받으면 랜드마크/블렌드셰이프를 추출하는 어댑터이다.

## 담당 범위

- `packages/provider-mediapipe/src/` 내 모든 파일
- Worker 내부에서 실행되는 코드
- MediaPipe 모델/WASM 로딩

## 핵심 구현

### 1. MediaPipeProvider

```typescript
// FaceProvider 인터페이스 구현
class MediaPipeProvider implements FaceProvider {
  readonly name = 'mediapipe';

  async initialize(config: ProviderConfig): Promise<void> {
    // 1. WASM 파일 로드 (FilesetResolver.forVisionTasks)
    // 2. FaceLandmarker 생성
    //    - runningMode: 'VIDEO'
    //    - numFaces: 1 (고정, 1인 시나리오)
    //    - outputFaceBlendshapes: true
    //    - outputFacialTransformationMatrixes: true
    //    - delegate: 'GPU' (Chrome 전용이므로 GPU 고정)
  }

  detect(frame: ImageBitmap, timestampMs: number): FrameFeatures {
    // FaceLandmarker.detectForVideo(frame, timestampMs)
    // 결과를 FrameFeatures로 변환
  }

  dispose(): void {
    // FaceLandmarker.close()
  }
}
```

### 2. Worker Entry

```typescript
// packages/provider-mediapipe/src/worker.ts
// Web Worker의 진입점
// core의 WorkerBridge와 메시지 프로토콜로 통신

self.onmessage = async (e: MessageEvent<WorkerMessage>) => {
  switch (e.data.type) {
    case 'init':
      await provider.initialize(e.data.config);
      self.postMessage({ type: 'ready' });
      break;
    case 'detect':
      const features = provider.detect(e.data.frame, e.data.ts);
      self.postMessage({ type: 'features', data: features });
      break;
    case 'dispose':
      provider.dispose();
      break;
  }
};
```

## MediaPipe 설정 상세

### Face Landmarker 옵션 (공식 문서 기준)

| 옵션 | 값 | 이유 |
|------|---|------|
| `runningMode` | `'VIDEO'` | 연속 프레임 처리, 프레임 간 smoothing 활성화 |
| `numFaces` | `1` | 교육/면접은 1인 시나리오. smoothing은 numFaces=1에서만 동작 |
| `minFaceDetectionConfidence` | `0.5` | 기본값, 조정 가능 |
| `minFacePresenceConfidence` | `0.5` | 기본값 |
| `minTrackingConfidence` | `0.5` | 기본값 |
| `outputFaceBlendshapes` | `true` | 52개 표정 계수 필요 (expression analyzer용) |
| `outputFacialTransformationMatrixes` | `true` | head pose 계산용 |
| `delegate` | `'GPU'` | Chrome 전용이므로 GPU WebGL delegate 사용 |

### 랜드마크 인덱스 (glob-jam 검증 완료)

```typescript
// 눈 (EAR 계산용)
const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];

// 입 (MAR 계산용)
const MOUTH_UPPER = 13;
const MOUTH_LOWER = 14;
const MOUTH_LEFT = 61;
const MOUTH_RIGHT = 291;

// 머리 자세 (Head Pose 계산용)
const NOSE_TIP = 1;
const FOREHEAD = 10;
const CHIN = 152;
const LEFT_EAR_TRAGION = 234;
const RIGHT_EAR_TRAGION = 454;
```

### 블렌드셰이프 키 (주요 항목)

졸음/집중도/표정 분석에 활용할 블렌드셰이프:
```
eyeBlinkLeft, eyeBlinkRight          → 눈 깜빡임
eyeSquintLeft, eyeSquintRight        → 눈 찡그림
eyeWideLeft, eyeWideRight            → 눈 크게 뜸
eyeLookDownLeft, eyeLookDownRight    → 시선 아래
eyeLookUpLeft, eyeLookUpRight        → 시선 위
eyeLookInLeft, eyeLookInRight        → 시선 안쪽
eyeLookOutLeft, eyeLookOutRight      → 시선 바깥
jawOpen                               → 입 벌림 (하품)
jawForward, jawLeft, jawRight        → 턱 움직임
mouthSmileLeft, mouthSmileRight      → 미소
mouthFrownLeft, mouthFrownRight      → 찡그림
mouthPucker, mouthShrugUpper         → 입 오므림
browDownLeft, browDownRight          → 눈썹 내림
browInnerUp, browOuterUpLeft/Right   → 눈썹 올림
cheekPuff                             → 볼 부풀림
```

## 모델 파일

### 필요한 파일

1. **face_landmarker.task** (~5MB)
   - MediaPipe 번들 모델 (얼굴 감지 + 랜드마크 + 블렌드셰이프)
   - 소스: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task`

2. **WASM 파일셋** (~3MB)
   - `vision_wasm_internal.js`
   - `vision_wasm_internal.wasm`
   - 소스: `@mediapipe/tasks-vision` npm 패키지 내 wasm/ 디렉토리

### 로딩 전략

```typescript
interface ProviderConfig {
  modelPath: string;     // '/models/face_landmarker.task' 또는 CDN URL
  wasmPath: string;      // '/wasm/mediapipe/' 또는 CDN URL
  delegate?: 'GPU' | 'CPU';  // 기본 'GPU'
}
```

기본값은 로컬 경로. 소비자 앱이 빌드 시 파일을 복사해야 함.
→ 이를 위한 postinstall 스크립트 또는 copy 유틸 제공.

## 파일 구조

```
packages/provider-mediapipe/
├── src/
│   ├── index.ts                # Public exports
│   ├── MediaPipeProvider.ts    # FaceProvider 구현
│   ├── worker.ts               # Worker 진입점
│   ├── landmarks.ts            # 랜드마크 인덱스 상수
│   └── config.ts               # 기본 설정값
├── __tests__/
│   └── MediaPipeProvider.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 구현 규칙

1. **Worker 안에서만 MediaPipe를 로드한다.** 메인 스레드에서 직접 import 금지.
2. **FrameFeatures로 정규화하여 반환.** MediaPipe 원시 결과 타입을 외부에 노출하지 않는다.
3. **에러 발생 시 WorkerResponse.error로 전달.** Worker 내 uncaught exception 방지.
4. **GPU 실패 시 CPU 폴백은 하지 않는다.** Chrome 전용이므로 GPU를 전제. 실패 시 에러.
5. **@mediapipe/tasks-vision은 peerDependency로 선언.** 소비자가 버전 관리.

## glob-jam 참고 파일

- `drowsinessWorker.ts` → Worker 초기화, MediaPipe 로딩 패턴 참고
- `workerFunctions.ts` → 랜드마크 인덱스, detect 호출 패턴 참고
- `DrowsinessDetector.ts` → ImageCapture, Worker 통신 패턴 참고
