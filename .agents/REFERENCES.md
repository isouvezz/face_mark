# 오픈소스 및 학술 레퍼런스

## 채택 (직접 의존)

### @mediapipe/tasks-vision
- **역할**: 핵심 ML 엔진. Face Landmarker 제공.
- **npm**: `@mediapipe/tasks-vision` (v0.10.32+)
- **주간 다운로드**: 120만+
- **문서**: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
- **제공 기능**:
  - 478개 3D 얼굴 랜드마크 (정규화 좌표)
  - 52개 블렌드셰이프 점수 (표정 계수)
  - 4x4 얼굴 변환 행렬 (head pose)
  - GPU delegate (WebGL)
  - IMAGE / VIDEO running mode
- **라이선스**: Apache 2.0
- **사용 위치**: provider-mediapipe 패키지

## 옵션 (확장 시 도입)

### @vladmandic/human
- **역할**: 감정 인식(emotion), 홍채 분석, 제스처 인식 확장 시 도입
- **GitHub**: https://github.com/vladmandic/human (~2,900 stars)
- **npm**: `@vladmandic/human` (v3.3.6)
- **제공 기능**:
  - 얼굴 감지 + 감정 예측 (happy, sad, angry, disgusted, surprised, fearful, neutral)
  - 홍채/시선 추적
  - 나이/성별 추정
  - 손/제스처 인식
  - 신체 자세 추적
  - 모델 on-demand 로딩 (필요한 것만)
- **라이선스**: MIT
- **사용 위치**: plugin-human 패키지 (v2)
- **참고**: glob-jam에서 이미 감정 인식용으로 사용 중 (@vladmandic/human v2.6.5)

### kalidokit
- **역할**: 블렌드셰이프/운동학 해석기. MediaPipe 원시 랜드마크 → euler rotation + blendshape
- **GitHub**: https://github.com/yeemachine/kalidokit
- **npm**: `kalidokit`
- **사용 가능성**: expression analyzer에서 랜드마크→표정 변환 로직 대체/보완

### webgazer
- **역할**: 보조 시선 추적. 브라우저 전용 웹캠 기반 gaze prediction.
- **GitHub**: https://github.com/brownhci/WebGazer
- **npm**: `webgazer`
- **사용 가능성**: attention analyzer 보강, 면접 시 화면 응시 정밀 측정
- **주의**: 2026년 이후 업데이트 보장 없음

## 참고만 (코드 참조, 의존하지 않음)

### face-api.js / @vladmandic/face-api
- **상태**: 원본(justadudewhohacks)은 4년+ 방치, vladmandic fork는 아카이브됨
- **참고 가치**: 얼굴 인식 API 설계 패턴, descriptor 기반 매칭 아이디어
- **의존 금지**: 유지보수 중단됨

### IliaLarchenko/Interviewer
- **GitHub**: https://github.com/IliaLarchenko/Interviewer (~1,800 stars)
- **스택**: Python + LLM + STT/TTS
- **참고 가치**: 음성 기반 면접 AI 아키텍처, 프롬프트 설계
- **관련성**: 향후 음성 분석 확장 시 참고

### Tameyer41/Liftoff
- **GitHub**: https://github.com/Tameyer41/liftoff (~1,400 stars)
- **스택**: Next.js + Whisper + GPT-3.5
- **참고 가치**: 프론트엔드 면접 UI 구조, 영상→음성→피드백 파이프라인

### MorphCast AI SDK
- **GitHub**: https://github.com/MorphCast/ai-sdk-js
- **상태**: 유료 라이선스 필수
- **참고 가치**: 브라우저 전용 감정 AI SDK의 API 설계, 이벤트 패턴
- **채택 불가**: 라이선스 비용

### LibreFace
- **GitHub**: https://github.com/ihp-lab/LibreFace
- **논문**: WACV 2024
- **참고 가치**: Action Unit(AU) 기반 표정 분석 학술 접근법
- **채택 불가**: Python/C# 전용, JS 구현 없음

## 학술 논문

### 졸음 감지

| 논문 | 핵심 내용 | 활용 |
|------|----------|------|
| Soukupová & Čech (2016), "Real-Time Eye Blink Detection using Facial Landmarks" | EAR(Eye Aspect Ratio) 공식 정의. 6개 눈 랜드마크 기반. | EAR 계산 공식의 원천 |
| Wierwille et al., NHTSA Drowsiness Research | PERCLOS(Percentage of Eye Closure) 정의. 80% 눈 감김 기준. | PERCLOS 계산 기준 |
| arXiv:2511.13618 (2025), MediaPipe EAR-based Drowsiness Detection | MediaPipe 랜드마크 기반 EAR로 졸음 감지. 20-25fps, <1초 알람 지연. | MediaPipe + EAR 조합 검증 |

### 표정/감정 인식

| 논문/자료 | 핵심 내용 | 활용 |
|----------|----------|------|
| FACS (Facial Action Coding System), Ekman & Friesen | 44개 Action Unit으로 얼굴 움직임 코딩. | 블렌드셰이프 → 표정 매핑의 이론적 기반 |
| MediaPipe Blendshape V2 spec | 52개 ARKit 호환 블렌드셰이프 정의. | 블렌드셰이프 인덱스/이름 참조 |

### 시선/집중도

| 논문/자료 | 핵심 내용 | 활용 |
|----------|----------|------|
| WebGazer (Papoutsaki et al., 2016) | 브라우저 기반 시선 추적 알고리즘. | 시선 추적 보조 참고 |

## 제네시스랩 레퍼런스

### 공개 정보 기반 기능 분석

제네시스랩 면접 AI 시스템에서 확인된 기술 요소:
- **Eye gaze tracking**: 시선 방향 분석
- **Head pose estimation**: 머리 자세 추정
- **Facial expression recognition**: 7개 기본 표정 분류
- **Age/gender estimation**: 나이/성별 추정
- **Voice tone analysis**: 음성 톤 분석 (향후 확장 영역)
- **Prediction & Analysis**: 행동 신호 기반 종합 분석

### 우리의 차별점

| 제네시스랩 접근 | face-mark 접근 |
|---------------|---------------|
| 블랙박스 종합 점수 | 개별 신호 투명 출력 |
| 감정 라벨 ("자신감", "긴장") | 물리적 관측값 (smile: 0.4, browTension: 0.7) |
| 서버 사이드 모델 | 클라이언트 사이드 (프라이버시) |
| 닫힌 SDK | 오픈 플러그인 구조 |

## 라이선스 호환성

| 라이브러리 | 라이선스 | 호환성 |
|-----------|---------|--------|
| @mediapipe/tasks-vision | Apache 2.0 | 상업적 사용 가능, 고지 필요 |
| @vladmandic/human | MIT | 제한 없음 |
| kalidokit | MIT | 제한 없음 |
| webgazer | GPL v3 | 주의: copyleft. 링크 방식에 따라 전체 코드 GPL 적용 가능 |

webgazer는 GPL이므로 직접 번들링 시 라이선스 전파 위험. 사용 시 별도 패키지로 격리 필요.
