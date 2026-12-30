// «В ЩЕПКИ! 3D» — браузерная физическая игра.
// Графика: Three.js. Физика: cannon-es. Сборка: esbuild -> game.js
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LEVELS } from './levels.js';
import { Sfx } from './audio.js';
import { buildPano } from './panos.js';
import { Music } from './music.js';

const $ = (id) => document.getElementById(id);
const DBG = location.search.includes('dbg');
const LOWFX = location.search.includes('lowfx'); // облегчённый режим для автотестов
const dbg = (...a) => { if (DBG) console.log('[dbg]', ...a); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Настройки ----------
const GRAVITY = -24;
const SHOT_SPEED = 28;
const AIM_PLANE_Z = 0.5;
const BOND_GAP = 0.07;
const BOND_OVERLAP = 0.42;
const BREAK_SPEED = 2.6; // связь рвётся, если блоки резко разошлись, м/с
const BREAK_STRETCH = 0.08; // ...или растянулись, м
const BREAK_ANG = 6; // ...или резко довернулись, рад/с
const IMPACT_BOND_RADIUS = 1.2; // попадание рвёт связи в этом радиусе
const MATERIAL_BOND_RADIUS = { ice: 1.55, sand: 1.3, stone: 1.1 };
const SECONDARY_BOND_RADIUS = 0.72; // доля радиуса для второго и следующих касаний шара
const PUNCH_RADIUS = 1.25; // блоки, которые выбивает удар
const PUNCH_K = 9;
const PUNCH_UP = 0.6;
const BLAST_RADIUS = 1.5;
const BLAST_K = 0.7;
// Хрупкость: с какой скорости удар блока о землю или другой блок начинает рвать связи вокруг
const CRACK_SPEED = { wood: 1.9, woodDark: 1.5, ice: 1.3, sand: 1.55, stone: 2.4 };
const CRACK_RADIUS = 0.5; // радиус крошения на пороговой скорости, м
const CRACK_RADIUS_V = 0.11; // прибавка радиуса за каждый м/с
const CRACK_RADIUS_MAX = 1.5;
const CRACK_MAX = 4; // сколько связей максимум рвёт один удар
const TARGET_IMPACT = 4.5; // жёсткий удар блока/человечка — выбивает сразу
const TARGET_LAND = 2.5; // упавший человечек выбывает, приземлившись на такой скорости
const TARGET_FALL = 0.35; // просел на столько — значит падает
const TARGET_SPEED = 3.0; // или уже летит с такой скоростью
const TARGET_SETTLE = 0.9; // приземлился и затих — выбывает
const TARGET_DROP = 4.0; // улетел ниже старта на столько — точно выбыл
const TARGET_FLY_TIME = 0.9; // сколько секунд выбитый человечек летит, прежде чем исчезнуть
const BALL_MASS = 4;
const SHOT_COOLDOWN = 0.35;
const SAVE_KEY = 'v-schepki-save-v1';
const TRAJ_N = 14;

// Реклама: заглушки. Подключение реальной рекламы — по договорённости.
const ADS_ENABLED = true;

const THEMES = {
  desert: { skyTop: '#1f6fd8', skyMid: '#63b4f4', skyBot: '#cfeeff', fog: '#cfe9fa', g1: '#e9c186', g2: '#cf9c5c', water: '#e6c691', mount: '#c9a47c', snowCap: true, ground: 'sand' },
  snow: { skyTop: '#1668d4', skyMid: '#5aabf0', skyBot: '#c4e8ff', fog: '#c9e6fa', g1: '#f6faff', g2: '#d2e3f2', water: '#4f9fd8', mount: '#7f9dc0', snowCap: true, ground: 'snow' },
  canyon: { skyTop: '#1c68cc', skyMid: '#7eb6ee', skyBot: '#ffe2bb', fog: '#f2ddc3', g1: '#e3b178', g2: '#c58850', water: '#d9a56c', mount: '#b06f43', snowCap: true, ground: 'sand' },
};

// Живые панорамы: у каждого уровня своя (ключ = id уровня).
const PANOS = {
  1: {
    key: 'wind', name: 'Ветреная пустыня',
    skyTop: '#1f6fd8', skyMid: '#63b4f4', skyBot: '#ffe7c2', fog: '#f3e2c6', fogNear: 42, fogFar: 125,
    water: '#e9c78e', mount: '#c9a47c', cap: '#f7e9d2', capRatio: 0.3,
    clouds: true, cloudCol: '#ffffff', cloudOp: 0.82, cloudDrift: 1.6,
    sun: true, sunPos: [44, 46, -112], sunCol: 0xfff0c0, sunGlow: 30, sunCore: 8,
    hemiSky: '#eaf4ff', hemiGround: '#b89a72', hemiI: 1.35, sunLight: '#fff1d6', sunI: 3.1,
    rimCol: '#a8d4ff', rimI: 0.75, exposure: 1.18,
  },
  2: {
    key: 'aurora', name: 'Северное сияние',
    skyTop: '#040a22', skyMid: '#0b2046', skyBot: '#1b4a70', fog: '#153048', fogNear: 38, fogFar: 122,
    water: '#123650', mount: '#274b6a', cap: '#dff0ff', capRatio: 0.42,
    clouds: false,
    sun: false,
    hemiSky: '#9fc4ff', hemiGround: '#2a3550', hemiI: 1.2, sunLight: '#cfe2ff', sunI: 2.35,
    rimCol: '#7fd0e8', rimI: 0.6, exposure: 1.26,
  },
  3: {
    key: 'space', name: 'Орбита пустынной планеты',
    skyTop: '#02030c', skyMid: '#080a24', skyBot: '#1b1240', fog: '#241a44', fogNear: 40, fogFar: 132,
    water: '#2a2350', mount: '#5a4478', cap: '#b9a9e6', capRatio: 0.18,
    clouds: false,
    sun: false,
    hemiSky: '#9aa0ff', hemiGround: '#4a3550', hemiI: 1.25, sunLight: '#dfe6ff', sunI: 2.6,
    rimCol: '#9a7cff', rimI: 0.8, exposure: 1.3,
  },
  4: {
    key: 'sunset', name: 'Закат в каньоне',
    skyTop: '#1a1240', skyMid: '#7a2f58', skyBot: '#ff9a4a', fog: '#d97a52', fogNear: 40, fogFar: 120,
    water: '#b5643f', mount: '#6e3340', cap: '#ffb070', capRatio: 0.25,
    clouds: true, cloudCol: '#ffa07e', cloudOp: 0.62, cloudDrift: 1.1,
    sun: true, sunPos: [10, 14, -152], sunCol: 0xffb45a, sunGlow: 64, sunCore: 16,
    hemiSky: '#ffb27a', hemiGround: '#8a4a3a', hemiI: 1.25, sunLight: '#ffb066', sunI: 3.0,
    rimCol: '#9a6cff', rimI: 0.7, exposure: 1.12,
  },
  5: {
    key: 'moon', name: 'Ледяная лунная ночь',
    skyTop: '#03061a', skyMid: '#0a1840', skyBot: '#204a7a', fog: '#1b3a5c', fogNear: 36, fogFar: 115,
    water: '#163a5e', mount: '#35587e', cap: '#eaf6ff', capRatio: 0.45,
    clouds: true, cloudCol: '#4a6a95', cloudOp: 0.42, cloudDrift: 1.4,
    sun: false,
    hemiSky: '#a8c8ff', hemiGround: '#2a3a55', hemiI: 1.2, sunLight: '#d8e8ff', sunI: 2.5,
    rimCol: '#8fd8ff', rimI: 0.65, exposure: 1.26,
  },
};

const sfx = new Sfx();
const music = new Music();

// ---------- Сохранение ----------
function defaultSave() {
  return { unlocked: 1, stars: {}, scores: [], name: '', sound: true, lastEntryId: null };
}
function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    const s = Object.assign(defaultSave(), raw);
    if (!Array.isArray(s.scores)) s.scores = [];
    if (!s.stars || typeof s.stars !== 'object') s.stars = {};
    return s;
  } catch (e) {
    return defaultSave();
  }
}
const save = loadSave();
sfx.enabled = save.sound !== false;
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}

// ---------- Рендер ----------
const canvas = $('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('err').classList.remove('hidden');
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = !LOWFX;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);

const hemi = new THREE.HemisphereLight(0xd9efff, 0xa8957c, 1.35);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 3.1);
sun.position.set(11, 24, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -13;
sun.shadow.camera.right = 13;
sun.shadow.camera.top = 16;
sun.shadow.camera.bottom = -9;
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 70;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 2.5;
scene.add(sun);
scene.add(sun.target);
// мягкая подсветка сзади, чтобы тени не были чёрными
const rim = new THREE.DirectionalLight(0xa8d4ff, 0.75);
rim.position.set(-13, 10, -12);
scene.add(rim);

const envGroup = new THREE.Group();
const structGroup = new THREE.Group();
const cannonGroup = new THREE.Group();
scene.add(envGroup, structGroup, cannonGroup);
// ---------- Текстуры (рисуем на canvas) ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function makeTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}
function speckle(g, w, h, seed, n, colors, maxS = 3) {
  const rand = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(rand() * colors.length)];
    g.globalAlpha = 0.18 + rand() * 0.45;
    const s = 1 + rand() * maxS;
    g.fillRect(rand() * w, rand() * h, s, s);
  }
  g.globalAlpha = 1;
}

const woodTex = makeTex(512, 512, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#e8b274');
  grd.addColorStop(1, '#c98d4b');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const rand = rng(11);
  // доски с разным оттенком
  const planks = 5;
  for (let i = 0; i < planks; i++) {
    const x0 = (i * w) / planks;
    const pw = w / planks;
    g.fillStyle = `rgba(${rand() > 0.5 ? 255 : 90},${rand() > 0.5 ? 225 : 55},${rand() > 0.5 ? 180 : 20},${0.05 + rand() * 0.09})`;
    g.fillRect(x0, 0, pw, h);
    // шов между досками
    g.fillStyle = 'rgba(74,40,12,.5)';
    g.fillRect(x0, 0, 3, h);
    g.fillStyle = 'rgba(255,238,210,.3)';
    g.fillRect(x0 + 3, 0, 2, h);
    // волокна
    for (let k = 0; k < 26; k++) {
      const gx = x0 + 6 + rand() * (pw - 12);
      const gy = rand() * h;
      const len = 30 + rand() * 120;
      g.strokeStyle = `rgba(${105 + rand() * 25},${62 + rand() * 20},${22 + rand() * 12},${0.08 + rand() * 0.2})`;
      g.lineWidth = 0.8 + rand() * 1.8;
      g.beginPath();
      g.moveTo(gx, gy);
      g.bezierCurveTo(gx + (rand() - 0.5) * 8, gy + len * 0.33, gx + (rand() - 0.5) * 8, gy + len * 0.66, gx + (rand() - 0.5) * 6, gy + len);
      g.stroke();
    }
    // сучки
    for (let k = 0; k < 2; k++) {
      if (rand() < 0.45) continue;
      const kx = x0 + pw * (0.3 + rand() * 0.4);
      const ky = rand() * h;
      for (let r = 5; r > 0; r--) {
        g.strokeStyle = `rgba(88,48,16,${0.16 + (5 - r) * 0.08})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(kx, ky, r * 2.2, r * 3.4, 0.2, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // гвоздики
    for (const ny of [22, h - 22]) {
      g.fillStyle = 'rgba(60,55,50,.55)';
      g.beginPath();
      g.arc(x0 + pw * 0.5, ny, 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath();
      g.arc(x0 + pw * 0.5 - 1, ny - 1, 1.1, 0, Math.PI * 2);
      g.fill();
    }
  }
  speckle(g, w, h, 13, 160, ['#f3c68d', '#a86c34', '#7b4a1e'], 2.5);
});

const iceTex = makeTex(512, 512, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, '#eaf8ff');
  grd.addColorStop(0.45, '#b9e0f8');
  grd.addColorStop(1, '#8cc6ef');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const rand = rng(23);
  // грани-многоугольники
  for (let i = 0; i < 26; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = 24 + rand() * 70;
    g.beginPath();
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rand() * 0.9;
      const px = cx + Math.cos(a) * r * (0.6 + rand() * 0.6);
      const py = cy + Math.sin(a) * r * (0.6 + rand() * 0.6);
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${0.06 + rand() * 0.16})` : `rgba(105,170,220,${0.06 + rand() * 0.14})`;
    g.fill();
  }
  // трещинки
  for (let i = 0; i < 16; i++) {
    let x = rand() * w;
    let y = rand() * h;
    g.strokeStyle = `rgba(255,255,255,${0.35 + rand() * 0.45})`;
    g.lineWidth = 1 + rand() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rand() - 0.3) * 46;
      y += (rand() - 0.3) * 54;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // искорки
  for (let i = 0; i < 90; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 2.6;
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 3);
    gr.addColorStop(0, 'rgba(255,255,255,.95)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  }
  speckle(g, w, h, 31, 120, ['#ffffff', '#d8eeff', '#a9d6f2'], 2.5);
});

const sandTex = makeTex(512, 512, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#f0cd8d');
  grd.addColorStop(1, '#d8aa66');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const rand = rng(41);
  // ветровые волны
  for (let i = 0; i < 12; i++) {
    const y0 = (i / 12) * h + rand() * 12;
    g.strokeStyle = `rgba(160,112,56,${0.07 + rand() * 0.09})`;
    g.lineWidth = 2 + rand() * 4;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = y0 + Math.sin(x * 0.03 + i) * 7;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.strokeStyle = `rgba(255,236,196,${0.16 + rand() * 0.12})`;
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = y0 + 4 + Math.sin(x * 0.03 + i) * 7;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  // камешки
  for (let i = 0; i < 60; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 3;
    g.fillStyle = `rgba(${150 + rand() * 40},${115 + rand() * 30},${70 + rand() * 25},${0.3 + rand() * 0.35})`;
    g.beginPath();
    g.ellipse(x, y, r * 1.4, r, rand() * 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,246,220,.4)';
    g.beginPath();
    g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.35, 0, 0, Math.PI * 2);
    g.fill();
  }
  speckle(g, w, h, 43, 520, ['#b98a4e', '#f5dba8', '#a97b43', '#fff0cc'], 2.2);
});

const stoneTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#9d968a';
  g.fillRect(0, 0, w, h);
  const rand = rng(53);
  const rows = 5;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const off = (r % 2) * 70;
    const cols = 4;
    const cw = w / cols;
    for (let c = -1; c <= cols; c++) {
      const x = off + c * cw;
      const shade = 150 + Math.floor(rand() * 40);
      const warm = Math.floor(rand() * 14);
      g.fillStyle = `rgb(${shade + warm},${shade - 2 + warm * 0.5},${shade - 14})`;
      g.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      // блик сверху и тень снизу
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(x + 3, y + 3, cw - 6, 4);
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.fillRect(x + 3, y + rh - 9, cw - 6, 6);
      // крапинки на камне
      for (let k = 0; k < 14; k++) {
        g.fillStyle = `rgba(${rand() > 0.5 ? 255 : 40},${rand() > 0.5 ? 250 : 40},${rand() > 0.5 ? 240 : 35},${0.04 + rand() * 0.08})`;
        g.fillRect(x + 6 + rand() * (cw - 16), y + 8 + rand() * (rh - 16), 2 + rand() * 8, 2 + rand() * 5);
      }
    }
    // шов между рядами
    g.fillStyle = 'rgba(52,47,40,.55)';
    g.fillRect(0, y, w, 3);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(0, y + 3, w, 2);
  }
  // трещины
  for (let i = 0; i < 8; i++) {
    let x = rand() * w;
    let y = rand() * h;
    g.strokeStyle = 'rgba(55,48,40,.4)';
    g.lineWidth = 1.2 + rand() * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rand() - 0.5) * 40;
      y += 10 + rand() * 26;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  speckle(g, w, h, 59, 260, ['#8f887b', '#d3cdc0', '#7a7368', '#e9e3d6'], 2.2);
});

function makeGroundTex(theme) {
  const th = THEMES[theme];
  return makeTex(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, th.g1);
    grd.addColorStop(1, th.g2);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const rand = rng(theme === 'snow' ? 71 : 73);
    const snow = theme === 'snow';
    // пятна и полосы
    for (let i = 0, n = snow ? 20 : 16; i < n; i++) {
      g.fillStyle = snow ? `rgba(165,200,232,${0.05 + rand() * 0.08})` : `rgba(150,100,50,${0.04 + rand() * 0.06})`;
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 24 + rand() * 70, 9 + rand() * 26, rand() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // волны песка или снежные заструги
    for (let i = 0; i < (snow ? 10 : 16); i++) {
      const y0 = rand() * h;
      g.strokeStyle = snow ? `rgba(180,210,238,${0.1 + rand() * 0.12})` : `rgba(160,112,56,${0.06 + rand() * 0.07})`;
      g.lineWidth = 1.5 + rand() * 2.5;
      g.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const y = y0 + Math.sin(x * 0.02 + i * 2) * 9;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    // мелкие камешки / льдинки
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 1 + rand() * 2.4;
      g.fillStyle = snow ? `rgba(255,255,255,${0.4 + rand() * 0.4})` : `rgba(${140 + rand() * 40},${108 + rand() * 30},${66 + rand() * 22},${0.25 + rand() * 0.3})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    speckle(g, w, h, 77, snow ? 700 : 600, snow ? ['#c9dff2', '#ffffff', '#b7d3ea'] : ['#b98a4e', '#f5dba8', '#a97b43'], 2.2);
  }, [10, 5]);
}

function makeBlobTex() {
  return makeTex(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
}
const blobTex = makeBlobTex();

const M = {
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.0, envMapIntensity: 0.35 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0xd9482f, roughness: 0.65, metalness: 0.0, envMapIntensity: 0.35 }),
  ice: new THREE.MeshStandardMaterial({ map: iceTex, roughness: 0.1, metalness: 0.0, envMapIntensity: 1.1, transparent: true, opacity: 0.93 }),
  sand: new THREE.MeshStandardMaterial({ map: sandTex, color: 0xe6b678, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.25 }),
  stone: new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xd4ccbe, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.4 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x3a3e48, roughness: 0.32, metalness: 0.85, envMapIntensity: 1.0 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe8b03a, roughness: 0.22, metalness: 0.9, envMapIntensity: 1.2 }),
  cactus: new THREE.MeshStandardMaterial({ color: 0x4f9a52, roughness: 0.8 }),
  rock: new THREE.MeshStandardMaterial({ color: 0x9a7a58, roughness: 0.95, flatShading: true }),
  mesa: new THREE.MeshStandardMaterial({ color: 0xb8683e, roughness: 0.95, flatShading: true }),
  pine: new THREE.MeshStandardMaterial({ color: 0x2f6b4f, roughness: 0.85, flatShading: true }),
  snow: new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.85 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.9 }),
};
const targetRed = new THREE.MeshStandardMaterial({ color: 0xe8412c, roughness: 0.45, metalness: 0.0, envMapIntensity: 0.5 });
const targetDark = new THREE.MeshStandardMaterial({ color: 0x2b2523, roughness: 0.6, metalness: 0.0, envMapIntensity: 0.4 });
const ballMat = new THREE.MeshStandardMaterial({ color: 0x343844, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.1 });
const ballBandMat = new THREE.MeshStandardMaterial({ color: 0xf0b23a, roughness: 0.25, metalness: 0.85, envMapIntensity: 1.2 });

// ---------- Частицы (конфетти, пыль, искры) ----------
class Particles {
  constructor(sceneObj, max = 240) {
    this.max = max;
    this.parts = [];
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 6;
    this.d = new THREE.Object3D();
    this.col = new THREE.Color();
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, this.col.set(0xffffff));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    sceneObj.add(this.mesh);
  }
  burst(x, y, z, count, colors, speed = 4, life = 1, opts = {}) {
    for (let i = 0; i < count; i++) {
      if (this.parts.length >= this.max) this.parts.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      const upBias = opts.up ? 0.35 + Math.random() * 0.9 : (Math.random() - 0.5) * 1.2;
      this.parts.push({
        x: x + (Math.random() - 0.5) * 0.3,
        y: y + (Math.random() - 0.5) * 0.3,
        z: z + (Math.random() - 0.5) * 0.3,
        vx: Math.cos(a) * sp,
        vy: upBias * sp + (opts.up ? 3.2 : 0),
        vz: Math.sin(a) * sp * 0.6,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        rz: Math.random() * 6,
        wx: (Math.random() - 0.5) * 14,
        wy: (Math.random() - 0.5) * 14,
        life: life * (0.6 + Math.random() * 0.6),
        maxLife: life,
        size: (opts.size || 0.17) * (0.6 + Math.random() * 0.8),
        color: colors[Math.floor(Math.random() * colors.length)],
        grav: opts.grav === undefined ? -14 : opts.grav,
      });
    }
  }
  update(dt) {
    const parts = this.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        parts.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.wx * dt;
      p.ry += p.wy * dt;
    }
    const d = this.d;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const s = p.size * Math.min(1, p.life / (p.maxLife * 0.4));
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(p.rx, p.ry, p.rz);
      d.scale.set(s * 1.5, s, s);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
      this.mesh.setColorAt(i, this.col.set(p.color));
    }
    this.mesh.count = parts.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() {
    this.parts.length = 0;
    this.mesh.count = 0;
  }
}
const particles = new Particles(scene);

// ---------- Окружение по теме ----------
let envTheme = null;
let skyMesh = null;
const envAnim = [];
let envT = 0;
function buildEnv(themeKey, panoId) {
  const pn = PANOS[panoId] || PANOS[1];
  const envKey = themeKey + '#' + pn.key;
  if (envTheme === envKey) return;
  envTheme = envKey;
  envAnim.length = 0;
  // очистить старое окружение
  while (envGroup.children.length) {
    const o = envGroup.children.pop();
    o.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        if (c.material.map && c.material.map !== blobTex) c.material.map.dispose();
        c.material.dispose();
      }
    });
  }
  const th = THEMES[themeKey];
  // свет и туман под панораму
  scene.fog = new THREE.Fog(pn.fog, pn.fogNear, pn.fogFar);
  hemi.color.set(pn.hemiSky);
  hemi.groundColor.set(pn.hemiGround);
  hemi.intensity = pn.hemiI;
  sun.color.set(pn.sunLight);
  sun.intensity = pn.sunI;
  rim.color.set(pn.rimCol);
  rim.intensity = pn.rimI;
  renderer.toneMappingExposure = pn.exposure;
  // небо: купол с градиентной текстурой
  const skyTex = makeTex(8, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, pn.skyTop);
    grd.addColorStop(0.42, pn.skyMid);
    grd.addColorStop(0.8, pn.skyBot);
    grd.addColorStop(1, pn.skyBot);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
  skyTex.wrapS = THREE.ClampToEdgeWrapping;
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(190, 24, 12), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyMesh.renderOrder = -10;
  envGroup.add(skyMesh);

  // дальняя гладь (вода или песок)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: pn.water }));
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.45;
  envGroup.add(far);
  // земля
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(96, 46), new THREE.MeshLambertMaterial({ map: makeGroundTex(themeKey) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 15);
  ground.receiveShadow = true;
  envGroup.add(ground);
  // льдины на воде (для снежной темы)
  if (themeKey === 'snow') {
    const rand = rng(97);
    const iceMat = new THREE.MeshLambertMaterial({ color: 0xe6f4ff });
    for (let i = 0; i < 7; i++) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.4 + rand() * 2.4, 1.7 + rand() * 2.4, 0.35, 7), iceMat);
      fl.position.set(-34 + i * 11 + rand() * 4, -0.32, -13 - rand() * 20);
      fl.rotation.y = rand() * 3;
      envGroup.add(fl);
    }
  }
  // горы
  const rand = rng(themeKey === 'snow' ? 111 : themeKey === 'canyon' ? 113 : 115);
  const mountMat = new THREE.MeshLambertMaterial({ color: pn.mount, flatShading: true });
  const capMat = new THREE.MeshLambertMaterial({ color: pn.cap, flatShading: true });
  const capH = pn.capRatio;
  for (let i = 0; i < 11; i++) {
    const x = -72 + i * 14.4 + (rand() - 0.5) * 9;
    const z = -62 - rand() * 38;
    const r = 7 + rand() * 8;
    const h = 9 + rand() * 11;
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountMat);
    m.position.set(x, h / 2 - 0.6, z);
    m.rotation.y = rand() * 3;
    envGroup.add(m);
    const ch = h * capH;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * ch / h * 1.08, ch, 6), capMat);
    cap.position.set(x, h - ch / 2 - 0.55, z);
    cap.rotation.y = m.rotation.y;
    envGroup.add(cap);
  }
  // облака: два слоя, ближние крупнее; медленно плывут по небу
  if (pn.clouds) {
    const cloudMat = new THREE.SpriteMaterial({ map: blobTex, color: pn.cloudCol, transparent: true, opacity: pn.cloudOp, depthWrite: false, fog: false });
    const cloudFarMat = new THREE.SpriteMaterial({ map: blobTex, color: pn.cloudCol, transparent: true, opacity: pn.cloudOp * 0.6, depthWrite: false, fog: false });
    const rand2 = rng(131);
    const drift = pn.cloudDrift || 1.4;
    const cloudsMove = [];
    for (let i = 0; i < 9; i++) {
      const cl = new THREE.Sprite(i < 6 ? cloudMat : cloudFarMat);
      const farC = i >= 6;
      const x0 = -78 + rand2() * 156;
      cl.position.set(x0, 26 + rand2() * 16 + (farC ? 6 : 0), farC ? -128 - rand2() * 30 : -82 - rand2() * 40);
      const sc = (farC ? 6 : 8) + rand2() * 7;
      cl.scale.set(sc * 2.1, sc * 0.6, 1);
      envGroup.add(cl);
      cloudsMove.push({ cl, x0, y0: cl.position.y, sp: drift * (farC ? 0.55 : 1) * (0.8 + rand2() * 0.5), ph: rand2() * 6.28 });
    }
    envAnim.push((t) => {
      for (const q of cloudsMove) {
        q.cl.position.x = ((q.x0 + 78 + t * q.sp) % 156) - 78;
        q.cl.position.y = q.y0 + Math.sin(t * 0.25 + q.ph) * 0.7;
      }
    });
  }
  // солнце: мягкое свечение + яркое ядро
  if (pn.sun) {
    const [sx, sy, sz] = pn.sunPos;
    const glowMat = new THREE.SpriteMaterial({ map: blobTex, color: pn.sunCol, transparent: true, opacity: pn.sunGlow > 40 ? 0.5 : 0.34, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const sunGlow = new THREE.Sprite(glowMat);
    sunGlow.position.set(sx, sy, sz);
    sunGlow.scale.set(pn.sunGlow, pn.sunGlow, 1);
    envGroup.add(sunGlow);
    const coreMat = new THREE.SpriteMaterial({ map: blobTex, color: 0xfff6e0, transparent: true, opacity: 0.9, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const sunCore = new THREE.Sprite(coreMat);
    sunCore.position.set(sx, sy, sz + 1);
    sunCore.scale.set(pn.sunCore, pn.sunCore, 1);
    envGroup.add(sunCore);
    envAnim.push((t) => { glowMat.opacity = (pn.sunGlow > 40 ? 0.5 : 0.34) * (0.9 + 0.1 * Math.sin(t * 0.8)); });
  }

  // декор по краям площадки (центр не трогаем — там постройки)
  const dr = rng(themeKey === 'snow' ? 151 : themeKey === 'canyon' ? 153 : 155);
  const put = (mesh, x, y, z, ry = dr() * 6.28) => {
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    envGroup.add(mesh);
    return mesh;
  };
  const spots = [];
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (6.4 + dr() * 9.5);
    const z = i < 10 ? -6.2 + dr() * 13 : -4.5 - dr() * 3.2;
    spots.push([x, z]);
  }
  // дальние за постройками — по центру, но за стеной (z < -4.6)
  spots.push([-3.2, -5.6], [3.4, -6.2], [-1.2, -6.8]);
  for (const [x, z] of spots) {
    if (themeKey === 'snow') {
      if (dr() < 0.55) {
        // ёлка в снегу
        const g = new THREE.Group();
        const hgt = 2.2 + dr() * 2.4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.7, 6), M.trunk);
        trunk.position.y = 0.35;
        g.add(trunk);
        for (let k = 0; k < 3; k++) {
          const r = (0.95 - k * 0.22) * (hgt / 3.2);
          const hh = hgt * 0.42;
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 7), M.pine);
          cone.position.y = 0.7 + k * hgt * 0.27 + hh / 2 - 0.15;
          g.add(cone);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, hh * 0.55, 7), M.snow);
          cap.position.y = cone.position.y + hh * 0.3;
          g.add(cap);
        }
        g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        put(g, x, 0, z);
      } else {
        // снежный сугроб
        const r = 0.8 + dr() * 1.3;
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M.snow);
        m.scale.y = 0.42;
        m.castShadow = true;
        m.receiveShadow = true;
        put(m, x, r * 0.12, z, 0);
      }
    } else if (themeKey === 'canyon') {
      if (dr() < 0.5) {
        // скальный столб-меса
        const r = 0.7 + dr() * 0.7;
        const hh = 1.8 + dr() * 2.6;
        const topR = r * (0.72 + dr() * 0.2);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(topR, r, hh, 6), M.mesa);
        m.castShadow = true;
        m.receiveShadow = true;
        put(m, x, hh / 2 - 0.05, z);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(topR * 0.86, topR * 0.92, 0.22, 6), M.rock);
        cap.position.set(x, hh + 0.06, z);
        cap.rotation.y = m.rotation.y;
        envGroup.add(cap);
      } else {
        const r = 0.5 + dr() * 0.8;
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M.rock);
        m.scale.y = 0.7;
        m.castShadow = true;
        m.receiveShadow = true;
        put(m, x, r * 0.35, z);
      }
    } else {
      if (dr() < 0.5) {
        // кактус
        const g = new THREE.Group();
        const hh = 1.1 + dr() * 1.2;
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, hh, 4, 10), M.cactus);
        body.position.y = hh / 2 + 0.16;
        g.add(body);
        const arms = dr() < 0.5 ? 1 : 2;
        for (let k = 0; k < arms; k++) {
          const sx = k === 0 ? 1 : -1;
          const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42 + dr() * 0.2, 3, 8), M.cactus);
          arm.position.set(sx * 0.33, hh * (0.5 + dr() * 0.2), 0);
          g.add(arm);
          const elbow = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 3, 8), M.cactus);
          elbow.rotation.z = Math.PI / 2;
          elbow.position.set(sx * 0.2, hh * (0.36 + dr() * 0.1), 0);
          g.add(elbow);
        }
        g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        put(g, x, 0, z);
      } else {
        // камень или сухой куст
        if (dr() < 0.5) {
          const r = 0.35 + dr() * 0.55;
          const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), M.rock);
          m.scale.y = 0.62;
          m.castShadow = true;
          m.receiveShadow = true;
          put(m, x, r * 0.3, z);
        } else {
          const g = new THREE.Group();
          for (let k = 0; k < 5; k++) {
            const br = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.6 + dr() * 0.4, 4), M.rock);
            br.position.set((dr() - 0.5) * 0.3, 0.3, (dr() - 0.5) * 0.3);
            br.rotation.z = (dr() - 0.5) * 0.9;
            br.rotation.x = (dr() - 0.5) * 0.9;
            g.add(br);
          }
          put(g, x, 0, z);
        }
      }
    }
  }

  // живая панорама: звёзды, планета, сияние, ветер, снег и прочее
  buildPano(pn.key, { THREE, group: envGroup, anims: envAnim, blobTex, makeTex, rng });

  // карта отражений из градиента неба (блики на льду, металле, камне)
  makeEnvMap(pn, th);
}

// ---------- Карта окружения (PMREM) ----------
let pmremGen = null;
let envRT = null;
function makeEnvMap(pn, th) {
  try {
    if (!pmremGen) pmremGen = new THREE.PMREMGenerator(renderer);
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const g = cv.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, pn.skyTop);
    grd.addColorStop(0.42, pn.skyMid);
    grd.addColorStop(0.5, pn.skyBot);
    grd.addColorStop(0.62, th.g1);
    grd.addColorStop(1, th.g2);
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 128);
    const eq = new THREE.CanvasTexture(cv);
    eq.mapping = THREE.EquirectangularReflectionMapping;
    eq.colorSpace = THREE.SRGBColorSpace;
    const rt = pmremGen.fromEquirectangular(eq);
    eq.dispose();
    if (envRT) envRT.dispose();
    envRT = rt;
    scene.environment = rt.texture;
  } catch (e) {
    scene.environment = null;
  }
}

// ---------- Пушка ----------
let cannonPivot = null;
let barrelGroup = null;
let muzzleFlash = null;
let flashT = 0;

function buildCannon() {
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75, envMapIntensity: 0.4 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x7d4f25, roughness: 0.8, envMapIntensity: 0.35 });
  const iron = M.metal;
  const gold = M.gold;

  const grp = new THREE.Group();
  grp.position.set(0, 0, 8.8);
  cannonGroup.add(grp);

  // станина
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 1.7), woodMat);
    cheek.position.set(sx * 0.62, 0.74, 0);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    grp.add(cheek);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.3), woodDark);
  cross.position.set(0, 0.42, 0.55);
  cross.castShadow = true;
  grp.add(cross);

  // ось и колёса
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 10), woodDark);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.46, 0.2);
  axle.castShadow = true;
  grp.add(axle);
  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.2, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12);
  hubGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(wheelGeo, woodMat);
    w.position.set(sx * 1.0, 0.48, 0.2);
    w.castShadow = true;
    grp.add(w);
    const hub = new THREE.Mesh(hubGeo, gold);
    hub.position.set(sx * 1.01, 0.48, 0.2);
    grp.add(hub);
  }

  // ствол на шарнире
  cannonPivot = new THREE.Group();
  cannonPivot.position.set(0, 1.2, -0.1);
  cannonPivot.rotation.order = 'YXZ';
  grp.add(cannonPivot);

  barrelGroup = new THREE.Group();
  barrelGroup.position.set(0, 0, -0.85);
  cannonPivot.add(barrelGroup);

  const barrelGeo = new THREE.CylinderGeometry(0.46, 0.35, 2.5, 22);
  barrelGeo.rotateX(Math.PI / 2); // толстый казённик назад (+Z), дуло вперёд (-Z)
  const barrel = new THREE.Mesh(barrelGeo, iron);
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  // золотые кольца
  for (const [z, r] of [[0.42, 0.45], [0.05, 0.43], [-0.55, 0.4], [-1.32, 0.37]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 24), gold);
    ring.position.z = z;
    barrelGroup.add(ring);
  }
  // казённик-набалдашник
  const breach = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), gold);
  breach.position.set(0, 0, 1.32);
  barrelGroup.add(breach);
  // тёмное дуло
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 16), new THREE.MeshBasicMaterial({ color: 0x0a0b0e }));
  bore.rotation.x = Math.PI / 2;
  bore.position.set(0, 0, -1.24);
  barrelGroup.add(bore);

  // пирамидка ядер рядом с пушкой
  const ballGeo2 = new THREE.SphereGeometry(0.23, 16, 12);
  for (const [bx, by, bz] of [[1.62, 0.23, 0.28], [2.1, 0.23, 0.12], [1.86, 0.62, 0.2], [-1.62, 0.23, 0.5]]) {
    const b = new THREE.Mesh(ballGeo2, iron);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    b.receiveShadow = true;
    grp.add(b);
  }

  // вспышка выстрела
  const flashMat = new THREE.SpriteMaterial({ map: blobTex, color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  muzzleFlash = new THREE.Sprite(flashMat);
  muzzleFlash.position.set(0, 0, -1.7);
  muzzleFlash.scale.set(2.4, 2.4, 1);
  barrelGroup.add(muzzleFlash);

  cannonPivot.rotation.x = 0.22;
  return grp;
}
buildCannon();

// ---------- Физика ----------
let world = null;
let physGround, physBlock, physBall;
const densities = { wood: 3.2, woodDark: 1.2, ice: 2.8, sand: 4.0, stone: 4.6 };

function createWorld() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, GRAVITY, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 16;
  world.solver.tolerance = 0.001;
  // В cannon-es предел трения задаётся импульсом на шаг, а не силой.
  // Делим коэффициент на шаг физики, чтобы трение было обычным (0.4–0.6).
  const FD = 1 / 60;
  world.defaultContactMaterial.friction = 0.45 * FD;
  world.defaultContactMaterial.restitution = 0.02;

  physGround = new CANNON.Material('ground');
  physBlock = new CANNON.Material('block');
  physBall = new CANNON.Material('ball');

  world.addContactMaterial(new CANNON.ContactMaterial(physGround, physBlock, { friction: 0.6 * FD, restitution: 0.02 }));
  world.addContactMaterial(new CANNON.ContactMaterial(physBlock, physBlock, { friction: 0.45 * FD, restitution: 0.02 }));
  world.addContactMaterial(new CANNON.ContactMaterial(physBall, physBlock, { friction: 0.25 * FD, restitution: 0.12 }));
  world.addContactMaterial(new CANNON.ContactMaterial(physBall, physGround, { friction: 0.4 * FD, restitution: 0.25 }));

  const groundBody = new CANNON.Body({ mass: 0, material: physGround, shape: new CANNON.Plane() });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  groundBody.kind = 'ground';
  world.addBody(groundBody);
}

// ---------- Состояние игры ----------
const S = {
  screen: 'menu', // menu | playing | pause | win | fail
  levelIdx: 0,
  ammo: 0,
  destroyed: 0,
  targetsTotal: 0,
  blocks: [],
  bonds: [],
  targets: [],
  projectiles: [],
  aimPoint: new THREE.Vector3(0, 3.2, AIM_PLANE_Z),
  aiming: false,
  pointerId: null,
  cooldown: 0,
  recoil: 0,
  shake: 0,
  time: 0,
  winAt: -1,
  failAt: -1,
  hintT: 0,
  lastCrack: -1,
};

let inPrestep = false;
const pendingKills = [];
const pendingBlasts = [];
const pendingCracks = [];

// ---------- Предметы сцены ----------
const ballGeo = new THREE.SphereGeometry(0.42, 18, 14);
const bandGeo = new THREE.TorusGeometry(0.425, 0.055, 8, 22);
const manParts = {
  bodyGeo: new THREE.CapsuleGeometry(0.145, 0.2, 4, 10),
  headGeo: new THREE.SphereGeometry(0.14, 14, 12),
  bandGeo: new THREE.TorusGeometry(0.132, 0.036, 8, 16),
  armGeo: new THREE.CapsuleGeometry(0.052, 0.14, 3, 8),
  legGeo: new THREE.CapsuleGeometry(0.06, 0.1, 3, 8),
};

function makeTarget(x, feetY, z, idx) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(manParts.bodyGeo, targetRed);
  body.position.y = -0.03;
  group.add(body);
  const head = new THREE.Mesh(manParts.headGeo, targetDark);
  head.position.y = 0.21;
  group.add(head);
  const band = new THREE.Mesh(manParts.bandGeo, targetRed);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.225;
  group.add(band);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(manParts.armGeo, targetRed);
    arm.position.set(sx * 0.19, 0.0, 0);
    arm.rotation.z = sx * 0.45;
    group.add(arm);
    const leg = new THREE.Mesh(manParts.legGeo, targetRed);
    leg.position.set(sx * 0.08, -0.26, 0);
    group.add(leg);
  }
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
    }
  });
  structGroup.add(group);

  const b = new CANNON.Body({
    mass: 0.5,
    material: physBlock,
    shape: new CANNON.Cylinder(0.16, 0.16, 0.56, 8),
    position: new CANNON.Vec3(x, feetY + 0.29, z),
    linearDamping: 0.05,
    angularDamping: 0.32,
    allowSleep: true,
    sleepSpeedLimit: 0.25,
    sleepTimeLimit: 0.4,
  });
  b.kind = 'target';
  world.addBody(b);

  const t = { body: b, group, alive: true, startY: feetY + 0.29, idx, falling: false, fallAt: 0, dying: false, flyT: 0, gone: false };
  b.addEventListener('collide', (e) => {
    if (!t.alive || t.dying || inPrestep) return;
    const other = e.body;
    // прямое попадание шара — выбивает с разлётом
    if (other.kind === 'ball') {
      t.dying = true;
      const pv = (other.pl && other.pl.prevVel) || null;
      pendingKills.push({ t, mode: 'fly', dir: pv, speed: 9.5 });
      return;
    }
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (other.kind === 'ground') {
      // упавший человечек приземлился — выбывает
      if (t.falling && v > TARGET_LAND) {
        t.dying = true;
        pendingKills.push({ t, mode: 'poof' });
      }
      return;
    }
    if (other.kind === 'block' || other.kind === 'target') {
      if (v > TARGET_IMPACT) {
        t.dying = true;
        pendingKills.push({ t, mode: 'fly', dir: null, speed: 4.5 });
      }
    }
  });
  return t;
}

function addBlock(b) {
  const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
  const mesh = new THREE.Mesh(geo, M[b.mat] || M.wood);
  mesh.position.set(b.x, b.y, b.z);
  if (b.rot) mesh.rotation.set(b.rot.x || 0, b.rot.y || 0, b.rot.z || 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  structGroup.add(mesh);

  const body = new CANNON.Body({
    mass: (densities[b.mat] || 2) * b.w * b.h * b.d,
    material: physBlock,
    shape: new CANNON.Box(new CANNON.Vec3(b.w / 2, b.h / 2, b.d / 2)),
    position: new CANNON.Vec3(b.x, b.y, b.z),
    linearDamping: 0.04,
    angularDamping: 0.2,
    allowSleep: true,
    sleepSpeedLimit: 0.3,
    sleepTimeLimit: 0.35,
  });
  if (b.rot) body.quaternion.setFromEuler(b.rot.x || 0, b.rot.y || 0, b.rot.z || 0);
  body.kind = 'block';
  body.matKey = b.mat;
  const bmat = b.mat;
  // Удар блока о землю или другой блок крошит связи рядом с местом удара.
  body.addEventListener('collide', (e) => {
    if (inPrestep) return;
    const other = e.body;
    if (other.kind !== 'ground' && other.kind !== 'block' && other.kind !== 'target') return;
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (v < (CRACK_SPEED[bmat] || 2.2)) return;
    const c = e.contact;
    pendingCracks.push({ mat: bmat, v, x: c.bi.position.x + c.ri.x, y: c.bi.position.y + c.ri.y, z: c.bi.position.z + c.ri.z });
  });
  world.addBody(body);
  return { body, mesh, mat: b.mat, data: b };
}

function clearLevel() {
  for (const b of S.bonds) if (world) world.removeConstraint(b.c);
  for (const bl of S.blocks) if (world) world.removeBody(bl.body);
  for (const t of S.targets) if (world && !t.gone) world.removeBody(t.body);
  for (const p of S.projectiles) {
    if (world) world.removeBody(p.body);
    if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
  }
  while (structGroup.children.length) {
    const c = structGroup.children.pop();
    c.traverse((o) => {
      if (o.geometry && o.geometry !== ballGeo && o.geometry !== bandGeo && !Object.values(manParts).includes(o.geometry)) o.geometry.dispose();
    });
  }
  S.bonds = [];
  S.blocks = [];
  S.targets = [];
  S.projectiles = [];
  world = null;
  particles.clear();
}

function loadLevel(idx, mode) {
  clearLevel();
  S.levelIdx = clamp(idx, 0, LEVELS.length - 1);
  const lvl = LEVELS[S.levelIdx];
  buildEnv(lvl.theme, lvl.id);
  music.setTrack((PANOS[lvl.id] || PANOS[1]).key);
  createWorld();
  const built = lvl.build();

  // блоки
  for (const b of built.blocks) S.blocks.push(addBlock(b));

  // связи между касающимися блоками: блоки «склеиваются» по площади контакта
  const pairs = [];
  const overlap = (delta, ha, hb) => ha + hb - Math.abs(delta);
  for (let i = 0; i < S.blocks.length; i++) {
    const a = S.blocks[i].data;
    if (a.rot) continue;
    for (let j = i + 1; j < S.blocks.length; j++) {
      const b = S.blocks[j].data;
      if (b.rot) continue;
      const ox = overlap(a.x - b.x, a.w / 2, b.w / 2);
      const oy = overlap(a.y - b.y, a.h / 2, b.h / 2);
      const oz = overlap(a.z - b.z, a.d / 2, b.d / 2);
      if (ox < -BOND_GAP || oy < -BOND_GAP || oz < -BOND_GAP) continue;
      const mn = Math.min(ox, oy, oz);
      if (mn > BOND_OVERLAP) continue; // слишком глубокое взаимное проникновение — не контакт
      // соприкасаются по одной оси, а по двум другим реально перекрываются
      const area = Math.max(0, ox) * Math.max(0, oy) + Math.max(0, oy) * Math.max(0, oz) + Math.max(0, ox) * Math.max(0, oz);
      const sum = ox + oy + oz;
      pairs.push({ i, j, score: area - mn * 0.3 + sum * 0.05 });
    }
  }
  pairs.sort((p, q) => q.score - p.score);
  const perBlock = new Int16Array(S.blocks.length);
  const MAX_BONDS = 240;
  const PER_BLOCK = 6;
  for (const cand of pairs) {
    if (S.bonds.length >= MAX_BONDS) break;
    if (perBlock[cand.i] >= PER_BLOCK || perBlock[cand.j] >= PER_BLOCK) continue;
    const A = S.blocks[cand.i];
    const B = S.blocks[cand.j];
    let c;
    try {
      c = new CANNON.LockConstraint(A.body, B.body, { maxForce: 1e7 });
    } catch (e) {
      continue;
    }
    world.addConstraint(c);
    S.bonds.push({ c, a: A.body, b: B.body, mat: A.mat });
    perBlock[cand.i]++;
    perBlock[cand.j]++;
  }

  // человечки
  built.targets.forEach((t, i) => S.targets.push(makeTarget(t.x, t.y, t.z, i)));

  S.ammo = lvl.ammo;
  S.destroyed = 0;
  S.targetsTotal = S.targets.length;
  S.cooldown = 0;
  S.winAt = -1;
  S.failAt = -1;
  S.recoil = 0;
  S.shake = 0;
  S.aiming = false;
  S.aimPoint.set(0, 3.2, AIM_PLANE_Z);
  aimCannonAt(S.aimPoint);
  reticle.visible = false;
  trajectory.visible = false;
  // дать конструкции устояться до старта
  inPrestep = true;
  for (let i = 0; i < 26; i++) world.step(1 / 60);
  inPrestep = false;
  pendingKills.length = 0;
  pendingBlasts.length = 0;
  pendingCracks.length = 0;

  if (mode !== 'menu') $('hud').classList.remove('hidden');
  updateHud();
}

// ---------- Цели (прицел, траектория) ----------
const reticle = new THREE.Group();
{
  const rm = new THREE.MeshBasicMaterial({ color: 0xff2b2b, depthTest: false, transparent: true, opacity: 0.95 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 8, 28), rm);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), rm);
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 0.055), rm);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.055), rm);
  ring.renderOrder = 20;
  dot.renderOrder = 20;
  b1.renderOrder = 20;
  b2.renderOrder = 20;
  reticle.add(ring, dot, b1, b2);
  reticle.visible = false;
  scene.add(reticle);
}
const trajectory = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.085, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.9, depthTest: false }),
  TRAJ_N
);
trajectory.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
trajectory.frustumCulled = false;
trajectory.renderOrder = 19;
trajectory.visible = false;
scene.add(trajectory);
const trajDummy = new THREE.Object3D();
const tmpV1 = new THREE.Vector3();

function computeShot(target) {
  cannonGroup.updateMatrixWorld(true);
  const start = new THREE.Vector3(0, 0, -2.05);
  cannonPivot.localToWorld(start);
  const flight = Math.max(0.15, start.distanceTo(target) / SHOT_SPEED);
  const vel = target.clone().sub(start).divideScalar(flight);
  vel.y += -0.5 * GRAVITY * flight;
  return { start, vel, flight };
}

function aimCannonAt(target) {
  const dx = target.x - 0;
  const dy = target.y - 1.2;
  const dz = target.z - 8.7;
  const len = Math.hypot(dx, dy, dz) || 1;
  cannonPivot.rotation.y = Math.atan2(-dx, -dz);
  cannonPivot.rotation.x = clamp(Math.asin(dy / len), -0.5, 1.1);
}

function updateTrajectory() {
  const { start, vel, flight } = computeShot(S.aimPoint);
  for (let i = 0; i < TRAJ_N; i++) {
    const t = ((i + 1) / TRAJ_N) * flight * 0.94;
    trajDummy.position.set(
      start.x + vel.x * t,
      start.y + vel.y * t + 0.5 * GRAVITY * t * t,
      start.z + vel.z * t
    );
    const s = 1 - (i / TRAJ_N) * 0.45;
    trajDummy.scale.setScalar(s);
    trajDummy.rotation.set(0, 0, 0);
    trajDummy.updateMatrix();
    trajectory.setMatrixAt(i, trajDummy.matrix);
  }
  trajectory.instanceMatrix.needsUpdate = true;
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function aimFromPointer(e) {
  const r = canvas.getBoundingClientRect();
  ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const o = raycaster.ray.origin;
  const d = raycaster.ray.direction;
  if (d.z >= -0.02) return false;
  const t = (AIM_PLANE_Z - o.z) / d.z;
  if (t <= 0) return false;
  const x = clamp(o.x + d.x * t, -5.2, 5.2);
  const y = clamp(o.y + d.y * t, 0.12, 11.5);
  S.aimPoint.set(x, y, AIM_PLANE_Z);
  return true;
}

// ---------- Выстрел и разрушение ----------
function shoot(target) {
  if (S.screen !== 'playing' || S.cooldown > 0 || S.ammo <= 0) return false;
  S.ammo--;
  S.cooldown = SHOT_COOLDOWN;
  S.failAt = -1;
  updateHud();

  sfx.shoot();
  S.recoil = 1;
  S.shake = Math.max(S.shake, 0.1);
  flashT = 0.12;

  aimCannonAt(target);
  const { start, vel } = computeShot(target);

  const body = new CANNON.Body({
    mass: BALL_MASS,
    material: physBall,
    shape: new CANNON.Sphere(0.42),
    position: new CANNON.Vec3(start.x, start.y, start.z),
    linearDamping: 0.01,
    angularDamping: 0.05,
  });
  body.velocity.set(vel.x, vel.y, vel.z);
  body.angularVelocity.set(3, 1.5, 0.5);
  body.allowSleep = false;
  body.kind = 'ball';

  const mesh = new THREE.Group();
  const sphere = new THREE.Mesh(ballGeo, ballMat);
  sphere.castShadow = true;
  mesh.add(sphere);
  const band = new THREE.Mesh(bandGeo, ballBandMat);
  band.rotation.x = Math.PI / 2;
  mesh.add(band);
  mesh.position.copy(start);
  structGroup.add(mesh);

  const proj = { body, mesh, age: 0, hitAt: null, hits: 0 };
  body.pl = proj;
  body.addEventListener('collide', onBallCollide);
  S.projectiles.push(proj);
  world.addBody(body);

  if (S.hintT > 0) {
    S.hintT = 0;
    $('hint').classList.remove('show');
  }
  return true;
}

function onBallCollide(e) {
  const proj = e.target.pl;
  if (!proj || proj.hits >= 4 || inPrestep) return;
  const other = e.body;
  const c = e.contact;
  const iv = Math.abs(c.getImpactVelocityAlongNormal());
  if (proj.hits > 0 && iv < 2.2) return;

  const pt = new THREE.Vector3(c.bi.position.x + c.ri.x, c.bi.position.y + c.ri.y, c.bi.position.z + c.ri.z);
  const matKey = other.matKey || (other.kind === 'block' ? 'wood' : null);
  proj.hits++;
  if (proj.hits === 1) proj.hitAt = S.time;

  sfx.hit(matKey || 'sand');
  S.shake = Math.max(S.shake, 0.13);
  const dust = matKey === 'ice' ? [0xffffff, 0xcdeeff, 0x9fd4f5] : matKey === 'wood' || matKey === 'woodDark' ? [0xd9a05f, 0x8a5a2b, 0xf0c890] : [0xd9b06c, 0xb98a4e, 0xe8d3b0];
  particles.burst(pt.x, pt.y, pt.z, 9, dust, 3.6, 0.55, { size: 0.13, grav: -9 });

  // направление удара — скорость шара до шага физики (после отскока она уже другая)
  const pv = proj.prevVel || { x: 0, y: 0, z: -1 };
  const vl = Math.hypot(pv.x, pv.y, pv.z) || 1;
  const dir = { x: pv.x / vl, y: pv.y / vl, z: pv.z / vl };
  pendingBlasts.push({ pt, big: proj.hits === 1, matKey, dir });
  if (proj.hits === 1) sfx.collapse();
}

// Всё, что меняет состав мира (удаление тел и связей), делаем ПОСЛЕ шага физики.
function processPending() {
  while (pendingKills.length) {
    const k = pendingKills.shift();
    killTarget(k.t, k.mode, k.dir, k.speed);
  }
  while (pendingBlasts.length) {
    const b = pendingBlasts.shift();
    blast(b.pt, b.big, b.matKey, b.dir);
  }
  while (pendingCracks.length) {
    const c = pendingCracks.shift();
    crackAt(c);
  }
}

// Удар блока крошит ближайшие связи: чем сильнее удар, тем шире и надёжнее.
function crackAt(ev) {
  if (!world || !S.bonds.length) return;
  if (ev.v < (CRACK_SPEED[ev.mat] || 2.2)) return;
  const r = Math.min(CRACK_RADIUS_MAX, CRACK_RADIUS + CRACK_RADIUS_V * ev.v);
  const prob = Math.min(1, 0.8 * (0.45 + 0.25 * ev.v));
  const cand = [];
  for (const b of S.bonds) {
    b.a.pointToWorldFrame(b.c.pivotA, bTmp);
    const dx = bTmp.x - ev.x;
    const dy = bTmp.y - ev.y;
    const dz = bTmp.z - ev.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < r * r) cand.push({ b, d2 });
  }
  if (!cand.length) return;
  cand.sort((p, q) => p.d2 - q.d2);
  let cnt = 0;
  for (const c of cand) {
    if (cnt >= CRACK_MAX) break;
    if (Math.random() >= prob) continue;
    const i = S.bonds.indexOf(c.b);
    if (i < 0) continue;
    c.b.a.wakeUp();
    c.b.b.wakeUp();
    breakBond(i);
    cnt++;
  }
  if (cnt > 0) {
    const dust = ev.mat === 'ice' ? [0xffffff, 0xcdeeff, 0x9fd4f5] : ev.mat === 'wood' || ev.mat === 'woodDark' ? [0xd9a05f, 0x8a5a2b, 0xf0c890] : [0xd9b06c, 0xb98a4e, 0xe8d3b0];
    particles.burst(ev.x, ev.y, ev.z, 4, dust, 2.4, 0.4, { size: 0.11, grav: -9 });
  }
}

const bTmp = new CANNON.Vec3();
const bTmp2 = new CANNON.Vec3();
function breakBond(i) {
  const b = S.bonds[i];
  if (world) world.removeConstraint(b.c);
  S.bonds.splice(i, 1);
  wakeTargets();
  if (S.time - S.lastCrack > 0.1) {
    S.lastCrack = S.time;
    sfx.crack(b.mat);
  }
}

// Будим всех живых человечков: спящий в воздухе без опоры иначе так и висит.
function wakeTargets() {
  for (const t of S.targets) {
    if (t.alive && !t.gone && t.body.sleepState !== CANNON.Body.AWAKE) t.body.wakeUp();
  }
}

function wakeAllBlocks() {
  // Спящий блок в связке работает как неподвижная опора, поэтому при ударе
  // будим всю конструкцию — дальше она сама успокоится и уснёт.
  for (const bl of S.blocks) bl.body.wakeUp();
}

function blast(point, big, matKey, dir) {
  if (!world) return;
  wakeAllBlocks();
  wakeTargets();

  // 1. Рвём связи рядом с точкой попадания.
  const baseR = MATERIAL_BOND_RADIUS[matKey] || IMPACT_BOND_RADIUS;
  const R = big ? baseR : baseR * SECONDARY_BOND_RADIUS;
  for (let i = S.bonds.length - 1; i >= 0; i--) {
    const b = S.bonds[i];
    b.a.pointToWorldFrame(b.c.pivotA, bTmp);
    const dx = bTmp.x - point.x;
    const dy = bTmp.y - point.y;
    const dz = bTmp.z - point.z;
    if (dx * dx + dy * dy + dz * dz < R * R) breakBond(i);
  }

  // 2. Удар «выбивает» блоки у точки попадания по направлению полёта шара.
  const D = dir || { x: 0, y: 0, z: -1 };
  for (const bl of S.blocks) {
    const body = bl.body;
    const dx = body.position.x - point.x;
    const dy = body.position.y - point.y;
    const dz = body.position.z - point.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > PUNCH_RADIUS * PUNCH_RADIUS) continue;
    const d = Math.sqrt(d2);
    const f = 1 - d / PUNCH_RADIUS;
    const k = body.mass * PUNCH_K * (0.35 + 0.65 * f);
    body.wakeUp();
    body.applyImpulse(
      new CANNON.Vec3((D.x + dx * 0.25) * k, (D.y * 0.5 + PUNCH_UP * 0.25 + dy * 0.2) * k, (D.z + dz * 0.25) * k),
      new CANNON.Vec3(0, 0, 0)
    );
  }

  // 3. Небольшая ударная волна вокруг точки удара.
  for (const bl of S.blocks) {
    const body = bl.body;
    const dx = body.position.x - point.x;
    const dy = body.position.y - point.y;
    const dz = body.position.z - point.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > BLAST_RADIUS * BLAST_RADIUS) continue;
    const d = Math.sqrt(d2);
    const f = 1 - d / BLAST_RADIUS;
    const inv = 1 / Math.max(0.4, d);
    const k = body.mass * BLAST_K * f;
    body.applyImpulse(new CANNON.Vec3(dx * inv * k, (dy * inv + 0.25) * k, dz * inv * k), new CANNON.Vec3(0, 0, 0));
  }

  // 4. Человечков рядом отбрасывает.
  for (const t of S.targets) {
    if (!t.alive) continue;
    const body = t.body;
    const dx = body.position.x - point.x;
    const dy = body.position.y - point.y;
    const dz = body.position.z - point.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 1.8 * 1.8) continue;
    const d = Math.sqrt(d2);
    const f = 1 - d / 1.8;
    const inv = 1 / Math.max(0.4, d);
    const k = body.mass * 5 * f;
    body.wakeUp();
    body.applyImpulse(new CANNON.Vec3(dx * inv * k, (dy * inv + 0.4) * k, dz * inv * k), new CANNON.Vec3(0, 0, 0));
  }
}

// человечек выбывает из игры; «пуф» и исчезновение — в finishTarget
function killTarget(t, mode = 'poof', dir = null, speed = 4) {
  if (!t.alive) return;
  t.alive = false;
  t.dying = false;
  S.destroyed++;
  sfx.pop();
  S.shake = Math.max(S.shake, 0.07);
  updateHud();
  const p = t.body.position;
  if (mode === 'fly' && world && !t.gone) {
    // выбитый человечек летит и кувыркается, потом исчезает
    t.flyT = 0;
    const b = t.body;
    b.wakeUp();
    let dx = dir ? dir.x : (p.x >= 0 ? 0.35 : -0.35);
    let dy = dir ? dir.y : 0.5;
    let dz = dir ? dir.z : -0.7;
    if (!dir) dz = -0.5;
    const dl = Math.hypot(dx, dy, dz) || 1;
    dx /= dl;
    dy /= dl;
    dz /= dl;
    const k = b.mass * speed;
    b.applyImpulse(new CANNON.Vec3(dx * k, (Math.max(0.2, dy) + 0.5) * k, dz * k), new CANNON.Vec3(0, 0, 0));
    b.angularVelocity.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 18);
    particles.burst(p.x, p.y + 0.1, p.z, 6, [0xe8412c, 0xff6b4a, 0x2b2523], 3, 0.45, { size: 0.1 });
    return;
  }
  finishTarget(t, p.x, p.y + 0.15, p.z, 16);
}

function finishTarget(t, x, y, z, n = 14) {
  if (t.gone) return;
  t.gone = true;
  particles.burst(x, y, z, n, [0xe8412c, 0xff6b4a, 0x2b2523, 0xffd23f, 0xffffff], 5, 1.0, { up: true, size: 0.15 });
  if (world) world.removeBody(t.body);
  t.group.visible = false;
}

function removeBlock(i) {
  const bl = S.blocks[i];
  for (let j = S.bonds.length - 1; j >= 0; j--) {
    const b = S.bonds[j];
    if (b.a === bl.body || b.b === bl.body) {
      if (world) world.removeConstraint(b.c);
      S.bonds.splice(j, 1);
    }
  }
  if (world) world.removeBody(bl.body);
  structGroup.remove(bl.mesh);
  bl.mesh.geometry.dispose();
  S.blocks.splice(i, 1);
}

function removeProjectile(i) {
  const p = S.projectiles[i];
  if (world) world.removeBody(p.body);
  if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
  S.projectiles.splice(i, 1);
}

function updatePlaying(dt) {
  S.cooldown = Math.max(0, S.cooldown - dt);

  // связи: растянулись или резко разошлись — рвём
  for (let i = S.bonds.length - 1; i >= 0; i--) {
    const b = S.bonds[i];
    const a = b.a;
    const c = b.b;
    if (a.sleepState === CANNON.Body.SLEEPING && c.sleepState === CANNON.Body.SLEEPING) continue;
    a.pointToWorldFrame(b.c.pivotA, bTmp);
    c.pointToWorldFrame(b.c.pivotB, bTmp2);
    const sx = bTmp.x - bTmp2.x;
    const sy = bTmp.y - bTmp2.y;
    const sz = bTmp.z - bTmp2.z;
    const stretch = Math.hypot(sx, sy, sz);
    const dvx = a.velocity.x - c.velocity.x;
    const dvy = a.velocity.y - c.velocity.y;
    const dvz = a.velocity.z - c.velocity.z;
    const rel = Math.hypot(dvx, dvy, dvz);
    const avx = a.angularVelocity.x - c.angularVelocity.x;
    const avy = a.angularVelocity.y - c.angularVelocity.y;
    const avz = a.angularVelocity.z - c.angularVelocity.z;
    const av = Math.hypot(avx, avy, avz);
    if (stretch > BREAK_STRETCH || rel > BREAK_SPEED || av > BREAK_ANG) {
      a.wakeUp();
      c.wakeUp();
      wakeAllBlocks();
      breakBond(i);
    }
  }

  // синхронизация мешей с физикой
  for (const bl of S.blocks) {
    bl.mesh.position.copy(bl.body.position);
    bl.mesh.quaternion.copy(bl.body.quaternion);
  }
  for (const p of S.projectiles) {
    p.mesh.position.copy(p.body.position);
    p.mesh.quaternion.copy(p.body.quaternion);
  }
  for (const t of S.targets) {
    if (t.gone) continue;
    t.group.position.copy(t.body.position);
    t.group.quaternion.copy(t.body.quaternion);
  }

  // упавшие блоки убираем
  for (let i = S.blocks.length - 1; i >= 0; i--) {
    const p = S.blocks[i].body.position;
    if (p.y < -14 || Math.abs(p.x) > 32 || p.z > 45 || p.z < -45) removeBlock(i);
  }

  // если обломки ещё шевелятся — будим человечков, чтобы никто не спал в воздухе
  let rubbleMoving = S.time - S.lastCrack < 0.15;
  if (!rubbleMoving) {
    for (const bl of S.blocks) {
      const body = bl.body;
      if (body.sleepState !== CANNON.Body.SLEEPING && body.velocity.lengthSquared() + body.angularVelocity.lengthSquared() > 0.05) {
        rubbleMoving = true;
        break;
      }
    }
  }
  if (rubbleMoving) wakeTargets();

  // человечки: сначала падают и кувыркаются, выбывают при приземлении или жёстком ударе
  for (const t of S.targets) {
    if (t.gone) continue;
    const b = t.body;
    const speed = b.velocity.length();
    if (!t.alive) {
      // выбитый человечек: летит, кувыркается, потом исчезает
      t.flyT += dt;
      if (t.flyT > 0.2 && (speed < 0.8 || t.flyT > TARGET_FLY_TIME || b.position.y < -2)) {
        finishTarget(t, b.position.x, b.position.y + 0.15, b.position.z, 14);
      }
      continue;
    }
    if (b.position.y < -2) {
      killTarget(t, 'poof');
      continue;
    }
    const drop = t.startY - b.position.y;
    if (!t.falling && (drop > TARGET_FALL || speed > TARGET_SPEED)) {
      t.falling = true;
      t.fallAt = S.time;
    }
    if (t.falling) {
      if (drop > TARGET_DROP) {
        killTarget(t, 'poof');
        continue;
      }
      if (speed < TARGET_SETTLE && S.time - t.fallAt > 0.3) killTarget(t, 'poof');
    }
  }

  // снаряды: убираем, когда отработали
  for (let i = S.projectiles.length - 1; i >= 0; i--) {
    const p = S.projectiles[i];
    p.age += dt;
    const slow = p.body.velocity.length() < 0.6;
    const done = p.age > 4.5 || p.body.position.y < -10 || (p.hitAt !== null && S.time - p.hitAt > (slow ? 0.25 : 1.5));
    if (done) removeProjectile(i);
  }

  // победа
  if (S.destroyed >= S.targetsTotal && S.winAt < 0) {
    S.winAt = 0.85;
    S.failAt = -1;
    celebrate();
  }
  if (S.winAt > 0) {
    S.winAt -= dt;
    if (S.winAt <= 0) winLevel();
    return;
  }

  // поражение: снаряды кончились, снаряды в полёте закончились, а цели живы
  if (S.destroyed < S.targetsTotal && S.ammo === 0 && S.projectiles.length === 0) {
    if (S.failAt < 0) S.failAt = 1.4;
  } else if (S.destroyed < S.targetsTotal && (S.ammo > 0 || S.projectiles.length > 0)) {
    S.failAt = -1;
  }
  if (S.failAt > 0) {
    S.failAt -= dt;
    if (S.failAt <= 0) failLevel();
  }
}

function celebrate() {
  sfx.win();
  const colors = [0xffd23f, 0xff5a5a, 0x4fa8ff, 0x7be07b, 0xff7be0, 0xffffff, 0xff9f1c];
  for (let i = 0; i < 3; i++) {
    particles.burst(-1.6 + i * 1.6, 6.2 + i * 0.4, 0.6, 26, colors, 8.5, 2.6, { up: true, size: 0.2, grav: -8 });
  }
  // фонтанчики у земли
  particles.burst(-2.4, 0.4, 1.0, 16, colors, 7, 1.8, { up: true, size: 0.18, grav: -10 });
  particles.burst(2.4, 0.4, 1.0, 16, colors, 7, 1.8, { up: true, size: 0.18, grav: -10 });
}

// ---------- Итоги уровня ----------
function starsFor(lvl) {
  const left = S.ammo;
  if (left >= Math.ceil(lvl.ammo * 0.5)) return 3;
  if (left >= Math.ceil(lvl.ammo * 0.2)) return 2;
  return 1;
}

function winLevel() {
  S.screen = 'win';
  S.winAt = -1;
  const lvl = LEVELS[S.levelIdx];
  const stars = starsFor(lvl);
  const score = S.targetsTotal * 100 + S.ammo * 60 + stars * 150 + lvl.id * 100;

  save.stars[lvl.id] = Math.max(save.stars[lvl.id] || 0, stars);
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, lvl.id + 1));
  const entry = {
    id: Date.now() + '-' + Math.floor(Math.random() * 1000),
    name: save.name || 'Стрелок',
    score,
    level: lvl.id,
    levelName: lvl.name,
    date: new Date().toISOString().slice(0, 10),
  };
  save.scores.push(entry);
  save.scores.sort((a, b) => b.score - a.score);
  save.scores = save.scores.slice(0, 10);
  save.lastEntryId = entry.id;
  persist();

  $('winTitle').textContent = lvl.id === LEVELS.length && stars === 3 ? 'Ледяной дворец пал!' : 'В щепки!';
  $('winStars').innerHTML = starsHtml(stars, true);
  $('winScore').textContent = score;
  $('winKilled').textContent = `${S.destroyed}/${S.targetsTotal}`;
  $('winAmmo').textContent = S.ammo;
  $('nameInput').value = save.name || '';
  $('nextBtn').textContent = lvl.id < LEVELS.length ? '▶ Следующий уровень' : '▶ Начать с первого уровня';
  renderTop($('winTop'), entry.id, 5);
  updateMenuBest();
  showOverlay('win');
  updatePauseSoundBtn();
}

function failLevel() {
  S.screen = 'fail';
  S.failAt = -1;
  sfx.fail();
  const left = S.targetsTotal - S.destroyed;
  $('failText').textContent = `Осталось сбить человечков: ${left}`;
  if (ADS_ENABLED) {
    $('adAmmoBtn').style.display = '';
  } else {
    $('adAmmoBtn').style.display = 'none';
  }
  showOverlay('fail');
}

// ---------- Интерфейс ----------
const OVERLAYS = ['menu', 'levels', 'howto', 'top', 'pause', 'win', 'fail', 'adModal'];
function showOverlay(id) {
  for (const o of ['err', ...OVERLAYS]) $(o).classList.toggle('hidden', o !== id);
  const hudOn = S.screen === 'playing';
  $('hud').classList.toggle('hidden', !hudOn);
}
function hideOverlays() {
  for (const o of OVERLAYS) $(o).classList.add('hidden');
}

function starsHtml(n, big) {
  let html = '';
  for (let i = 0; i < 3; i++) html += i < n ? '<span class="on">★</span>' : '★';
  return html;
}

function updateHud() {
  if (!LEVELS[S.levelIdx]) return;
  $('ammo').textContent = S.ammo;
  $('lvlNum').textContent = S.levelIdx + 1;
  $('menCount').textContent = `${S.destroyed}/${S.targetsTotal}`;
  const dots = $('dots');
  let dh = '';
  for (let i = 0; i < LEVELS.length; i++) {
    const done = (save.stars[i + 1] || 0) > 0;
    dh += `<i class="${i === S.levelIdx ? 'cur' : done ? 'done' : ''}"></i>`;
  }
  dots.innerHTML = dh;
  const hint = $('hint');
  if (S.screen === 'playing' && S.hintT > 0) hint.classList.add('show');
  else hint.classList.remove('show');
}

function renderTop(el, highlightId, limit) {
  el.innerHTML = '';
  const list = limit ? save.scores.slice(0, limit) : save.scores;
  if (!list.length) {
    const d = document.createElement('div');
    d.className = 'top-empty';
    d.textContent = 'Пока пусто. Пройди уровень — и ты в таблице!';
    el.appendChild(d);
    return;
  }
  list.forEach((s, i) => {
    const row = document.createElement('div');
    row.className = 'top-row' + (s.id === highlightId ? ' me' : '');
    const place = document.createElement('span');
    place.className = 'place';
    place.textContent = i + 1;
    const name = document.createElement('span');
    name.className = 'tname';
    name.textContent = s.name || 'Стрелок';
    const lvl = document.createElement('span');
    lvl.className = 'tlvl';
    lvl.textContent = `ур. ${s.level}`;
    const sc = document.createElement('span');
    sc.className = 'tscore';
    sc.textContent = s.score;
    row.append(place, name, lvl, sc);
    el.appendChild(row);
  });
}

function renderLevels() {
  const box = $('levelsList');
  box.innerHTML = '';
  LEVELS.forEach((lvl, i) => {
    const unlocked = i < save.unlocked;
    const st = save.stars[lvl.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-card' + (unlocked ? '' : ' locked');
    btn.innerHTML =
      `<span class="num">${unlocked ? lvl.id : '🔒'}</span>` +
      `<span class="info"><b>${lvl.name}</b><span>${lvl.ammo} снарядов · ${COUNTS[i]} человечков</span></span>` +
      `<span class="lstars">${starsHtml(st)}</span>`;
    btn.addEventListener('click', () => {
      sfx.click();
      if (!unlocked) {
        toast('Уровень закрыт. Пройди предыдущий!');
        return;
      }
      startLevel(i);
    });
    box.appendChild(btn);
  });
}

function updateMenuBest() {
  const best = save.scores.length ? save.scores[0].score : 0;
  $('bestMenu').innerHTML = `🏆 Рекорд: <b>${best}</b>`;
}

function updatePauseSoundBtn() {
  $('pauseSoundBtn').textContent = sfx.enabled ? '🔊 Звук: вкл' : '🔇 Звук: выкл';
  $('soundBtn').textContent = sfx.enabled ? '🔊' : '🔇';
  $('soundBtn').setAttribute('aria-label', sfx.enabled ? 'Звук включён' : 'Звук выключен');
}

function initAudio() {
  sfx.init();
  sfx.resume();
  if (sfx.ctx) {
    music.attach(sfx.ctx, sfx.master);
    music.sync(sfx.enabled);
  }
}

function toggleSound() {
  sfx.enabled = !sfx.enabled;
  save.sound = sfx.enabled;
  persist();
  updatePauseSoundBtn();
  if (sfx.enabled) {
    initAudio();
    sfx.click();
  } else {
    music.sync(false);
  }
}

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

async function doShare(text) {
  const url = location.href.split('?')[0].split('#')[0];
  const full = `${text} ${url}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'В ЩЕПКИ! 3D', text, url });
      return;
    }
  } catch (e) {
    // пользователь закрыл окно — покажем запасной вариант
  }
  try {
    await navigator.clipboard.writeText(full);
    toast('Ссылка и текст скопированы — вставляй в чат или соцсеть');
  } catch (e) {
    toast(`Ссылка: ${url}`);
  }
}

// ---------- Управление игрой ----------
const COUNTS = LEVELS.map((l) => l.build().targets.length);

function startLevel(idx) {
  enterFullscreen();
  S.screen = 'playing';
  loadLevel(idx, 'play');
  hideOverlays();
  $('hud').classList.remove('hidden');
  S.hintT = 3.6;
  updateHud();
  music.duck(1);
  initAudio();
}

function goMenu() {
  S.screen = 'menu';
  music.duck(1);
  loadLevel(Math.min(save.unlocked - 1, LEVELS.length - 1), 'menu');
  $('hud').classList.add('hidden');
  $('hint').classList.remove('show');
  showOverlay('menu');
  updateMenuBest();
  updatePauseSoundBtn();
}

function pauseGame() {
  if (S.screen !== 'playing') return;
  S.screen = 'pause';
  S.aiming = false;
  music.duck(0.4);
  showOverlay('pause');
  updatePauseSoundBtn();
}
function resumeGame() {
  if (S.screen !== 'pause') return;
  S.screen = 'playing';
  music.duck(1);
  hideOverlays();
  $('hud').classList.remove('hidden');
}

function watchAd() {
  if (!ADS_ENABLED) {
    toast('Реклама отключена');
    return;
  }
  showOverlay('adModal');
}
function grantAdReward() {
  if (S.screen !== 'fail') {
    hideOverlays();
    return;
  }
  S.ammo += 2;
  S.failAt = -1;
  S.screen = 'playing';
  hideOverlays();
  $('hud').classList.remove('hidden');
  updateHud();
  toast('+2 снаряда! Ещё есть шанс');
}

// ---------- Полный экран ----------
const fsRoot = document.documentElement;
const fsSupported = !!(fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen);
function fsElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}
function enterFullscreen() {
  if (!fsSupported || fsElement()) return;
  try {
    const p = fsRoot.requestFullscreen ? fsRoot.requestFullscreen({ navigationUI: 'hide' }) : fsRoot.webkitRequestFullscreen();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function exitFullscreen() {
  try {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch (e) {}
}
function toggleFullscreen() {
  if (fsElement()) exitFullscreen(); else enterFullscreen();
}
const FS_ICON_ON = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="currentColor" d="M4 9V4h5v2H6v3H4zm11-5h5v5h-2V6h-3V4zM4 15h2v3h3v2H4v-5zm14 0h2v5h-5v-2h3v-3z"/></svg>';
const FS_ICON_OFF = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="currentColor" d="M9 9H4V7h3V4h2v5zm6-5h2v3h3v2h-5V4zM4 15h5v5H7v-3H4v-2zm11 0h5v2h-3v3h-2v-5z"/></svg>';
function updateFsButtons() {
  const on = !!fsElement();
  for (const id of ['fsBtn', 'fsMenuBtn']) {
    const b = $(id);
    if (!b) continue;
    b.innerHTML = on ? FS_ICON_ON : FS_ICON_OFF;
    b.setAttribute('aria-label', on ? 'Выйти из полноэкранного режима' : 'Во весь экран');
    b.classList.toggle('fs-on', on);
  }
}
for (const id of ['fsBtn', 'fsMenuBtn']) {
  const b = $(id);
  if (!b) continue;
  if (!fsSupported) {
    b.style.display = 'none';
    continue;
  }
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.click();
    toggleFullscreen();
  });
}
document.addEventListener('fullscreenchange', () => {
  updateFsButtons();
  setTimeout(resize, 80);
});
document.addEventListener('webkitfullscreenchange', () => {
  updateFsButtons();
  setTimeout(resize, 80);
});
updateFsButtons();

// кнопки меню
$('playBtn').addEventListener('click', () => {
  initAudio();
  sfx.click();
  startLevel(Math.min(save.unlocked - 1, LEVELS.length - 1));
});
$('levelsBtn').addEventListener('click', () => {
  sfx.click();
  renderLevels();
  showOverlay('levels');
});
$('topBtn').addEventListener('click', () => {
  sfx.click();
  renderTop($('topList'), null);
  showOverlay('top');
});
$('howBtn').addEventListener('click', () => {
  sfx.click();
  showOverlay('howto');
});
$('soundBtn').addEventListener('click', toggleSound);
$('shareBtn').addEventListener('click', () => {
  sfx.click();
  const best = save.scores.length ? save.scores[0].score : 0;
  doShare(best ? `Мой рекорд в «В ЩЕПКИ! 3D» — ${best} очков. Сможешь больше?` : 'Играю в «В ЩЕПКИ! 3D» — разрушаю башни из пушки. Попробуй!');
});
document.querySelectorAll('.close-x').forEach((b) => {
  b.addEventListener('click', () => {
    sfx.click();
    showOverlay('menu');
  });
});

// пауза
$('pauseBtn').addEventListener('click', () => {
  sfx.click();
  pauseGame();
});
$('resumeBtn').addEventListener('click', () => {
  sfx.click();
  resumeGame();
});
$('restartBtn').addEventListener('click', () => {
  sfx.click();
  startLevel(S.levelIdx);
});
$('pauseSoundBtn').addEventListener('click', toggleSound);
$('pauseMenuBtn').addEventListener('click', () => {
  sfx.click();
  goMenu();
});

// победа
$('nextBtn').addEventListener('click', () => {
  sfx.click();
  const next = S.levelIdx + 1 < LEVELS.length ? S.levelIdx + 1 : 0;
  startLevel(next);
});
$('replayBtn').addEventListener('click', () => {
  sfx.click();
  startLevel(S.levelIdx);
});
$('shareWinBtn').addEventListener('click', () => {
  sfx.click();
  doShare(`Я снёс ${LEVELS[S.levelIdx].name.toLowerCase()} в игре «В ЩЕПКИ! 3D» и набрал ${$('winScore').textContent} очков! Попробуй и ты:`);
});
$('winMenuBtn').addEventListener('click', () => {
  sfx.click();
  goMenu();
});
$('nameInput').addEventListener('input', (e) => {
  save.name = e.target.value.trim().slice(0, 14);
  persist();
  const entry = save.scores.find((s) => s.id === save.lastEntryId);
  if (entry) {
    entry.name = save.name || 'Стрелок';
    persist();
    renderTop($('winTop'), entry.id, 5);
  }
});

// провал и реклама
$('adAmmoBtn').addEventListener('click', () => {
  sfx.click();
  watchAd();
});
$('adWatchBtn').addEventListener('click', () => {
  sfx.click();
  grantAdReward();
});
$('adCancelBtn').addEventListener('click', () => {
  sfx.click();
  showOverlay('fail');
});
$('failRetryBtn').addEventListener('click', () => {
  sfx.click();
  startLevel(S.levelIdx);
});
$('failMenuBtn').addEventListener('click', () => {
  sfx.click();
  goMenu();
});

// ввод прицеливания на canvas
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (S.screen !== 'playing') return;
  e.preventDefault();
  initAudio();
  S.aiming = true;
  S.pointerId = e.pointerId;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  if (aimFromPointer(e)) {
    aimCannonAt(S.aimPoint);
    updateTrajectory();
  }
  reticle.visible = true;
  trajectory.visible = true;
  if (S.hintT > 0) {
    S.hintT = 1.2;
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (S.screen !== 'playing') return;
  if (S.aiming && e.pointerId === S.pointerId) {
    if (aimFromPointer(e)) {
      aimCannonAt(S.aimPoint);
      updateTrajectory();
    }
  } else if (e.pointerType === 'mouse') {
    if (aimFromPointer(e)) {
      aimCannonAt(S.aimPoint);
      updateTrajectory();
    }
    reticle.visible = true;
    trajectory.visible = true;
  }
});
canvas.addEventListener('pointerup', (e) => {
  if (S.screen !== 'playing' || !S.aiming || e.pointerId !== S.pointerId) return;
  S.aiming = false;
  if (aimFromPointer(e)) aimCannonAt(S.aimPoint);
  shoot(S.aimPoint);
  if (e.pointerType !== 'mouse') {
    reticle.visible = false;
    trajectory.visible = false;
  }
});
canvas.addEventListener('pointercancel', () => {
  S.aiming = false;
  reticle.visible = false;
  trajectory.visible = false;
});
canvas.addEventListener('pointerleave', () => {
  if (S.aiming) return;
  reticle.visible = false;
  trajectory.visible = false;
});

// клавиатура: P / Esc — пауза
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') {
    if (S.screen === 'playing') pauseGame();
    else if (S.screen === 'pause') resumeGame();
  }
});

// первый ввод — запускаем звук
document.addEventListener('pointerdown', () => {
  initAudio();
}, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.screen === 'playing') pauseGame();
});

// ---------- Камера и кадр ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(LOWFX ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 150));
resize();

function camBase() {
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const z = Math.max(16.5, 4.15 / (tanHalf * Math.max(camera.aspect, 0.3)) + 2.2);
  const y = 3.9 + (z - 16.5) * 0.16;
  return { x: 0, y, z };
}

function updateCamera(dt) {
  const base = camBase();
  const idle = S.screen === 'menu' || S.screen === 'levels' || S.screen === 'howto' || S.screen === 'top';
  const sway = idle ? Math.sin(S.time * 0.32) * 0.85 : 0;
  // на широком экране в меню сдвигаем кадр вправо, чтобы башню не закрывала панель кнопок
  const wide = idle && camera.aspect > 1.15;
  const shiftX = wide ? -2.8 : 0;
  const sh = S.shake;
  const sx = (Math.random() - 0.5) * sh * 2.2;
  const sy = (Math.random() - 0.5) * sh * 2.2;
  camera.position.set(base.x + shiftX + sway + sx, base.y + sy, base.z);
  camera.lookAt(shiftX * 0.82 + sway * 0.22, 3.3, 0);
  S.shake = Math.max(0, sh - dt * (0.7 + sh * 6));
}

function updateCannonVisual(dt) {
  S.recoil = Math.max(0, S.recoil - dt * 5.5);
  if (barrelGroup) barrelGroup.position.z = -0.85 + S.recoil * 0.42;
  if (muzzleFlash) {
    flashT = Math.max(0, flashT - dt);
    const k = flashT / 0.12;
    muzzleFlash.material.opacity = k;
    const sc = 2.0 + (1 - k) * 1.4;
    muzzleFlash.scale.set(sc, sc, 1);
  }
}

function updateReticle() {
  if (!reticle.visible) return;
  reticle.position.set(S.aimPoint.x, S.aimPoint.y, 2.1);
  reticle.quaternion.copy(camera.quaternion);
  const pulse = 1 + Math.sin(S.time * 7) * 0.05;
  reticle.scale.setScalar(pulse);
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  S.time += dt;

  // физика идёт всегда, кроме паузы
  if (world && S.screen !== 'pause') {
    if (S.screen === 'playing') {
      updatePlaying(dt);
    }
    for (const p of S.projectiles) {
      const v = p.body.velocity;
      p.prevVel = { x: v.x, y: v.y, z: v.z };
    }
    world.step(1 / 60, dt, 3);
    if (S.screen === 'playing') processPending();
    if (S.screen !== 'playing') {
      // в меню и на итогах только синхронизируем картинку с физикой
      for (const bl of S.blocks) {
        bl.mesh.position.copy(bl.body.position);
        bl.mesh.quaternion.copy(bl.body.quaternion);
      }
      for (const t of S.targets) {
        if (!t.alive) continue;
        t.group.position.copy(t.body.position);
        t.group.quaternion.copy(t.body.quaternion);
      }
      for (const p of S.projectiles) {
        p.mesh.position.copy(p.body.position);
        p.mesh.quaternion.copy(p.body.quaternion);
      }
    }
  }

  if (S.screen === 'playing' && S.hintT > 0) {
    S.hintT -= dt;
    if (S.hintT <= 0) $('hint').classList.remove('show');
  }

  envT += dt;
  for (const f of envAnim) f(envT, dt);
  updateCamera(dt);
  updateCannonVisual(dt);
  updateReticle();
  particles.update(dt);
  renderer.render(scene, camera);
}

// ---------- Старт ----------
updatePauseSoundBtn();
updateMenuBest();
goMenu();
requestAnimationFrame((t) => {
  last = t;
  frame(t);
});

// Отладочный доступ (для проверки и автотестов)
window.__game = {
  get() {
    return {
      screen: S.screen,
      level: S.levelIdx + 1,
      pano: (PANOS[S.levelIdx + 1] || PANOS[1]).key,
      ammo: S.ammo,
      destroyed: S.destroyed,
      total: S.targetsTotal,
      blocks: S.blocks.length,
      bonds: S.bonds.length,
      projectiles: S.projectiles.length,
      winAt: S.winAt,
      failAt: S.failAt,
      time: +S.time.toFixed(2),
      targets: S.targets.filter((t) => t.alive).map((t) => ({
        idx: t.idx,
        x: +t.body.position.x.toFixed(2),
        y: +t.body.position.y.toFixed(2),
        z: +t.body.position.z.toFixed(2),
        feet: +(t.startY - 0.29).toFixed(2),
        speed: +t.body.velocity.length().toFixed(2),
        falling: !!t.falling,
      })),
      flying: S.targets.filter((t) => !t.alive && !t.gone).map((t) => ({
        idx: t.idx,
        x: +t.body.position.x.toFixed(2),
        y: +t.body.position.y.toFixed(2),
        z: +t.body.position.z.toFixed(2),
        speed: +t.body.velocity.length().toFixed(2),
      })),
      music: music.info(),
      unlocked: save.unlocked,
      scores: save.scores,
    };
  },
  startLevel(n) {
    startLevel(clamp(n - 1, 0, LEVELS.length - 1));
  },
  shootAt(x, y, z) {
    S.cooldown = 0;
    S.aimPoint.set(clamp(x, -5.2, 5.2), clamp(y, 0.12, 11.5), AIM_PLANE_Z);
    aimCannonAt(S.aimPoint);
    return shoot(S.aimPoint);
  },
  // для проверки: есть ли под живым человечком опора
  targetSupport() {
    return S.targets.filter((t) => t.alive).map((t) => {
      const p = t.body.position;
      const feet = p.y - 0.29;
      let sup = 0;
      for (const bl of S.blocks) {
        const q = bl.body.position;
        const d = bl.data;
        const tilted = Math.abs(bl.body.quaternion.x) + Math.abs(bl.body.quaternion.z) > 0.25;
        if (Math.abs(q.x - p.x) < d.w / 2 + 0.25 && Math.abs(q.z - p.z) < d.d / 2 + 0.25 && Math.abs(q.y + d.h / 2 - feet) < 0.35 && !tilted) sup++;
      }
      return { idx: t.idx, y: +p.y.toFixed(2), feet: +feet.toFixed(2), speed: +t.body.velocity.length().toFixed(2), falling: !!t.falling, support: sup };
    });
  },
  levels: LEVELS.map((l) => ({ id: l.id, name: l.name, ammo: l.ammo, targets: COUNTS[l.id - 1] })),
};
