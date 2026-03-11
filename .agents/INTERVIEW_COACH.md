# Interview Coach 개발 가이드

## 패키지 정보

### `@face-mark/interview-coach` (packages/interview-coach/)
- **역할**: FaceMark + VoiceProcessor 통합 오케스트레이터
- **의존**: `@face-mark/core`, `@face-mark/analyzer-voice`

### `@face-mark/interview-coach-app` (apps/interview-coach/)
- **역할**: 면접 연습 코칭 React 앱
- **기술**: React 18, Vite 5, TypeScript

## 아키텍처

```
InterviewCoach
  ├── FaceMark (기존 face pipeline)
  │   ├── provider-mediapipe (Worker)
  │   ├── analyzer-attention
  │   ├── analyzer-expression
  │   └── analyzer-drowsiness
  │
  ├── VoiceProcessor (audio pipeline)
  │   └── AudioContext + AnalyserNode
  │
  ├── Timeline (시간 버킷 누적)
  ├── QuestionManager (질문 관리)
  └── SummaryGenerator (세션 요약)
```

## 세션 라이프사이클

```
idle → setup → calibrating → practicing → reviewing
                                ↑
                            pause/resume
```

1. **setup**: InterviewCoach 생성, 비디오/오디오 스트림 준비
2. **calibrating**: FaceMark 캘리브레이션 (15초), VoiceProcessor는 즉시 시작
3. **practicing**: 실시간 분석, tick 이벤트 발생, Timeline 누적
4. **reviewing**: endSession() → SessionSummary 생성

## 이벤트

| 이벤트 | 데이터 | 시점 |
|--------|--------|------|
| `tick` | `{ face, voice, ts }` | 매 분석 틱 (200ms) |
| `timelineBucket` | `TimelineEntry` | 1초 버킷 완료 시 |
| `questionChange` | `{ index, question }` | 다음 질문 이동 시 |
| `sessionEnd` | `SessionSummary` | 세션 종료 시 |
| `stateChange` | `CoachState` | 상태 변경 시 |
| `error` | `{ source, code, message }` | 오류 시 |

## 피드백 규칙

### 허용
- 물리적 관측 설명: "시선 이탈 비율이 40%였습니다"
- 중립적 제안: "카메라 렌즈를 바라보는 시간을 늘려 보세요"
- 수치 기반 정보: "이마 근육 긴장도 평균이 55%로 측정되었습니다"

### 금지
- 감정 라벨: "긴장해 보입니다", "자신감이 부족합니다"
- 성격 판단: "내향적인 면이 보입니다"
- 종합 점수: "면접 점수 72점", "커뮤니케이션 능력 보통"
- 합격/불합격: "면접 통과 가능성 높음"

## 앱 구조 (apps/interview-coach/)

### 3페이지 플로우
1. **SetupPage**: 카메라/마이크 권한, 질문 입력
2. **PracticePage**: 실시간 영상 + 6개 게이지 대시보드
3. **ReviewPage**: 타임라인 차트, 세션 요약, 질문별 분석, 피드백

### 6개 실시간 게이지
| 게이지 | 소스 |
|--------|------|
| 시선 유지 | attention.score |
| 미소 | expression.smile |
| 이마 긴장 | expression.browTension |
| 음성 크기 | voice.volume |
| 발화 비율 | voice.speakingRatio |
| 음성 안정 | 1 - voice.pitchVariance |

### 커스텀 Hook
- `useInterviewCoach(config)`: InterviewCoach 래퍼
- `useMediaStream()`: 카메라/마이크 스트림 관리
- `useTimer()`: 세션 타이머

## 법적 고지 (앱 하단에 항상 표시)
```
이 도구는 물리적 신호만 측정합니다. 면접 품질, 성격, 감정을 평가하지 않습니다.
모든 데이터는 브라우저에서만 처리되며, 서버로 전송되지 않습니다.
```
