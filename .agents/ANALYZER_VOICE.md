# Voice Analyzer 개발 가이드

## 패키지 정보
- **위치**: `packages/analyzer-voice/`
- **이름**: `@face-mark/analyzer-voice`
- **역할**: 마이크 오디오에서 물리적 음성 신호를 실시간 추출

## 아키텍처

### 기존 face-mark와의 차이
Voice는 `Analyzer<T>` 인터페이스를 구현하지 않는다. 이유:
- `Analyzer.analyze()`는 `FrameFeatures`(영상 데이터)를 입력으로 받음
- 음성은 별도 데이터 소스 (MediaStream audio track)
- 독립적인 `VoiceProcessor` 클래스로 구현

### 데이터 파이프라인
```
MediaStream (audio track)
  → AudioContext + AnalyserNode
  → setInterval (200ms = 5Hz, face-mark와 동일)
  → getFloatTimeDomainData()
  → 각 분석 모듈 실행
  → VoiceResult emit
```

### 타임스탬프 동기화
- `performance.now()` 사용 (face-mark과 동일)
- `interview-coach` 패키지가 두 파이프라인을 타임스탬프로 병합

## 모듈 구성

| 파일 | 기능 |
|------|------|
| `audioCapture.ts` | AudioContext + AnalyserNode 생성/해제 |
| `volume.ts` | RMS 볼륨, 볼륨 일관성 (CV 기반) |
| `vad.ts` | 에너지 기반 VAD (Voice Activity Detection) |
| `pitch.ts` | Autocorrelation 기반 F0 추정 + parabolic interpolation |
| `pace.ts` | Amplitude envelope peak counting → 음절 속도 근사 |
| `pause.ts` | 침묵 추적, 긴 침묵 카운트 |
| `VoiceProcessor.ts` | 메인 클래스, 모든 모듈 오케스트레이션 |

## VoiceResult 필드

| 필드 | 타입 | 설명 |
|------|------|------|
| `ts` | number | performance.now() 타임스탬프 |
| `isSpeaking` | boolean | 현재 발화 중 여부 |
| `volume` | number | RMS 볼륨 (0-1) |
| `volumeConsistency` | number | 볼륨 일관성 (0-1, 1=일정) |
| `pitchHz` | number | 기본 주파수 (0=무성음) |
| `pitchVariance` | number | 피치 분산 (0-1, 낮을수록 안정) |
| `syllableRate` | number | 추정 음절 속도 (syllables/min) |
| `currentSilenceMs` | number | 현재 침묵 지속시간 |
| `longPauseCount` | number | 윈도우 내 긴 침묵 횟수 |
| `speakingRatio` | number | 발화 비율 (0-1) |

## 피치 추정 알고리즘
- 방법: Autocorrelation + parabolic interpolation
- 범위: 60-500 Hz (인간 음성)
- 조건: RMS > 0.01이고 correlation > 0.3일 때만 유성음 판정
- 한계: 노이즈 환경에서 부정확할 수 있음. YIN으로 업그레이드 가능.

## 음절 속도 추정
- STT 없이 순수 클라이언트 사이드
- Amplitude envelope의 peak counting으로 근사
- 한계: 정확한 WPM이 아닌 근사값. 문서에 명시.

## 법적 준수
- 출력은 물리적 측정값만 (Hz, RMS, 비율)
- "긴장된 목소리", "자신감 있는 톤" 등 감정/성격 라벨 절대 금지
- EU AI Act Art 5(1)(f) 해당 없음 (자기 연습 도구, 감정 추론 아님)
