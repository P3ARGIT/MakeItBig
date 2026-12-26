import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

export type Stage = 'points' | 'mesh' | 'cad' | 'final';
export type ObjectName = 'technical' | 'creative';
export type FormScene = { setStage(s: Stage): void; setObject(o: ObjectName): void; setActive(on: boolean): void; turn(x: number, y: number): void; dispose(): void };

type P3 = [number, number, number];
const TAU = Math.PI * 2, HALF = Math.PI / 2, ORANGE = 0xe8501a, INK = 0x15171a;

/** Turns a grid of points into a surface, plus a sparse set of its own grid lines for the mesh stage. */
function surface(nu: number, nv: number, wrapU: boolean, wrapV: boolean, at: (i: number, j: number) => P3, stepU: number, stepV: number, twist = 0) {
  const position: number[] = [], index: number[] = [], lines: number[] = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) position.push(...at(i, j));
  const id = (i: number, j: number) => (i === nu ? ((j + twist) % nv) : i * nv + (j % nv));
  const point = (k: number) => position.slice(k * 3, k * 3 + 3);
  for (let i = 0; i < (wrapU ? nu : nu - 1); i++) for (let j = 0; j < (wrapV ? nv : nv - 1); j++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
    index.push(a, b, d, b, c, d);
    if (j % stepV === 0) lines.push(...point(a), ...point(b));
    if (i % stepU === 0) lines.push(...point(a), ...point(d));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index); g.computeVertexNormals();
  return { g, lines };
}

/** Compressor wheel: a turned hub with nine main and nine splitter blades. */
function wheel() {
  const hub = (s: number): [number, number] => [.34 + 1.16 * (1 - Math.cos(s * HALF)) ** .92, .1 + 1.1 * (1 - Math.sin(s * HALF))];
  const shroud = (s: number): [number, number] => [.93 + .57 * (1 - Math.cos(s * HALF)), .4 + .8 * (1 - Math.sin(s * HALF))];
  const curve: [number, number][] = Array.from({ length: 33 }, (_, i) => hub(1 - i / 32));
  // Each run is its own surface, so turned edges stay crisp.
  const runs: [number, number][][] = [[[.16, -.12], [.62, -.12]], [[.62, -.12], [.66, -.03]], [[.66, -.03], [1.5, -.03]], [[1.5, -.03], [1.5, .1]], curve, [[.34, 1.2], [.34, 1.27]], [[.34, 1.27], [.16, 1.27]], [[.16, 1.27], [.16, -.12]]];
  const parts = runs.map((run) => surface(120, run.length, true, false, (i, j) => { const a = (i / 120) * TAU; return [run[j][0] * Math.cos(a), run[j][1], -run[j][0] * Math.sin(a)]; }, 4, 4));
  const nu = 33, side = 10, loop = side * 2;
  for (let k = 0; k < 18; k++) {
    const from = k % 2 ? .34 : 0;
    const at = (i: number, j: number): P3 => {
      const u = from + (1 - from) * (i / (nu - 1)), front = j < side, t = (front ? j : loop - 1 - j) / (side - 1);
      const [hr, hy] = hub(u), [sr, sy] = shroud(u), r = hr - .02 + (sr - hr + .02) * t, y = hy - .02 + (sy - hy + .02) * t;
      const a = (TAU * k) / 18 + 1.05 * u - .1 * u ** 3 - .42 * t * (1 - u) ** 1.6 + ((front ? 1 : -1) * .017) / r;
      return [r * Math.cos(a), y, -r * Math.sin(a)];
    };
    parts.push(surface(nu, loop, false, true, at, 4, 3));
    for (const end of [0, nu - 1]) parts.push(surface(2, side, false, false, (i, j) => at(end, i ? loop - 1 - j : j), 2, side));
  }
  return finish(parts, -.55);
}

/** Closed band whose square section makes three quarter turns. */
function band() {
  const nu = 300, nv = 56, power = (v: number) => Math.sign(v) * Math.abs(v) ** .3;
  const at = (i: number, j: number): P3 => {
    const t = (i / nu) * TAU, v = (j / nv) * TAU, X = power(Math.cos(v)) * .384, Y = power(Math.sin(v)) * .186;
    const a = t * 1.5, k = .82 + .28 * Math.sin(t + .6), x = (X * Math.cos(a) - Y * Math.sin(a)) * k, y = (X * Math.sin(a) + Y * Math.cos(a)) * k;
    return [(1.2 + x) * Math.cos(t), (1.2 + x) * Math.sin(t) * 1.12, y + .28 * Math.sin(2 * t)];
  };
  return finish([surface(nu, nv, true, true, at, 5, 4, (3 * nv) / 2 % nv)], 0);
}

function finish(parts: { g: THREE.BufferGeometry; lines: number[] }[], lift: number) {
  const geometry = mergeGeometries(parts.map((p) => p.g)); geometry.translate(0, lift, 0);
  const grid = new THREE.BufferGeometry();
  grid.setAttribute('position', new THREE.Float32BufferAttribute(parts.flatMap((p) => p.lines), 3)); grid.translate(0, lift, 0);
  parts.forEach((p) => p.g.dispose());
  return { geometry, grid };
}

function scatter(geometry: THREE.BufferGeometry, count: number) {
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build(), p = new THREE.Vector3(), out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { sampler.sample(p); p.toArray(out, i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); return g;
}

export function createFormScene(host: HTMLElement, first: Stage, still: boolean): FormScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const pmrem = new THREE.PMREMGenerator(renderer), env = pmrem.fromScene(new RoomEnvironment(), .03).texture; scene.environment = env; pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 4); scene.add(key);

  // The incoming stage shows below its plane, the outgoing one above: together they form a moving cut.
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 9), above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 9);
  const pivot = new THREE.Group(); scene.add(pivot);
  const cut = new THREE.Mesh(new THREE.RingGeometry(1.95, 1.965, 128), new THREE.MeshBasicMaterial({ color: ORANGE, side: THREE.DoubleSide })); cut.rotation.x = -HALF; cut.visible = false; scene.add(cut);

  type Built = { root: THREE.Group; stages: Record<Stage, THREE.Group> };
  const cache: Partial<Record<ObjectName, Built>> = {};
  const build = (name: ObjectName): Built => {
    if (cache[name]) return cache[name];
    const { geometry, grid } = name === 'technical' ? wheel() : band();
    const cover = () => new THREE.MeshBasicMaterial({ color: INK, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const group = (...items: THREE.Object3D[]) => new THREE.Group().add(...items);
    const metal = name === 'technical';
    const stages = {
      points: group(new THREE.Points(scatter(geometry, metal ? 26000 : 15000), new THREE.PointsMaterial({ color: 0xf2f2ef, size: .014 }))),
      mesh: group(new THREE.Mesh(geometry, cover()), new THREE.LineSegments(grid, new THREE.LineBasicMaterial({ color: ORANGE, toneMapped: false }))),
      cad: group(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x74777a, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })), new THREE.LineSegments(metal ? new THREE.EdgesGeometry(geometry, 30) : grid, new THREE.LineBasicMaterial({ color: metal ? 0xffffff : 0xd9dcdf, transparent: !metal, opacity: metal ? 1 : .45 }))),
      final: group(new THREE.Mesh(geometry, metal ? new THREE.MeshStandardMaterial({ color: 0xd6d8da, metalness: 1, roughness: .24, side: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ color: 0xdb3a06, roughness: .35, clearcoat: .5, clearcoatRoughness: .2, side: THREE.DoubleSide }))),
    };
    const root = group(...Object.values(stages)); pivot.add(root);
    return (cache[name] = { root, stages });
  };

  let object: ObjectName = 'technical', stage = first, previous: Stage | null = null, sweep = 1;
  let active = true, disposed = false, raf = 0, last = 0, dragging = false, vx = 0, vy = 0;
  pivot.rotation.set(.62, -.5, 0);

  const clip = (g: THREE.Group, plane: THREE.Plane) => g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.clippingPlanes = [plane]; });
  const show = () => {
    const now = build(object);
    for (const [name, built] of Object.entries(cache)) {
      built.root.visible = name === object;
      for (const s of Object.keys(built.stages) as Stage[]) built.stages[s].visible = s === stage || s === previous;
    }
    clip(now.stages[stage], below); if (previous) clip(now.stages[previous], above);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h;
    camera.position.set(0, 0, 7.6 * Math.max(1, 1.02 / camera.aspect)); camera.updateProjectionMatrix(); request();
  };
  const draw = (time: number) => {
    raf = 0; if (disposed || !active) return;
    const dt = Math.min((time - last) / 1000, .05) || .016; last = time;
    if (sweep < 1) { sweep = still ? 1 : Math.min(1, sweep + dt / 1.1); if (sweep === 1) { previous = null; show(); } }
    const eased = sweep < .5 ? 2 * sweep * sweep : 1 - (-2 * sweep + 2) ** 2 / 2, level = sweep === 1 ? 9 : -2 + 4 * eased;
    below.constant = level; above.constant = -level; cut.visible = sweep < 1; cut.position.y = level;
    if (!dragging) { pivot.rotation.y += vx + (still ? 0 : dt * .16); pivot.rotation.x = THREE.MathUtils.clamp(pivot.rotation.x + vy, -1.3, 1.45); vx *= .93; vy *= .93; }
    renderer.render(scene, camera);
    if (!still || sweep < 1 || dragging || Math.abs(vx) + Math.abs(vy) > .0002) request();
  };
  const request = () => { if (!raf && active && !disposed) raf = requestAnimationFrame(draw); };

  let px = 0, py = 0;
  const down = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY; vx = vy = 0; host.setPointerCapture(e.pointerId); request(); };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    vx = (e.clientX - px) * .008; vy = (e.clientY - py) * .006; px = e.clientX; py = e.clientY;
    pivot.rotation.y += vx; pivot.rotation.x = THREE.MathUtils.clamp(pivot.rotation.x + vy, -1.3, 1.45); request();
  };
  const up = () => { dragging = false; request(); };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  const observer = new ResizeObserver(resize); observer.observe(host);
  show(); resize();

  return {
    setStage(s) { if (s === stage) return; previous = stage; stage = s; sweep = 0; show(); request(); },
    setObject(o) { object = o; previous = null; sweep = 1; pivot.rotation.set(o === 'technical' ? .62 : .1, o === 'technical' ? -.5 : -.35, 0); show(); request(); },
    setActive(on) { active = on; if (on) { last = performance.now(); request(); } },
    turn(x, y) { vx = x * .28; vy = y * .28; request(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); observer.disconnect();
      host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); });
      env.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
