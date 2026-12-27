import eyes from './eyes.json';

/**
 * Draws the eye wall. The render supplies three layers of one view: white eyeballs, black eyeballs (which
 * leaves only the reflections) and closed lids. The shader finds the eyeball behind every pixel, paints the
 * iris there and puts the reflections back on top. That keeps the studio light while the eyes look around.
 * Every eye has its own colour, its own fibres and its own pupil. Pupils open when the pointer comes close, and a
 * click is a flash that runs over the wall. The light in the eyes is a doorway with one small person in it.
 * Camera and eye positions match scripts/visuals/giants.py.
 */
export type EyeWall = { look(x: number, y: number, flash?: boolean): void; leave(hold?: number): void; dive(p: number): void; setActive(on: boolean): void; dispose(): void };
type Layout = 'wide' | 'tall';
const views = { wide: { file: 'eyes', size: [3000, 1250], lens: 32 / 36, rise: .108 }, tall: { file: 'eyes-tall', size: [1080, 1920], lens: 32 * 1.6 / 36, rise: .3 } };
const camera = [.2, -19, 1.7], wallY = .3;

/** Natural eye colours: the outer part of the iris and the zone around the pupil. */
const colours = {
  brand: ['#dd5210', '#ff9c3e'], amber: ['#a8662a', '#d9a04a'], brown: ['#5a3c2a', '#855b39'], dark: ['#442b1b', '#6b4527'], hazel: ['#7a7148', '#a4703a'], green: ['#6f8362', '#a8935a'],
  blue: ['#6590b4', '#b9cfd9'], deep: ['#44698f', '#8fb0c6'], ice: ['#9db6c4', '#dde4e2'], grey: ['#808d93', '#b9b7a6'], mixed: ['#6f8f9f', '#b08650'],
};
type Colour = keyof typeof colours;
const people: Record<Layout, Colour[]> = {
  wide: ['brand', 'blue', 'brown', 'green', 'blue', 'hazel', 'dark', 'green', 'brown', 'grey', 'ice', 'deep', 'brown', 'mixed', 'hazel', 'dark', 'ice', 'deep', 'amber', 'dark', 'grey', 'green', 'ice', 'amber', 'blue', 'brown', 'deep', 'hazel', 'brown', 'green', 'ice', 'hazel', 'amber', 'blue', 'deep', 'green'],
  tall: ['brand', 'blue', 'green', 'brown', 'ice', 'hazel', 'dark', 'deep', 'mixed', 'brown', 'grey', 'green', 'blue', 'hazel', 'dark', 'ice', 'amber', 'deep', 'brown', 'green'],
};

const fragment = (n: number) => `precision highp float;
uniform sampler2D white, black, shut; uniform vec2 screen, image; uniform vec4 view; uniform vec4 eye[${n}]; uniform vec4 gaze[${n}]; uniform vec4 outer[${n}]; uniform vec4 inner[${n}];
uniform float fade, night, glow, walk; uniform vec3 lamp;
const vec3 cam = vec3(${camera.map((v) => v.toFixed(2)).join(',')});
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float hash(float x) { x = fract(floor(x + .5) * .1031); x *= x + 33.33; return fract(x * (x + x)); }
// Smooth noise around a circle: cells wide, so that both ends of the circle meet.
float noise(vec2 p, float cells, float seed) {
  vec2 i = floor(p), u = fract(p); u = u * u * (3. - 2. * u); float x0 = floor(mod(i.x, cells) + .5) + seed, x1 = floor(mod(i.x + 1., cells) + .5) + seed, y0 = floor(i.y) * 17., y1 = floor(i.y + 1.) * 17.;
  return mix(mix(hash(x0 + y0), hash(x1 + y0), u.x), mix(hash(x0 + y1), hash(x1 + y1), u.x), u.y);
}
// An iris unrolled: turn runs around it and t from the pupil to the white. px is the size of a pixel along the circle.
vec3 paint(float turn, float t, float px, float wide, vec3 far, vec3 near, float seed) {
  float sway = wide * wide, bend = turn + ((noise(vec2(turn * 23., t * 2.4), 23., seed) - .5) * .016 + (noise(vec2(turn * 71., t * 5.), 71., seed + 5.) - .5) * .004) * sway;
  float sharp = smoothstep(.006, .0018, px), hair = smoothstep(.003, .0009, px);
  // Bright threads over a darker ground, in three sizes.
  float broad = noise(vec2(bend * 47., t * 1.1), 47., seed + 3.), a = noise(vec2(bend * 118., t * 1.9), 118., seed + 7.), b = noise(vec2(bend * 263., t * 2.7), 263., seed + 11.);
  float thread = mix(.45, pow(1. - abs(2. * a - 1.), 2.2), sharp) * .62 + mix(.4, pow(1. - abs(2. * b - 1.), 1.8), hair) * .38;
  // The collarette: a ragged border where the threads fold over, with another tint inside it.
  float ruff = .29 + .13 * (noise(vec2(turn * 19., .5), 19., seed + 23.) - .5) + .09 * (a - .5), zone = smoothstep(ruff + .3, ruff - .12, t + .1 * (broad - .5));
  vec3 c = mix(far * .55, near * .6, zone) * (.35 + .75 * broad) + mix(far, mix(far, near, .55), .35 + .65 * zone) * thread * (.95 - .35 * t);
  float ridge = (t - ruff) / .075; c += near * thread * exp(-ridge * ridge) * .38;
  // Small gaps between the threads, and faint folds around the outside.
  float pit = smoothstep(.6, .78, noise(vec2(bend * 61., t * 1.6 + .4), 61., seed + 19.)) * smoothstep(ruff - .06, ruff + .05, t) * smoothstep(.82, .5, t); c *= 1. - .3 * pit;
  c *= 1. - .13 * smoothstep(.2, 1., sin(t * 34. + broad * 4.)) * smoothstep(.45, .7, t);
  c *= mix(.42, 1., smoothstep(0., .24, t)) * mix(1., .1, smoothstep(.66, 1.03, t + .05 * (broad - .5)));
  return mix(vec3(.012, .005, .003), c, smoothstep(0., .045, t));
}
// The light: an arched doorway. p is measured in door heights from its middle, soft is one pixel in that unit.
float door(vec2 p, float soft) { return smoothstep(soft, -soft, p.y > .22 ? length(p - vec2(0., .22)) - .28 : max(abs(p.x) - .28, -p.y - .5)); }
// The visitor in the doorway: head, shoulders, two legs. In a door of few pixels only the light remains.
float visitor(vec2 p, float soft) {
  vec2 m = vec2(abs(p.x - walk), p.y + .5); float head = length(m - vec2(0., .362)) - .043;
  float body = max(max(m.x - mix(.05, .084, smoothstep(.02, .27, m.y)), m.y - .302), max(m.x + m.y - .352, min(.006 - m.x, .15 - m.y)));
  return smoothstep(soft, -soft, min(head, body)) * smoothstep(.06, .035, soft);
}
void main() {
  vec2 px = gl_FragCoord.xy, at = view.xy + (px - screen * .5) / (view.z * view.w);
  vec2 uv = at / image; float big = max(image.x, image.y), f = VIEWLENS;
  vec3 d = normalize(vec3((at.x - image.x * .5) / big / f, 1., ((at.y - image.y * .5) / big + VIEWRISE) / f));
  vec3 W = lin(texture2D(white, uv).rgb), B = lin(texture2D(black, uv).rgb), color = W;
  for (int i = 0; i < ${n}; i++) {
    vec4 e = eye[i], g = gaze[i]; vec3 c = vec3(e.x, ${wallY}, e.y), o = cam - c; float r = e.z, b = dot(o, d), q = dot(o, o) - b * b;
    if (q > r * r * 1.103) continue;
    vec3 h = o + d * (-b - sqrt(max(0., r * r * 1.1025 - q))); float lift = atan(h.z, -h.y), up = floor(e.w) / 1000., low = fract(e.w), shutter = 0.;
    if (g.w > .002) {
      float edge = mix(up, -low - .05, g.w), fine = fwidthish(q, r * 1.05) * .8; vec3 lid = lin(texture2D(shut, uv).rgb) * mix(.62, 1., smoothstep(0., .05, lift - edge));
      shutter = smoothstep(-fine, fine, lift - edge); if (shutter > .999) { color = lid; continue; }
      W = mix(W * mix(.45, 1., smoothstep(0., .22, edge - lift)), lid, shutter); B = mix(B * smoothstep(edge, edge - .12, lift), lid, shutter);
    }
    if (q > r * r) { color = W; continue; }
    vec3 k = (o + d * (-b - sqrt(r * r - q))) / r, look = normalize(g.xyz); float a = acos(clamp(dot(k, look), -1., 1.)), soft = fwidthish(q, r);
    vec3 side = normalize(cross(look, vec3(0., 0., 1.))), top = cross(side, look); float turn = atan(dot(k, side), dot(k, top)) / 6.28318 + .5;
    float hole = outer[i].w, rim = inner[i].w, t = clamp((a - hole) / (rim - hole), 0., 1.); vec3 skin = vec3(.004);
    if (a > hole - soft && a < rim + .05) {
      skin = paint(turn, t, soft / (6.28318 * a), min(1., (rim - hole) / .3), outer[i].rgb, inner[i].rgb, float(i) * 71. + 1.);
      // Light enters from the upper left and lands on the opposite side of the iris.
      skin *= 1.12 + .42 * dot(normalize(vec2(dot(k, side), dot(k, top)) + 1e-5), vec2(.5, -.86)) * smoothstep(.1, .7, t);
      skin = mix(skin, vec3(.004), smoothstep(hole + soft, hole - soft, a));
    }
    skin = mix(skin, vec3(1.) - vec3(.02, .075, .095) * smoothstep(rim + .28, rim, a), smoothstep(rim - .012 - soft, rim + .022 + soft, a));
    // During the dive the reflections fade, but only between the lids; ball tells the eyeball from light it throws on them.
    float ball = dot(W - B, vec3(.333)) * smoothstep(up + .1, up + .03, lift) * smoothstep(-low - .1, -low - .03, lift), open = max(smoothstep(.02, .14, ball), smoothstep(up - .02, up - .1, lift) * smoothstep(-low + .02, -low + .1, lift));
    B *= 1. - fade * .85 * open;
    // Light that the eyeball throws on its lids stays white.
    float bare = max(smoothstep(.1, .24, ball), smoothstep(up - .02, up - .1, lift) * smoothstep(-low + .02, -low + .1, lift));
    bare *= 1. - shutter; vec3 shade = mix(vec3(.58, .53, .5), vec3(1.), smoothstep(.02, .32, up - lift));
    // The doorway hangs still while the eye turns under it, but like on a real cornea it follows the gaze halfway and never leaves the iris.
    vec3 mid = normalize(normalize(lamp - c) + normalize(o)); float off = acos(clamp(dot(mid, look), -1., 1.)), tall = .34 * pow(1.5 / r, .18);
    vec3 n0 = normalize(mix(look, mid, min(.55, (rim - .17) / max(off, .001))));
    if (glow > 0. && dot(k, n0) > .9) {
      vec3 ex = normalize(cross(vec3(0., 0., 1.), n0)); vec2 spot = vec2(dot(k, ex), dot(k, cross(n0, ex))) / tall;
      float light = door(spot, soft / tall) * bare * glow, you = light * visitor(spot, soft / tall);
      B = mix(B, vec3(1., .985, .96) * mix(.4, 1., smoothstep(0., .06, up - lift)), light - you); skin = mix(skin, vec3(.004), max(you, light)); B *= 1. - you;
    }
    color = B + max(W - B, 0.) * mix(vec3(1.), skin * shade, bare);
  }
  // A trace of grain hides the steps in the soft gradients.
  float grain = fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715)))) - .5;
  gl_FragColor = vec4(pow(color * (1. - night), vec3(1. / 2.2)) + grain * .012 * (1. - night), 1.);
}`;
const vertex = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });

export async function createEyeWall(canvas: HTMLCanvasElement, layout: Layout, base = '/'): Promise<EyeWall> {
  const v = views[layout], list = eyes[layout] as number[][], n = list.length;
  const layers = await Promise.all(['white', 'black', 'shut'].map((k) => load(`${base}visuals/${v.file}-${k}-${layout === 'tall' ? 1080 : 3000}.webp`)));
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('WebGL not available');
  const make = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || 'Shader'); return s; };
  const program = gl.createProgram()!;
  gl.attachShader(program, make(gl.VERTEX_SHADER, vertex));
  // Edge softness of one screen pixel, in radians on the eyeball.
  const source = fragment(n).replaceAll('VIEWLENS', v.lens.toFixed(5)).replaceAll('VIEWRISE', v.rise.toFixed(5)).replace('void main() {', 'float fwidthish(float q, float r) { return 20. / (view.z * view.w * max(image.x, image.y) * ' + v.lens.toFixed(4) + ') / r / sqrt(max(.04, 1. - q / (r * r))); }\nvoid main() {');
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, source)); gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const at = (name: string) => gl.getUniformLocation(program, name);
  layers.forEach((image, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const [k, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, value);
    gl.uniform1i(at(['white', 'black', 'shut'][i]), i);
  });
  const [iw, ih] = v.size, big = Math.max(iw, ih); gl.uniform2f(at('image'), iw, ih);
  gl.uniform4fv(at('eye'), list.flatMap(([x, z, r, up, low]) => [x, z, r, Math.round(up * 1000) + low]));
  const uScreen = at('screen'), uView = at('view'), uGaze = at('gaze'), uFade = at('fade'), uOuter = at('outer'), uInner = at('inner'), uNight = at('night'), uGlow = at('glow'), uWalk = at('walk'), uLamp = at('lamp');

  const chance = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x); };
  const linear = (hex: string, i: number) => [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2 * 1.35 * (.86 + .28 * chance(i, 1)) * (.97 + .06 * chance(i, k + 1)));
  const outer = new Float32Array(list.flatMap((_, i) => [...linear(colours[people[layout][i]][0], i), .25])), inner = new Float32Array(list.flatMap((_, i) => [...linear(colours[people[layout][i]][1], i + 50), .53 + .05 * chance(i, 9)]));
  gl.uniform4fv(uInner, inner);
  // Pupil sizes are fractions of the iris: how wide each one rests, how late it reacts, and its own restless rhythm.
  const pupil = list.map((_, i) => ({ rim: inner[i * 4 + 3], size: .2, near: 0, rest: .32 + .12 * chance(i, 2), late: .03 + .07 * chance(i, 4), beat: .5 + .9 * chance(i, 5), dart: [0, 0], next: chance(i, 6) * 2, flash: -9 }));
  const lamp = [0, 0], reach = { here: 0, until: -1, width: 1 };
  // The visitor holds the light: the doorway drifts with the pointer and the small person in it walks along.
  const door = { rest: [-6, -13.5, 7.5], at: [0, 0], to: [0, 0], side: 1, walk: .1 };

  // Every eye has its own reaction time and its own moment to blink.
  const gaze = new Float32Array(n * 4), pace = list.map((_, i) => 5 + (i * 7 % 11) * .7), blink = list.map((_, i) => ({ at: 1.2 + (i * 5.3 % 9), size: 1 }));
  const target = [.2, -6.5, 1.2], wanted = [...target];
  let active = true, gone = false, raf = 0, last = 0, clock = 0, p = 0, touched = -9, ratio = Math.min(devicePixelRatio, layout === 'wide' ? 1.5 : 2), slow = 0;
  // On a narrow screen the view shifts left, so that the visitor stays in the picture next to the main eye.
  const middle = (w: number, h: number) => layout === 'wide' && w / h < 1 ? Math.max(w / Math.max(w / iw, h / ih) / 2, iw * .44) : iw / 2;
  const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));
  const project = (x: number, y: number, z: number) => { const k = v.lens * big / (y - camera[1]); return [iw / 2 + (x - camera[0]) * k, ih / 2 + (z - camera[2]) * k - v.rise * big]; };
  const frame = (now: number) => {
    raf = 0; if (gone || !active) return;
    const gap = now - last, dt = Math.min(.05, gap / 1000 || .016); last = now; clock += dt;
    // A graphics chip that cannot keep up gets fewer pixels to draw.
    slow = gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && ratio > .75) { ratio *= .75; slow = 0; }
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    // Left alone, the wall keeps watching someone walk past.
    const idle = clock - touched > 4;
    if (idle) { wanted[0] = Math.sin(clock * .45) * (layout === 'wide' ? 6.5 : 2.6); wanted[2] = 1.6 + Math.sin(clock * .31) * 1.5; }
    const near = Math.min(1, Math.max(0, p * 3.2 - .1));
    // For two seconds the wall only looks; then it starts to answer the pointer.
    const here = clock < 2 ? 0 : clock < reach.until ? 1 : 0; reach.here += (here - reach.here) * (1 - Math.exp(-dt / (here ? .25 : .7)));
    for (const k of [0, 1]) door.at[k] += (door.to[k] * reach.here - door.at[k]) * (1 - Math.exp(-dt / .3));
    if (Math.abs(door.at[0]) > .05) door.side = Math.sign(door.at[0]);
    door.walk += (door.side * Math.max(.08, .15 * Math.abs(door.at[0])) - door.walk) * (1 - Math.exp(-dt / .35));
    list.forEach(([x, z], i) => {
      const e = 1 - Math.exp(-dt * pace[i]), own = i ? 0 : near, to = [0, 1, 2].map((k) => (target[k] = wanted[k], target[k] * (1 - own) + camera[k] * own - [x, wallY, z][k])), size = Math.hypot(...to), y = pupil[i];
      // Eyes never hold still: now and then each one makes a tiny jump of its own.
      if (clock > y.next) { y.next = clock + .5 + Math.random() * 2.2; y.dart = [Math.random() - .5, Math.random() - .5].map((d) => d * .05 * (1 - own)); }
      to[0] += y.dart[0] * size; to[2] += y.dart[1] * size;
      for (let k = 0; k < 3; k++) gaze[i * 4 + k] += (to[k] / size - gaze[i * 4 + k]) * (gaze[i * 4 + 1] ? e : 1);
      const b = blink[i], s = clock - b.at; let shut = 0;
      if (s > 0 && !(i === 0 && p > .02)) { shut = s < .09 ? s / .09 : s < .14 ? 1 : Math.max(0, 1 - (s - .14) / .2); if (s > .34) b.at = clock + 2.5 + Math.random() * 9; }
      gaze[i * 4 + 3] = shut * shut * (3 - 2 * shut);
      // Pupils: wide where the pointer is, small far from it. Far eyes hear of it later, so that every change runs over the wall as a wave.
      const far = Math.hypot(x - lamp[0], z - lamp[1]), close = Math.exp(-((far / reach.width) ** 2)), after = clock - y.flash;
      y.near += (close - y.near) * (1 - Math.exp(-dt / (y.late + .016 * far)));
      const breath = 1 + .067 * Math.sin(clock * y.beat * 1.9 + i) + .048 * Math.sin(clock * y.beat * 4.3 + i * 2.1), flash = after < 0 ? 0 : Math.exp(-Math.max(0, after - .16) / .3);
      const open = Math.max(i ? .16 : .2, (y.rest + (.16 + .32 * y.near - y.rest) * reach.here) * breath + shut * .1), goal = open + ((i ? .16 : .2) - open) * flash;
      y.size += (goal - y.size) * (1 - Math.exp(-dt * (flash > .5 ? 14 : goal < y.size ? 5 : 8.5)));
      outer[i * 4 + 3] = y.rim * (y.size + ((i ? .65 : .8) - y.size) * Math.min(1, p * 1.6));
    });
    const cover = Math.max(w / iw, h / ih), [ex, ey] = project(list[0][0], wallY - list[0][2], list[0][1] - .02);
    // The eye slides to the middle of the screen and the dive ends when its pupil just covers everything: any closer and the render goes soft.
    const hole = list[0][2] * Math.sin(pupil[0].rim * .8) * v.lens * big / (wallY - list[0][2] - camera[1]) * cover, zoom = Math.exp(p * p * (3 - 2 * p) * Math.log(Math.min(18, Math.max(10, Math.hypot(w, h) * .52 / hole)))), turn = ramp(p, .1, .8), pull = 1 - (1 - turn * turn * (3 - 2 * turn)) / zoom;
    const rest = [middle(w, h), h / cover / 2];
    gl.uniform2f(uScreen, w, h); gl.uniform4f(uView, rest[0] + (ex - rest[0]) * pull, rest[1] + (ey - rest[1]) * pull, cover, zoom);
    gl.uniform4fv(uGaze, gaze); gl.uniform4fv(uOuter, outer); gl.uniform1f(uFade, Math.min(1, Math.max(0, p * 2 - .35))); gl.uniform1f(uNight, ramp(p, .92, .975));
    gl.uniform1f(uGlow, 1 - ramp(p, .4, .6)); gl.uniform1f(uWalk, door.walk); gl.uniform3f(uLamp, door.rest[0] + door.at[0] * 3.5, door.rest[1], door.rest[2] + door.at[1] * 1.5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (p < 1) request();
  };
  const request = () => { if (!raf && active && !gone) raf = requestAnimationFrame(frame); };
  request();
  return {
    look(x, y, flash = false) {
      const w = canvas.clientWidth, h = canvas.clientHeight, cover = Math.max(w / iw, h / ih), px = middle(w, h) + (x - w / 2) / cover, py = (h - y) / cover, depth = 12.5;
      wanted[0] = camera[0] + (px - iw / 2) / big / v.lens * depth; wanted[2] = camera[2] + ((py - ih / 2) / big + v.rise) / v.lens * depth; touched = clock;
      // The same point, but on the wall itself.
      const wall = wallY - camera[1]; lamp[0] = camera[0] + (px - iw / 2) / big / v.lens * wall; lamp[1] = camera[2] + ((py - ih / 2) / big + v.rise) / v.lens * wall;
      reach.width = .28 * Math.max(w, h * .9) / cover / big / v.lens * wall; reach.until = Infinity; door.to = [x / w * 2 - 1, 1 - y / h * 2];
      if (flash && clock > 2) list.forEach(([ex, ez], i) => { pupil[i].flash = clock + Math.hypot(ex - lamp[0], ez - lamp[1]) * .035; });
    },
    leave(hold = 0) { reach.until = clock + hold;
    },
    dive(value) { p = value; request(); },
    setActive(on) { active = on; if (on) { last = performance.now(); request(); } },
    dispose() { gone = true; cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
