# REACT 바인딩 에이전트 가이드

## 역할

`@face-mark/react`는 core 패키지를 React 프로젝트에서 편리하게 사용할 수 있도록
hooks와 context provider를 제공하는 바인딩 레이어이다.

## 담당 범위

- `packages/react/src/` 내 모든 파일
- React 16.8+ (hooks) 호환

## Public API

### 1. FaceMarkProvider

```typescript
// 앱 최상위에서 인스턴스를 공유
import { FaceMarkProvider } from '@face-mark/react';

function App() {
  return (
    <FaceMarkProvider
      config={{
        provider: {
          modelPath: '/models/face_landmarker.task',
          wasmPath: '/wasm/mediapipe/',
        },
        analyzers: ['drowsiness', 'attention', 'expression'],
        fps: 5,
        calibrationSeconds: 25,
      }}
    >
      <MyComponent />
    </FaceMarkProvider>
  );
}
```

### 2. useFaceMark()

```typescript
function MyComponent() {
  const {
    state,           // EngineState
    isCalibrated,    // boolean
    start,           // (source: HTMLVideoElement | MediaStream) => Promise<void>
    pause,           // () => void
    resume,          // () => void
    destroy,         // () => void
  } = useFaceMark();

  return <button onClick={() => start(videoRef.current!)}>시작</button>;
}
```

### 3. useFaceResult()

```typescript
function DrowsinessDisplay() {
  // 전체 결과
  const result = useFaceResult();

  // 또는 특정 분석기 결과만 (selector 패턴)
  const drowsiness = useFaceResult(r => r?.drowsiness);
  const attention = useFaceResult(r => r?.attention);

  if (!drowsiness) return null;

  return <div>졸음 점수: {drowsiness.score}</div>;
}
```

### 4. useFaceEvent()

```typescript
function CalibrationNotice() {
  const [calibrated, setCalibrated] = useState(false);

  useFaceEvent('calibrated', () => setCalibrated(true));
  useFaceEvent('error', (err) => console.error(err));

  return calibrated ? <div>캘리브레이션 완료</div> : <div>캘리브레이션 중...</div>;
}
```

## 내부 구현 포인트

### Context 구조

```typescript
interface FaceMarkContextValue {
  engine: FaceMark | null;
  state: EngineState;
  isCalibrated: boolean;
  latestResult: FaceAnalysisResult | null;
}

const FaceMarkContext = createContext<FaceMarkContextValue | null>(null);
```

### 리렌더링 최적화

- `useFaceResult()`는 매 프레임(200ms)마다 호출될 수 있으므로 **selector 패턴** 사용
- selector 결과가 변하지 않으면 리렌더링 스킵 (Object.is 비교)
- `useSyncExternalStore` 패턴 또는 `useRef` + `useState` 조합으로 구현
- 결과를 ref로 들고 있다가 requestAnimationFrame에서 setState (throttle)

### 생명주기

- FaceMarkProvider mount → FaceMark 인스턴스 생성
- FaceMarkProvider unmount → destroy() 호출, 리소스 정리
- StrictMode 대응: useEffect cleanup에서 destroy, re-mount에서 재생성

## 파일 구조

```
packages/react/
├── src/
│   ├── index.ts              # Public exports
│   ├── FaceMarkProvider.tsx   # Context Provider
│   ├── FaceMarkContext.ts     # Context 정의
│   ├── useFaceMark.ts         # 엔진 제어 hook
│   ├── useFaceResult.ts       # 결과 구독 hook
│   ├── useFaceEvent.ts        # 이벤트 구독 hook
│   └── types.ts               # React 바인딩 타입
├── __tests__/
│   ├── FaceMarkProvider.test.tsx
│   ├── useFaceMark.test.ts
│   └── useFaceResult.test.ts
├── package.json
├── tsconfig.json
└── rollup.config.ts
```

## 의존성

```json
{
  "peerDependencies": {
    "react": ">=16.8.0",
    "@face-mark/core": "workspace:*"
  }
}
```

## 구현 규칙

1. **core를 감싸기만 한다.** 자체 로직 추가 금지. 분석 로직은 core/analyzer에만 존재.
2. **React 외 의존성 금지.** react와 @face-mark/core만 참조.
3. **SSR 안전.** typeof window 체크, 서버에서 import해도 에러 나지 않도록.
4. **타입 export.** 소비자가 타입만 import할 수 있도록 별도 export.
