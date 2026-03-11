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

## glob-jam 레거시

기존 구현은 `/Users/likelion/Desktop/glob-jam/react/features/drowsiness-detection/`에 위치.
순수 계산 로직만 추출하여 리팩터링. 서버 통신(relay.ts), Redux, UI 컴포넌트는 가져오지 않음.
