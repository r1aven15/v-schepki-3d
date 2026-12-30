// Живые панорамы на заднем плане: звёзды, Млечный Путь, планета с кольцами,
// спутники, северное сияние, метеоры, снег, ветер с песком, перекати-поле,
// скорпионы, ястребы, светлячки. Всё добавляется в envGroup и анимируется в кадре.
export function buildPano(key, ctx) {
  const { THREE, group, anims, blobTex, makeTex, rng } = ctx;
  const A = (fn) => anims.push(fn);
  const add = (o) => { group.add(o); return o; };

  // ---------- Звёзды ----------
  function starLayer({ count, seed, color = 0xffffff, size = 1.4, opacity = 0.9, speed = 1.5, yMin = 4, yMax = 118 }) {
    const rand = rng(seed);
    const R = 168;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = (rand() * 2 - 1) * R * 0.9;
      const y = yMin + Math.pow(rand(), 0.85) * (yMax - yMin);
      const z = -Math.sqrt(Math.max(400, R * R - x * x - y * y));
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: blobTex, color, size, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = -8;
    add(pts);
    const ph = rand() * 6.28;
    A((t) => { mat.opacity = opacity * (0.7 + 0.3 * Math.sin(t * speed + ph)); });
    return pts;
  }
  function nightStars(strength = 1) {
    starLayer({ count: 260, seed: 301, color: 0xdfe8ff, size: 1.0, opacity: 0.75 * strength, speed: 1.1 });
    starLayer({ count: 130, seed: 302, color: 0xffffff, size: 1.7, opacity: 0.9 * strength, speed: 1.9 });
    starLayer({ count: 46, seed: 303, color: 0xbcd0ff, size: 2.8, opacity: 0.95 * strength, speed: 2.7 });
    starLayer({ count: 12, seed: 304, color: 0xfff0c8, size: 4.6, opacity: 0.95 * strength, speed: 3.4 });
  }

  // ---------- Млечный Путь ----------
  function milkyWay() {
    const tex = makeTex(1024, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const rand = rng(311);
      const mid = (x) => h / 2 + Math.sin((x / w) * Math.PI * 2) * 22;
      const cols = ['160,175,255', '200,165,255', '255,190,230', '180,220,255', '255,235,210'];
      for (let i = 0; i < 190; i++) {
        const x = rand() * w;
        const y = mid(x) + (rand() - 0.5) * 78;
        const r = 14 + rand() * 62;
        const c = cols[Math.floor(rand() * cols.length)];
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(${c},${0.05 + rand() * 0.1})`);
        grd.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = grd;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // тёмные прожилки пыли
      for (let i = 0; i < 26; i++) {
        const x = rand() * w;
        const y = mid(x) + (rand() - 0.5) * 22;
        const r = 16 + rand() * 44;
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(5,6,20,${0.22 + rand() * 0.2})`);
        grd.addColorStop(1, 'rgba(5,6,20,0)');
        g.fillStyle = grd;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // звёздная пыль
      for (let i = 0; i < 1500; i++) {
        const x = rand() * w;
        const y = mid(x) + (rand() - 0.5) * (40 + rand() * 70);
        const a = 0.25 + rand() * 0.7;
        g.fillStyle = `rgba(255,255,255,${a})`;
        g.beginPath();
        g.arc(x, y, 0.4 + rand() * 1.1, 0, 6.28);
        g.fill();
      }
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.95, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(380, 120), mat);
    m.position.set(8, 84, -166);
    m.rotation.z = -0.52;
    m.renderOrder = -7.5;
    add(m);
    A((t) => { m.rotation.z = -0.52 + Math.sin(t * 0.025) * 0.025; m.position.x = 8 + Math.sin(t * 0.018) * 5; });
  }

  // ---------- Планета с кольцами ----------
  function planet() {
    const tex = makeTex(512, 256, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#e8b06a'); grd.addColorStop(0.32, '#d9844e'); grd.addColorStop(0.52, '#f2cb8e');
      grd.addColorStop(0.78, '#c8743f'); grd.addColorStop(1, '#a2552f');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      const rand = rng(411);
      for (let i = 0; i < 30; i++) {
        const y = rand() * h; const hh = 4 + rand() * 16;
        g.fillStyle = rand() < 0.5 ? `rgba(255,228,175,${0.06 + rand() * 0.12})` : `rgba(120,58,28,${0.06 + rand() * 0.12})`;
        g.beginPath(); g.ellipse(rand() * w, y, 90 + rand() * 230, hh, 0, 0, 6.28); g.fill();
      }
      g.fillStyle = 'rgba(255,238,205,.42)'; g.beginPath(); g.ellipse(w * 0.62, h * 0.6, 46, 19, 0.1, 0, 6.28); g.fill();
      g.fillStyle = 'rgba(185,86,46,.42)'; g.beginPath(); g.ellipse(w * 0.62, h * 0.6, 29, 12, 0.1, 0, 6.28); g.fill();
      for (let i = 0; i < 150; i++) {
        const light = rand() < 0.5;
        g.fillStyle = light ? `rgba(255,226,180,${0.05 + rand() * 0.1})` : `rgba(95,48,26,${0.05 + rand() * 0.1})`;
        g.beginPath(); g.arc(rand() * w, rand() * h, 1 + rand() * 5, 0, 6.28); g.fill();
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    // свечение атмосферы
    const glowMat = new THREE.SpriteMaterial({ map: blobTex, color: 0x6f9cff, transparent: true, opacity: 0.34, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(-62, 18, -162);
    glow.scale.set(200, 200, 1);
    add(glow);
    const grp = new THREE.Group();
    grp.position.set(-62, 16, -152);
    grp.rotation.set(0.22, 0, -0.3);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(44, 36, 24), new THREE.MeshLambertMaterial({ map: tex, fog: false }));
    grp.add(sph);
    const mkRing = (r0, r1, col, op) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 84), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, fog: false }));
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    grp.add(mkRing(56, 68, 0xd8c6ff, 0.5), mkRing(71, 86, 0xb49cff, 0.3), mkRing(89, 94, 0x8f7ae0, 0.22));
    add(grp);
    A((t, dt) => { sph.rotation.y += dt * 0.02; });
  }

  // ---------- Спутники и станция ----------
  function satModel(kind) {
    const g = new THREE.Group();
    const metal = new THREE.MeshLambertMaterial({ color: 0xd2d8e4, fog: false });
    const gold = new THREE.MeshLambertMaterial({ color: 0xe0a83a, fog: false });
    const dark = new THREE.MeshLambertMaterial({ color: 0x39435a, fog: false });
    const panelMat = new THREE.MeshLambertMaterial({ color: 0x2c50d6, emissive: 0x0a1650, fog: false });
    const side = new THREE.MeshLambertMaterial({ color: 0xc8b890, fog: false });
    const beaconMat = new THREE.SpriteMaterial({ map: blobTex, color: kind === 'station' ? 0xbfe4ff : 0xff5544, transparent: true, opacity: 1, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const beacon = new THREE.Sprite(beaconMat);
    beacon.position.set(0, 0.55, 0);
    beacon.scale.set(kind === 'station' ? 3.2 : 1.5, kind === 'station' ? 3.2 : 1.5, 1);
    if (kind === 'station') {
      const truss = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 9.5), dark);
      g.add(truss);
      for (const x of [-2.6, 0, 2.6]) {
        const mod = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.1, 12), metal);
        mod.rotation.z = Math.PI / 2;
        mod.position.set(x, 0, 0);
        g.add(mod);
        for (const dx of [-0.8, 0.8]) {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 12), gold);
          ring.rotation.z = Math.PI / 2;
          ring.position.set(x + dx, 0, 0);
          g.add(ring);
        }
      }
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 12), metal);
      nose.rotation.z = -Math.PI / 2;
      nose.position.set(4.2, 0, 0);
      g.add(nose);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.7), dark);
        arm.position.set(sx * 3.2, 0, sz * 0.5);
        arm.rotation.y = 0;
        arm.position.z = sz === 1 ? 0.5 : -0.5;
        g.add(arm);
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.7), panelMat);
        p.position.set(sx * 3.2, sz * 0.7, sz * 1.7);
        p.rotation.x = sz * 0.25;
        g.add(p);
      }
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.7, 12), side);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      for (const x of [-0.6, 0.6]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 12), gold);
        ring.rotation.z = Math.PI / 2;
        ring.position.x = x;
        g.add(ring);
      }
      for (const sz of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.6), dark);
        arm.position.set(0, 0, sz * 0.75);
        g.add(arm);
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.05, 2.3), panelMat);
        p.position.set(0, 0, sz * 2.1);
        g.add(p);
      }
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.5, 12, 1, true), metal);
      dish.rotation.z = Math.PI / 2;
      dish.position.set(-1.25, 0, 0);
      g.add(dish);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), dark);
      ant.position.set(1.15, 0.35, 0);
      ant.rotation.z = -0.5;
      g.add(ant);
      if (kind === 'probe') {
        const pan = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 1.1), panelMat);
        pan.position.set(0.3, 0.5, 0);
        g.add(pan);
      }
    }
    g.add(beacon);
    g.userData.beacon = beacon;
    return g;
  }
  function mover(model, { scale = 2, y = 30, z = -55, speed = 6, dir = 1, tilt = 0, off = 0, blink = 4.5 }) {
    model.scale.setScalar(scale);
    add(model);
    const pc = model.userData.beacon.material.color;
    void pc;
    A((t) => {
      const span = 128;
      const p = (((t * speed + off) % span) + span) % span;
      const x = dir > 0 ? -64 + p : 64 - p;
      model.position.set(x, y + x * tilt, z);
      model.rotation.x = Math.sin(t * 0.45 + off) * 0.14;
      model.rotation.z = Math.sin(t * 0.33 + off) * 0.1 + tilt * dir;
      model.userData.beacon.material.opacity = Math.sin(t * blink + off) > 0.15 ? 1 : 0.05;
    });
  }

  // ---------- Метеоры ----------
  function meteors({ period = 2.2, long = false } = {}) {
    const trailTex = makeTex(128, 8, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(0.75, 'rgba(200,225,255,0.55)');
      grd.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    });
    trailTex.wrapS = trailTex.wrapT = THREE.ClampToEdgeWrapping;
    const grp = new THREE.Group();
    const headMat = new THREE.SpriteMaterial({ map: blobTex, color: 0xeaf4ff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const head = new THREE.Sprite(headMat);
    head.scale.set(long ? 4.2 : 2.6, long ? 4.2 : 2.6, 1);
    const trailMat = new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const L = long ? 34 : 11;
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(L, long ? 1.4 : 0.38), trailMat);
    trail.position.x = -L / 2;
    grp.add(trail, head);
    grp.visible = false;
    add(grp);
    let next = 1 + Math.random() * period;
    let active = false, age = 0, dur = 0.7, speed = 62;
    const dir = new THREE.Vector2();
    A((t, dt) => {
      if (!active) {
        next -= dt;
        if (next <= 0) {
          active = true; grp.visible = true; age = 0;
          dur = long ? 5.5 : 0.6 + Math.random() * 0.35;
          speed = long ? 22 : 55 + Math.random() * 25;
          const ang = Math.PI + 0.18 + Math.random() * (long ? 0.25 : 0.5);
          dir.set(Math.cos(ang), Math.sin(ang));
          const x0 = long ? 46 : -52 + Math.random() * 70;
          const y0 = long ? 66 : 34 + Math.random() * 30;
          grp.position.set(x0, y0, long ? -140 : -122);
          grp.rotation.z = ang;
        }
      } else {
        age += dt;
        grp.position.x += dir.x * speed * dt;
        grp.position.y += dir.y * speed * dt;
        const k = Math.min(1, age / dur);
        const fade = Math.sin(Math.PI * Math.min(1, k)) * (long ? 0.95 : 1);
        headMat.opacity = fade;
        trailMat.opacity = fade * (long ? 0.75 : 0.85);
        if (age >= dur) { active = false; grp.visible = false; next = period * (0.6 + Math.random() * 0.9); }
      }
    });
  }

  // ---------- Северное сияние ----------
  function aurora() {
    const makeRibbon = ({ x, y, z, w, h, c1, c2, opacity, phase, amp }) => {
      const tex = makeTex(512, 64, (g, cw, ch) => {
        g.clearRect(0, 0, cw, ch);
        const rand = rng(Math.floor(phase * 1000) + 17);
        const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28];
        for (let px = 0; px < cw; px++) {
          const u = px / cw;
          const ray = 0.42 + 0.3 * Math.sin(u * 24 + ph[0]) + 0.2 * Math.sin(u * 61 + ph[1]) + 0.14 * Math.sin(u * 131 + ph[2]);
          const edge = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5);
          const a = Math.max(0, Math.min(1, ray)) * edge;
          const grd = g.createLinearGradient(0, 0, 0, ch);
          grd.addColorStop(0, 'rgba(0,0,0,0)');
          grd.addColorStop(0.55, `rgba(${c2},${(a * 0.35).toFixed(3)})`);
          grd.addColorStop(0.92, `rgba(${c1},${(a * 0.95).toFixed(3)})`);
          grd.addColorStop(1, `rgba(${c1},${(a * 0.5).toFixed(3)})`);
          g.fillStyle = grd;
          g.fillRect(px, 0, 1, ch);
        }
      });
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      const geo = new THREE.PlaneGeometry(w, h, 44, 4);
      const base = geo.attributes.position.array.slice();
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.renderOrder = -7;
      m.frustumCulled = false;
      add(m);
      A((t) => {
        const p = geo.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
          const bx = base[i], by = base[i + 1];
          const vy = by / h + 0.5;
          p[i] = bx + Math.sin(by * 0.18 + t * 0.55 + phase) * 1.6;
          p[i + 1] = by + Math.sin(bx * 0.085 + t * 0.75 + phase) * amp * (0.35 + vy * 0.65) + Math.sin(bx * 0.21 - t * 1.25 + phase * 2) * amp * 0.28;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = opacity * (0.8 + 0.2 * Math.sin(t * 0.9 + phase * 3));
      });
    };
    makeRibbon({ x: -24, y: 32, z: -152, w: 170, h: 24, c1: '120,255,170', c2: '70,200,255', opacity: 0.95, phase: 0.4, amp: 3.4 });
    makeRibbon({ x: 26, y: 40, z: -160, w: 180, h: 28, c1: '80,255,200', c2: '80,150,255', opacity: 0.8, phase: 2.3, amp: 4.2 });
    makeRibbon({ x: 4, y: 47, z: -168, w: 150, h: 20, c1: '190,110,255', c2: '255,110,220', opacity: 0.42, phase: 4.1, amp: 2.8 });
  }

  // ---------- Луна ----------
  function moon({ x, y, z, r, halo = 6, op = 0.4, haloCol = 0xbfd8ff }) {
    const tex = makeTex(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(w * 0.42, h * 0.4, 4, w / 2, h / 2, w / 2);
      grd.addColorStop(0, '#ffffff');
      grd.addColorStop(0.7, '#e6e9f2');
      grd.addColorStop(1, '#b9c2d6');
      g.fillStyle = grd;
      g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 6.28); g.fill();
      const rand = rng(733);
      for (let i = 0; i < 16; i++) {
        const a = rand() * 6.28, d = rand() * w * 0.36;
        const cx = w / 2 + Math.cos(a) * d, cy = h / 2 + Math.sin(a) * d;
        const rr = 3 + rand() * 11;
        g.fillStyle = `rgba(150,160,185,${0.25 + rand() * 0.3})`;
        g.beginPath(); g.arc(cx, cy, rr, 0, 6.28); g.fill();
      }
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const glowMat = new THREE.SpriteMaterial({ map: blobTex, color: haloCol, transparent: true, opacity: op, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(x, y, z - 3);
    glow.scale.set(r * halo, r * halo, 1);
    add(glow);
    const discMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false });
    const disc = new THREE.Sprite(discMat);
    disc.position.set(x, y, z);
    disc.scale.set(r * 2, r * 2, 1);
    add(disc);
    A((t) => { glowMat.opacity = op * (0.86 + 0.14 * Math.sin(t * 0.7)); });
  }

  // ---------- Снег ----------
  function snow(count = 210, wind = 0.4) {
    const rand = rng(521);
    const pos = new Float32Array(count * 3);
    const d = [];
    for (let i = 0; i < count; i++) {
      d.push({ sp: 1.2 + rand() * 1.8, ph: rand() * 6.28, sw: 0.4 + rand() * 0.8 });
      pos[i * 3] = (rand() * 2 - 1) * 26;
      pos[i * 3 + 1] = rand() * 27;
      pos[i * 3 + 2] = -12 + rand() * 26;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: blobTex, color: 0xffffff, size: 0.27, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    add(pts);
    A((t, dt) => {
      const p = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const o = i * 3, q = d[i];
        p[o + 1] -= q.sp * dt;
        p[o] += (Math.sin(t * 0.7 + q.ph) * q.sw + wind) * dt;
        if (p[o + 1] < 0) { p[o + 1] += 27; p[o] = ((p[o] + 26) % 52 + 52) % 52 - 26; }
        if (p[o] > 26) p[o] -= 52;
        if (p[o] < -26) p[o] += 52;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  // ---------- Ветер с песчинками ----------
  function sandWind(count = 44) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.62, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    const rand = rng(531);
    const d = [];
    for (let i = 0; i < count; i++) {
      d.push({ x: (rand() * 2 - 1) * 18, y: 0.2 + rand() * 7, z: -10 + rand() * 18, sp: 7 + rand() * 9, len: 0.7 + rand() * 1.6, tilt: (rand() - 0.5) * 0.12 });
    }
    add(mesh);
    const dummy = new THREE.Object3D();
    A((t, dt) => {
      for (let i = 0; i < count; i++) {
        const q = d[i];
        q.x += q.sp * dt;
        if (q.x > 19) { q.x = -19; q.y = 0.2 + Math.random() * 6.5; q.z = -9 + Math.random() * 17; }
        dummy.position.set(q.x, q.y + Math.sin(t * 2 + i) * 0.25, q.z);
        dummy.rotation.set(0, 0, q.tilt);
        dummy.scale.set(q.len, 0.062, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
    // лёгкая песчаная дымка у горизонта
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(160, 9), new THREE.MeshBasicMaterial({ map: blobTex, color: 0xffe2b0, transparent: true, opacity: 0.28, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    haze.position.set(0, 2.5, -36);
    add(haze);
    A((t) => { haze.position.x = Math.sin(t * 0.25) * 8; haze.material.opacity = 0.24 + 0.08 * Math.sin(t * 0.5); });
  }

  // ---------- Перекати-поле ----------
  function tumbleweeds() {
    const mat = new THREE.MeshLambertMaterial({ color: 0x8a5c2c, wireframe: true });
    const mat2 = new THREE.MeshLambertMaterial({ color: 0x6b4420, wireframe: true });
    const mk = (r) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat));
      const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.62, 1), mat2);
      inner.rotation.set(0.5, 0.9, 0.2);
      g.add(inner);
      return g;
    };
    const list = [
      { g: mk(0.5), y: 0, z: -8.6, sp: 2.6, off: 0, r: 0.5 },
      { g: mk(0.42), y: 0, z: -7.2, sp: 3.3, off: 14, r: 0.42 },
      { g: mk(0.36), y: 0, z: 5.6, sp: -2.2, off: 6, r: 0.36 },
    ];
    for (const q of list) { q.g.position.set(0, q.r, q.z); add(q.g); }
    A((t) => {
      for (const q of list) {
        const span = 30;
        const p = (((t * q.sp + q.off) % span) + span) % span;
        const x = q.sp > 0 ? -15 + p : 15 - p;
        q.g.position.set(x, q.r + Math.abs(Math.sin(x * 1.15)) * 0.55, q.z);
        q.g.rotation.z = -x / q.r;
        q.g.rotation.x += 0.002;
      }
    });
  }

  // ---------- Скорпион ----------
  function scorpion({ z, speed, x0, off = 0, scale = 0.95 }) {
    const g = new THREE.Group();
    const mBody = new THREE.MeshLambertMaterial({ color: 0x3a2418, roughness: 0.6 });
    const mClaw = new THREE.MeshLambertMaterial({ color: 0x5a3826 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), mBody);
    body.scale.set(0.75, 0.42, 0.5);
    body.position.y = 0.16;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mBody);
    head.position.set(0.26, 0.15, 0);
    g.add(head);
    // хвост дугой вверх
    const tail = new THREE.Group();
    let px = -0.22, py = 0.2, ang = -0.35;
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.085 - i * 0.006, 8, 6), mBody);
      px += Math.cos(ang) * -0.13;
      py += Math.sin(ang) * -0.13;
      ang += 0.34;
      seg.position.set(px, py + 0.05, 0);
      tail.add(seg);
    }
    const sting = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 8), mClaw);
    sting.position.set(px + 0.04, py + 0.17, 0);
    sting.rotation.z = 0.7;
    tail.add(sting);
    g.add(tail);
    // клешни
    const claws = [];
    for (const sz of [-1, 1]) {
      const cl = new THREE.Group();
      cl.position.set(0.3, 0.13, sz * 0.16);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 3, 6), mBody);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = sz * 0.4;
      arm.position.set(0.1, 0, sz * 0.07);
      cl.add(arm);
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mClaw);
      claw.scale.set(1.25, 0.55, 0.7);
      claw.position.set(0.27, 0, sz * 0.14);
      cl.add(claw);
      g.add(cl);
      claws.push(cl);
    }
    // лапы
    const legs = [];
    for (const sx of [-0.16, 0.02, 0.18]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.03), mBody);
      leg.position.set(sx, 0.12, sz * 0.28);
      leg.rotation.z = -0.5 * Math.sign(sx || 1);
      leg.rotation.y = sz * (sx > 0 ? 0.5 : -0.5) * -1;
      g.add(leg);
      legs.push({ leg, sz, ph: sx * 20 + (sz > 0 ? 0 : 1.6) });
    }
    g.scale.setScalar(scale);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    add(g);
    const dir = Math.sign(speed) || 1;
    const span = 22;
    A((t) => {
      const p = (((t * Math.abs(speed) + off) % span) + span) % span;
      const x = dir > 0 ? -11 + p : 11 - p;
      g.position.set(x, 0.02, z);
      g.rotation.y = dir > 0 ? 0 : Math.PI;
      g.position.y = 0.02 + Math.sin(t * 9) * 0.01;
      for (const L of legs) L.leg.rotation.x = Math.sin(t * 11 + L.ph) * 0.45 * L.sz;
      for (let i = 0; i < claws.length; i++) claws[i].rotation.y = Math.sin(t * 3 + i * 2) * 0.25 + (i ? 0.28 : -0.28);
      tail.rotation.z = Math.sin(t * 2.2) * 0.08;
      tail.position.y = 0.02 + Math.sin(t * 2.2) * 0.02;
    });
  }

  // ---------- Птицы ----------
  function birdModel(color, span = 1) {
    const m = new THREE.MeshLambertMaterial({ color, flatShading: true, fog: false, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.13 * span, 0.85 * span, 6), m);
    body.rotation.z = -Math.PI / 2;
    g.add(body);
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.34 * span, 0.03 * span, 0.95 * span), m);
      wing.position.z = s * 0.48 * span;
      w.add(wing);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24 * span, 0.025 * span, 0.5 * span), m);
      tip.position.set(-0.08 * span, 0, s * 1.02 * span);
      tip.rotation.y = s * 0.35;
      w.add(tip);
      g.add(w);
      wings.push({ w, s });
    }
    g.userData.wings = wings;
    return g;
  }
  function hawk({ cx, cy, cz, rx, rz, w, phase = 0, color = 0x5a3a22, span = 1, flap = 5 }) {
    const b = birdModel(color, span);
    add(b);
    A((t) => {
      const a = t * w + phase;
      const x = cx + Math.cos(a) * rx;
      const z = cz + Math.sin(a) * rz;
      const y = cy + Math.sin(a * 2 + phase) * 1.1;
      b.position.set(x, y, z);
      const vx = -Math.sin(a) * rx * w;
      const vz = Math.cos(a) * rz * w;
      b.rotation.y = Math.atan2(-vz, vx);
      b.rotation.z = 0.18 * Math.sign(w) * Math.cos(a) * 0.0 + (w > 0 ? -0.22 : 0.22);
      const f = Math.sin(t * flap + phase * 3);
      for (const q of b.userData.wings) q.w.rotation.x = -q.s * (0.12 + f * 0.55);
    });
  }

  // ---------- Тёплые искры / светлячки ----------
  function embers({ count = 40, color = 0xffb060, up = 0.75, box = [24, 9, 14] } = {}) {
    const rand = rng(631);
    const pos = new Float32Array(count * 3);
    const d = [];
    for (let i = 0; i < count; i++) {
      d.push({ ph: rand() * 6.28, sp: up * (0.5 + rand()), x0: (rand() * 2 - 1) * box[0], y: rand() * box[1], z: -4 - rand() * box[2], sw: 0.4 + rand() * 0.9, fr: 1.5 + rand() * 3 });
      pos[i * 3] = d[i].x0; pos[i * 3 + 1] = d[i].y; pos[i * 3 + 2] = d[i].z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: blobTex, color, size: 0.42, transparent: true, opacity: 0.9, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    add(pts);
    A((t, dt) => {
      const p = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const q = d[i], o = i * 3;
        q.y += q.sp * dt;
        if (q.y > box[1]) { q.y = 0; q.x0 = (Math.random() * 2 - 1) * box[0]; q.z = -4 - Math.random() * box[2]; }
        p[o] = q.x0 + Math.sin(t * q.sw + q.ph) * 1.4;
        p[o + 1] = q.y + Math.sin(t * q.fr + q.ph) * 0.25;
        p[o + 2] = q.z;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 0.72 + 0.25 * Math.sin(t * 2.3);
    });
  }

  // ---------- Сборка по ключу ----------
  if (key === 'wind') {
    sandWind(44);
    tumbleweeds();
    scorpion({ z: 3.7, speed: 0.8, off: 3 });
    scorpion({ z: 5.5, speed: -0.62, off: 9 });
    hawk({ cx: -8, cy: 17, cz: -26, rx: 11, rz: 3.6, w: 0.5, phase: 0, color: 0x6b4a2c, span: 1.25, flap: 5.5 });
    hawk({ cx: 6, cy: 21, cz: -36, rx: 9, rz: 3.2, w: -0.42, phase: 2, color: 0x5a3a22, span: 1.0, flap: 6 });
    hawk({ cx: 0, cy: 25, cz: -48, rx: 15, rz: 4.5, w: 0.32, phase: 4, color: 0x4a2e1c, span: 0.9, flap: 5 });
  } else if (key === 'aurora') {
    nightStars(1);
    aurora();
    moon({ x: 40, y: 54, z: -140, r: 4.5, halo: 9, op: 0.4 });
    snow(190, 0.35);
  } else if (key === 'space') {
    nightStars(1);
    milkyWay();
    planet();
    mover(satModel('sat'), { scale: 2.0, y: 30, z: -52, speed: 6.2, dir: 1, tilt: 0.09, off: 8, blink: 4.2 });
    mover(satModel('probe'), { scale: 1.5, y: 42, z: -74, speed: 4.6, dir: -1, tilt: 0.06, off: 30, blink: 5.2 });
    mover(satModel('station'), { scale: 2.1, y: 24, z: -66, speed: 2.9, dir: 1, tilt: 0.05, off: 52, blink: 2.6 });
    meteors({ period: 1.9 });
  } else if (key === 'sunset') {
    starLayer({ count: 90, seed: 341, color: 0xffe4d8, size: 1.4, opacity: 0.5, speed: 1.3 });
    starLayer({ count: 26, seed: 342, color: 0xffffff, size: 2.4, opacity: 0.55, speed: 1.9 });
    embers({ count: 46, color: 0xffb060, up: 0.8, box: [22, 9, 14] });
    hawk({ cx: -6, cy: 15, cz: -30, rx: 12, rz: 4.4, w: 0.42, phase: 1, color: 0x2a1424, span: 1.25, flap: 5 });
    hawk({ cx: 9, cy: 18, cz: -38, rx: 9, rz: 3.4, w: -0.36, phase: 3, color: 0x2a1424, span: 1.05, flap: 5.6 });
    hawk({ cx: -2, cy: 22, cz: -46, rx: 14, rz: 4.2, w: 0.3, phase: 5, color: 0x24101e, span: 0.9, flap: 6 });
    hawk({ cx: 12, cy: 12, cz: -24, rx: 8, rz: 3, w: 0.5, phase: 2.2, color: 0x321826, span: 0.9, flap: 6.4 });
  } else if (key === 'moon') {
    nightStars(1);
    moon({ x: 34, y: 48, z: -138, r: 10, halo: 7.5, op: 0.42 });
    meteors({ period: 2.6 });
    meteors({ period: 5.5, long: true });
    snow(160, 0.5);
  }
}
