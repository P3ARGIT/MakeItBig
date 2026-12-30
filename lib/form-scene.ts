import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

export type Stage = 'points' | 'mesh' | 'cad' | 'final';
export const stageOrder: Stage[] = ['points', 'mesh', 'cad', 'final'];
/** Where in the scroll, from 0 to 1, each next stage is cut in. */
export const cuts = [[.14, .27], [.4, .53], [.66, .79]];
export type FormScene = { setProgress(p: number): void; setActive(on: boolean): void; turn(x: number, y: number): void; dispose(): void };

const HALF = Math.PI / 2, ORANGE = 0xe8501a, INK = 0x15171a;

/** Reads the packed head (see scripts/visuals/viewer-head.py) and cuts it into level sections for the engineering stage. */
async function loadHead(url: string) {
  const response = await fetch(url); if (!response.ok) throw new Error('Model not available');
  const data = await response.arrayBuffer(), [vertices, indices] = new Uint32Array(data, 0, 2);
  const position = Float32Array.from(new Int16Array(data, 8, vertices * 3), (v) => v / 16000), index = new Uint16Array(data, 8 + vertices * 6, indices);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3)); geometry.setIndex(new THREE.BufferAttribute(index, 1)); geometry.computeVertexNormals();
  const lines: number[] = [], step = .11;
  for (let i = 0; i < indices; i += 3) {
    const t = [0, 1, 2].map((k) => index[i + k] * 3), y = t.map((k) => position[k + 1]);
    for (let n = Math.ceil(Math.min(...y) / step); n * step < Math.max(...y); n++) {
      const cut: number[] = [];
      for (let k = 0; k < 3; k++) {
        const p = t[k], q = t[(k + 1) % 3], a = y[k] - n * step, b = y[(k + 1) % 3] - n * step;
        if (a < 0 !== b < 0) for (let d = 0; d < 3; d++) cut.push(position[p + d] + (position[q + d] - position[p + d]) * (a / (a - b)));
      }
      if (cut.length === 6) lines.push(...cut);
    }
  }
  const sections = new THREE.BufferGeometry(); sections.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  return { geometry, grid: new THREE.WireframeGeometry(geometry), sections };
}

function scatter(geometry: THREE.BufferGeometry, count: number) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build(), p = new THREE.Vector3(), out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { sampler.sample(p); p.toArray(out, i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); return g;
}

export async function createFormScene(host: HTMLElement, still: boolean, base = '/'): Promise<FormScene> {
  const head = await loadHead(base + 'models/head.bin');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), .03).texture; scene.environment = env; pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 4); scene.add(key);

  // The incoming stage shows below its plane, the outgoing one above: together they form a moving cut.
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 9), above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 9);
  const pivot = new THREE.Group(); scene.add(pivot);
  const cut = new THREE.Mesh(new THREE.RingGeometry(1.95, 1.965, 128), new THREE.MeshBasicMaterial({ color: ORANGE, side: THREE.DoubleSide })); cut.rotation.x = -HALF; cut.visible = false; scene.add(cut);

  const { geometry, grid, sections } = head, only = (...items: THREE.Object3D[]) => new THREE.Group().add(...items);
  const offset = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const stages: Record<Stage, THREE.Group> = {
    points: only(new THREE.Points(scatter(geometry, 15000), new THREE.PointsMaterial({ color: 0xff6a2c, size: .015 }))),
    mesh: only(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: INK, toneMapped: false, ...offset })), new THREE.LineSegments(grid, new THREE.LineBasicMaterial({ color: ORANGE, toneMapped: false }))),
    cad: only(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x74777a, roughness: .9, ...offset })), new THREE.LineSegments(sections, new THREE.LineBasicMaterial({ color: 0xffffff }))),
    final: only(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xca4600, roughness: .36, envMapIntensity: .7, side: THREE.DoubleSide }))),
  };
  pivot.add(...Object.values(stages));

  let stage: Stage = still ? 'final' : 'points', previous: Stage | null = null, sweep = 1, spin = 0, distance = 7.6;
  let active = true, disposed = false, raf = 0, dragging = false, before = 0, vx = 0, vy = 0;
  pivot.rotation.set(.06, -.55, 0);

  const clip = (g: THREE.Group, plane: THREE.Plane) => g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.clippingPlanes = [plane]; });
  const show = () => {
    for (const s of Object.keys(stages) as Stage[]) stages[s].visible = s === stage || s === previous;
    clip(stages[stage], below); if (previous) clip(stages[previous], above);
  };
  // The scan starts small; the finished head is the giant.
  const approach = () => camera.position.set(0, 0, distance * (camera.aspect < .84 ? 1.18 - .18 * spin : 1.22 - .3 * spin));
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h;
    distance = 7.6 * Math.max(1, .84 / camera.aspect); camera.updateProjectionMatrix(); approach(); request();
  };
  const draw = (now: number) => {
    raf = 0; if (disposed || !active) return;
    // Speed is in turns per sixtieth of a second, so that a throw rolls out the same on every screen.
    const beats = Math.min(3, Math.max(.2, (now - before) / 16.7)), brake = .93 ** beats; before = now;
    const eased = sweep < .5 ? 2 * sweep * sweep : 1 - (-2 * sweep + 2) ** 2 / 2, level = sweep === 1 ? 9 : -2 + 4 * eased;
    below.constant = level; above.constant = -level; cut.visible = sweep < 1; cut.position.y = level;
    if (!dragging) { pivot.rotation.y += vx * beats; pivot.rotation.x = THREE.MathUtils.clamp(pivot.rotation.x + vy * beats, -1.3, 1.45); vx *= brake; vy *= brake; }
    renderer.render(scene, camera);
    if (dragging || Math.abs(vx) + Math.abs(vy) > .0002) request();
  };
  const request = () => { if (!raf && active && !disposed) { if (performance.now() - before > 100) before = performance.now() - 16.7; raf = requestAnimationFrame(draw); } };

  let px = 0, py = 0, moved = 0;
  const down = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY; moved = e.timeStamp; vx = vy = 0; host.setPointerCapture(e.pointerId); request(); };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = (e.clientX - px) * .008, dy = (e.clientY - py) * .006, pace = 16.7 / Math.max(4, e.timeStamp - moved);
    vx += (dx * pace - vx) * .6; vy += (dy * pace - vy) * .6; px = e.clientX; py = e.clientY; moved = e.timeStamp;
    pivot.rotation.y += dx; pivot.rotation.x = THREE.MathUtils.clamp(pivot.rotation.x + dy, -1.3, 1.45); request();
  };
  // Held still before letting go: the head stays where it was put.
  const up = (e: PointerEvent) => { if (e.timeStamp - moved > 60) vx = vy = 0; dragging = false; request(); };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  const observer = new ResizeObserver(resize); observer.observe(host);
  show(); resize();

  return {
    setProgress(p) {
      let k = 0, part = 1;
      cuts.forEach(([from, to], i) => { if (p > from) { k = i + 1; part = Math.min(1, (p - from) / (to - from)); } });
      const next = stageOrder[k], old = part < 1 && k ? stageOrder[k - 1] : null;
      if (next !== stage || old !== previous) { stage = next; previous = old; show(); }
      sweep = part; pivot.rotation.y += (p - spin) * 1.7; spin = p; approach(); request();
    },
    setActive(on) { active = on; if (on) request(); },
    turn(x, y) { vx = x * .28; vy = y * .28; request(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect();
      host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
      env.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
