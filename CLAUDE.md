# face-mark

얼굴 및 행동 신호 분석 SDK. 프론트엔드에서 npm install로 설치하여 사용하는 플러그인형 라이브러리.

## 프로젝트 원칙

- **신호 우선, 판단 금지**: "감정을 맞히는 시스템"이 아니라 "얼굴/행동 신호를 안정적으로 뽑아내는 SDK"
- **플러그인 구조**: 코어 엔진 + 분석기(analyzer) 분리. 기능 추가 시 분석기만 추가
- **서버 무관**: 연산과 결과 전달만 담당. 서버 통신은 소비측 책임
- **Chrome 중심**: 브라우저 타겟은 Chrome/Chromium. Safari 폴백 불필요
- **EU AI Act 준수**: emotion은 기본 off. 판단형 출력(합격/불합격/성격 점수) 절대 금지

## 모노레포 구조

```
packages/
  core/                 # 이벤트 버스, 워커 브리지, 공통 타입, 캘리브레이션
  provider-mediapipe/   # MediaPipe Face Landmarker 어댑터
  analyzer-drowsiness/  # EAR, MAR, blink, PERCLOS, yawn
  analyzer-attention/   # gaze, head pose, off-screen, frontal score
  analyzer-expression/  # blendshape 정규화, 변화량, 표정 특징
  analyzer-voice/       # 음성 신호 분석 (볼륨, 피치, 속도, 침묵)
  interview-coach/      # 면접 연습 코칭 오케스트레이터
  plugin-human/         # 선택형 emotion/gaze/gesture 확장 (v2)
  react/                # useFaceMark(), FaceMarkProvider
apps/
  demo-chrome/          # 라이브러리 소비자 관점 데모
  interview-coach/      # 면접 연습 코칭 앱
```

## 기술 스택

- TypeScript 5.x strict mode
- Rollup (ESM/CJS 듀얼 빌드)
- MediaPipe Tasks Vision (@mediapipe/tasks-vision)
- Web Worker (ML 연산 격리)
- pnpm workspace (모노레포)
- Vitest (테스트)

## 사용 가이드

- `USAGE.md` - SDK 설치/사용법 통합 문서 (설치, API, React, 설정, 에러 처리, 성능, 법적 준수)

## 에이전트 문서

각 역할별 에이전트 컨텍스트 문서는 `.agents/` 디렉토리에 위치:
- `.agents/ARCHITECTURE.md` - 전체 아키텍처, 패키지 간 의존 관계, 컨벤션
- `.agents/CORE.md` - core 패키지 개발
- `.agents/PROVIDER.md` - MediaPipe provider 개발
- `.agents/ANALYZER_DROWSINESS.md` - 졸음 감지 분석기
- `.agents/ANALYZER_ATTENTION.md` - 집중도/시선 분석기
- `.agents/ANALYZER_EXPRESSION.md` - 표정 신호 분석기
- `.agents/ANALYZER_VOICE.md` - 음성 신호 분석기
- `.agents/INTERVIEW_COACH.md` - 면접 연습 코칭 (오케스트레이터 + 앱)
- `.agents/REACT.md` - React 바인딩
- `.agents/DEMO.md` - 데모 앱
- `.agents/REFERENCES.md` - 오픈소스/논문 레퍼런스
- `.agents/LEGAL.md` - 법적 가이드라인, EU AI Act, EEOC

## 문서 업데이트 규칙 (필수)

코드를 변경할 때 아래 규칙을 **반드시** 따라야 합니다:

### USAGE.md 업데이트 트리거

다음 변경이 발생하면 `USAGE.md`를 반드시 함께 업데이트합니다:

1. **API 변경**: FaceMark 클래스의 public 메서드/프로퍼티 추가/수정/삭제
2. **타입 변경**: `types.ts`에서 export되는 인터페이스 변경 (FaceMarkOptions, 결과 타입 등)
3. **설정 변경**: `constants.ts`의 기본값 변경 (fps, 캘리브레이션 시간
4. **분석기 변경**: 분석기의 출력 필드 추가/수정/삭제
5. **이벤트 변경**: FaceMarkEventMap에 이벤트 추가/삭제
6. **에러 코드 변경**: FaceMarkErrorCode 추가/수정
7. **패키지 추가/삭제**: 새로운 @face-mark/* 패키지 생성 시
8. **의존성 변경**: peer dependencies 변경 시
9. **React hooks 변경**: hook의 시그니처/반환 타입 변경

### 업데이트 체크리스트

```
□ USAGE.md의 해당 섹션 업데이트
□ USAGE.md 상단의 "마지막 업데이트" 날짜 갱신
□ 변경 이력 테이블에 항목 추가
□ 코드 예시가 실제 동작하는지 확인
```

### 에이전트 문서 (.agents/) 업데이트 트리거

1. **아키텍처 변경**: 패키지 간 의존 관계 변경 → `ARCHITECTURE.md`
2. **알고리즘 변경**: 분석 로직/가중치 변경 → 해당 `ANALYZER_*.md`
3. **임계값 변경**: constants.ts 값 변경 → `CALIBRATION_RESEARCH.md` (근거 포함)
4. **법적 가이드라인 변경**: 감정/판단 관련 정책 → `LEGAL.md`
5. **레퍼런스 추가**: 새로운 오픈소스/논문 참조 → `REFERENCES.md`

### 원칙

- 코드와 문서는 **동시에** 변경합니다 (별도 커밋 금지)
- 문서에 없는 API는 존재하지 않는 것과 같습니다
- 불확실한 경우 문서 업데이트를 포함합니다

## 연계 프로젝트 (크로스 프로젝트 작업 가이드)

이 세션에서 3개 프로젝트를 통합 관리합니다. 파일 수정 시 절대경로를 사용합니다.

### 프로젝트 맵

```
face-mark (이 프로젝트)          ← SDK 라이브러리 (신호 추출 엔진)
  ↑ npm install
glob-jam                         ← 소비자 (Jitsi 기반 화상회의 앱)
  → HTTP POST
drowsiness-relay-server          ← 릴레이 서버 (FastAPI, 상태 중계)
```

### 경로

| 프로젝트 | 경로 | 스택 |
|---|---|---|
| face-mark | `/Users/likelion/Desktop/face-mark` | TypeScript, Rollup, pnpm |
| glob-jam | `/Users/likelion/Desktop/glob-jam` | React, Webpack, Jitsi Meet fork |
| relay-server | `/Users/likelion/Desktop/drowsiness-relay-server` | Python, FastAPI, WebSocket |

### glob-jam 연동 핵심 파일

| 파일 | 역할 |
|---|---|
| `glob-jam/react/features/drowsiness-detection/DrowsinessDetector.ts` | FaceMark 엔진 초기화, result 이벤트 구독 |
| `glob-jam/react/features/drowsiness-detection/relay.ts` | 분석 결과 → relay-server POST |
| `glob-jam/react/features/drowsiness-detection/types.ts` | `IParticipantStatusPayload` 인터페이스 |
| `glob-jam/react/features/drowsiness-detection/faceMarkWorker.ts` | Web Worker 엔트리 (MediaPipeProvider) |
| `glob-jam/react/features/drowsiness-detection/functions.ts` | learningStatus, gazeDirection 변환 헬퍼 |

### face-mark → glob-jam 인터페이스

glob-jam이 face-mark에서 사용하는 것:
```typescript
import { FaceMark } from '@face-mark/core';
import { DrowsinessAnalyzer } from '@face-mark/analyzer-drowsiness';
import { AttentionAnalyzer } from '@face-mark/analyzer-attention';
import type { CalibrationData, FaceAnalysisResult } from '@face-mark/core';

// 소비하는 결과 필드:
result.drowsiness.score        // → drowsinessScore (0-100)
result.attention.score         // → focusScore (0-100)
result.attention.headYaw       // → gazeDirection 변환
result.attention.headPitch     // → gazeDirection 변환
result.quality.faceDetected    // → recognitionRate 계산
result.drowsiness.perclos      // → perclos
```

### glob-jam → relay-server 인터페이스

`POST /api/rooms/{room_id}/status` 로 전송하는 페이로드:
```typescript
interface IParticipantStatusPayload {
  participantId: string;
  displayName: string;
  userId?: number | string;
  courseId?: string;
  status: 'active' | 'camera_off' | 'break';
  drowsinessScore: number;       // 0-100
  focusScore: number;            // 0-100
  recognitionRate: number;       // 0-100
  learningStatus: 'good' | 'bad';
  alertActive: boolean;
  perclos: number | null;
  earAvg: number | null;
  calibrated: boolean;
  gazeDirection?: string;
}
```

### relay-server 주요 엔드포인트

| 메서드 | 경로 | 용도 |
|---|---|---|
| POST | `/api/rooms/{room_id}/status` | 참가자 상태 전송 |
| GET | `/api/rooms/{room_id}/status` | 방 전체 상태 조회 (moderator) |
| WS | `/ws/rooms/{room_id}?token=` | 실시간 구독 (moderator) |
| POST | `/api/rooms/{room_id}/break` | 휴식 시작 |
| POST | `/api/collect` | ML 학습용 프레임 데이터 수집 |

### 변경 전파 규칙

face-mark 타입/API 변경 시 반드시 확인:
1. **face-mark 출력 필드 변경** → `glob-jam/DrowsinessDetector.ts` result 처리 코드 수정
2. **score 범위/의미 변경** → `glob-jam/functions.ts` 변환 로직 + `relay-server` 스키마 확인
3. **분석기 추가/삭제** → `glob-jam/DrowsinessDetector.ts` import 및 등록 수정
4. **이벤트 이름 변경** → `glob-jam/DrowsinessDetector.ts` 이벤트 리스너 수정
5. **relay 페이로드 필드 추가** → `relay-server/models.py` Pydantic 모델 수정

### 병렬 작업 패턴

3개 프로젝트를 동시에 수정할 때 Agent tool을 활용:
```
"face-mark 타입 수정하고, glob-jam 소비 코드랑 relay-server 스키마도 같이 맞춰줘"
→ 메인: face-mark 수정
→ Agent 1: glob-jam 수정 (병렬)
→ Agent 2: relay-server 수정 (병렬)
```

## glob-jam 레거시

기존 구현은 `/Users/likelion/Desktop/glob-jam/react/features/drowsiness-detection/`에 위치.
순수 계산 로직만 추출하여 리팩터링. 서버 통신(relay.ts), Redux, UI 컴포넌트는 가져오지 않음.
