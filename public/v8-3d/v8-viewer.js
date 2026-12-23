/**
 * v8-viewer.js — visualizador 3D 360° da V8 PRO (three.js)
 *
 * Uso mínimo:
 *   const viewer = createV8Viewer(document.getElementById('box'), {
 *     models: { high: './public/v8-3d/models/v8pro_lod0.glb',
 *               medium: './public/v8-3d/models/v8pro_lod1.glb',
 *               low: './public/v8-3d/models/v8pro_lod2.glb' },
 *   });
 *
 * Sempre carrega o LOD de máxima qualidade (high / LOD0). Os demais níveis
 * servem apenas como fallback caso o arquivo principal falhe.
 * Compatibilidade: `modelUrl` continua aceito (um único arquivo para todos os níveis).
 * Convenção do modelo: unidades em metros, Y para cima, frente da moto em +Z,
 * rodas no chão (y = 0); lado de transmissão (direito da moto) em -X.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// azimute: 0 = de frente, 180 = de trás. -90 = lado direito da moto (-X, lado da transmissão).
export const VIEWS = {
  lateral:  { az: -90,  el: 5 },
  frente:   { az: 0,    el: 6 },
  traseira: { az: 180,  el: 6 },
  diagonal: { az: -38,  el: 13 },
  'diagonal-traseira': { az: -142, el: 13 },
};

const DEFAULT_MODELS = {
  high: './v8pro_lod0.glb',
  medium: './v8pro_lod1.glb',
  low: './v8pro_lod2.glb',
};
// ordem de tentativa caso um arquivo falhe (rede/arquivo ausente)
const FALLBACK_ORDER = {
  high: ['medium', 'low'],
  medium: ['low', 'high'],
  low: ['medium', 'high'],
};
// teto de devicePixelRatio: definição máxima sem exagerar em telas muito densas
const MAX_PIXEL_RATIO = 1.5;

const rad = (d) => (d * Math.PI) / 180;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createV8Viewer(container, options = {}) {
  const opts = {
    modelUrl: null,           // compat.: um único GLB para todos os níveis
    models: null,             // { high, medium, low }
    autoRotate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    autoRotateSpeed: 1.4,     // 2.0 ≈ 1 volta a cada 30 s
    idleResumeMs: 4000,       // retoma o giro automático depois de X ms sem toque
    initialView: 'diagonal',
    onProgress: null, onLoad: null, onError: null,
    ...options,
  };
  const modelUrls = opts.models
    ? { ...DEFAULT_MODELS, ...opts.models }
    : { high: opts.modelUrl || DEFAULT_MODELS.high, medium: opts.modelUrl || DEFAULT_MODELS.medium, low: opts.modelUrl || DEFAULT_MODELS.low };

  // ---------- renderer ----------
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (err) { opts.onError?.(err); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Modelo 3D da moto elétrica V8 PRO. Arraste para girar.');
  container.appendChild(canvas);
  // Precisa ser registrado antes do OrbitControls para poder suavizar a roda.
  canvas.addEventListener('wheel', onWheelZoom, { passive: false });

  // ---------- cena, luz, ambiente ----------
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2.5, 4, 3);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xff782c, 1.3);
  rim.position.set(-3, 2, -2);
  scene.add(rim);

  // sombra de contato (elipse suave sob a moto; sem shadow map para ficar leve)
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const g = sc.getContext('2d').createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.55, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  const sctx = sc.getContext('2d'); sctx.fillStyle = g; sctx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 2.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.002, 0);
  scene.add(shadow);

  // ---------- câmera e controles ----------
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.zoomSpeed = 0.9;
  controls.maxPolarAngle = rad(88);            // não deixa a câmera passar do chão
  controls.autoRotateSpeed = opts.autoRotateSpeed;
  const target = new THREE.Vector3(0, 0.44, 0);   // um pouco abaixo do centro: sobra espaço para os botões embaixo
  controls.target.copy(target);

  const state = {
    auto: opts.autoRotate, interacting: false, lastTouch: 0, fitDist: 4, tween: null, zoomTarget: null,
    running: false, visible: true, raf: 0, timer: 0, loadSeq: 0,
    level: null, loadedUrl: null, pending: false,
  };

  // Zoom da roda com aproximação animada (o OrbitControls daria um salto por evento).
  function onWheelZoom(event) {
    if (!controls || !controls.enableZoom) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
    const delta = THREE.MathUtils.clamp(event.deltaY * unit, -240, 240);
    const base = state.zoomTarget ?? camera.position.distanceTo(controls.target);
    state.tween = null;
    state.zoomTarget = THREE.MathUtils.clamp(
      base * Math.exp(delta * 0.0016),
      controls.minDistance,
      controls.maxDistance);
    invalidate();
  }

  controls.addEventListener('start', () => {
    state.interacting = true; state.tween = null; state.zoomTarget = null;
    controls.autoRotate = false;
    clearTimeout(state.timer);
    invalidate();
  });
  controls.addEventListener('end', () => {
    state.interacting = false; state.lastTouch = performance.now();
    resumeAutoLater(); invalidate();
  });
  controls.addEventListener('change', invalidate);

  function place(az, el, dist) {
    const a = rad(az), e = rad(el);
    camera.position.set(
      target.x + dist * Math.sin(a) * Math.cos(e),
      target.y + dist * Math.sin(e),
      target.z + dist * Math.cos(a) * Math.cos(e));
    camera.lookAt(target);
  }
  function currentAngles() {
    const v = camera.position.clone().sub(target);
    const dist = v.length();
    return { az: (Math.atan2(v.x, v.z) * 180) / Math.PI, el: (Math.asin(v.y / dist) * 180) / Math.PI, dist };
  }
  let modelRadius = 1.2;
  function fit() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    const aspect = w / h;
    const vertical = rad(camera.fov / 2);
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    // A bounding sphere stays inside the frame at every orbit angle.
    state.fitDist = modelRadius / Math.sin(Math.min(vertical, horizontal)) * 1.08;
    controls.minDistance = state.fitDist * 0.62;   // permite chegar perto dos detalhes
    controls.maxDistance = state.fitDist * 1.95;
  }

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    state.zoomTarget = null;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const old = state.fitDist; fit();
    if (old) { const c = currentAngles(); place(c.az, c.el, THREE.MathUtils.clamp((c.dist / old) * state.fitDist, controls.minDistance, controls.maxDistance)); }
    invalidate();
  }
  place(VIEWS[opts.initialView].az, VIEWS[opts.initialView].el, state.fitDist);
  const ro = new ResizeObserver(resize); ro.observe(container);

  function flyTo(view, ms = 1000) {
    const v = typeof view === 'string' ? VIEWS[view] : view;
    if (!v) return;
    const from = currentAngles();
    let dAz = ((((v.az - from.az) % 360) + 540) % 360) - 180;      // caminho mais curto
    state.zoomTarget = null;
    state.tween = { t0: performance.now(), ms, from, dAz, el: v.el, dist: v.dist ?? state.fitDist };
    invalidate();
  }

  // ---------- carregamento do modelo (com LODs) ----------
  const loader = new GLTFLoader();
  let requestToken = 0;

  function disposeTree(root) {
    root?.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose();
      [].concat(o.material).forEach((m) => {
        if (!m) return;
        for (const key of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'clearcoatMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap']) m[key]?.dispose();
        m.dispose();
      });
    });
  }

  function loadOne(level, initial) {
    const url = modelUrls[level];
    const seq = ++state.loadSeq;
    return new Promise((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          if (seq !== state.loadSeq) { disposeTree(gltf.scene); resolve(null); return; }
          const model = gltf.scene;
          if (api.model) { scene.remove(api.model); disposeTree(api.model); }
          api.model = model;
          model.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 0.95; } });
          scene.add(model);
          state.level = level;
          state.loadedUrl = url;
          if (initial) {
            const bounds = new THREE.Box3().setFromObject(model);
            const sphere = bounds.getBoundingSphere(new THREE.Sphere());
            if (Number.isFinite(sphere.radius) && sphere.radius > 0) {
              target.copy(sphere.center);
              controls.target.copy(target);
              modelRadius = sphere.radius;
            }
            resize();
            place(VIEWS[opts.initialView].az, VIEWS[opts.initialView].el, state.fitDist * 1.12);
            state.lastTouch = performance.now();
            start();
          } else {
            invalidate();
          }
          resolve(api);
        },
        (e) => { if (seq === state.loadSeq) opts.onProgress?.(e.lengthComputable ? e.loaded / e.total : null); },
        (err) => { if (seq === state.loadSeq) reject(err); else resolve(null); }
      );
    });
  }

  // Tenta o LOD de máxima qualidade e, se o arquivo falhar, os demais em ordem de preferência.
  async function loadLevels(levels, initial) {
    const token = ++requestToken;
    state.pending = true;
    let lastErr = null;
    for (const lv of levels) {
      if (token !== requestToken) return null;
      try {
        await loadOne(lv, initial);
        if (token !== requestToken) return null;
        state.pending = false;
        return api;
      } catch (err) { lastErr = err; }
    }
    if (token !== requestToken) return null;
    state.pending = false;
    throw lastErr || new Error('Falha ao carregar o modelo 3D');
  }

  // ---------- API pública ----------
  const api = {
    scene, camera, controls, renderer, model: null,
    flyTo, VIEWS,
    resetView: () => flyTo(opts.initialView, 900),
    /** Nível de detalhe em uso: 'high' (LOD0, máxima qualidade); só cai para outro se o LOD0 falhar. */
    get quality() { return state.level; },
    get loading() { return state.pending; },
    /** Zoom suave: fator < 1 aproxima, > 1 afasta. */
    zoomBy(factor, ms = 480) {
      const from = currentAngles();
      const dist = THREE.MathUtils.clamp(from.dist * factor, controls.minDistance, controls.maxDistance);
      if (Math.abs(dist - from.dist) < 0.0005) return;
      state.zoomTarget = null;
      state.tween = { t0: performance.now(), ms, from, dAz: 0, el: from.el, dist };
      invalidate();
    },
    /** Giro suave pelo teclado, em graus. */
    orbitBy(dAz = 0, dEl = 0, ms = 380) {
      const from = currentAngles();
      const el = THREE.MathUtils.clamp(from.el + dEl, 4, 84);
      state.zoomTarget = null;
      state.tween = { t0: performance.now(), ms, from, dAz, el, dist: from.dist };
      invalidate();
    },
    setAutoRotate(on) {
      state.auto = !!on; state.lastTouch = performance.now();
      controls.autoRotate = false;
      clearTimeout(state.timer);
      if (on) resumeAutoLater();
      invalidate();
    },
    get autoRotate() { return state.auto; },
    /**
     * Altera a cor de um material pelo nome (hex em sRGB, ex.: '#6b3f26').
     * Casa pelo nome exato e também pelos materiais da mesma família (prefixo):
     * 'seat' atinge 'seat' e 'seat_quilt'; 'frame' atinge 'frame', 'frame_panel' e 'frame_guard'.
     * Retorna quantos meshes foram atualizados.
     */
    setMaterialColor(name, hex) {
      if (!name) return 0;
      const exact = String(name), prefix = exact + '_';
      let n = 0;
      api.model?.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        [].concat(o.material).forEach((m) => {
          const mn = m.name || '';
          if (mn === exact || mn.startsWith(prefix)) { m.color?.set(hex); n++; }
        });
      });
      return n;
    },
    materialNames() { const s = new Set(); api.model?.traverse((o) => o.isMesh && s.add(o.material.name)); return [...s]; },
    getObject: (name) => api.model?.getObjectByName(name),
    dispose() {
      state.running = false;
      requestToken++; state.loadSeq += 1;
      cancelAnimationFrame(state.raf); clearTimeout(state.timer);
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect(); io.disconnect(); controls.dispose();
      if (api.model) { scene.remove(api.model); disposeTree(api.model); api.model = null; }
      scene.traverse((o) => { if (o.isMesh && o !== shadow) { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); }); } });
      envTex.dispose(); pmrem.dispose(); renderer.dispose(); canvas.remove();
    },
  };

  loadLevels(['high', ...FALLBACK_ORDER.high], true)
    .then(() => { if (api.model) opts.onLoad?.(api); })
    .catch((err) => opts.onError?.(err));

  // Draw only after a change. Damping, camera transitions and opt-in
  // auto-rotation request further frames while they are moving.
  function invalidate() {
    if (!state.running || !state.visible || document.hidden || state.raf) return;
    state.raf = requestAnimationFrame(frame);
  }
  function resumeAutoLater() {
    clearTimeout(state.timer);
    if (!state.running || !state.auto || !state.visible || document.hidden || state.interacting) return;
    const delay = Math.max(0, opts.idleResumeMs - (performance.now() - state.lastTouch));
    state.timer = setTimeout(invalidate, delay + 20);
  }
  function frame(now) {
    state.raf = 0;
    if (!state.running || !state.visible || document.hidden) return;
    const tw = state.tween;
    if (tw) {
      const k = Math.min(1, (now - tw.t0) / tw.ms), e = ease(k);
      place(tw.from.az + tw.dAz * e, tw.from.el + (tw.el - tw.from.el) * e, tw.from.dist + (tw.dist - tw.from.dist) * e);
      if (k >= 1) { state.tween = null; state.lastTouch = now; resumeAutoLater(); }
    } else if (state.zoomTarget != null) {
      // Aproximação contínua: persegue a distância alvo até encostar nela.
      const cur = currentAngles();
      const goal = THREE.MathUtils.clamp(state.zoomTarget, controls.minDistance, controls.maxDistance);
      const diff = goal - cur.dist;
      if (Math.abs(diff) < 0.002) {
        place(cur.az, cur.el, goal);
        state.zoomTarget = null;
      } else {
        place(cur.az, cur.el, cur.dist + diff * 0.22);
      }
    }
    controls.autoRotate = state.auto && !state.interacting && !state.tween && now - state.lastTouch >= opts.idleResumeMs;
    controls.update();
    renderer.render(scene, camera);
    if (state.tween || state.zoomTarget != null || controls.autoRotate) invalidate();
  }
  function start() {
    if (state.running) return;
    state.running = true; invalidate(); resumeAutoLater();
  }
  function suspend() {
    cancelAnimationFrame(state.raf); state.raf = 0;
    clearTimeout(state.timer); controls.autoRotate = false;
  }
  function onVisibility() {
    if (document.hidden) suspend();
    else { invalidate(); resumeAutoLater(); }
  }
  document.addEventListener('visibilitychange', onVisibility);
  const io = new IntersectionObserver(([entry]) => {
    state.visible = entry.isIntersecting;
    if (!state.visible) suspend();
    else { invalidate(); resumeAutoLater(); }
  });
  io.observe(container);

  return api;
}
