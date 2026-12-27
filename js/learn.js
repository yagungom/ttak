// 따라 하기 (처음 한 번): 던지기 → 치기 → 세게 치기.  틀은 js/coach.js
//  진짜 놀이의 던지기·치기를 그대로 쓰되, 판정은 안 세고 못 치면 다시 던져 줌 (game.js 의 lesson)
import { Coach, at, disc } from './coach.js';

export const KEY = 'bb.learned';

export function startLearn(G, opts) {
  const touch = G.touchMode, people = G.players.filter((p) => !p.cpu), first = people[0], last = people[people.length - 1];
  for (const p of G.players) { Object.assign(p, { score: 0, hits: 0, hrs: 0, longest: 0, ks: 0, log: [] }); p.arms.reset(); if (p.hand == null) G._pickHand(p); }
  G.game = { inning: 1, half: 0, outs: 0, strikes: 0, atBat: 1, pitches: 0 };
  let who = first, auto = false, hits = 0, thrown = 0;
  const half = (batSide) => { G.game.half = 0; if (G.batSide !== batSide) G.game.half = 1; G.game.strikes = 0; };
  G.lesson = {
    // 칠 차례에는 누가 던질 차례든 살살 던져 줌
    windup() { if (auto && G.stateT > 1.3 && !G.aim?.down) G._throw(G.pitSide, { power: 0.08, lx: 0, ly: 0 }); },
    thrown() { thrown++; if (G.pitch) G.pitch.cpuSwing = null; },
    hit() { hits++; },
    again() { if (auto && coach.busy) G._newPitch(); }, // 못 쳤거나 다 끝난 공: 할 일이 남았으면 한 번 더
  };
  const bat = (p) => { who = p; half(p.side); auto = true; hits = 0; G._newPitch(); };
  const flying = () => G.state === 'hit' && !(G.hit?.landT > 1.5);
  half(1 - first.side); G._newPitch();
  const near = () => { const q = G.pitch; return q && G.state === 'pitch' && Math.abs(q.T - q.t) < 0.22 ? 1 : 0; };
  const spot = () => { const zr = G._zoneRectPitch(), two = people.length > 1; return { x: (two ? G.W * (who.side ? 0.75 : 0.25) : zr.cx) / G.W, y: zr.cy / G.H }; };
  const R = (who2) => (who2.armSide || 1) >= 0; // 던지는 손이 화면 오른쪽인가
  const ball = (c, x, y, r = 13) => { disc(c, x, y, r, '#fff', 5); c.lineWidth = 3; c.strokeStyle = '#e8414f'; c.beginPath(); c.arc(x - r * 0.9, y, r * 0.8, -0.8, 0.8); c.stroke(); };
  const stick = (c) => { c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(66, 0); c.lineWidth = 22; c.strokeStyle = '#1b1f3b'; c.stroke(); c.lineWidth = 13; c.strokeStyle = '#e8b779'; c.stroke(); };
  const swing = (fast) => (q) => { const a = 0.75, b = a + (fast ? 0.14 : 0.24), h = at(q, 0.1, [66, -20], a, [84, -24], b, [-24, -6], 1.5, [-24, -6], 1.85, [66, -20]); return { L: [h[0] - 18, h[1] + 6], R: h, look: 0.8, lean: at(q, a, 0.08, b, -0.1, 1.85, 0.08), shirt: who.color, face: q > b && q < 1.6 ? 'open' : 'smile', hold: { R: stick } }; };
  const coming = (c, q) => { if (q < 0.86) ball(c, 300 - (q / 0.86) * 90, 112, 12); else if (q < 1.7) ball(c, 210 + (q - 0.86) * 260, 112 - (q - 0.86) * 220, 12); };
  const coach = G.coach = new Coach({
    ...opts, key: KEY, input: touch ? 'touch' : 'camera', here: () => who.present,
    steps: [
      { id: touch ? 'throw-touch' : 'throw', say: touch ? '던질 곳을 누르고 아래로 휙!' : '손을 머리 위로 들었다가 던져요!', side: 'R', loop: touch ? 1.7 : 2,
        enter() { who = first; half(1 - who.side); auto = false; thrown = 0; G._newPitch(); },
        kid: touch ? null : (q) => { const h = at(q, 0.1, [58, 40], 0.6, [40, -88], 1, [40, -88], 1.2, [82, 24], 1.6, [82, 24], 1.95, [58, 40]); return { [R(who) ? 'R' : 'L']: R(who) ? h : [-h[0], h[1]], lean: (R(who) ? 1 : -1) * at(q, 0.6, -0.08, 1.2, 0.14, 1.9, 0), shirt: who.color, face: q > 1 && q < 1.6 ? 'open' : 'smile', hold: q < 1.12 ? { [R(who) ? 'R' : 'L']: (c) => ball(c, 12, -4) } : {} }; },
        prop: (c, q) => { if (q > 1.12 && q < 1.7) ball(c, 145 + (R(who) ? 1 : -1) * (80 + (q - 1.12) * 260), 150 - (q - 1.12) * 30); },
        finger: touch ? () => { const pad = G._aimPad(who.side), x = pad.cx / G.W; return { x, y: (pad.cy - pad.hh * 0.8) / G.H, x2: x, y2: Math.min((pad.cy + pad.hh * 1.6) / G.H, 0.86) }; } : null,
        done: () => thrown > 0, help() { G._throw(who.side, { power: 0.3, lx: 0, ly: 0 }); }, hold: () => G.state === 'pitch' },
      { id: touch ? 'bat-touch' : 'bat', say: touch ? '공이 오면 톡 눌러요!' : '공이 오면 팔을 휙 휘둘러요!', side: 'L', enter: () => bat(last), kid: touch ? null : swing(false), prop: coming, finger: touch ? () => ({ ...spot(), press: near() }) : null, done: () => hits > 0, hold: flying },
      { id: touch ? 'homer-touch' : 'homer', say: touch ? '옆으로 휙 쓸면 더 멀리 가요!' : '더 세게 휘두르면 홈런!', side: 'L', enter: () => bat(first), kid: touch ? null : swing(true), prop: coming,
        finger: touch ? () => { const s = spot(), k = near(), q = G.pitch ? Math.min(1, Math.max(0, (G.pitch.t - G.pitch.T + 0.22) / 0.3)) : 0; return { x: s.x - 0.05 + q * 0.12, y: s.y, press: k }; } : null, done: () => hits > 0, hold: flying },
    ],
  });
  const done = opts.onDone; coach.onDone = () => { G.lesson = null; done(); };
  return coach;
}
