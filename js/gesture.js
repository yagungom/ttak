// 팔 동작 알아보기 (던지기·휘두르기) — 카메라로 찾은 두 손의 위치를 시간 순서로 모아서 판정
//  · 어느 손이든 됨: 던지거나 휘두른 손을 스스로 찾음
//  · 한 장면씩의 빠르기가 아니라 '짧은 시간 동안 손이 얼마나 갔나'로 봄 → 인식이 느린 폰(초당 7~8번)에서도 놓치지 않음
//  · 길이는 모두 몸 크기(어깨 폭)를 1로 잼 → 아이·어른, 가까이·멀리 서도 같은 기준
//    u = 몸 가운데에서 옆으로 떨어진 정도, v = 어깨선에서 아래로 내려온 정도 (위쪽이면 -)
import { GESTURE } from './config.js';

const KEEP_MS = 700;   // 이만큼의 움직임을 기억
const SEG_MS = 45;     // 빠르기는 적어도 이만큼 떨어진 두 순간으로 잼 (손 떨림에 속지 않게)
const GAP_MS = 350;    // 손이 이보다 오래 안 보이면 이어진 동작으로 안 봄

export class ArmReader {
  constructor() { this.reset(); }
  reset() { this.hist = [[], []]; this.cap = null; }
  clearHand(i) { this.hist[i] = []; if (this.cap?.hand === i) this.cap = null; }

  // 손 하나의 새 위치. body = { x, shY, scale }
  add(i, t, x, y, body) {
    const S = this.hist[i], last = S[S.length - 1];
    if (last && (t <= last.t || t - last.t > GAP_MS)) this.clearHand(i);
    const H = this.hist[i];
    H.push({ t, x, y, u: (x - body.x) / body.scale, v: (y - body.shY) / body.scale });
    while (H.length && t - H[0].t > KEEP_MS) H.shift();
  }

  // 마지막 순간의 움직임: { sp 빠르기(어깨 폭/초), dv 아래로 간 정도, t 그 움직임의 가운데 시각 }
  _last(i) {
    const H = this.hist[i], c = H[H.length - 1];
    for (let k = H.length - 2; k >= 0; k--) {
      const s = H[k], ms = c.t - s.t;
      if (ms >= SEG_MS || k === 0) return { sp: Math.hypot(c.u - s.u, c.v - s.v) / Math.max(ms, SEG_MS) * 1000, dv: c.v - s.v, t: (c.t + s.t) / 2 };
    }
    return null;
  }

  // 던지기: 어깨 위에 있던 손이 아래로 / 휘두르기: 몸 바깥에 있던 손이 가운데 쪽으로
  _start(i, kind, g) {
    const H = this.hist[i], c = H[H.length - 1];
    let best = null;
    for (let k = H.length - 2; k >= 0; k--) {
      const s = H[k], ms = c.t - s.t;
      if (ms > g.within) break;
      const du = c.u - s.u, dv = c.v - s.v, len = Math.hypot(du, dv);
      const go = kind === 'throw' ? dv : Math.abs(du);
      if (go < g.travel || go < len * g.straight) continue;
      if (kind === 'throw' ? s.v > g.from : Math.abs(s.u) < g.from || du * s.u > 0) continue;
      const sp = go / Math.max(ms, SEG_MS) * 1000;
      if (sp >= g.speed && (!best || sp > best.sp)) best = { sp, k };
    }
    return best;
  }

  // 새 위치를 넣은 뒤 부름. 동작이 끝나면 { kind, hand, peak 가장 빠른 순간의 빠르기, t 그 시각, pts 지나온 자리 }
  read(kind, kid) {
    const g = GESTURE[kind][kid ? 'kid' : 'adult'];
    let cap = this.cap;
    if (cap && cap.kind !== kind) cap = this.cap = null;
    if (!cap) {
      let best = null;
      for (const i of [0, 1]) {
        if (this.hist[i].length < 2) continue;
        const s = this._start(i, kind, g);
        if (s && (!best || s.sp > best.sp)) best = { ...s, i };
      }
      if (!best) return null;
      const H = this.hist[best.i], c = H[H.length - 1];
      cap = this.cap = { kind, hand: best.i, t0: c.t, peak: 0, t: c.t, pts: H.slice(best.k).map(({ x, y }) => ({ x, y })) };
      // 이미 지나온 움직임 가운데 가장 빨랐던 순간
      for (let a = best.k, b = a + 1; b < H.length; b++) {
        while (a + 1 < b && H[b].t - H[a + 1].t >= SEG_MS) a++;
        const sp = Math.hypot(H[b].u - H[a].u, H[b].v - H[a].v) / Math.max(H[b].t - H[a].t, SEG_MS) * 1000;
        if (sp > cap.peak) { cap.peak = sp; cap.t = (H[a].t + H[b].t) / 2; }
      }
      cap.seen = c.t;
      return null;
    }
    const H = this.hist[cap.hand], c = H[H.length - 1];
    if (!c || c.t === cap.seen) return null;             // 이 손의 새 위치가 아직 없음
    cap.seen = c.t;
    const m = this._last(cap.hand);
    const back = kind === 'throw' && m.dv < 0;            // 내려오던 팔이 다시 올라감 = 던지기 끝
    if (!back) cap.pts.push({ x: c.x, y: c.y });
    if (m.sp > cap.peak) { cap.peak = m.sp; cap.t = m.t; }
    if (!back && c.t - cap.t0 < g.follow && m.sp > cap.peak * 0.45) return null;
    return this._finish();
  }

  // 손이 갑자기 안 보이면 거기까지로 끝냄 (게임이 매 인식마다 부름)
  flush(t) { return this.cap && t - this.cap.seen > 160 ? this._finish() : null; }

  _finish() {
    const { kind, hand, peak, t, pts } = this.cap;
    this.cap = null;
    this.hist = this.hist.map((H) => H.slice(-1));        // 같은 동작을 두 번 세지 않게
    return { kind, hand, peak, t, pts };
  }
}
