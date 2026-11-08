import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { resolveColor } from '../colors.js';
import { effectiveTheme } from '../theme.js';

const UP = new THREE.Vector3(0, 1, 0);
const VIEW_DIR = new THREE.Vector3(0.18, 0.62, 1).normalize();
const DEFAULT_SIZE = { box: [1.9, 0.8, 1.3], sphere: [1.2, 1.2, 1.2], cylinder: [1.3, 1.1, 1.3], pill: [2.2, 0.8, 0.8] };
const LABEL_GAP = 8;
const LABEL_PAD = 4;
const EDGE_OPACITY = 0.42;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));

function color(token) {
  const { r, g, b } = resolveColor(token);
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.45)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function gridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(0x888888) },
      uOpacity: { value: 0.5 },
      uCenter: { value: new THREE.Vector2(0, 0) },
      uRadius: { value: 14 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform vec2 uCenter;
      uniform float uRadius;
      varying vec3 vWorld;
      float gridLine(vec2 p) {
        vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        vec2 p = vWorld.xz;
        float minor = gridLine(p);
        float major = gridLine(p / 4.0);
        float fade = 1.0 - smoothstep(0.15, 1.0, length(p - uCenter) / uRadius);
        float a = (minor * 0.28 + major * 0.55) * fade * uOpacity;
        if (a < 0.003) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
}

function geometryFor(shape, [w, h, d]) {
  switch (shape) {
    case 'box': return new RoundedBoxGeometry(w, h, d, 5, Math.min(w, h, d) * 0.2);
    case 'sphere': return new THREE.SphereGeometry(Math.min(w, h, d) / 2, 48, 32);
    case 'cylinder': return new THREE.CylinderGeometry(Math.min(w, d) / 2, Math.min(w, d) / 2, h, 48, 1);
    case 'pill': {
      const geo = new THREE.CapsuleGeometry(h / 2, Math.max(0.01, w - h), 12, 32);
      geo.rotateZ(Math.PI / 2);
      return geo;
    }
    default: throw new Error(`Unknown node shape: ${shape}`);
  }
}

export function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

export function createScene3D({ host, labelsHost, scene: spec, substitute = (s) => s, onContextLost }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8890a8, 0.7);
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(6, 12, 8);
  const rim = new THREE.DirectionalLight(0xffffff, 0.5);
  rim.position.set(-8, 6, -6);
  scene.add(hemi, key, rim);

  const glowTex = radialTexture();
  const shadowTex = radialTexture('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)');

  // Nodes
  const nodes = new Map();
  let floorY = Infinity;
  spec.nodes.forEach((n, i) => {
    const shape = n.shape ?? 'box';
    const size = n.size ?? DEFAULT_SIZE[shape];
    floorY = Math.min(floorY, n.pos[1]);
    const material = new THREE.MeshPhysicalMaterial({
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.7,
      clearcoatRoughness: 0.28,
      transparent: true,
      emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(geometryFor(shape, size), material);
    mesh.position.set(n.pos[0], n.pos[1] + size[1] / 2, n.pos[2]);
    scene.add(mesh);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0] * 1.9, size[2] * 1.9),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.35 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(n.pos[0], n.pos[1] + 0.005, n.pos[2]);
    scene.add(shadow);

    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0] * 2.8, size[2] * 2.8),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(n.pos[0], n.pos[1] + 0.01, n.pos[2]);
    scene.add(halo);

    const label = document.createElement('div');
    label.className = 'stage-label';
    labelsHost.append(label);

    nodes.set(n.id, {
      spec: n, mesh, material, shadow, halo, label, size,
      group: n.group ?? (i % 6) + 1,
      anchor: new THREE.Vector3(n.pos[0], n.pos[1] + size[1] + 0.3, n.pos[2]),
      opacity: 1, glow: 0, lift: 0, slot: 0, w: 0, h: 0, x: -999, y: -999, visible: false,
    });
  });
  if (!Number.isFinite(floorY)) floorY = 0;

  const grid = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), gridMaterial());
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = floorY - 0.002;
  scene.add(grid);

  // Edges
  const edges = [];
  const edgeKey = (a, b) => `${a}->${b}`;
  const curveBetween = (a, b) => {
    const pa = nodes.get(a).mesh.position.clone();
    const pb = nodes.get(b).mesh.position.clone();
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    mid.y += 0.7 + pa.distanceTo(pb) * 0.1;
    return new THREE.QuadraticBezierCurve3(pa, mid, pb);
  };
  for (const e of spec.edges ?? []) {
    const [a, b] = Array.isArray(e) ? e : [e.from, e.to];
    const curve = curveBetween(a, b);
    const material = new THREE.MeshStandardMaterial({ transparent: true, opacity: EDGE_OPACITY, roughness: 0.5, metalness: 0 });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.03, 8, false), material);
    scene.add(mesh);
    let label = null;
    if (!Array.isArray(e) && e.label) {
      label = document.createElement('div');
      label.className = 'stage-label is-edge';
      labelsHost.append(label);
    }
    edges.push({
      a, b, curve, mesh, material, label, spec: e,
      anchor: curve.getPoint(0.5).add(new THREE.Vector3(0, 0.15, 0)),
      opacity: EDGE_OPACITY, active: 0, slot: 0, w: 0, h: 0, x: -999, y: -999, visible: false,
    });
  }
  const edgeIndex = new Map(edges.map((e) => [edgeKey(e.a, e.b), e]));

  // Packets
  const packetGroup = new THREE.Group();
  scene.add(packetGroup);
  const TRAIL = 9;
  let packets = [];
  const glowMaterial = new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false });
  const coreMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
  const coreGeometry = new THREE.SphereGeometry(0.085, 16, 12);

  function clearPackets() {
    packetGroup.children.slice().forEach((c) => {
      packetGroup.remove(c);
      if (c.isSprite) c.material.dispose();
    });
    packets = [];
  }

  function buildPackets(list) {
    clearPackets();
    list.forEach((p, i) => {
      const [a, b] = Array.isArray(p) ? p : [p.from, p.to];
      const forward = edgeIndex.get(edgeKey(a, b));
      const backward = edgeIndex.get(edgeKey(b, a));
      const curve = forward?.curve ?? backward?.curve ?? curveBetween(a, b);
      const reverse = !forward && Boolean(backward);
      const core = new THREE.Mesh(coreGeometry, coreMaterial);
      const sprites = Array.from({ length: TRAIL + 1 }, (_, k) => {
        const s = new THREE.Sprite(glowMaterial.clone());
        const scale = k === 0 ? 0.85 : 0.5 * (1 - k / (TRAIL + 2));
        s.scale.setScalar(scale);
        s.userData.base = k === 0 ? 1 : 0.55 * (1 - k / (TRAIL + 1));
        packetGroup.add(s);
        return s;
      });
      packetGroup.add(core);
      packets.push({ curve, reverse, core, sprites, offset: i / Math.max(1, list.length) * 0.6 });
    });
    applyPacketColors();
  }

  // Colours
  const colors = {};
  function applyPacketColors() {
    coreMaterial.color.copy(colors.accent ?? new THREE.Color(0x6366f1));
    for (const p of packets) {
      for (const s of p.sprites) {
        s.material.color.copy(colors.accent);
        s.material.blending = colors.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
        s.material.needsUpdate = true;
      }
    }
  }

  function refreshTheme() {
    colors.dark = effectiveTheme() === 'dark';
    colors.accent = color('--accent');
    colors.edge = color('--text-subtle');
    colors.cats = [1, 2, 3, 4, 5, 6].map((i) => color(`--cat-${i}`));
    for (const n of nodes.values()) {
      const c = colors.cats[(n.group - 1) % 6];
      n.material.color.copy(c);
      n.material.emissive.copy(c);
      n.halo.material.color.copy(colors.accent);
      n.halo.material.blending = colors.dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      n.halo.material.needsUpdate = true;
      n.shadow.material.opacity = colors.dark ? 0.55 : 0.3;
    }
    for (const e of edges) e.material.color.copy(colors.edge);
    grid.material.uniforms.uColor.value.copy(color('--stage-grid'));
    grid.material.uniforms.uOpacity.value = colors.dark ? 0.32 : 0.42;
    hemi.intensity = colors.dark ? 0.55 : 0.75;
    renderer.toneMappingExposure = colors.dark ? 1.0 : 1.08;
    applyPacketColors();
  }

  function refreshLabels() {
    for (const n of nodes.values()) {
      n.label.replaceChildren();
      const main = document.createElement('span');
      main.textContent = substitute(n.spec.label);
      n.label.append(main);
      if (n.spec.sublabel) {
        const sub = document.createElement('small');
        sub.textContent = substitute(n.spec.sublabel);
        n.label.append(sub);
      }
    }
    for (const e of edges) {
      if (e.label) e.label.textContent = substitute(e.spec.label);
    }
    measureLabels();
  }

  function measureLabels() {
    for (const item of [...nodes.values(), ...edges]) {
      if (!item.label) continue;
      item.w = item.label.offsetWidth;
      item.h = item.label.offsetHeight;
    }
  }

  // Camera
  const camPos = new THREE.Vector3(0, 6, 14);
  const camLook = new THREE.Vector3();
  const tween = { from: null, to: null, start: 0, duration: 1100 };
  let stage = {};
  let width = 1;
  let height = 1;

  function framing(ids) {
    const box = new THREE.Box3();
    const list = ids.length ? ids : [...nodes.keys()];
    for (const id of list) {
      const n = nodes.get(id);
      if (!n) continue;
      const half = new THREE.Vector3(...n.size).multiplyScalar(0.5);
      box.expandByPoint(n.mesh.position.clone().sub(half));
      box.expandByPoint(n.mesh.position.clone().add(half).add(new THREE.Vector3(0, 0.7, 0)));
    }
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const radius = Math.max(sphere.radius, 1.6);
    const distance = Math.max(radius / Math.sin(vfov / 2), radius / Math.sin(hfov / 2)) * 1.22;
    return { pos: center.clone().add(VIEW_DIR.clone().multiplyScalar(distance)), look: center };
  }

  function targetView() {
    if (stage.camera) {
      const pos = new THREE.Vector3(...stage.camera.pos);
      const look = new THREE.Vector3(...stage.camera.look);
      if (camera.aspect < 1.3) {
        const factor = Math.min(2.4, 1.3 / camera.aspect);
        pos.sub(look).multiplyScalar(factor).add(look);
      }
      return { pos, look };
    }
    if (spec.camera && !stage.focus?.length) {
      return targetFromSpec(spec.camera);
    }
    return framing(stage.focus ?? []);
  }

  function targetFromSpec(cam) {
    const pos = new THREE.Vector3(...cam.pos);
    const look = new THREE.Vector3(...cam.look);
    if (camera.aspect < 1.3) pos.sub(look).multiplyScalar(Math.min(2.4, 1.3 / camera.aspect)).add(look);
    return { pos, look };
  }

  function moveCamera(instant) {
    const to = targetView();
    if (instant || reduced.matches) {
      camPos.copy(to.pos);
      camLook.copy(to.look);
      tween.to = null;
      return;
    }
    tween.from = { pos: camPos.clone(), look: camLook.clone() };
    tween.to = to;
    tween.start = performance.now();
  }

  // Step
  let focusSet = null;
  let hotSet = new Set();
  let labelSet = null;
  let activeEdges = new Set();

  function setStep(next, { instant = false } = {}) {
    stage = next ?? {};
    focusSet = stage.focus?.length ? new Set(stage.focus) : null;
    hotSet = new Set(stage.highlight ?? []);
    labelSet = stage.labels ? new Set(stage.labels) : focusSet;
    activeEdges = new Set();
    for (const p of stage.packets ?? []) {
      const [a, b] = Array.isArray(p) ? p : [p.from, p.to];
      activeEdges.add(edgeKey(a, b));
      activeEdges.add(edgeKey(b, a));
    }
    buildPackets(stage.packets ?? []);
    moveCamera(instant);
    grid.material.uniforms.uCenter.value.set(targetView().look.x, targetView().look.z);
    wake();
  }

  // Labels: place in priority order, never overlapping
  const projected = new THREE.Vector3();
  const SLOTS = [
    (x, y, w, h) => [x - w / 2, y - h - LABEL_GAP],
    (x, y, w) => [x - w / 2, y + LABEL_GAP * 2],
    (x, y, w, h) => [x + LABEL_GAP * 2, y - h / 2],
    (x, y, w, h) => [x - w - LABEL_GAP * 2, y - h / 2],
    (x, y, w, h) => [x - w / 2, y - h * 2 - LABEL_GAP * 2],
  ];
  const overlaps = (r, placed) => placed.some((p) => r[0] < p[2] + LABEL_PAD && r[2] + LABEL_PAD > p[0] && r[1] < p[3] + LABEL_PAD && r[3] + LABEL_PAD > p[1]);

  function placeLabels() {
    const candidates = [];
    for (const [id, n] of nodes) {
      const wanted = labelSet ? labelSet.has(id) || hotSet.has(id) : true;
      candidates.push({ item: n, wanted, hot: hotSet.has(id), priority: hotSet.has(id) ? 0 : focusSet?.has(id) ? 1 : 2 });
    }
    for (const e of edges) {
      if (!e.label) continue;
      const wanted = !focusSet || (focusSet.has(e.a) && focusSet.has(e.b));
      candidates.push({ item: e, wanted, hot: false, priority: 3 });
    }
    candidates.sort((a, b) => a.priority - b.priority);
    const placed = [];
    for (const { item, wanted, hot } of candidates) {
      let show = false;
      if (wanted && item.w) {
        projected.copy(item.anchor).project(camera);
        if (projected.z < 1 && Math.abs(projected.x) < 1.2 && Math.abs(projected.y) < 1.2) {
          const sx = (projected.x * 0.5 + 0.5) * width;
          const sy = (-projected.y * 0.5 + 0.5) * height;
          const order = [item.slot, ...SLOTS.keys()].filter((v, i, arr) => arr.indexOf(v) === i);
          for (const slot of order) {
            const [x, y] = SLOTS[slot](sx, sy, item.w, item.h);
            const rect = [x, y, x + item.w, y + item.h];
            if (x < 6 || y < 6 || rect[2] > width - 6 || rect[3] > height - 56) continue;
            if (overlaps(rect, placed)) continue;
            placed.push(rect);
            item.slot = slot;
            if (Math.abs(x - item.x) > 0.4 || Math.abs(y - item.y) > 0.4) {
              item.x = x;
              item.y = y;
              item.label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
            }
            show = true;
            break;
          }
        }
      }
      if (show !== item.visible) {
        item.visible = show;
        item.label.classList.toggle('is-visible', show);
      }
      item.label.classList.toggle('is-hot', hot);
    }
  }

  // Loop
  let running = false;
  let inView = true;
  let last = performance.now();
  let frame = 0;
  let pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const still = reduced.matches;

    if (tween.to) {
      const k = Math.min(1, (now - tween.start) / tween.duration);
      const e = easeInOutCubic(k);
      camPos.lerpVectors(tween.from.pos, tween.to.pos, e);
      camLook.lerpVectors(tween.from.look, tween.to.look, e);
      if (k >= 1) tween.to = null;
    }
    pointer.x = damp(pointer.x, pointer.tx, 3, dt);
    pointer.y = damp(pointer.y, pointer.ty, 3, dt);
    const drift = still ? new THREE.Vector3() : new THREE.Vector3(Math.sin(t * 0.23) * 0.22 + pointer.x * 0.5, Math.cos(t * 0.19) * 0.1 + pointer.y * 0.3, 0);
    camera.position.copy(camPos).add(drift);
    camera.lookAt(camLook);

    for (const [id, n] of nodes) {
      const focused = !focusSet || focusSet.has(id) || hotSet.has(id);
      const hot = hotSet.has(id);
      n.opacity = damp(n.opacity, focused ? 1 : 0.16, 6, dt);
      n.glow = damp(n.glow, hot ? 1 : 0, 5, dt);
      n.lift = damp(n.lift, hot ? 0.12 : 0, 6, dt);
      n.material.opacity = n.opacity;
      n.material.depthWrite = n.opacity > 0.9;
      n.shadow.material.opacity = (colors.dark ? 0.55 : 0.3) * n.opacity;
      const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.2);
      n.material.emissiveIntensity = n.glow * (0.18 + 0.22 * pulse);
      n.halo.material.opacity = n.glow * (colors.dark ? 0.55 : 0.4) * (0.75 + 0.25 * pulse);
      n.mesh.position.y = n.spec.pos[1] + n.size[1] / 2 + n.lift;
    }

    for (const e of edges) {
      const key = edgeKey(e.a, e.b);
      const visible = !focusSet || (focusSet.has(e.a) && focusSet.has(e.b));
      const active = activeEdges.has(key);
      e.active = damp(e.active, active ? 1 : 0, 6, dt);
      e.opacity = damp(e.opacity, visible ? EDGE_OPACITY + e.active * 0.5 : 0.08, 6, dt);
      e.material.opacity = e.opacity;
      e.material.color.copy(colors.edge).lerp(colors.accent, e.active);
    }

    for (const p of packets) {
      const speed = 0.55;
      const base = still ? 0.6 : (t * speed + p.offset) % 1;
      p.sprites.forEach((s, k) => {
        const u = base - k * 0.024;
        if (u < 0 || (still && k > 0)) { s.visible = false; return; }
        s.visible = true;
        const fade = Math.min(1, base / 0.06, (1 - base) / 0.08);
        s.material.opacity = s.userData.base * Math.max(0, fade);
        s.position.copy(p.curve.getPointAt(p.reverse ? 1 - u : u));
      });
      p.core.position.copy(p.sprites[0].position);
      p.core.visible = p.sprites[0].visible;
    }

    renderer.render(scene, camera);
    frame += 1;
    if (frame % 2 === 0 || tween.to) placeLabels();
    requestAnimationFrame(tick);
  }

  function wake() {
    if (running || !inView || document.hidden) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  function sleep() { running = false; }

  function resize() {
    const rect = host.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    measureLabels();
    if (!tween.to) moveCamera(true);
    if (!running) renderer.render(scene, camera);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) wake(); else sleep();
  });
  io.observe(host);
  const onVisibility = () => (document.hidden ? sleep() : wake());
  document.addEventListener('visibilitychange', onVisibility);
  const stageEl = host.parentElement;
  const onPointer = (e) => {
    const r = stageEl.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = -((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onLeave = () => { pointer.tx = 0; pointer.ty = 0; };
  if (!coarse) {
    stageEl.addEventListener('pointermove', onPointer);
    stageEl.addEventListener('pointerleave', onLeave);
  }
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    sleep();
    onContextLost?.();
  });

  refreshTheme();
  refreshLabels();
  resize();
  camera.position.copy(camPos);
  camera.up.copy(UP);

  return {
    setStep,
    refreshTheme() { refreshTheme(); wake(); },
    refreshLabels() { refreshLabels(); wake(); },
    dispose() {
      sleep();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      stageEl.removeEventListener('pointermove', onPointer);
      stageEl.removeEventListener('pointerleave', onLeave);
      clearPackets();
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose());
      });
      envTexture.dispose();
      pmrem.dispose();
      glowTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      labelsHost.replaceChildren();
    },
  };
}
