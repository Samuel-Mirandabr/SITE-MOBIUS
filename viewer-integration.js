import { createV8Viewer } from './public/v8-3d/v8-viewer.js';
const stage = document.querySelector('#three-stage');
const fallback = document.querySelector('#v8-fallback');
const message = document.querySelector('#three-message');
const auto = document.querySelector('#auto-rotate');
let viewer;

function fail(error) {
  console.error('V8 PRO 3D:', error);
  message.hidden = false;
  message.textContent = 'Visualização 3D indisponível. Exibindo foto da V8 PRO.';
  fallback.hidden = false;
  document.querySelectorAll('.three-views button, .viewer-controls button').forEach(b => b.disabled = true);
}

try {
  viewer = createV8Viewer(stage, {
    models: {
      high: './public/v8-3d/models/v8pro_lod0.glb',
      medium: './public/v8-3d/models/v8pro_lod1.glb',
      low: './public/v8-3d/models/v8pro_lod2.glb',
    },
    autoRotate: false,
    onLoad: () => {
      stage.classList.add('is-loaded');
      message.hidden = true;
      // Deixa o canvas aparecer por cima da foto antes de escondê-la.
      setTimeout(() => { fallback.hidden = true; }, 700);
    },
    onError: fail
  });
} catch (error) { fail(error); }
if (viewer) {
  window.v8Viewer = viewer;   // útil para depuração e testes
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewer.flyTo(b.dataset.view)));
  auto.addEventListener('click', () => {
    const on = !viewer.autoRotate;
    viewer.setAutoRotate(on);
    auto.setAttribute('aria-pressed', String(on));
  });
  document.querySelector('#zoom-in').addEventListener('click', () => viewer.zoomBy(0.78));
  document.querySelector('#zoom-out').addEventListener('click', () => viewer.zoomBy(1.28));
  stage.addEventListener('keydown', event => {
    const steps = {
      ArrowLeft: [-16, 0], ArrowRight: [16, 0],
      ArrowUp: [0, 9], ArrowDown: [0, -9]
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    viewer.orbitBy(step[0], step[1]);
  });
}
document.querySelectorAll('[data-angle]').forEach(b => b.addEventListener('click', () => {
  const views = ['diagonal','frente','lateral','diagonal-traseira'];
  viewer?.flyTo(views[Number(b.dataset.angle)]);
  document.querySelector('#inicio').scrollIntoView({behavior:'smooth'});
}));
