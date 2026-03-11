# 기준값 검증 및 근거 문서

이 문서는 face-mark SDK의 모든 임계값/가중치에 대한 학술적/실무적 근거를 기록한다.
기준값 변경 시 반드시 이 문서를 함께 업데이트할 것.

---

## 1. EAR (Eye Aspect Ratio)

### 현재값
- `DEFAULT_EAR_THRESHOLD`: **0.20**
- `EAR_BASELINE_RATIO`: **0.70** (캘리브레이션 baseline의 70%)

### 근거
| 출처 | EAR 임계값 | 비고 |
|------|-----------|------|
| Soukupová & Čech (2016) 원논문 | 0.2 | dlib 68-landmark 기준 |
| PyImageSearch (Adrian Rosebrock) | 0.3 | dlib 기반, 가장 많이 fork됨 |
| e-candeloro/Driver-State-Detection | 0.15 | MediaPipe 기반, 캘리브레이션 사용 |
| LearnOpenCV MediaPipe tutorial | ~0.21 | MediaPipe 기반 |
| 20인 실험 연구 (ScienceDirect) | 0.225 | 안경/조명 변수 포함 |
| IRJAEH 논문 | 0.18 | 최적 성능 |

**범위**: 0.15~0.30. MediaPipe 기준 0.20~0.25가 다수.
**결정 근거**: 0.20은 원논문 값이며 MediaPipe 범위 중앙. 캘리브레이션으로 개인차 보정.

### 캘리브레이션 방식 비교
- 고정 임계값: 간단하지만 개인차(눈 크기, 인종)에 취약
- baseline 비율 방식 (우리 방식): baseline의 70% 이하 = 눈 감김. 개인차 자동 보정.
- erlendskinnemoen DMS: `threshold = open - (open - closed) * 0.8` — 열린 눈과 감은 눈 둘 다 캘리브레이션

---

## 2. PERCLOS

### 현재값
- `PERCLOS_NORMALIZATION_MAX`: **0.30** (점수 정규화 상한)
- 윈도우: **60초** (`DEFAULT_WINDOW_SIZE_SECONDS`)
- 방식: P80 (80% 이상 눈 감김 프레임 비율)

### 근거
| 출처 | PERCLOS 기준 | 분류 |
|------|------------|------|
| NHTSA/FHWA P80 표준 (Dinges 1998) | 공식 정의 | P80이 PVT와 최고 상관 |
| PMC 9323611 | <0.15 정상, 0.15~0.30 피로, >0.30 졸음 | 3단계 분류 |
| PMC 10108649 | >=0.15 피로 경고 | 초기 경고 |
| e-candeloro DMS | 0.20 | 60초 윈도우 |
| Multimodal Fatigue Detection | 0.38 | 150프레임 윈도우 |

**결정 근거**:
- 이전 정규화 상한 0.4 → **0.3으로 하향**
- 이유: NHTSA 기준 0.30이면 이미 졸음 상태. 0.3에서 perclos 가중치 35%가 만점(35점)이 되어야 점수가 적절히 반응함.
- 윈도우 60초는 NHTSA 표준과 일치.

---

## 3. 깜빡임 파라미터

### 현재값
- `BLINK_MIN_DURATION_MS`: **80ms** (노이즈 필터)
- `BLINK_MAX_DURATION_MS`: **500ms** (microsleep 경계)

### 근거
| 파라미터 | 값 | 출처 |
|---------|---|------|
| 정상 깜빡임 평균 | 100-150ms | UCL 연구, ARVO |
| 정상 깜빡임 범위 | 100-400ms | 복수 연구 |
| 졸음 깜빡임 평균 | ~658ms | PMC 6760410 (71% 민감도/특이도) |
| microsleep 기준 | >500ms | 복수 DMS 연구 |
| 정상 빈도 | 15-20회/분 | 의학 문헌 합의 |

**결정 근거**:
- 이전 최소 50ms → **80ms로 상향**: 정상 깜빡임이 100ms부터이므로, 80ms 미만은 센서 노이즈
- 최대 500ms 유지: 500ms 이상은 운전 문헌에서도 microsleep 지표로 확립됨

---

## 4. MAR (하품)

### 현재값
- `MAR_YAWN_THRESHOLD`: **0.50**
- `YAWN_MIN_DURATION_MS`: **2000ms** (2초)

### 근거
| 출처 | MAR 임계값 | 비고 |
|------|-----------|------|
| LearnOpenCV MediaPipe | 0.75 | 높은 기준 (false positive 최소화) |
| 일반적 논문 | 0.5 | 중간 기준 |
| PMC 11479241 | 0.65 | CNN 기반 |
| 말하기 vs 하품 | <0.4 vs >0.5 | 0.4 이하는 주로 말하기 |

**결정 근거**:
- 이전 0.6 → **0.5으로 하향**: 0.6은 실제 하품을 놓칠 위험. 0.5는 말하기(0.3~0.4)와 구분 가능.
- 최소 지속시간 1초 → **2초로 상향**: 생리학적 하품은 4-7초. 2초 미만은 말하기/한숨. false positive 방지.

---

## 5. 졸음 가중치

### 현재값
| 지표 | 가중치 | 변경 |
|------|--------|------|
| PERCLOS | 35% | 유지 |
| Blink Duration | 20% | 유지 |
| Blink Frequency | **10%** | 15→10 하향 |
| Yawn Frequency | 15% | 유지 |
| Head Nod Frequency | **20%** | 15→20 상향 |

### 근거
- **PERCLOS 35%**: NHTSA 연구에서 졸음 예측 최강 지표로 검증. 유지.
- **Blink Duration 20%**: 졸음 시 깜빡임 지속시간이 뚜렷이 증가 (VTI 연구). 유지.
- **Blink Frequency 10%→하향**: 연구에서 졸음 시 빈도 변화가 미미 (16.3→15.8/min). 일부는 보상적으로 증가. 신뢰성 낮아 가중치 축소.
- **Yawn Frequency 15%**: 하품이 각성 반응(arousal)일 수 있다는 역설적 연구 존재. 그러나 빈도 증가는 피로 지표로 유효. 유지.
- **Head Nod 20%→상향**: 고개 떨굼은 의식 수준 저하의 명확한 행동 지표. 관찰자도 쉽게 인지. 가중치 상향.

---

## 6. 시선/집중도

### 현재값
| 파라미터 | 값 | 변경 |
|---------|---|------|
| `ATTENTION_YAW_THRESHOLD` | 30° | 유지 |
| `ATTENTION_PITCH_THRESHOLD` | 25° | 유지 |
| `ATTENTION_GAZE_THRESHOLD` | 0.6 | 유지 |

### 근거
| 출처 | Yaw 기준 | Pitch 기준 | 비고 |
|------|---------|----------|------|
| e-candeloro DMS | 20° | 20° | 운전 시나리오 (엄격) |
| erlendskinnemoen DMS | 30° | 30° | MediaPipe 기반 |
| vardanagarwal Proctoring-AI | 48° | 48° | 시험 감독 (느슨) |
| Euro NCAP 2024 | 세분화된 gaze zone | - | 10초/30초 윈도우 |
| yptheangel attention-monitor | 30° | - | 교육용 |

**결정 근거**:
- 교육/면접은 운전(20°)보다 여유있고, 시험(48°)보다는 엄격해야 함.
- 30°/25°는 중간 지점으로 적절. 교육 시나리오에서 자연스러운 고개 움직임 허용.
- 설정 가능하게 열어두었으므로 소비자가 조정 가능.

---

## 7. 고개 떨굼 (Head Nod)

### 현재값
- pitch 변화: >10° (500ms 내)
- 복귀: 1500ms 내

### 근거
| 출처 | 기준 | 비고 |
|------|------|------|
| Springer (EAR+MAR+Head Pose) | 30° | 졸음 상태 기준 |
| e-candeloro DMS | 20° | 지속 시간 기반 |
| glob-jam 실측 | 10° | 빠른 감지, 민감 |

**향후 조정 가능**: 현재 10°는 민감한 편. false positive 발생 시 15~20°로 상향 검토.

---

## 변경 이력

| 날짜 | 항목 | 이전값 | 변경값 | 이유 |
|------|------|--------|--------|------|
| 2026-03-10 | MAR_YAWN_THRESHOLD | 0.6 | 0.5 | 논문 범위 0.4-0.5 중심, 실제 하품 놓침 방지 |
| 2026-03-10 | YAWN_MIN_DURATION_MS | 1000 | 2000 | 생리학적 하품 4-7초, false positive 방지 |
| 2026-03-10 | BLINK_MIN_DURATION_MS | 50 | 80 | 정상 깜빡임 100ms+, 센서 노이즈 필터 |
| 2026-03-10 | PERCLOS_NORMALIZATION_MAX | 0.4 (암묵적) | 0.3 | NHTSA P80 기준 0.30=졸음, 정규화 맞춤 |
| 2026-03-10 | DROWSINESS_WEIGHTS.blinkFrequency | 15 | 10 | 졸음 시 빈도 변화 미미 (연구 근거) |
| 2026-03-10 | DROWSINESS_WEIGHTS.headNodFrequency | 15 | 20 | 명확한 행동 지표, 가중치 상향 |
