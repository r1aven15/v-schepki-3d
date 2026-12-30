// Уровни игры «В ЩЕПКИ! 3D»
// Каждый уровень описывает блоки (коробки) и человечков-целей.
// Блоки, которые касаются друг друга, склеиваются связями при загрузке.

function makeBuilder() {
  const blocks = [];
  const targets = [];

  // x,y,z — центр блока; w,h,d — размеры; mat — материал; rot — поворот (необязательно)
  const add = (x, y, z, w, h, d, mat = 'wood', rot = null) => blocks.push({ x, y, z, w, h, d, mat, rot });

  // столб: стоит на высоте y0, высота h, сечение s
  const post = (x, z, y0, h, mat = 'wood', s = 0.32) => add(x, y0 + h / 2, z, s, h, s, mat);

  // настил из досок: верх на высоте yTop
  const deck = (cx, yTop, cz, w, d, mat = 'wood', rows = 5) => {
    const bw = w / rows;
    for (let i = 0; i < rows; i++) {
      add(cx - w / 2 + bw * (i + 0.5), yTop - 0.08, cz, bw - 0.03, 0.16, d, mat);
    }
  };

  // человечек: x, z и высота пола y0 (ноги на полу)
  const target = (x, z, y0 = 0) => targets.push({ x, y: y0, z });

  return { blocks, targets, add, post, deck, target };
}

// Башня изо льда/камня: каркас из столбов, стены, перекрытия, зубцы сверху.
function iceTower(b, cx, cz, floors, fh, size, postS, mat, opts = {}) {
  const half = size / 2;
  const postHalf = half - 0.28;
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) b.post(cx + sx * postHalf, cz + sz * postHalf, y0, fh - 0.16, mat, postS);
    }
    const innerH = fh - 0.26;
    const wy = y0 + innerH / 2 + 0.02;
    // задняя стена
    b.add(cx, wy, cz - half + 0.3, size - 1.0, innerH, 0.22, mat);
    // боковые стены
    if (opts.bothSides) {
      b.add(cx - half + 0.3, wy, cz, 0.22, innerH, size - 1.0, mat);
      b.add(cx + half - 0.3, wy, cz, 0.22, innerH, size - 1.0, mat);
    } else {
      const out = opts.sideOuter || -1;
      b.add(cx + out * (half - 0.3), wy, cz, 0.22, innerH, size - 1.0, mat);
    }
    // перекладина над входом
    b.add(cx, y0 + fh - 0.28, cz + half - 0.3, size - 0.96, 0.24, 0.22, mat);
    // перекрытие этажа
    b.deck(cx, y0 + fh, cz, size + 0.25, size + 0.25, mat, 5);
  }
  // зубцы наверху
  const top = floors * fh;
  const e = half + 0.06;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) b.add(cx + sx * (e - 0.2), top + 0.24, cz + sz * (e - 0.2), 0.4, 0.48, 0.4, mat);
  }
  b.add(cx, top + 0.24, cz + e - 0.2, 0.4, 0.48, 0.4, mat);
  b.add(cx, top + 0.24, cz - e + 0.2, 0.4, 0.48, 0.4, mat);
}

// 1. Деревянная вышка — песчаный карьер
function level1() {
  const b = makeBuilder();
  const y1 = 1.35;
  const y2 = 2.7;
  const y3 = 3.9;
  const corners = (y0, h, r, mat, s) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.post(sx * r, sz * r, y0, h - 0.16, mat, s);
  };
  corners(0, y1, 1.15, 'wood', 0.32);
  b.deck(0, y1, 0, 3.1, 2.9, 'wood', 6);
  corners(y1, y2 - y1, 1.15, 'wood', 0.32);
  b.deck(0, y2, 0, 3.1, 2.9, 'wood', 6);
  corners(y2, y3 - y2, 0.95, 'wood', 0.3);
  b.deck(0, y3, 0, 2.5, 2.4, 'wood', 5);
  // парапет на верхней площадке
  for (const x of [-1.05, 1.05]) for (const z of [-0.95, 0, 0.95]) b.add(x, y3 + 0.22, z, 0.28, 0.44, 0.28, 'wood');
  for (const x of [-0.38, 0.38]) for (const z of [-0.95, 0.95]) b.add(x, y3 + 0.22, z, 0.3, 0.44, 0.28, 'wood');
  // навес-флажок сзади (наклонные доски, без связей)
  b.add(0, y3 + 0.5, -1.0, 0.18, 1.0, 0.18, 'wood');
  b.add(0.52, y3 + 0.82, -1.0, 0.86, 0.44, 0.1, 'woodDark');
  // цели
  b.target(-0.5, 0.55, 0);
  b.target(0.55, -0.5, 0);
  b.target(0, -0.5, y1);
  b.target(-0.55, 0.6, y1);
  b.target(0, 0.3, y2);
  b.target(0, -0.1, y3);
  return b;
}

// 2. Ледяная крепость — снежный берег
function level2() {
  const b = makeBuilder();
  const fh = 1.35;
  iceTower(b, -2.3, 0, 3, fh, 2.5, 0.4, 'ice', { sideOuter: -1 });
  iceTower(b, 2.3, 0, 3, fh, 2.5, 0.4, 'ice', { sideOuter: 1 });
  // мост между башнями на уровне второго этажа (лежит поверх перекрытий)
  b.deck(0, 2.86, 0, 2.4, 1.5, 'ice', 4);
  // ворота под мостом
  b.add(-0.55, 1.1, 0, 0.5, 2.2, 0.8, 'ice');
  b.add(0.55, 1.1, 0, 0.5, 2.2, 0.8, 'ice');
  b.add(0, 2.37, 0, 2.0, 0.34, 0.8, 'ice');
  // цели: башни
  b.target(-2.3, 0.2, 0);
  b.target(-2.3, -0.2, fh);
  b.target(-2.3, 0.15, fh * 2);
  b.target(2.3, 0.2, 0);
  b.target(2.3, -0.2, fh);
  b.target(2.3, 0.15, fh * 2);
  // мост
  b.target(-0.72, 0.05, 2.86);
  b.target(0.72, -0.05, 2.86);
  // ворота и площадка перед ними
  b.target(0, 0, 0);
  b.target(0, 1.85, 0);
  // верх башен
  b.target(-2.3, 0.05, fh * 3);
  b.target(2.3, -0.05, fh * 3);
  return b;
}

// 3. Песочный замок — жаркая пустыня
function level3() {
  const b = makeBuilder();
  // башни по бокам
  for (const cx of [-2.75, 2.75]) {
    for (let i = 0; i < 4; i++) b.add(cx, 0.375 + i * 0.76, 0, 1.05, 0.75, 1.05, 'sand');
    b.add(cx - 0.42, 3.25, 0, 0.2, 0.44, 0.9, 'sand');
    b.add(cx + 0.42, 3.25, 0, 0.2, 0.44, 0.9, 'sand');
  }
  // центральная крепость ступенями
  for (const x of [-1.15, 0, 1.15]) b.add(x, 0.35, 0, 1.1, 0.7, 1.8, 'sand');
  for (const x of [-0.575, 0.575]) b.add(x, 1.05, 0, 1.1, 0.7, 1.6, 'sand');
  b.add(0, 1.75, 0, 1.1, 0.7, 1.4, 'sand');
  // ворота спереди
  b.add(-0.62, 0.35, 1.1, 0.45, 0.7, 0.35, 'sand');
  b.add(0.62, 0.35, 1.1, 0.45, 0.7, 0.35, 'sand');
  b.add(0, 0.85, 1.1, 1.7, 0.3, 0.35, 'sand');
  // цели
  b.target(0, 0, 2.1);
  b.target(-0.85, 0.3, 1.4);
  b.target(0.85, -0.3, 1.4);
  b.target(-2.75, 0, 3.03);
  b.target(2.75, 0, 3.03);
  b.target(-1.6, 1.2, 0);
  b.target(1.7, 1.1, 0);
  b.target(0, 1.78, 0);
  return b;
}

// 4. Каменный форт — каньон
function level4() {
  const b = makeBuilder();
  // стена
  for (let i = 0; i < 3; i++) {
    for (let j = -2; j <= 2; j++) b.add(j * 1.15, 0.5 + i * 1.02, 0, 1.1, 1.0, 0.75, 'stone');
  }
  for (let j = -2; j <= 2; j++) b.add(j * 1.15, 3.36, 0, 0.55, 0.6, 0.75, 'stone');
  // башни по краям
  for (const cx of [-3.38, 3.38]) {
    for (let i = 0; i < 3; i++) {
      for (const sz of [-1, 1]) b.add(cx, 0.5 + i * 1.02, sz * 0.54, 1.05, 1.0, 1.05, 'stone');
    }
    for (const sz of [-1, 1]) b.add(cx, 3.04 + 0.225, sz * 0.72, 0.4, 0.45, 0.4, 'stone');
  }
  // цели: за стеной
  for (const x of [-1.75, -0.58, 0.58, 1.75]) b.target(x, -2.0, 0);
  // на стене между зубцами
  b.target(-0.575, 0, 3.06);
  b.target(0.575, 0, 3.06);
  // на башнях
  b.target(-3.38, 0, 3.04);
  b.target(3.38, 0, 3.04);
  // перед стеной
  b.target(-0.85, 1.75, 0);
  b.target(0.95, 1.85, 0);
  return b;
}

// 5. Ледяной дворец — финальный уровень
function level5() {
  const b = makeBuilder();
  const fh = 1.3;
  iceTower(b, 0, 0, 4, fh, 2.3, 0.38, 'ice', { bothSides: true });
  iceTower(b, -3.0, 0, 2, fh, 1.9, 0.34, 'ice', { sideOuter: -1 });
  iceTower(b, 3.0, 0, 2, fh, 1.9, 0.34, 'ice', { sideOuter: 1 });
  // мостики от боковых башен к центральной
  b.deck(-1.6, 2.76, 0, 1.4, 1.2, 'ice', 3);
  b.deck(1.6, 2.76, 0, 1.4, 1.2, 'ice', 3);
  // флаг на шпиле (стоит на верхнем перекрытии)
  b.add(0, fh * 4 + 0.5, 0, 0.16, 1.0, 0.16, 'wood');
  b.add(0.48, fh * 4 + 0.95, 0, 0.8, 0.4, 0.08, 'woodDark');
  // цели: центральная башня
  b.target(0, 0.2, 0);
  b.target(0, -0.2, fh);
  b.target(0, 0.2, fh * 2);
  b.target(0, -0.2, fh * 3);
  b.target(-0.4, 0.45, fh * 4);
  // боковые башни
  b.target(-3.0, 0.1, 0);
  b.target(-3.0, 0, fh);
  b.target(3.0, 0.1, 0);
  b.target(3.0, 0, fh);
  // мостики
  b.target(-1.6, 0, 2.76);
  b.target(1.6, 0, 2.76);
  // площадка перед дворцом
  b.target(0, 1.95, 0);
  return b;
}

export const LEVELS = [
  { id: 1, name: 'Деревянная вышка', theme: 'desert', ammo: 13, build: level1 },
  { id: 2, name: 'Ледяная крепость', theme: 'snow', ammo: 17, build: level2 },
  { id: 3, name: 'Песочный замок', theme: 'desert', ammo: 15, build: level3 },
  { id: 4, name: 'Каменный форт', theme: 'canyon', ammo: 18, build: level4 },
  { id: 5, name: 'Ледяной дворец', theme: 'snow', ammo: 18, build: level5 },
];
