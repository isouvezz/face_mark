# 법적 가이드라인 및 컴플라이언스

## 이 문서의 목적

face-mark SDK 개발 시 반드시 준수해야 하는 법적/윤리적 제약을 정리한다.
모든 에이전트는 코드 작성 시 이 가이드라인을 참조해야 한다.

---

## 1. EU AI Act

### 적용 조항: Article 5(1)(f) - 금지된 AI 관행

> **workplace와 education institutions에서 자연인의 감정을 추론(infer)하는 AI 시스템은 금지된다.**

- 적용 시작: 2025년 2월 2일
- 예외: 의료/안전 목적 (졸음 감지는 안전 목적으로 예외 가능성 있음)

### SDK 설계 원칙

**허용:**
- 물리적 관측값 출력 (EAR, MAR, 블렌드셰이프 수치, head pose 각도)
- 졸음 점수 (안전/건강 목적, 감정 추론이 아님)
- 시선 이탈 비율 (행동 측정)
- 표정 근육 변화량 (물리적 측정)

**금지:**
- 감정 라벨 출력 ("happy", "sad", "angry", "nervous", "confident")
- 성격 판단 ("내향적", "외향적")
- 적합성 점수 ("면접 적합도 72점")
- 신뢰도/진실성 판단 ("거짓말 가능성 높음")

### 코드 레벨 규칙

```typescript
// NEVER DO THIS in core/analyzers:
return { emotion: "happy", confidence: 0.8 };        // 감정 추론
return { personality: "introverted" };                 // 성격 판단
return { interviewScore: 72 };                         // 적합성 점수
return { trustworthiness: 0.3 };                       // 신뢰도 판단

// DO THIS instead:
return { smile: 0.42, browTension: 0.18 };             // 물리적 관측
return { drowsinessScore: 65, perclos: 0.35 };         // 안전 지표
return { gazeOffscreenRatio: 0.15, headYaw: -12.3 };   // 행동 측정
```

### emotion 플러그인 (plugin-human)

- **기본값은 반드시 OFF**
- 활성화 시 소비자가 명시적으로 opt-in해야 함
- 활성화 시 경고 메시지/로그 출력 권장
- 교육 목적 사용 시 EU AI Act 예외 조건 확인 필요

```typescript
// plugin-human 활성화 시
if (config.emotion?.enabled) {
  console.warn(
    '[face-mark] Emotion inference is enabled. ' +
    'EU AI Act Article 5(1)(f) prohibits emotion inference in workplace/education. ' +
    'Ensure your use case qualifies for an exemption.'
  );
}
```

---

## 2. EEOC (미국 고용평등위원회) AI 가이드라인

### 적용 맥락

EEOC는 AI 기반 채용/면접 도구에 대해 차별 리스크를 경고.
영상 면접 소프트웨어가 말투, 패턴을 분석해 능력을 추론하거나
낮은 점수를 부여하는 사례를 차별 위험 예시로 제시.

### SDK 설계 원칙

- 면접 "합격/불합격" 판정 기능을 SDK에 내장하지 않는다
- "면접 점수", "커뮤니케이션 능력 점수" 같은 종합 판정을 만들지 않는다
- 원시 신호만 내보내고, 해석/판정은 소비자 앱의 책임으로 명시한다

---

## 3. 개인정보 보호

### GDPR / 한국 개인정보보호법 관련

face-mark SDK는 **클라이언트 사이드 전용**이므로:
- 영상 데이터가 서버로 전송되지 않음 (SDK 범위 내)
- 얼굴 데이터(랜드마크, 블렌드셰이프)는 메모리에서만 처리
- 영구 저장 기능 없음 (destroy 시 모든 데이터 제거)

### SDK가 보장해야 할 것

1. **데이터 최소 수집**: 분석에 필요한 최소한의 데이터만 처리
2. **메모리 전용**: 파일 시스템/로컬 스토리지에 얼굴 데이터 저장 금지
3. **완전 삭제**: destroy() 호출 시 모든 버퍼/캐시 제거
4. **투명성**: 어떤 데이터를 수집하는지 문서화

### 소비자 앱 책임 (SDK 범위 밖)

- 분석 결과를 서버로 전송할 때의 동의 획득
- 결과 데이터 보관 정책
- 사용자에게 분석 사실 고지
- 분석 거부 옵션 제공

---

## 4. 라이선스 준수

### Apache 2.0 (@mediapipe/tasks-vision)
- 상업적 사용 가능
- 수정 코드 공개 의무 없음
- **NOTICE 파일 포함 의무**: 배포 시 MediaPipe 라이선스 고지
- 특허 라이선스 포함

### MIT (@vladmandic/human, kalidokit)
- 사실상 제한 없음
- 저작권 고지만 포함하면 됨

### GPL v3 (webgazer) - 주의
- copyleft: 링크 시 전체 코드에 GPL 적용 가능
- **직접 번들링 금지**: 별도 패키지로 격리하거나 dynamic import
- 사용 시 법무팀 검토 권장

---

## 5. 문서화 의무

SDK README 또는 문서에 반드시 포함할 내용:

1. SDK가 수집/처리하는 데이터 목록
2. 데이터가 클라이언트에서만 처리됨을 명시
3. EU AI Act 관련 경고 (emotion 기능 사용 시)
4. 오픈소스 라이선스 고지 (NOTICE 파일)
5. "이 SDK는 판정/결정을 내리지 않으며, 모든 해석은 소비자의 책임"임을 명시

---

## 체크리스트 (코드 리뷰 시)

- [ ] 감정 라벨("happy", "sad" 등)이 core/analyzer에서 출력되지 않는가?
- [ ] 종합 판정 점수("면접 점수", "적합도")가 없는가?
- [ ] emotion 기능의 기본값이 OFF인가?
- [ ] destroy() 시 모든 메모리 데이터가 정리되는가?
- [ ] 파일 시스템/로컬 스토리지에 얼굴 데이터를 저장하지 않는가?
- [ ] NOTICE 파일에 MediaPipe 라이선스가 포함되어 있는가?
- [ ] GPL 라이브러리(webgazer)가 직접 번들링되지 않았는가?
