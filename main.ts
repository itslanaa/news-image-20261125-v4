// news-image-20261125-v4 — "The world in one day: Wednesday 25 November 2026"
// Pure Node.js (stdlib only) renderer. Draws a 1024x1024 broadsheet PNG that
// sums up 25 November 2026 world news: 44 dated stories, 9 regions, 3 big
// lead panels with "why it matters", a UTC timeline ticker, a schematic world
// map with numbered pins, a DATE CHECK box naming 24-Nov stories left out,
// and a 41-item ALSO ON list. Every story carries a certainty label and a
// source. No network, no randomness, no timestamps: two runs write identical
// bytes. Output: $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER: [number, number, number] = [247, 242, 231];
const INK: [number, number, number] = [20, 20, 20];
const GREY: [number, number, number] = [90, 88, 80];
const LIGHT: [number, number, number] = [232, 226, 210];
const RED: [number, number, number] = [179, 38, 30];
const BLUE: [number, number, number] = [29, 78, 137];
const TEAL: [number, number, number] = [14, 107, 107];
const GOLD: [number, number, number] = [150, 105, 0];
const GREEN: [number, number, number] = [30, 107, 52];
const SKY: [number, number, number] = [220, 233, 242];
const LAND: [number, number, number] = [198, 205, 170];
const ORANGE: [number, number, number] = [214, 110, 20];
const YELLOW: [number, number, number] = [232, 178, 32];
const DARKBLUE: [number, number, number] = [16, 42, 74];

// ---------- pixel buffer ----------
const buf = new Uint8Array(W * H * 3);
function paint(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) {
    buf[i * 3] = c[0]; buf[i * 3 + 1] = c[1]; buf[i * 3 + 2] = c[2];
  }
}
function px(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  const x0 = Math.max(0, Math.floor(x)); const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)); const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) px(xx, yy, c);
}
function frame(x: number, y: number, w: number, h: number, c: [number, number, number], t = 1): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: [number, number, number], t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: [number, number, number], t = 1): void {
  rect(x, y, t, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]): void {
  const dx = Math.abs(x1 - x0); const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1; const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy; let x = x0; let y = y0;
  for (let guard = 0; guard < 4000; guard++) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function disc(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: [number, number, number]): void {
  const minY = Math.min(y0, y1, y2); const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(Math.round(ax + ((y - ay) * (bx - ax)) / (by - ay)));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs); const b = Math.max(...xs);
      for (let x = a; x <= b; x++) px(x, y, c);
    }
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: [number, number, number]): void {
  for (let y = -ry; y <= ry; y++) {
    const t = 1 - (y * y) / (ry * ry);
    if (t < 0) continue;
    const half = Math.floor(rx * Math.sqrt(t));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}

// ---------- 5x7 bitmap font (own design, uppercase + digits + punctuation) ----------
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '\u00a3': ['00110', '01000', '01110', '01000', '01000', '01111', '00000'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '\u2022': ['00000', '00000', '01100', '01100', '01100', '00000', '00000'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
};
function glyph(ch: string): string[] {
  return FONT[ch] ?? FONT['?'];
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function text(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  const up = s.toUpperCase().replace(/\u2019/g, "'").replace(/\u2014/g, '-').replace(/\u2013/g, '-');
  let cx = x;
  for (const ch of up) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === '1') rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function textCenter(s: string, cx: number, y: number, scale: number, c: [number, number, number]): void {
  text(s, Math.round(cx - textWidth(s, scale) / 2), y, scale, c);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function clip(s: string, maxChars: number): string {
  return s.length <= maxChars ? s : s.slice(0, Math.max(0, maxChars - 1));
}

// ---------- story data: all 44 dated Wednesday 25 November 2026 ----------
type Tag = 'CONFIRMED' | 'REPORTED' | 'CLAIM' | 'ONGOING';
function tagColor(t: Tag): [number, number, number] {
  if (t === 'CONFIRMED') return GREEN;
  if (t === 'CLAIM') return RED;
  if (t === 'ONGOING') return GOLD;
  return BLUE;
}
interface Lead { kicker: string; head: string; sub: string; why: string; tag: Tag; src: string; scene: number; }
const LEADS: Lead[] = [
  { kicker: 'UK - ENERGY', head: 'BILLS TO JUMP 26% AS CAP HITS 2,166 POUNDS', sub: 'OFGEM SETS JANUARY CAP AT 2,166 POUNDS, UP 443 POUNDS', why: 'WHY IT MATTERS: EVERY STANDARD BILL IN BRITAIN RISES FROM JANUARY.', tag: 'CONFIRMED', src: 'OFGEM', scene: 1 },
  { kicker: 'SPACE - CHINA AND PAKISTAN', head: "PAKISTAN'S FIRST ASTRONAUT DOCKS AT TIANGONG", sub: 'SHENZHOU-24 LAUNCHED 08:18, DOCKED 11:56 BEIJING TIME', why: 'WHY IT MATTERS: FIRST FOREIGN VISITOR ABOARD CHINA’S STATION.', tag: 'CONFIRMED', src: 'CMSA', scene: 2 },
  { kicker: 'EGYPT - DISASTER', head: '31 KILLED AS FUEL TANKER FIRE ENGULFS CAIRO RING ROAD', sub: 'TANKER OVERTURNED IN GIZA, 21 HURT, 27 VEHICLES BURNT', why: 'WHY IT MATTERS: DEADLIEST ROAD FIRE IN EGYPT FOR MONTHS.', tag: 'CONFIRMED', src: 'HEALTH MINISTRY', scene: 3 },
];
interface Item { n: string; head: string; tag: Tag; src: string; }
const ITEMS: Item[] = [
  { n: '04', head: 'MINES HIT TANKERS IN HORMUZ, IRAN SAYS; US DISPUTES', tag: 'CLAIM', src: 'IRNA' },
  { n: '05', head: "HOUTHIS HIT RIYADH'S TALLEST TOWER, 11 WOUNDED", tag: 'REPORTED', src: 'CIVIL DEFENCE' },
  { n: '06', head: 'SAUDI COALITION STRIKES HODEIDAH PORT AFTER THREATS', tag: 'REPORTED', src: 'COALITION' },
  { n: '07', head: 'TRUMP: IRAN WAR FUNDING SECURED THROUGH JANUARY', tag: 'REPORTED', src: 'WHITE HOUSE' },
  { n: '08', head: 'IRAN CLAIMS IT DOWNED US MQ-9 AND LUCAS DRONES', tag: 'CLAIM', src: 'IRAN ARMY' },
  { n: '09', head: '30+ NATIONS URGE RUSSIA TO STOP CHEMICAL AGENTS', tag: 'CONFIRMED', src: 'JOINT STATEMENT' },
  { n: '10', head: 'UKRAINE DRONES HIT TWO SAMARA OIL REFINERIES', tag: 'REPORTED', src: 'KYIV' },
  { n: '11', head: 'ZELENSKY: US SEEKS PEACE PROGRESS BY JANUARY', tag: 'REPORTED', src: 'KYIV' },
  { n: '12', head: 'HUNGARY AND UKRAINE AGREE FRESH START ON TRADE', tag: 'REPORTED', src: 'BUDAPEST' },
  { n: '13', head: 'UK WARNS FIRMS BACKING UKRAINE OF SABOTAGE RISK', tag: 'REPORTED', src: 'LONDON' },
  { n: '14', head: 'SPAIN HEADS TO SNAP ELECTION ON SUNDAY', tag: 'REPORTED', src: 'MADRID' },
  { n: '15', head: 'NVIDIA REINSTATES JENSEN HUANG AS CHIEF EXECUTIVE', tag: 'CONFIRMED', src: 'NVIDIA' },
  { n: '16', head: 'US: NO SIGN BEIJING DIRECTED NVIDIA SPY CASE', tag: 'REPORTED', src: 'US OFFICIALS' },
  { n: '17', head: 'STOCKS SLIDE AS AI SHARES SELL OFF IN ASIA AND US', tag: 'CONFIRMED', src: 'MARKETS' },
  { n: '18', head: 'CHINA STOCKS HIT 16-MONTH LOW ON US CHIP CURBS', tag: 'REPORTED', src: 'MARKETS' },
  { n: '19', head: 'US GROWTH REVISED UP TO 4.3% IN THIRD QUARTER', tag: 'CONFIRMED', src: 'BEA' },
  { n: '20', head: 'US ARMY DETONATES LEAD EXPLOSIVES STOCKPILE IN IOWA', tag: 'REPORTED', src: 'US ARMY' },
  { n: '21', head: 'CIA AND ODNI HIT BY APPARENT CYBER BREACH', tag: 'REPORTED', src: 'REUTERS' },
  { n: '22', head: 'US CHARGES 800+ IN GLOBAL ANTI-SCAM CRACKDOWN', tag: 'CONFIRMED', src: 'DOJ' },
  { n: '23', head: 'ABREGO GARCIA LEAVES US FOR SPAIN AFTER 20 MONTHS', tag: 'CONFIRMED', src: 'US COURTS' },
  { n: '24', head: 'INDIA GIVES FLOOD-HIT NEPAL 1.6 BILLION DOLLARS AID', tag: 'REPORTED', src: 'DELHI' },
  { n: '25', head: 'HASINA PLANS DECEMBER 16 RETURN FROM INDIA EXILE', tag: 'REPORTED', src: 'HASINA CAMP' },
  { n: '26', head: 'BANGLADESH RAISES GARMENT WAGE 36% TO 139 DOLLARS', tag: 'CONFIRMED', src: 'DHAKA' },
  { n: '27', head: 'INDIA CITES BENGAL FAMINE IN UN FOOD SECURITY DEBATE', tag: 'REPORTED', src: 'UNSC' },
  { n: '28', head: 'WANG YI URGES DUTCH TO SAFEGUARD BUSINESS TIES', tag: 'REPORTED', src: 'BEIJING' },
  { n: '29', head: 'WANG YI URGES BRITAIN TO BACK FREE TRADE', tag: 'REPORTED', src: 'BEIJING' },
  { n: '30', head: 'CHINA AND CAMBODIA BEGIN GOLDEN DRAGON DRILLS', tag: 'CONFIRMED', src: 'PHNOM PENH' },
  { n: '31', head: 'CHINA PLEDGES HELP AS THAILAND SEEKS MINE PAUSE', tag: 'REPORTED', src: 'BANGKOK' },
  { n: '32', head: 'WHO CHIEF VISITS CUBA AS HEALTH SYSTEM STRUGGLES', tag: 'REPORTED', src: 'WHO' },
  { n: '33', head: 'GAZA HEALTH OFFICIALS WARN MENINGITIS IS SPREADING', tag: 'REPORTED', src: 'GAZA HEALTH' },
  { n: '34', head: 'WFP: WARS JEOPARDISE FOOD AID FOR MILLIONS', tag: 'REPORTED', src: 'WFP' },
  { n: '35', head: 'SUDAN FIGHTING DEEPENS HUMANITARIAN EMERGENCY', tag: 'ONGOING', src: 'AID GROUPS' },
  { n: '36', head: 'RAMAPHOSA WINS FARMGATE COURT CHALLENGE', tag: 'REPORTED', src: 'PRETORIA' },
  { n: '37', head: 'COAST GUARD RECOVERS SIX AFTER CESSNA CRASH', tag: 'CONFIRMED', src: 'USCG' },
  { n: '38', head: 'INDIA-MALAYSIA DRILL HOSTAGE RESCUE IN IPOH', tag: 'REPORTED', src: 'NEW DELHI' },
  { n: '39', head: 'SINNER HAS KNEE SURGERY, OUT FOR EXTENDED SPELL', tag: 'CONFIRMED', src: 'ATP' },
  { n: '40', head: 'LAKERS BEAT JAZZ AS DONCIC SCORES 28', tag: 'CONFIRMED', src: 'NBA' },
  { n: '41', head: 'LONDON MUSEUM TO REOPEN IN VICTORIAN MARKET', tag: 'REPORTED', src: 'MUSEUM' },
  { n: '42', head: 'OIL MIXED AS HORMUZ FEARS CLASH WITH SURPLUS', tag: 'REPORTED', src: 'MARKETS' },
  { n: '43', head: 'JAPAN DATA-CENTRE BOOM FACES RESIDENT REVOLT', tag: 'REPORTED', src: 'TOKYO' },
  { n: '44', head: 'EISENKOT STRIKES COALITION DEAL WITH LIEBERMAN', tag: 'REPORTED', src: 'JERUSALEM' },
];

// ---------- drawn scenes ----------
function sceneBill(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [255, 244, 214]);
  rect(x + 14, y + 12, 86, 52, [255, 255, 255]); frame(x + 14, y + 12, 86, 52, INK, 2);
  text('BILL', x + 22, y + 20, 1, INK);
  text('2,166', x + 22, y + 34, 2, RED);
  text('+26%', x + 22, y + 52, 1, RED);
  tri(x + 128, y + 8, x + 108, y + 44, x + 126, y + 44, YELLOW);
  tri(x + 122, y + 44, x + 142, y + 44, x + 118, y + 78, YELLOW);
  rect(x + 116, y + 44, 8, 10, YELLOW);
  disc(x + 238, y + 22, 16, GOLD); text('L', x + 233, y + 16, 1, [255, 255, 255]);
  disc(x + 262, y + 46, 16, GOLD); text('L', x + 257, y + 40, 1, [255, 255, 255]);
  disc(x + 236, y + 66, 16, GOLD); text('L', x + 231, y + 60, 1, [255, 255, 255]);
  line(x + 180, y + 82, x + 300, y + 30, RED); line(x + 180, y + 82, x + 300, y + 30, RED);
  tri(x + 292, y + 22, x + 304, y + 30, x + 288, y + 34, RED);
}
function sceneRocket(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, DARKBLUE);
  for (let i = 0; i < 26; i++) {
    const sx = x + 8 + ((i * 97) % (w - 16)); const sy = y + 6 + ((i * 53) % (h - 40));
    if ((i * 7) % 3 === 0) disc(sx, sy, 1, [255, 255, 255]);
  }
  rect(x + 128, y + 14, 44, 34, [200, 210, 220]); frame(x + 128, y + 14, 44, 34, [255, 255, 255], 1);
  rect(x + 140, y + 22, 20, 18, [120, 200, 230]);
  rect(x + 96, y + 24, 32, 8, [120, 200, 230]); rect(x + 172, y + 24, 32, 8, [120, 200, 230]);
  text('TIANGONG', x + 118, y + 52, 1, [255, 255, 255]);
  rect(x + 236, y + 18, 22, 44, [255, 255, 255]); frame(x + 236, y + 18, 22, 44, INK, 1);
  tri(x + 236, y + 18, x + 258, y + 18, x + 247, y + 2, RED);
  rect(x + 230, y + 48, 8, 14, RED); rect(x + 260, y + 48, 8, 14, RED);
  tri(x + 240, y + 62, x + 254, y + 62, x + 247, y + 88, ORANGE);
  tri(x + 243, y + 62, x + 251, y + 62, x + 247, y + 78, YELLOW);
  text('SHENZHOU-24', x + 222, y + 82, 1, [255, 255, 255]);
  rect(x + 16, y + 74, 60, 10, [90, 140, 90]);
  text('JIUQUAN', x + 18, y + 62, 1, [200, 230, 200]);
}
function sceneFire(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [40, 32, 28]);
  rect(x, y + 66, w, 30, [70, 70, 74]);
  hline(x, y + 80, w, [220, 220, 120], 2);
  rect(x + 30, y + 52, 52, 16, [180, 60, 40]); rect(x + 36, y + 42, 30, 12, [200, 90, 50]);
  rect(x + 210, y + 54, 46, 14, [90, 110, 160]); rect(x + 226, y + 44, 22, 12, [120, 150, 200]);
  tri(x + 120, y + 70, x + 100, y + 18, x + 132, y + 44, ORANGE);
  tri(x + 150, y + 70, x + 138, y + 8, x + 168, y + 40, YELLOW);
  tri(x + 170, y + 70, x + 162, y + 30, x + 186, y + 56, RED);
  disc(x + 130, y + 12, 8, [120, 120, 120]); disc(x + 152, y + 6, 6, [140, 140, 140]);
  text('RING ROAD, GIZA', x + 200, y + 12, 1, [255, 220, 180]);
  text('31 KILLED', x + 200, y + 26, 1, [255, 255, 255]);
}
// Mini pictograms for the scenes strip (10 tiles).
function iconShip(x: number, y: number): void {
  rect(x + 4, y + 18, 52, 12, [90, 90, 96]); tri(x + 56, y + 18, x + 44, y + 30, x + 56, y + 30, [90, 90, 96]);
  rect(x + 26, y + 4, 4, 14, INK); tri(x + 30, y + 4, x + 44, y + 12, x + 30, y + 12, RED);
  rect(x + 8, y + 32, 44, 4, BLUE);
}
function iconTower(x: number, y: number): void {
  rect(x + 20, y + 2, 20, 34, [70, 90, 130]); rect(x + 14, y + 32, 32, 4, [70, 90, 130]);
  for (let r = 0; r < 4; r++) for (let cix = 0; cix < 3; cix++) rect(x + 23 + cix * 6, y + 6 + r * 7, 3, 4, YELLOW);
}
function iconDrone(x: number, y: number): void {
  rect(x + 24, y + 14, 12, 8, [60, 60, 66]); disc(x + 12, y + 12, 6, GREY); disc(x + 48, y + 12, 6, GREY);
  line(x + 12, y + 18, x + 26, y + 16, INK); line(x + 48, y + 18, x + 34, y + 16, INK);
  disc(x + 12, y + 28, 4, GREY); disc(x + 48, y + 28, 4, GREY);
}
function iconVote(x: number, y: number): void {
  rect(x + 12, y + 14, 36, 20, [120, 80, 40]); rect(x + 20, y + 8, 20, 6, [120, 80, 40]);
  line(x + 34, y + 2, x + 40, y + 10, INK); line(x + 40, y + 10, x + 50, y + 0, INK);
}
function iconChip(x: number, y: number): void {
  rect(x + 18, y + 8, 24, 24, INK); rect(x + 24, y + 14, 12, 12, TEAL);
  for (let i = 0; i < 4; i++) { line(x + 22 + i * 6, y + 2, x + 22 + i * 6, y + 8, INK); line(x + 22 + i * 6, y + 32, x + 22 + i * 6, y + 38, INK); }
}
function iconChart(x: number, y: number): void {
  line(x + 6, y + 34, x + 54, y + 34, INK); line(x + 6, y + 34, x + 6, y + 4, INK);
  line(x + 10, y + 28, x + 20, y + 20, RED); line(x + 20, y + 20, x + 30, y + 24, RED); line(x + 30, y + 24, x + 44, y + 10, RED);
  tri(x + 40, y + 6, x + 48, y + 10, x + 40, y + 14, RED);
}
function iconCourt(x: number, y: number): void {
  rect(x + 10, y + 26, 40, 6, [120, 90, 40]); rect(x + 26, y + 8, 8, 18, [120, 90, 40]);
  rect(x + 8, y + 32, 44, 4, [120, 90, 40]);
  tri(x + 12, y + 26, x + 6, y + 14, x + 18, y + 14, GOLD); tri(x + 48, y + 26, x + 42, y + 14, x + 54, y + 14, GOLD);
}
function iconAid(x: number, y: number): void {
  rect(x + 16, y + 6, 28, 28, [255, 255, 255]); frame(x + 16, y + 6, 28, 28, RED, 2);
  rect(x + 26, y + 12, 8, 16, RED); rect(x + 22, y + 16, 16, 8, RED);
}
function iconSat(x: number, y: number): void {
  rect(x + 8, y + 16, 14, 8, BLUE); rect(x + 38, y + 16, 14, 8, BLUE);
  rect(x + 24, y + 12, 12, 16, [200, 200, 210]); frame(x + 24, y + 12, 12, 16, INK, 1);
  line(x + 30, y + 28, x + 30, y + 36, INK);
}
function iconFood(x: number, y: number): void {
  line(x + 30, y + 36, x + 30, y + 8, GOLD);
  for (let i = 0; i < 4; i++) { line(x + 30, y + 12 + i * 6, x + 20, y + 8 + i * 6, GOLD); line(x + 30, y + 12 + i * 6, x + 40, y + 8 + i * 6, GOLD); }
  ellipse(x + 30, y + 36, 18, 4, [150, 120, 60]);
}
const ICONS: Array<{ n: string; label: string; draw: (x: number, y: number) => void }> = [
  { n: '04', label: 'SHIP', draw: iconShip },
  { n: '05', label: 'TOWER', draw: iconTower },
  { n: '08', label: 'DRONE', draw: iconDrone },
  { n: '14', label: 'VOTE', draw: iconVote },
  { n: '16', label: 'CHIP', draw: iconChip },
  { n: '17', label: 'MARKETS', draw: iconChart },
  { n: '22', label: 'COURT', draw: iconCourt },
  { n: '34', label: 'AID', draw: iconAid },
  { n: '02', label: 'SPACE', draw: iconSat },
  { n: '27', label: 'FOOD', draw: iconFood },
];

// ---------- PNG encode (deterministic) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(buf.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- build the page ----------
function build(): void {
  paint(PAPER);
  rect(0, 0, W, 10, INK);
  // kicker
  text('THE WORLD IN ONE DAY', 24, 18, 1, INK);
  const rightKick = 'ALL STORIES DATED 25 NOVEMBER 2026';
  text(rightKick, W - 24 - textWidth(rightKick, 1), 18, 1, RED);
  hline(24, 32, W - 48, INK, 2);
  // masthead
  textCenter('WEDNESDAY 25 NOVEMBER 2026', W / 2, 42, 4, INK);
  hline(24, 78, W - 48, INK, 1);
  textCenter("THE WORLD'S NEWS IN ONE IMAGE", W / 2, 88, 2, RED);
  // UTC timeline ticker
  rect(24, 112, W - 48, 30, INK);
  const tick = '00:18 GMT SHENZHOU-24 LIFTS OFF  •  03:56 GMT DOCKS AT TIANGONG  •  07:14 GMT OFGEM CAP +26%  •  16:08 GMT GIZA TANKER FIRE  •  17:47 GMT BANGLADESH WAGE +36%';
  text(tick, 32, 121, 1, [255, 255, 255]);
  // scenes strip: 10 illustrated tiles
  text('DRAWN SCENES FROM TODAY', 24, 150, 1, GREY);
  const tileW = 94; const tileGap = 4; const tileX0 = 24; const tileY = 162;
  ICONS.forEach((ic, i) => {
    const x = tileX0 + i * (tileW + tileGap);
    rect(x, tileY, tileW, 52, [255, 255, 255]); frame(x, tileY, tileW, 52, INK, 1);
    ic.draw(x + 17, tileY + 2);
    text(ic.n + ' ' + ic.label, x + 6, tileY + 42, 1, INK);
  });
  // lead panels
  const leadY = 222; const leadH = 232; const colW = 318; const colGap = 11;
  LEADS.forEach((lead, i) => {
    const x = 24 + i * (colW + colGap);
    frame(x, leadY, colW, leadH, INK, 2);
    if (lead.scene === 1) sceneBill(x + 2, leadY + 2, colW - 4, 96);
    else if (lead.scene === 2) sceneRocket(x + 2, leadY + 2, colW - 4, 96);
    else sceneFire(x + 2, leadY + 2, colW - 4, 96);
    text(lead.kicker, x + 10, leadY + 106, 1, RED);
    const headLines = wrap(lead.head, 26);
    headLines.slice(0, 3).forEach((ln, li) => text(ln, x + 10, leadY + 120 + li * 15, 2, INK));
    const whyLines = wrap(lead.why, 52);
    whyLines.slice(0, 2).forEach((ln, li) => text(ln, x + 10, leadY + 172 + li * 10, 1, INK));
    text(lead.sub, x + 10, leadY + 194, 1, GREY);
    text('[' + lead.tag + ' - ' + lead.src + ']', x + 10, leadY + 210, 1, tagColor(lead.tag));
  });
  // map panel + date check panel
  const mapY = 462; const mapH = 142;
  rect(24, mapY, 640, mapH, SKY); frame(24, mapY, 640, mapH, INK, 2);
  text('THE WORLD TODAY - WHERE IT HAPPENED', 34, mapY + 8, 1, INK);
  // schematic continents (ellipses)
  ellipse(150, mapY + 62, 78, 30, LAND); ellipse(205, mapY + 105, 42, 26, LAND);
  ellipse(455, mapY + 48, 42, 18, LAND); ellipse(465, mapY + 96, 46, 34, LAND);
  ellipse(575, mapY + 52, 72, 28, LAND); ellipse(592, mapY + 122, 34, 12, LAND);
  const pins: Array<[number, number, string]> = [
    [440, 40, '01'], [612, 38, '02'], [470, 84, '03'], [528, 78, '04'], [508, 92, '05'],
    [482, 30, '11'], [418, 52, '14'], [128, 48, '19'], [580, 62, '24'], [606, 66, '26'],
    [600, 76, '30'], [168, 78, '32'],
  ];
  for (const [pxx, pyy, num] of pins) {
    disc(pxx, pyy, 10, RED); disc(pxx, pyy, 8, [255, 255, 255]);
    text(num, pxx - 6, pyy - 3, 1, RED);
  }
  text('PINS: 01 LONDON  02 JIUQUAN  03 CAIRO  04 HORMUZ  05 RIYADH  11 KYIV  14 MADRID  19 WASHINGTON  24 DELHI  26 DHAKA  30 PHNOM PENH  32 HAVANA', 34, mapY + 128, 1, INK);
  text('MAP IS SCHEMATIC', 560, mapY + 8, 1, GREY);
  // date check box
  const dcX = 676; const dcW = W - 24 - dcX;
  frame(dcX, mapY, dcW, mapH, RED, 2);
  text('DATE CHECK - 25 NOV ONLY', dcX + 10, mapY + 8, 1, RED);
  text('LEFT OUT, DATED 24 NOV:', dcX + 10, mapY + 24, 1, INK);
  const excluded = ['HUAWEI US VERDICT', 'SOLOMON IS.-AUSTRALIA TREATY', 'TRUMP TARIFF PLAN', 'UKRAINE SHIP SINKING OFF LIBYA', 'BOEING 50-JET CHINA ORDER'];
  excluded.forEach((e, i) => text('- ' + e, dcX + 10, mapY + 38 + i * 10, 1, INK));
  text('9 REGIONS: UK EUROPE MIDDLE EAST', dcX + 10, mapY + 94, 1, INK);
  text('AFRICA S. ASIA E. ASIA SE ASIA', dcX + 10, mapY + 106, 1, INK);
  text('N. AMERICA LATIN AMERICA', dcX + 10, mapY + 118, 1, INK);
  // ALSO ON header
  text('ALSO ON - 25 NOVEMBER', 24, 616, 2, INK);
  const alsoRight = '41 MORE STORIES, EACH DATED 25 NOV';
  text(alsoRight, W - 24 - textWidth(alsoRight, 1), 620, 1, RED);
  hline(24, 638, W - 48, INK, 2);
  // grid: 2 columns, 21 rows
  const gridY = 648; const rowH = 16;
  const cols: Array<{ x: number; items: Item[] }> = [
    { x: 24, items: ITEMS.slice(0, 21) },
    { x: 524, items: ITEMS.slice(21) },
  ];
  for (const col of cols) {
    col.items.forEach((it, ri) => {
      const y = gridY + ri * rowH;
      if (ri % 2 === 0) rect(col.x, y - 2, 476, rowH, [255, 255, 255]);
      text(it.n, col.x + 2, y + 2, 1, RED);
      const tail = ' [' + it.tag + ' - ' + it.src + ']';
      const tailW = textWidth(tail, 1);
      const headMax = Math.floor((476 - 24 - tailW - 6) / 6);
      text(clip(it.head, headMax), col.x + 24, y + 2, 1, INK);
      text(tail, col.x + 476 - tailW, y + 2, 1, tagColor(it.tag));
    });
  }
  // footer
  hline(24, 984, W - 48, INK, 2);
  text('SOURCES: REUTERS - AP - OFGEM - CMSA - EGYPT HEALTH MINISTRY - US OFFICIALS - MARKETS - DOJ - WHO - WFP', 24, 992, 1, GREY);
  text('44 STORIES, ALL DATED WEDNESDAY 25 NOVEMBER 2026. DRAWN IN CODE. NO PHOTOGRAPHS.', 24, 1004, 1, INK);
}

function main(): void {
  build();
  const png = encodePng();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, 'entry.png');
  fs.writeFileSync(out, png);
  console.log('wrote ' + out + ' ' + png.length + ' bytes ' + W + 'x' + H);
}
main();
