// 사람만 오려 내기(크로마키): 방은 안 보이고 게임 배경 위에 사람만 서 있게. 카메라 게임들이 똑같이 쓰는 파일
// 개인정보: 카메라 영상은 이 기기의 메모리 안에서만 처리되고, 저장·전송되지 않습니다.
//
// 인식에 보낸 바로 그 장면을 잡아 두었다가, 그 장면에서 나온 사람 모양으로 오림
//  → 인식이 느린 기기에서도 팔 둘레에 방이 묻어나지 않고, 손 위치와 그림이 딱 맞음

// 인식 쪽(워커)에서 부름: 사람마다 나온 모양(masks)을 한 장(im, 폭 w × 높이 h)으로 합침. 사람 = 불투명한 흰색
// 사람이 없으면 im 을 그대로 돌려줌(처음이면 null). x = 화면을 나눠 인식할 때 그 조각이 시작하는 자리(픽셀)
// 모양은 인식 결과를 받자마자 읽고 바로 버림(close)
export function mergeMasks(im, masks, w, h, x = 0) {
  for (const m of masks || []) {
    im ||= new ImageData(w, h);
    const d = im.data, f = m.getAsFloat32Array(), mw = m.width, n = Math.min(mw, w - x), rows = Math.min(m.height, h);
    for (let y = 0; y < rows; y++) {
      for (let i = 0, p = y * mw, o = (y * w + x) * 4; i < n; i++, p++, o += 4) {
        const a = (f[p] - 0.4) * 640; // 0.4~0.8 사이만 부드럽게
        if (a > d[o + 3]) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = a; }
      }
    }
    m.close();
  }
  return im;
}

const HOLD = 500, FADE = 300; // 사람을 놓쳐도 이만큼은 그대로 두고, 그다음 스르르 사라짐 (ms)
const STALL = 4000;           // 인식이 아예 멈추면 이만큼 뒤에 지움

export class Cutout {
  constructor() {
    [this.frame, this.cut, this.edge, this.shape] = [0, 0, 0, 0].map(() => document.createElement('canvas'));
    this.clear();
  }

  // 인식에 보낼 장면을 잡아 둠. paint(그림판, 폭, 높이) 가 카메라 화면을 그림
  hold(w, h, paint) {
    size(this.frame, w, h);
    const c = this.frame.getContext('2d');
    c.globalCompositeOperation = 'copy';
    paint(c, w, h);
    return this.frame;
  }

  // 인식 결과(사람 모양)가 오면 잡아 둔 장면을 오림
  apply(mask) {
    if (!mask) { this.lost ||= performance.now(); return; }
    if (mask instanceof ImageData) { // 워커를 못 쓰는 기기
      size(this.shape, mask.width, mask.height);
      this.shape.getContext('2d').putImageData(mask, 0, 0); mask = this.shape;
    }
    const { width: w, height: h } = this.frame;
    size(this.cut, w, h);
    const c = this.cut.getContext('2d');
    c.globalCompositeOperation = 'copy'; c.drawImage(this.frame, 0, 0);
    c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0, w, h);
    // 스티커처럼 하얀 테두리
    size(this.edge, mask.width >> 1, mask.height >> 1);
    const e = this.edge.getContext('2d'), ew = this.edge.width, eh = this.edge.height, r = Math.max(ew, eh) * 0.005;
    e.clearRect(0, 0, ew, eh);
    for (let i = 0; i < 8; i++) e.drawImage(mask, Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r, ew, eh);
    mask.close?.();
    this.at = performance.now(); this.lost = 0;
  }

  // 오린 사람을 그림. 보이는 사람이 없으면 아무것도 안 그림 (방을 대신 보여 주지 않음)
  draw(g, x, y, w, h, mirror = false) {
    const now = performance.now(), k = this.lost ? 1 - (now - this.lost - HOLD) / FADE : 1;
    if (k <= 0 || now - this.at > STALL) return false;
    g.save();
    g.globalAlpha *= Math.min(1, k);
    g.translate(mirror ? x + w : x, y); if (mirror) g.scale(-1, 1);
    g.drawImage(this.edge, 0, 0, w, h); g.drawImage(this.cut, 0, 0, w, h);
    g.restore();
    return true;
  }

  clear() { this.at = -1e9; this.lost = 0; }
}

function size(cv, w, h) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
