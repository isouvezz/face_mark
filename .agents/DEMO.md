# DEMO 앱 에이전트 가이드

## 역할

`apps/demo-chrome/`은 face-mark SDK의 **소비자 관점 검증용 앱**이다.
실제 서비스 프로젝트가 npm install 후 사용하는 것과 동일한 방식으로 패키지를 가져다 쓴다.

## 목적

1. SDK 설치 → 초기화 → 사용 흐름 검증
2. 각 분석기 결과를 실시간으로 시각화
3. 캘리브레이션 UX 검증
4. 성능 모니터링 (FPS, 지연시간)
5. 팀 내 데모 시연용

## 기술 스택

- Vite + React + TypeScript
- @face-mark/core, @face-mark/react, @face-mark/provider-mediapipe
- @face-mark/analyzer-drowsiness, analyzer-attention, analyzer-expression
- Tailwind CSS (빠른 UI)

## 화면 구성

```
┌─────────────────────────────────────────────────┐
│  face-mark Demo                    [Start] [Stop]│
├──────────────────────┬──────────────────────────┤
│                      │  Quality                  │
│                      │  ● Face Detected          │
│    웹캠 영상          │  ● Frontal: 0.92          │
│    + 랜드마크 오버레이  │  ● Confidence: 0.87       │
│                      │                           │
│                      ├──────────────────────────┤
│                      │  Drowsiness     Score: 23 │
│                      │  PERCLOS: 0.05             │
│                      │  Blink Rate: 17/min        │
│                      │  Yawning: No               │
│                      ├──────────────────────────┤
│                      │  Attention      Score: 85 │
│                      │  Yaw: -3.2°  Pitch: 1.8°  │
│                      │  Off-screen: 5%            │
│                      │  Frontal: Yes              │
│                      ├──────────────────────────┤
│                      │  Expression               │
│                      │  Smile: ████░░ 0.42       │
│                      │  Brow:  ██░░░░ 0.18       │
│                      │  Mouth: █░░░░░ 0.05       │
│                      │  Variance: 0.12            │
├──────────────────────┴──────────────────────────┤
│  Status: Running │ FPS: 5.0 │ Latency: 42ms     │
│  Calibration: Complete (25s)                     │
└─────────────────────────────────────────────────┘
```

## 핵심 기능

### 1. 웹캠 영상 + 랜드마크 오버레이
- Canvas에 랜드마크 점/선 렌더링
- 눈, 입, 코, 윤곽선 색상 구분

### 2. 실시간 결과 패널
- 각 분석기별 현재 값 표시
- 점수는 게이지/프로그레스바로 시각화
- 임계값 초과 시 색상 변경 (정상=초록, 주의=노랑, 경고=빨강)

### 3. 캘리브레이션 UI
- 진행률 표시
- 완료 시 baseline 값 표시
- "다시 캘리브레이션" 버튼

### 4. 성능 모니터
- 실제 FPS (Worker 처리 속도)
- 프레임 지연시간 (캡처 → 결과 수신)
- 메모리 사용량 (performance.memory)

### 5. 결과 JSON 뷰어
- 현재 FaceAnalysisResult를 JSON으로 표시
- 복사 버튼 (서버 연동 테스트용)

## 파일 구조

```
apps/demo-chrome/
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   │   ├── VideoPanel.tsx        # 웹캠 + 랜드마크 오버레이
│   │   ├── ResultPanel.tsx       # 분석 결과 패널
│   │   ├── CalibrationView.tsx   # 캘리브레이션 UI
│   │   ├── PerformanceBar.tsx    # 성능 모니터
│   │   └── JsonViewer.tsx        # JSON 결과 뷰어
│   └── hooks/
│       └── usePerformance.ts     # FPS/지연시간 측정
├── public/
│   ├── models/                   # MediaPipe 모델 파일
│   │   └── face_landmarker.task
│   └── wasm/                     # MediaPipe WASM
│       └── mediapipe/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── tailwind.config.ts
```

## 구현 규칙

1. **SDK를 "외부 패키지"처럼 사용한다.** 내부 모듈 직접 import 금지. public API만 사용.
2. **모델 파일은 public/ 에 복사.** CDN 사용하지 않음. 로컬 로드 검증.
3. **에러 상황도 테스트.** 카메라 거부, 모델 로드 실패, Worker crash 등.
4. **모바일 레이아웃 불필요.** Chrome 데스크톱 전용.
