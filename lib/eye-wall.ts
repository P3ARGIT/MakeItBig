import eyes from './eyes.json';

/**
 * Draws the eye wall. The render supplies three layers of one view: white eyeballs, black eyeballs (which
 * leaves only the reflections) and closed lids. The shader finds the eyeball behind every pixel, colours the
 * iris there and puts the reflections back on top. That keeps the studio light while the eyes look around.
 * Camera and eye positions match scripts/visuals/giants.py.
 */
export type EyeWall = { look(x: number, y: number): void; dive(p: number): void; setActive(on: boolean): void; dispose(): void };
type Layout = 'wide' | 'tall';
const views = { wide: { file: 'eyes', size: [3000, 1250], lens: 32 / 36, rise: .108 }, tall: { file: 'eyes-tall', size: [1080, 1920], lens: 32 * 1.6 / 36, rise: .3 } };
const camera = [.2, -19, 1.7], wallY = .3;

const fragment = (n: number) => `precision highp float;
uniform sampler2D white, black, shut; uniform vec2 screen, image; uniform vec4 view; uniform vec4 eye[${n}]; uniform vec4 gaze[${n}];
uniform float dilate, night;
const vec3 cam = vec3(${camera.map((v) => v.toFixed(2)).join(',')});
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float hash(float x) { return fract(sin(x * 91.7) * 4375.5); }
float fibre(float a, float f) { float x = a * f, i = floor(x); return mix(hash(i), hash(i + 1.), smoothstep(0., 1., fract(x))); }
void main() {
  vec2 px = gl_FragCoord.xy, at = view.xy + (px - screen * .5) / (view.z * view.w);
  vec2 uv = at / image; float big = max(image.x, image.y), f = VIEWLENS;
  vec3 d = normalize(vec3((at.x - image.x * .5) / big / f, 1., ((at.y - image.y * .5) / big + VIEWRISE) / f));
  vec3 W = lin(texture2D(white, uv).rgb), B = lin(texture2D(black, uv).rgb), color = W;
  for (int i = 0; i < ${n}; i++) {
    vec4 e = eye[i], g = gaze[i]; vec3 c = vec3(e.x, ${wallY}, e.y), o = cam - c; float r = e.z, b = dot(o, d), q = dot(o, o) - b * b;
    if (q > r * r * 1.103) continue;
    vec3 h = o + d * (-b - sqrt(max(0., r * r * 1.1025 - q))); float lift = atan(h.z, -h.y), up = floor(e.w) / 1000., low = fract(e.w);
    if (g.w > .002) {
      float edge = mix(up, -low, g.w);
      if (lift > edge) { color = lin(texture2D(shut, uv).rgb); continue; }
      B *= smoothstep(edge, edge - .12, lift);
    }
    if (q > r * r) continue;
    vec3 k = (o + d * (-b - sqrt(r * r - q))) / r, look = normalize(g.xyz); float a = acos(clamp(dot(k, look), -1., 1.)), soft = fwidthish(q, r);
    vec3 side = normalize(cross(look, vec3(0., 0., 1.))), top = cross(side, look); float turn = atan(dot(k, side), dot(k, top)) / 6.28318 + .5;
    float hole = .23 + dilate, t = clamp((a - hole) / (.56 - hole), 0., 1.);
    float grain = .5 * fibre(turn, 90. + 12. * float(i)) + .3 * fibre(turn + .3, 210.) + .2 * fibre(turn, 37.);
    vec3 iris = mix(vec3(1., .19, .015), vec3(.92, .055, .004), smoothstep(.1, .85, t)) * (.62 + .62 * grain * (1. - .4 * t));
    iris *= mix(.45, 1., smoothstep(0., .16, t)) * mix(1., .28, smoothstep(.84, 1., t));
    vec3 skin = mix(iris, vec3(.004), smoothstep(hole + soft, hole - soft, a));
    skin = mix(skin, vec3(1.) - vec3(0., .05, .07) * smoothstep(.75, .56, a), smoothstep(.56 - soft, .56 + soft * 1.6, a));
    // During the dive the reflections fade, but only between the lids.
    float open = max(smoothstep(.02, .14, dot(W - B, vec3(.333))), smoothstep(up - .02, up - .1, lift) * smoothstep(-low + .02, -low + .1, lift));
    B *= 1. - smoothstep(.06, .2, dilate) * .85 * open;
    color = B + max(W - B, 0.) * skin;
  }
  gl_FragColor = vec4(pow(color * (1. - night), vec3(1. / 2.2)), 1.);
}`;
const vertex = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });

export async function createEyeWall(canvas: HTMLCanvasElement, layout: Layout, base = '/'): Promise<EyeWall> {
  const v = views[layout], list = eyes[layout] as number[][], n = list.length, small = layout === 'wide' && canvas.clientWidth * devicePixelRatio < 1700;
  const layers = await Promise.all(['white', 'black', 'shut'].map((k) => load(`${base}visuals/${v.file}-${k}-${layout === 'tall' ? 1080 : small ? 2000 : 3000}.webp`)));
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
  const uScreen = at('screen'), uView = at('view'), uGaze = at('gaze'), uDilate = at('dilate'), uNight = at('night');

  // Every eye has its own reaction time and its own moment to blink.
  const gaze = new Float32Array(n * 4), pace = list.map((_, i) => 5 + (i * 7 % 11) * .7), blink = list.map((_, i) => ({ at: 1.2 + (i * 5.3 % 9), size: 1 }));
  const target = [.2, -6.5, 1.2], wanted = [...target];
  let active = true, gone = false, raf = 0, last = 0, clock = 0, p = 0, touched = -9, ratio = Math.min(devicePixelRatio, layout === 'wide' ? 1.5 : 2), slow = 0;
  // On a narrow screen the view shifts left, so that the visitor stays in the picture next to the main eye.
  const middle = (w: number, h: number) => layout === 'wide' && w / h < 1 ? Math.max(w / Math.max(w / iw, h / ih) / 2, iw * .41) : iw / 2;
  const project = (x: number, y: number, z: number) => { const k = v.lens * big / (y - camera[1]); return [iw / 2 + (x - camera[0]) * k, ih / 2 + (z - camera[2]) * k - v.rise * big]; };
  const frame = (now: number) => {
    raf = 0; if (gone || !active) return;
    const gap = now - last, dt = Math.min(.05, gap / 1000 || .016); last = now; clock += dt;
    // A graphics chip that cannot keep up gets fewer pixels to draw.
    slow = gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && ratio > .75) { ratio *= .75; slow = 0; }
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    // Left alone, the wall keeps watching someone walk past.
    if (clock - touched > 4) { wanted[0] = Math.sin(clock * .45) * (layout === 'wide' ? 6.5 : 2.6); wanted[2] = 1.6 + Math.sin(clock * .31) * 1.5; }
    const near = Math.min(1, Math.max(0, p * 3.2 - .1));
    list.forEach(([x, z], i) => {
      const e = 1 - Math.exp(-dt * pace[i]), own = i ? 0 : near, to = [0, 1, 2].map((k) => (target[k] = wanted[k], target[k] * (1 - own) + camera[k] * own - [x, wallY, z][k])), size = Math.hypot(...to);
      for (let k = 0; k < 3; k++) gaze[i * 4 + k] += (to[k] / size - gaze[i * 4 + k]) * (gaze[i * 4 + 1] ? e : 1);
      const b = blink[i], s = clock - b.at; let shut = 0;
      if (s > 0 && !(i === 0 && p > .02)) { shut = s < .09 ? s / .09 : s < .14 ? 1 : Math.max(0, 1 - (s - .14) / .2); if (s > .34) b.at = clock + 2.5 + Math.random() * 9; }
      gaze[i * 4 + 3] = shut * shut * (3 - 2 * shut);
    });
    const cover = Math.max(w / iw, h / ih), zoom = Math.exp(p * p * (3 - 2 * p) * Math.log(15)), [ex, ey] = project(list[0][0], wallY - list[0][2], list[0][1] - .02), pull = 1 - 1 / zoom;
    const rest = [middle(w, h), h / cover / 2];
    gl.uniform2f(uScreen, w, h); gl.uniform4f(uView, rest[0] + (ex - rest[0]) * pull, rest[1] + (ey - rest[1]) * pull, cover, zoom);
    gl.uniform4fv(uGaze, gaze); gl.uniform1f(uDilate, .02 * Math.sin(clock * .8) + .2 * Math.min(1, p * 1.5)); gl.uniform1f(uNight, Math.min(1, Math.max(0, (p - .86) / .12)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (p < 1) request();
  };
  const request = () => { if (!raf && active && !gone) raf = requestAnimationFrame(frame); };
  request();
  return {
    look(x, y) {
      const w = canvas.clientWidth, h = canvas.clientHeight, cover = Math.max(w / iw, h / ih), px = middle(w, h) + (x - w / 2) / cover, py = (h - y) / cover, depth = 12.5;
      wanted[0] = camera[0] + (px - iw / 2) / big / v.lens * depth; wanted[2] = camera[2] + ((py - ih / 2) / big + v.rise) / v.lens * depth; touched = clock;
    },
    dive(value) { p = value; request(); },
    setActive(on) { active = on; if (on) { last = performance.now(); request(); } },
    dispose() { gone = true; cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
