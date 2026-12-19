// Bộ quét art tự động: node scan.js [thư_mục_gốc] (hoặc đặt biến ASSET_ROOT)
// Đọc toàn bộ ảnh, chạy các phép kiểm, sinh thumbnail và data/report.json cho giao diện review.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const ROOT = path.resolve(process.argv[2] || process.env.ASSET_ROOT || 'E:/Nguyen_lieu_game');
const OUT = __dirname;
const DATA = path.join(OUT, 'data');
const THUMBS = path.join(OUT, 'cache', 'thumbs');
const CACHE_FILE = path.join(OUT, 'cache', 'analysis.json');
const CHECK_VERSION = 5; // tăng khi đổi logic kiểm để buộc quét lại
const EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const AMAX = 768;

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(THUMBS, { recursive: true });

// ---------- tiện ích ----------
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const median = (a) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const mad = (a, m) => median(a.map((v) => Math.abs(v - m))) || 1e-9;
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const clampBox = (x0, y0, x1, y1, w, h) => {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1));
  return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
};
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'review-character' && e.name !== 'quy_tac_thiet_ke' && !e.name.startsWith('Skill_') && e.name !== 'Text') walk(p, out); }
    else if (EXT.has(path.extname(e.name).toLowerCase())) out.push(p);
  }
  return out;
}

// ---------- phân tích 1 ảnh ----------
async function analyze(file, cat, role) {
  const m = await sharp(file, { limitInputPixels: false }).metadata();
  const w = m.width, h = m.height;
  const s = Math.max(1, Math.max(w, h) / AMAX);
  const aw = Math.max(1, Math.round(w / s)), ah = Math.max(1, Math.round(h / s));
  const { data } = await sharp(file, { limitInputPixels: false }).ensureAlpha().resize(aw, ah, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const N = aw * ah;
  const A = new Uint8Array(N), L = new Float32Array(N);
  let transp = 0;
  for (let i = 0; i < N; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    A[i] = data[i * 4 + 3]; L[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (A[i] < 16) transp++;
  }
  const hasTransparency = transp / N > 0.002;
  const issues = [];
  const add = (type, sev, title, msg, fix, boxes, conf, extra) => issues.push({ type, sev, title, msg, fix, boxes: boxes || [], conf: conf ?? 0.8, src: 'auto', ...extra });
  const full = (bx) => clampBox(bx[0] * s, bx[1] * s, bx[2] * s, bx[3] * s, w, h); // [x0,y0,x1,y1] analysis -> full-res box

  // bbox nội dung (alpha>24) và bbox "mọi alpha>0"
  let x0 = aw, y0 = ah, x1 = -1, y1 = -1, gx0 = aw, gy0 = ah, gx1 = -1, gy1 = -1, ghost = 0;
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
    const a = A[y * aw + x];
    if (a > 0) { if (x < gx0) gx0 = x; if (x > gx1) gx1 = x; if (y < gy0) gy0 = y; if (y > gy1) gy1 = y; }
    if (a > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    else if (a > 0) ghost++;
  }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = aw - 1; y1 = ah - 1; }
  const content = clampBox(x0 * s, y0 * s, (x1 + 1) * s, (y1 + 1) * s, w, h);
  const check = role !== 'ref';
  const cutoutCat = cat === 'Icon' || cat === 'Character' || cat === 'UI_UX';

  // 1) Chưa tách nền
  if (check && cutoutCat && cat !== 'UI_UX' && !hasTransparency) {
    add('no-cutout', 'blocker', 'Chưa tách nền', 'Ảnh không có vùng trong suốt. Asset kiểu này cần PNG nền trong suốt để đặt lên UI/màn chơi.', 'Tách nền, giữ alpha sạch rồi xuất lại PNG.', [[0, 0, w, h]], 0.85);
  } else if (check && cat === 'UI_UX' && !hasTransparency && m.format !== 'jpeg') {
    add('no-cutout', 'minor', 'Không có vùng trong suốt', 'Asset UI không có alpha. Nếu đây là khung/nút bo góc thì 4 góc đang bị nền che.', 'Xác nhận có chủ ý (nền chữ nhật) hoặc xuất lại với alpha.', [[0, 0, w, h]], 0.5);
  }

  // 2) Bị cắt sát mép (chỉ có nghĩa khi ảnh có lề trong suốt ở phía khác)
  if (check && hasTransparency && cat !== 'Background' && cat !== 'Screen_game') {
    const T = Math.max(4, Math.round(Math.min(aw, ah) * 0.04));
    const sides = [];
    const run = (get, len) => { let best = 0, cur = 0, st = 0, bs = 0; for (let i = 0; i < len; i++) { if (get(i) > 200) { if (!cur) st = i; cur++; if (cur > best) { best = cur; bs = st; } } else cur = 0; } return [best, bs]; };
    const top = run((i) => A[i], aw), bot = run((i) => A[(ah - 1) * aw + i], aw), lef = run((i) => A[i * aw], ah), rig = run((i) => A[i * aw + aw - 1], ah);
    const marg = { top: y0, bot: ah - 1 - y1, lef: x0, rig: aw - 1 - x1 };
    const touch = { top: top[0] >= T, bot: bot[0] >= T, lef: lef[0] >= T, rig: rig[0] >= T };
    const nTouch = Object.values(touch).filter(Boolean).length;
    if (nTouch >= 1 && nTouch <= 2) {
      const boxes = []; let worst = 0; const bd = Math.max(6, Math.round(Math.min(aw, ah) * 0.05));
      if (touch.top && marg.bot > Math.min(aw, ah) * 0.02) { boxes.push(full([top[1], 0, top[1] + top[0], bd])); worst = Math.max(worst, top[0] / aw); }
      if (touch.bot && marg.top > Math.min(aw, ah) * 0.02) { boxes.push(full([bot[1], ah - bd, bot[1] + bot[0], ah])); worst = Math.max(worst, bot[0] / aw); }
      if (touch.lef && marg.rig > Math.min(aw, ah) * 0.02) { boxes.push(full([0, lef[1], bd, lef[1] + lef[0]])); worst = Math.max(worst, lef[0] / ah); }
      if (touch.rig && marg.lef > Math.min(aw, ah) * 0.02) { boxes.push(full([aw - bd, rig[1], aw, rig[1] + rig[0]])); worst = Math.max(worst, rig[0] / ah); }
      if (boxes.length) add('edge-cut', worst > 0.2 ? 'major' : 'minor', 'Hình có thể bị cắt sát mép', 'Phần hình chạm mép ảnh ở một số cạnh trong khi cạnh đối diện còn lề trong suốt, dấu hiệu bị crop thiếu.', 'Mở rộng canvas hoặc vẽ lại phần bị cắt, giữ lề đều quanh hình.', boxes, 0.6);
    }
  }

  // 3) Pixel alpha thấp rải ngoài vùng hình ("alpha rác")
  if (check && hasTransparency && ghost > 30) {
    const gArea = (gx1 - gx0 + 1) * (gy1 - gy0 + 1), cArea = (x1 - x0 + 1) * (y1 - y0 + 1);
    if (gArea > cArea * 1.15 && (gArea - cArea) * s * s > 400) {
      add('ghost-alpha', 'minor', 'Alpha thấp rải rác ngoài hình', 'Có pixel gần như trong suốt nằm ngoài vùng hình, làm lệch khung bao khi canh giữa/canh lề và có thể hiện viền mờ khi đặt trên nền.', 'Xóa pixel alpha thấp (threshold alpha) rồi trim lại canvas.', [clampBox(gx0 * s, gy0 * s, (gx1 + 1) * s, (gy1 + 1) * s, w, h)], 0.75);
    }
  }

  // 4) Mảnh rời / pixel thừa
  if (check && hasTransparency && cat !== 'Background' && cat !== 'Screen_game') {
    const lab = new Int32Array(N); const stack = new Int32Array(N);
    const comps = []; let id = 0;
    for (let i0 = 0; i0 < N; i0++) {
      if (lab[i0] || A[i0] <= 24) continue;
      id++; let sp = 0, area = 0, cx0 = aw, cy0 = ah, cx1 = 0, cy1 = 0; stack[sp++] = i0; lab[i0] = id;
      while (sp) {
        const i = stack[--sp]; area++; const x = i % aw, y = (i / aw) | 0;
        if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y;
        if (x > 0 && !lab[i - 1] && A[i - 1] > 24) { lab[i - 1] = id; stack[sp++] = i - 1; }
        if (x < aw - 1 && !lab[i + 1] && A[i + 1] > 24) { lab[i + 1] = id; stack[sp++] = i + 1; }
        if (y > 0 && !lab[i - aw] && A[i - aw] > 24) { lab[i - aw] = id; stack[sp++] = i - aw; }
        if (y < ah - 1 && !lab[i + aw] && A[i + aw] > 24) { lab[i + aw] = id; stack[sp++] = i + aw; }
      }
      comps.push({ area, b: [cx0, cy0, cx1 + 1, cy1 + 1] });
    }
    if (comps.length > 1) {
      comps.sort((a, b) => b.area - a.area);
      const main = comps[0], total = comps.reduce((t, c) => t + c.area, 0), pad = 3;
      const stray = comps.slice(1).filter((c) => {
        if (c.area < 5 || c.area > total * 0.012) return false;
        const inside = c.b[0] >= main.b[0] - pad && c.b[1] >= main.b[1] - pad && c.b[2] <= main.b[2] + pad && c.b[3] <= main.b[3] + pad;
        const border = c.b[0] <= 1 || c.b[1] <= 1 || c.b[2] >= aw - 1 || c.b[3] >= ah - 1;
        return !inside || border;
      });
      if (stray.length) {
        const boxes = stray.slice(0, 6).map((c) => { const q = Math.max(4, (c.b[2] - c.b[0]) * 0.4); return full([c.b[0] - q, c.b[1] - q, c.b[2] + q, c.b[3] + q]); });
        add('stray', stray.length > 3 ? 'major' : 'minor', `Mảnh rời / pixel thừa (${stray.length})`, 'Có cụm pixel nhỏ tách khỏi hình chính (nằm ngoài khung của hình hoặc dính mép ảnh), thường là sót khi cắt từ ảnh gốc.', 'Xóa các cụm này hoặc xác nhận là hiệu ứng có chủ ý (bong bóng, lấp lánh).', boxes, 0.65);
      }
    }
  }

  // 5) Viền sáng/tối (halo), răng cưa, viền tối chìm trên nền tối
  if (check && hasTransparency) {
    let bcount = 0, light = 0, dark = 0, hard = 0, soft = 0, darkEdge = 0, edgeAll = 0;
    const hx = [], hy = [], dx = [], dy = [];
    for (let y = 1; y < ah - 1; y++) for (let x = 1; x < aw - 1; x++) {
      const i = y * aw + x, a = A[i];
      if (a > 20 && a < 235) {
        let nb = -1; if (A[i - 1] >= 250) nb = i - 1; else if (A[i + 1] >= 250) nb = i + 1; else if (A[i - aw] >= 250) nb = i - aw; else if (A[i + aw] >= 250) nb = i + aw;
        if (nb >= 0) {
          bcount++; soft++; edgeAll++;
          const d = L[i] - L[nb];
          if (d > 55) { light++; hx.push(x); hy.push(y); } else if (d < -55) { dark++; hx.push(x); hy.push(y); }
          if (L[i] < 45) { darkEdge++; dx.push(x); dy.push(y); }
        }
      } else if (a >= 250 && (A[i - 1] <= 5 || A[i + 1] <= 5 || A[i - aw] <= 5 || A[i + aw] <= 5)) {
        hard++; edgeAll++; if (L[i] < 45) { darkEdge++; dx.push(x); dy.push(y); }
      }
    }
    const trim = (xs, ys) => { const sx = [...xs].sort((a, b) => a - b), sy = [...ys].sort((a, b) => a - b); const lo = Math.floor(sx.length * 0.02), hi = Math.max(lo, Math.ceil(sx.length * 0.98) - 1); return full([sx[lo] - 2, sy[lo] - 2, sx[hi] + 3, sy[hi] + 3]); };
    if (bcount >= 40 && (light + dark) / bcount > 0.35) {
      const isLight = light >= dark;
      add('halo', 'major', isLight ? 'Viền sáng (halo trắng) ở rìa' : 'Viền đen ở rìa trong suốt', `${Math.round(((light + dark) / bcount) * 100)}% pixel rìa bán trong suốt có màu ${isLight ? 'sáng' : 'tối'} hơn hẳn phần hình bên trong, sẽ lộ thành quầng khi đặt trên nền khác màu.`, 'Bleed màu hình ra rìa (defringe / matte) rồi xuất lại; kiểm tra trên nền sáng và nền tối.', hx.length ? [trim(hx, hy)] : [], 0.7);
    }
    if (s === 1 && hard + soft > 300 && hard / (hard + soft) > 0.85 && Math.min(w, h) >= 96) {
      add('jaggy', 'minor', 'Cạnh răng cưa (không khử răng cưa)', 'Rìa hình chuyển từ đặc sang trong suốt trong 1 pixel, thiếu lớp bán trong suốt nên nhìn gắt/răng cưa khi thu phóng.', 'Xuất lại có anti-alias hoặc làm mềm mask 0.5–1px.', [content], 0.6);
    }
    if ((cat === 'Icon' || (cat === 'UI_UX' && Math.max(w, h) < 400)) && edgeAll >= 60 && darkEdge / edgeAll > 0.4) {
      add('dark-edge', 'minor', 'Viền tối dễ chìm trên nền UI tối', `${Math.round((darkEdge / edgeAll) * 100)}% đường viền ngoài rất tối; trên ô UI nền tối chủ thể sẽ mất dáng ngoài.`, 'Thêm viền sáng mỏng hoặc nâng độ sáng ở mép tiếp giáp; kiểm tra trên nền ô UI.', dx.length ? [trim(dx, dy)] : [], 0.55);
    }
  }

  // 6) Bảng màu: họ màu + swatch
  const buckets = new Map(); const hue = new Float64Array(8); let chroma = 0, opq = 0, sumS = 0, sumV = 0;
  for (let i = 0; i < N; i += 1) {
    if (A[i] < 200) continue;
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
    opq++; sumS += sat; sumV += v;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5); let e = buckets.get(key); if (!e) { e = [0, 0, 0, 0]; buckets.set(key, e); } e[0]++; e[1] += r; e[2] += g; e[3] += b;
    if (sat > 0.22 && v > 0.2) {
      let hh; const d = mx - mn;
      if (mx === r) hh = ((g - b) / d + 6) % 6; else if (mx === g) hh = (b - r) / d + 2; else hh = (r - g) / d + 4;
      hue[Math.floor(((hh / 6) * 8 + 0.5) % 8)]++; chroma++;
    }
  }
  const palette = [...buckets.values()].sort((a, b) => b[0] - a[0]).slice(0, 6).map((e) => ({ hex: hex(e[1] / e[0], e[2] / e[0], e[3] / e[0]), pct: Math.round((e[0] / Math.max(1, opq)) * 1000) / 10 }));
  const families = chroma ? [...hue].filter((c) => c / opq >= 0.05).length : 0;
  if (check && cat === 'Character' && opq > 300) {
    if (families > 5) add('palette', 'major', `Quá nhiều họ màu (${families})`, `Phát hiện ${families} họ màu chủ đạo. Quy ước team: ưu tiên ≤4 họ màu, tối đa 5; mục tiêu 75% màu chính / 25% màu phụ.`, 'Chọn 1 màu chính + 1–2 màu phụ, gộp hoặc giảm bão hòa phần còn lại.', [], 0.6);
    else if (families === 5) add('palette', 'minor', 'Đang ở mức tối đa 5 họ màu', 'Đã chạm trần 5 họ màu; thêm màu nữa sẽ vượt quy ước (ưu tiên ≤4).', 'Xem lại màu nào có thể gộp để còn 4 họ.', [], 0.5);
  }

  // 7) Độ nét (Laplacian) theo ô, ở cỡ chuẩn hoá ≤256px
  let lap = 0, tiles = null;
  if (Math.max(w, h) >= 24) {
    const r = await sharp(file, { limitInputPixels: false }).ensureAlpha().resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
    const sw = r.info.width, sh = r.info.height, d = r.data, G = new Float32Array(sw * sh), SA = new Uint8Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) { G[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; SA[i] = d[i * 4 + 3]; }
    const T = 4, ts = new Float64Array(T * T), tc = new Float64Array(T * T), tn = new Float64Array(T * T); let tot = 0, cnt = 0;
    for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
      const i = y * sw + x; tn[Math.min(T - 1, ((y / sh) * T) | 0) * T + Math.min(T - 1, ((x / sw) * T) | 0)]++;
      if (SA[i] < 200 || SA[i - 1] < 200 || SA[i + 1] < 200 || SA[i - sw] < 200 || SA[i + sw] < 200) continue;
      const v = 4 * G[i] - G[i - 1] - G[i + 1] - G[i - sw] - G[i + sw]; tot += v * v; cnt++;
      const t = Math.min(T - 1, ((y / sh) * T) | 0) * T + Math.min(T - 1, ((x / sw) * T) | 0); ts[t] += v * v; tc[t]++;
    }
    lap = cnt ? tot / cnt : 0;
    tiles = { sw, sh, T, v: [...ts].map((v, i) => (tc[i] > tn[i] * 0.5 ? v / tc[i] : -1)), fx: w / sw, fy: h / sh };
  }

  // 8) Hash khung hình (dHash) để tìm trùng
  const hb = await sharp(file, { limitInputPixels: false }).flatten({ background: '#808080' }).resize(9, 8, { fit: 'fill' }).grayscale().raw().toBuffer();
  let bits = ''; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += hb[y * 9 + x] > hb[y * 9 + x + 1] ? '1' : '0';
  const dhash = BigInt('0b' + bits).toString(16).padStart(16, '0');

  return { w, h, format: m.format, hasAlpha: !!m.hasAlpha, hasTransparency, content, issues, palette, families, sat: opq ? sumS / opq : 0, val: opq ? sumV / opq : 0, lap, tiles, dhash };
}

// ---------- chạy ----------
async function main() {
  const t0 = Date.now();
  const files = walk(ROOT);
  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
  const newCache = {};
  const items = [];
  const aiNotesFile = path.join(DATA, 'ai_notes.json');
  const aiNotes = fs.existsSync(aiNotesFile) ? JSON.parse(fs.readFileSync(aiNotesFile, 'utf8')) : {};

  for (const f of files) {
    const rel = path.relative(ROOT, f).split(path.sep).join('/');
    const parts = rel.split('/'); const cat = parts.length === 1 ? '(gốc)' : parts[0];
    const isRef = parts.includes('_Tham_khao');
    const group = parts.slice(1, -1).filter((p) => p !== '_Tham_khao').join('/') || '(gốc)';
    const st = fs.statSync(f);
    items.push({ id: sha(rel).slice(0, 10), rel, cat, group, name: path.basename(f), role: isRef ? 'ref' : 'asset', tag: /_AI\b|Mau_AI/i.test(rel) ? 'AI' : '', bytes: st.size, mtime: Math.round(st.mtimeMs), _f: f });
  }

  let done = 0, reused = 0;
  const queue = [...items];
  async function worker() {
    while (queue.length) {
      const it = queue.shift(); const key = `${CHECK_VERSION}|${it.rel}|${it.bytes}|${it.mtime}`;
      try {
        let res = cache[key]; if (res) reused++;
        if (!res) {
          res = await analyze(it._f, it.cat, it.role);
          res.sha = crypto.createHash('sha1').update(fs.readFileSync(it._f)).digest('hex');
        }
        newCache[key] = res; Object.assign(it, { _a: res });
        const th = path.join(THUMBS, it.id + '.webp');
        if (!fs.existsSync(th)) await sharp(it._f, { limitInputPixels: false }).resize(360, 360, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(th);
      } catch (e) { it.error = String(e.message || e); }
      if (++done % 50 === 0) process.stdout.write(`  ${done}/${items.length}\r`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  fs.writeFileSync(CACHE_FILE, JSON.stringify(newCache));

  // ---- kiểm tra theo nhóm (so sánh ngang) ----
  const ok = items.filter((i) => i._a);
  const peersOf = (it) => {
    const g = ok.filter((o) => o.role === 'asset' && o.cat === it.cat && o.group === it.group);
    if (g.length >= 5) return g;
    const c = ok.filter((o) => o.role === 'asset' && o.cat === it.cat);
    return c.length >= 5 ? c : [];
  };
  const gAdd = (it, issue) => { if (it.role === 'asset') it._a.issues.push({ boxes: [], conf: 0.6, src: 'auto', ...issue }); };
  for (const it of ok) {
    const a = it._a; a.issues = a.issues.filter((x) => x.src === 'auto' && !x.group); // làm sạch lần trước (cache giữ issue cục bộ)
  }
  // Với cache, issue theo nhóm được tính lại mỗi lần nên lọc theo cờ group
  for (const it of ok) it._a.issues = it._a.issues.filter((x) => !x.group);

  for (const it of ok) {
    if (it.role !== 'asset') continue; const a = it._a, peers = peersOf(it); if (!peers.length) continue;
    // độ nét
    const laps = peers.map((p) => p._a.lap).filter((v) => v > 0), ml = median(laps);
    if (a.lap > 0 && ml > 0 && a.lap < ml * 0.25 && Math.max(a.w, a.h) >= 48) {
      const t = a.tiles; let boxes = [];
      if (t) {
        const vals = t.v.map((v, i) => [v, i]).filter(([v]) => v >= 0).sort((p, q) => p[0] - q[0]).slice(0, 3);
        boxes = vals.map(([, i]) => { const tx = i % t.T, ty = (i / t.T) | 0; return clampBox(tx * (t.sw / t.T) * t.fx, ty * (t.sh / t.T) * t.fy, (tx + 1) * (t.sw / t.T) * t.fx, (ty + 1) * (t.sh / t.T) * t.fy, a.w, a.h); });
      }
      a.issues.push({ type: 'blur', sev: a.lap < ml * 0.15 ? 'major' : 'minor', title: 'Mờ / thiếu chi tiết so với nhóm', msg: `Độ nét chỉ bằng ${Math.round((a.lap / ml) * 100)}% trung vị của nhóm (${it.cat}/${it.group}). Có thể bị phóng từ ảnh nhỏ hoặc render quá mềm.`, fix: 'Vẽ/xuất lại ở độ phân giải gốc; tăng tương phản nét ở các cạnh chính.', boxes, conf: 0.6, src: 'auto', group: true });
    }
    // lệch bảng màu
    const sv = (k) => peers.map((p) => p._a[k]); const ms = median(sv('sat')), mv = median(sv('val'));
    const zs = (a.sat - ms) / (1.4826 * mad(sv('sat'), ms)), zv = (a.val - mv) / (1.4826 * mad(sv('val'), mv));
    if (peers.length >= 8 && Math.abs(a.sat - ms) > 0.18 && Math.abs(zs) > 3.5) a.issues.push({ type: 'style-drift', sev: 'minor', title: a.sat > ms ? 'Bão hòa cao hơn nhóm' : 'Bão hòa thấp hơn nhóm', msg: `Độ bão hòa trung bình ${Math.round(a.sat * 100)}% so với trung vị nhóm ${Math.round(ms * 100)}%.`, fix: 'So với ảnh tham khảo của nhóm rồi chỉnh Hue/Saturation cho đồng bộ (nếu không phải chủ ý).', boxes: [], conf: 0.45, src: 'auto', group: true });
    else if (peers.length >= 8 && Math.abs(a.val - mv) > 0.22 && Math.abs(zv) > 3.5) a.issues.push({ type: 'style-drift', sev: 'minor', title: a.val > mv ? 'Sáng hơn nhóm' : 'Tối hơn nhóm', msg: `Độ sáng trung bình ${Math.round(a.val * 100)}% so với trung vị nhóm ${Math.round(mv * 100)}%.`, fix: 'Chỉnh Levels/Curves về gần mặt bằng của nhóm.', boxes: [], conf: 0.45, src: 'auto', group: true });
    // kích thước lạc nhóm
    const dims = peers.map((p) => Math.log(Math.max(p._a.w, p._a.h))), md = median(dims), dv = Math.log(Math.max(a.w, a.h)) - md;
    if (peers.length >= 5 && Math.abs(dv) > Math.log(2.6)) a.issues.push({ type: 'size-outlier', sev: 'minor', title: dv > 0 ? 'Kích thước lớn bất thường so với nhóm' : 'Kích thước nhỏ bất thường so với nhóm', msg: `${a.w}×${a.h}px, cạnh dài ${Math.exp(dv).toFixed(1)}× trung vị nhóm (${Math.round(Math.exp(md))}px).`, fix: 'Xác nhận kích thước chuẩn của nhóm; resize hoặc xuất lại cho khớp khung bao chung.', boxes: [], conf: 0.5, src: 'auto', group: true });
    // file nặng
    const bpp = it.bytes / (a.w * a.h), mb = median(peers.map((p) => p.bytes / (p._a.w * p._a.h)));
    if (it.bytes > 150000 && bpp > mb * 3 && it.cat !== 'Screen_game') a.issues.push({ type: 'heavy', sev: 'minor', title: 'File nặng bất thường', msg: `${Math.round(it.bytes / 1024)}KB, ${bpp.toFixed(2)} byte/px so với trung vị nhóm ${mb.toFixed(2)}.`, fix: 'Chạy tối ưu PNG (quantize/oxipng) hoặc kiểm tra có layer/metadata dư.', boxes: [], conf: 0.55, src: 'auto', group: true });
  }
  // màn hình: lệch kích thước phổ biến
  const screens = ok.filter((o) => o.cat === 'Screen_game' && o.role === 'asset');
  if (screens.length >= 4) {
    const cnt = {}; screens.forEach((o) => { const k = `${o._a.w}x${o._a.h}`; cnt[k] = (cnt[k] || 0) + 1; });
    const mode = Object.entries(cnt).sort((p, q) => q[1] - p[1])[0][0];
    screens.forEach((o) => { const k = `${o._a.w}x${o._a.h}`; if (k !== mode) o._a.issues.push({ type: 'size-outlier', sev: 'minor', title: 'Khác kích thước màn hình chuẩn', msg: `${k} trong khi đa số màn hình là ${mode}.`, fix: 'Xuất lại đúng tỉ lệ/độ phân giải chuẩn để so sánh giữa các màn.', boxes: [], conf: 0.5, src: 'auto', group: true }); });
  }
  // trùng lặp (hash file và dHash)
  const hamming = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), c = 0; while (x) { c += Number(x & 1n); x >>= 1n; } return c; };
  const real = ok.filter((o) => o.role === 'asset' && o.cat !== 'Screen_game');
  for (let i = 0; i < real.length; i++) for (let j = i + 1; j < real.length; j++) {
    const A = real[i], B = real[j]; if (A.cat !== B.cat) continue;
    const exact = A._a.sha === B._a.sha;
    if (!exact && (Math.max(A._a.w, A._a.h) < 32 || hamming(A._a.dhash, B._a.dhash) > 2)) continue;
    const sameDim = A._a.w === B._a.w && A._a.h === B._a.h;
    if (!exact && !(Math.abs(A._a.w / A._a.h - B._a.w / B._a.h) < 0.1)) continue;
    for (const [P, Q] of [[A, B], [B, A]]) P._a.issues.push({ type: 'duplicate', sev: exact ? 'major' : 'minor', title: exact ? 'Trùng hệt file khác' : 'Gần như trùng ảnh khác', msg: `${exact ? 'Nội dung giống 100%' : 'Hash hình gần như giống'} với ${Q.rel}${sameDim ? '' : ' (khác kích thước)'}.`, fix: 'Giữ một bản, trỏ các chỗ dùng về bản đó; hoặc đổi tên nếu là biến thể hợp lệ.', boxes: [], conf: exact ? 0.95 : 0.55, src: 'auto', group: true, related: Q.id });
  }
  // tên file
  for (const it of ok) {
    if (it.role !== 'asset' || it.cat === 'Screen_game') continue;
    const base = it.name.replace(/\.[^.]+$/, '');
    if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(base)) it._a.issues.push({ type: 'naming', sev: 'minor', title: 'Tên file chưa theo quy ước', msg: `"${it.name}" chứa chữ hoa/ký tự đặc biệt/khoảng trắng. Quy ước đang dùng: snake_case chữ thường, không dấu.`, fix: 'Đổi tên thành dạng chữ_thường_có_gạch_dưới.', boxes: [], conf: 0.7, src: 'auto', group: true });
  }

  // ---- gộp ghi chú AI/thủ công & chấm điểm ----
  const W = { blocker: 10, major: 4, minor: 1 };
  const out = [];
  for (const it of items) {
    const a = it._a || {};
    const issues = (a.issues || []).filter((x) => it.role === 'asset' || x.src !== 'auto');
    for (const n of aiNotes[it.rel] || []) issues.push({ boxes: [], conf: 0.7, src: 'ai', ...n });
    issues.forEach((x, k) => { x.id = `${it.id}-${k + 1}`; });
    const score = issues.reduce((t, x) => t + W[x.sev] * (x.conf ?? 0.7), 0);
    out.push({ id: it.id, rel: it.rel, cat: it.cat, group: it.group, name: it.name, role: it.role, tag: it.tag, bytes: it.bytes, w: a.w, h: a.h, format: a.format, hasAlpha: a.hasAlpha, hasTransparency: a.hasTransparency, content: a.content, palette: a.palette, families: a.families, dhash: a.dhash, issues, score: Math.round(score * 10) / 10, error: it.error });
  }
  // tham chiếu cùng nhóm
  const refs = out.filter((o) => o.role === 'ref');
  for (const o of out) {
    if (o.role !== 'asset') continue;
    let r = refs.filter((x) => x.cat === o.cat && (x.group === o.group || o.group.startsWith(x.group + '/') || x.group.startsWith(o.group + '/')));
    if (!r.length) r = refs.filter((x) => x.cat === o.cat);
    o.refs = r.slice(0, 8).map((x) => x.id);
  }
  out.sort((p, q) => q.score - p.score);
  fs.writeFileSync(path.join(DATA, 'report.json'), JSON.stringify({ generated: new Date().toISOString(), root: ROOT, checkVersion: CHECK_VERSION, items: out }));
  const sevCount = { blocker: 0, major: 0, minor: 0 }; out.forEach((o) => o.issues.forEach((x) => sevCount[x.sev]++));
  console.log(`\nXong ${out.length} ảnh trong ${((Date.now() - t0) / 1000).toFixed(1)}s (dùng cache ${reused}). Lỗi: chặn=${sevCount.blocker} ưu tiên=${sevCount.major} tinh chỉnh=${sevCount.minor}. Ảnh có lỗi: ${out.filter((o) => o.issues.length).length}.`);
  const byType = {}; out.forEach((o) => o.issues.forEach((x) => (byType[x.type] = (byType[x.type] || 0) + 1))); console.log(byType);
  const errs = out.filter((o) => o.error); if (errs.length) console.log('Không đọc được:', errs.map((e) => e.rel + ': ' + e.error));
}
main().catch((e) => { console.error(e); process.exit(1); });
