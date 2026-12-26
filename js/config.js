// ─────────────────────────────────────────────────────────────
//  딱! 홈런 설정 — 숫자만 바꿔서 규칙·난이도를 조절할 수 있어요
// ─────────────────────────────────────────────────────────────

// 온라인 랭킹 (Supabase) — 와르르 캐치·뻥! 승부차기와 같은 프로젝트. 둘 다 비워두면 "우리 기기 기록"만 동작합니다.
// 키는 publishable(anon) 키: 원래 브라우저에 공개되는 값이고, 보안은 서버 쪽 RLS·검증 함수가 담당합니다.
// ⚠ service_role / secret 키는 절대 넣지 마세요. 처음 한 번 supabase/schema.sql 을 SQL Editor 에서 실행해야 켜집니다.
export const ONLINE = Object.freeze({
  SUPABASE_URL: 'https://hofykldrsauhmwepehnf.supabase.co',
  SUPABASE_KEY: 'sb_publishable_JzCBAjrAhOgG9ZOqKhwz4Q_92R80GrW',
});

// 사람 인식 엔진·모델 (이 폴더에 같이 들어 있어 외부 서버를 부르지 않습니다)
export const PATHS = Object.freeze({
  BUNDLE: 'vendor/mediapipe/vision_bundle.mjs',
  WASM: 'vendor/mediapipe/wasm',
  POSE_MODELS: { full: 'models/pose_landmarker_full.task', lite: 'models/pose_landmarker_lite.task' },
});

// 카메라 모드 화면 (16:9 고정). 폰 모드는 폰 화면에 맞춰 늘어남 (짧은 쪽 = 720)
export const SCREEN = Object.freeze({ W: 1280, H: 720 });

// 야구장 (미터)
export const FIELD = Object.freeze({
  MOUND_Z: 18.44,          // 투수판까지 거리
  RELEASE: [0.25, 1.95, 17.2], // 투수가 공을 놓는 곳 (x, 높이, 거리)
  ZONE: { halfW: 0.30, bottom: 0.48, top: 1.08 }, // 스트라이크존 (게임용으로 조금 넓게)
  CATCH_Z: -0.55,          // 포수 미트 위치
  BALL_R: 0.06,            // 공 반지름 (TV에서 잘 보이게 실제보다 크게)
  FENCE_LINE: 92,          // 담장 거리: 파울라인 쪽
  FENCE_CENTER: 112,       //            가운데
  FENCE_H: 3.2,
  FAIR_DEG: 41,            // 친 공은 무조건 이 각도 안(페어 지역)으로
  MAX_DIST: 140,           // 한 방 최대 비거리(m) — 랭킹 서버도 145m 넘는 기록은 받지 않음
  GRAVITY: 9.8,
});

// 선수 종류 — '치는 사람'·'던지는 사람' 기준으로 각각 적용
//  · 던질 때
//    throwMin: 이 속도(어깨 폭/초) 넘게 팔을 휘두르면 던짐 · throwMax: 이 속도면 가장 빠른 공
//    powerFloor: 아주 약하게 던져도 이만큼은 나감 (0~1) · aimPull: 던질 곳을 가운데로 끌어오는 정도 (0 = 그대로, 1 = 무조건 한가운데)
//    kmh: 화면에 보이는 구속 범위
//  · 칠 때 (공이 오는 속도는 '치는 사람' 기준)
//    flight: 공이 홈까지 오는 시간(초) [가장 느린 공, 가장 빠른 공]
//    swingMin / swingMax: 배트(손) 휘두르는 속도 — 이 아래는 스윙 아님 / 이 위는 가장 센 스윙
//    early / late: 공이 홈 앞·뒤로 이만큼(m) 지나는 동안 휘두르면 맞음 → 빠른 공일수록 맞히기 어려움
//    heightK: 배트 높이가 공 높이와 다를 때 영향 (0 = 상관없음) · heightMiss: 높이 차이가 이보다 크면 헛스윙
//    evMin / evMax: 맞은 공 속도(m/s) 약하게 ~ 가장 세게 → 비거리
//    assist: 공이 올 곳·타이밍 동그라미 보여 주기
export const LEVELS = Object.freeze({
  adult: {
    label: '어른', emoji: '🧑',
    throwMin: 5.5, throwMax: 17, powerFloor: 0.05, aimPull: 0, kmh: [70, 150],
    flight: [1.5, 0.78], swingMin: 5.5, swingMax: 17, early: 1.9, late: 1.5, heightK: 1, heightMiss: 1.3, evMin: 17, evMax: 45, assist: false,
  },
  kid: {
    label: '어린이', emoji: '🧒',
    throwMin: 3.2, throwMax: 11, powerFloor: 0.3, aimPull: 0.55, kmh: [40, 95],
    flight: [2.3, 1.65], swingMin: 3.2, swingMax: 11, early: 2.9, late: 2.3, heightK: 0.25, heightMiss: 9, evMin: 22, evMax: 41, assist: true,
  },
  cpu: {
    label: '컴퓨터', emoji: '🤖',
    throwMin: 5, throwMax: 16, powerFloor: 0.2, aimPull: 0, kmh: [80, 145],
    flight: [1.5, 0.8], swingMin: 5, swingMax: 16, early: 1.9, late: 1.5, heightK: 1, heightMiss: 1.3, evMin: 17, evMax: 44, assist: false,
  },
});

export const RULES = Object.freeze({
  INNINGS: [1, 2, 3],      // 몇 회까지 (시작 화면에서 고름)
  DEFAULT_INNINGS: 2,
  STRIKES: 3,              // 헛스윙 + 포수가 받은 공 합쳐서 3개면 아웃
  RESET_ON_HIT: false,     // false = 안타를 쳐도 스트라이크 그대로 (스트라이크 3개 될 때까지 계속 침) / true = 진짜 야구처럼 다음 타석
  OUTS: 3,                 // 아웃 3개면 공수교대
  CAMERA_MAX_PITCH: 12,    // 📺 카메라: 3아웃 전이라도 공을 이만큼 던지면 공수교대 (잘 맞혀서 한 회가 끝없이 길어지지 않게). 0 = 제한 없음
  COUNTDOWN_SEC: 3,
  WINDUP_HINT_SEC: 7,      // 투수가 이 시간 동안 안 던지면 안내
  WINDUP_AUTO_SEC: 12,     //            이 시간이 지나면 자동으로 살살 던짐
  CALL_PAUSE_SEC: 1.5,     // 스트라이크·아웃 판정 뒤 다음 공까지
  HIT_PAUSE_SEC: 2.3,      // 공이 떨어진 뒤 다음 타자까지
  CHANGE_SEC: 2.6,         // 공수교대 안내 시간
  ABSENT_PAUSE_MS: 2000,   // 선수가 이 시간 동안 안 보이면 자동 일시정지
  RETURN_MS: 700,          // 다시 보이고 이만큼 지나면 이어서
  CAMERA_LAG: 0.05,        // 카메라가 찍고 인식이 시작되기까지(초). 동작 시각은 '인식을 시작한 순간' 기준이라 인식이 느려도 안 밀림
  TOUCH_LAG: 0.03,         // 📱 손가락 터치 지연(초)
  HIT_STOP: [0.05, 0.14],  // 맞는 순간 멈칫하는 시간(초): 약하게 ~ 세게 → 타격감
  SHAKE: [4, 18],          // 맞는 순간 화면 흔들림(px)
  // 📱 폰 모드
  TOUCH_THROW: [700, 5200], // 손가락 쓸어내리는 속도(px/s): 이 이상이면 던짐 ~ 가장 빠른 공
  TOUCH_TAP_POWER: 0.62,   //    톡 치면 이 세기, 옆으로 휙 쓸면 더 세게
  TOUCH_SWIPE: [600, 4200], //   휙 쓰는 속도(px/s) 보통 ~ 가장 셈
  TOUCH_SWIPE_MS: 90,      //    톡 누른 뒤 이 시간 동안 손가락 움직임으로 세기를 봄
});

// 📺 카메라 동작 알아보기 (길이 = 어깨 폭, 빠르기 = 어깨 폭/초)
//  travel: 손이 이만큼은 움직여야 · within: 이 시간(ms) 안에 · speed: 이 빠르기 이상으로 · straight: 정해진 방향이 전체 움직임에서 차지하는 정도
//  from:   던지기 = 어깨선에서 이만큼 아래까지는 '들어 올린 손'으로 봄(-는 어깨보다 위) / 휘두르기 = 몸 가운데에서 이만큼은 바깥에서 시작
//  follow: 알아본 뒤 이 시간(ms) 더 따라가서 가장 빠른 순간·멈춘 높이를 찾음
export const GESTURE = Object.freeze({
  throw: {
    adult: { travel: 0.8, within: 450, speed: 3.6, straight: 0.55, from: 0.1, follow: 170 },
    kid: { travel: 0.55, within: 500, speed: 2.4, straight: 0.4, from: 0.3, follow: 170 },
  },
  swing: {
    adult: { travel: 0.8, within: 320, speed: 4.5, straight: 0.6, from: 0.3, follow: 80 },
    kid: { travel: 0.55, within: 380, speed: 2.8, straight: 0.45, from: 0.2, follow: 80 },
  },
});

// 📺 카메라로 칠 때 봐주기 (TV 미러링은 화면이 얼마나 늦는지 집마다 달라서 폰 모드보다 넉넉하게)
export const CAMERA_BAT = Object.freeze({
  slow: 1.15,                                       // 공이 날아오는 시간을 이만큼 늘림
  window: { adult: [0.24, 0.20], kid: [0.42, 0.36] }, // 맞는 시간(초): 일찍 · 늦게. 빠른 공이라도 이보다 좁아지지 않음
  practice: { adult: 0.2, kid: 0 },                 // 맞는 시간보다 이만큼(초) 넘게 일찍 움직인 건 '방망이 준비'로 보고 헛스윙으로 안 침
  heightK: 0.5,                                     // 손 높이가 공과 달라도 뜬공·땅볼이 될 뿐 헛스윙은 아님
  learn: { max: 0.3, min: -0.1, keep: 8 },          // 늘 늦거나 빠르면 그만큼 판정을 옮겨 줌 (최근 스윙 keep번의 가운데 값)
});

// 화면 지연 보정 (설정에서 고름): TV가 늦게 보이면 사람이 그만큼 늦게 휘두르니까 판정을 늦춰 줌
export const DISPLAY_LAG = Object.freeze({
  small: { sec: 0.03, label: '작게 (폰 화면·유선 연결)' },
  normal: { sec: 0.09, label: '보통' },
  big: { sec: 0.16, label: '크게 (무선 미러링이 많이 늦을 때)' },
});

export const SIDE_COLORS = Object.freeze(['#4d96ff', '#ff6b6b']);
export const SIDE_LABELS = Object.freeze(['왼쪽', '오른쪽']);

// 인식 화질: 카메라 프레임을 이 크기로 줄여서 좌우 반쪽씩 따로 자세 인식
export const QUALITY = Object.freeze({
  best: { w: 960, h: 540, pose: 'full', label: '최고 (정확, 최신 폰)' },
  high: { w: 768, h: 432, pose: 'lite', label: '고화질' },
  normal: { w: 640, h: 360, pose: 'lite', label: '표준' },
  low: { w: 512, h: 288, pose: 'lite', label: '절전' },
});
