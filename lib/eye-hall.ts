import { iris, lens, ring } from './dive';

/**
 * What lies behind the glass of the main eye: the iris as a folded landscape, the thick edge of the pupil and the round
 * hall behind it, built of plywood ribs, steel hoops and orange panels, with a second pupil of steel at its end.
 * The relief is worked out once, into two small pictures made ahead of time, so that a frame only has to look it up.
 * The hall needs no search along the ray: ball, hoops and ribs are all met by a direct sum. Its opening is transparent;
 * the head behind it is the one of the next scene (components/opening-face.tsx).
 */
export type Hall = {
  /** Does one small step of the preparation, or with `rush` all of it. True once everything is there. */ prepare(rush: boolean): boolean;
  draw(view: HallView): void;
};
export type HallView = {
  w: number; h: number; /** The middle of the iris on the screen. */ mid: number[]; /** Where the line of sight meets the screen on the screen, see lib/dive.ts. */ at: number[]; side: number[]; z: number;
  /** Radius of the pupil. */ pupil: number;
  /** All from 0 to 1: how far the landscape has replaced the flat iris and the drawn white the photographed one, the height of the folds, the light in the hall, and whether the ring is open. */
  show: number; white: number; rise: number; hall: number; open: number;
  /** The round lamp: its place and radius on the iris, and its strength. */ lamp: number[];
  /** Points per pixel in the hall and steps along the relief. */ fine: number; steps: number;
};
/** Width of the picture of the iris, and how much of it the iris fills. The heights need no more than half of that. */
const size = 2048, fill = .96, strips = 8;

const shared = `const float IZ = ${iris.z.toFixed(3)}, IR = ${iris.r.toFixed(3)}, FILL = ${fill.toFixed(3)}, HIGH = .14, BED = .055, LENS = ${lens.toFixed(3)};\n`;
/** Draws the iris as a flat disc: slopes and colour in one picture, height in the other. It uses the threads of paint(), so the landscape has the pattern of the eye on the wall. */
const bake = (paint: string) => `precision highp float; uniform vec2 at; uniform float part; ${shared}${paint}
float relief(vec2 v) {
  float t = clamp(length(v) * 2. - 1., -.05, 1.1), turn = atan(-v.x, v.y) / 6.2831853 + .5, bend = turn + ((noise(vec2(turn * 23., t * 2.4), 23., 1.) - .5) * .016 + (noise(vec2(turn * 71., t * 5.), 71., 6.) - .5) * .004) * .85;
  float broad = noise(vec2(bend * 47., t * 1.1), 47., 4.), a = noise(vec2(bend * 118., t * 1.9), 118., 8.), b = noise(vec2(bend * 263., t * 2.7), 263., 12.);
  float ruff = .29 + .13 * (noise(vec2(turn * 19., .5), 19., 24.) - .5) + .09 * (a - .5), fold = (t - ruff) / .085, foot = 1. - t / .09;
  float pit = smoothstep(.6, .78, noise(vec2(bend * 61., t * 1.6 + .4), 61., 20.)) * smoothstep(ruff - .06, ruff + .05, t) * smoothstep(.82, .5, t);
  return .03 * smoothstep(0., .34, t) * (1. - .75 * smoothstep(.34, 1., t)) + .016 * exp(-fold * fold) + .022 * broad * smoothstep(0., .1, t) + .009 * pow(1. - abs(2. * a - 1.), 1.6) + .0045 * pow(1. - abs(2. * b - 1.), 1.6)
    - .022 * pit - .004 * smoothstep(.2, 1., sin(t * 34. + broad * 4.)) * smoothstep(.45, .7, t) - .05 * smoothstep(.93, 1.02, t) - .03 * pow(max(0., foot), 2.);
}
void main() {
  vec2 v = (gl_FragCoord.xy * at - .5) * 2. / FILL; float r = length(v); if (r < .4 || r > 1.06) { gl_FragColor = vec4(.5, .5, 0., 0.); return; }
  float high = relief(v); if (part > .5) { gl_FragColor = vec4(clamp((high + BED) / HIGH, 0., 1.)); return; }
  const float e = .0022; vec2 slope = normalize(vec3(high - relief(v + vec2(e, 0.)), high - relief(v + vec2(0., e)), e * IR)).xy;
  vec3 c = paint(atan(-v.x, v.y) / 6.2831853 + .5, clamp(r * 2. - 1., 0., 1.), .0004, .85, vec3(1., 0., 0.), vec3(0., 1., 0.), 1.);
  gl_FragColor = vec4(slope * .5 + .5, sqrt(clamp(c.rg * .5, 0., 1.)));
}`;

const inside = (noise: string) => `precision highp float; ${shared}
uniform sampler2D skin, heights; uniform vec2 screen, at, side; uniform vec3 far, near; uniform vec4 lamp;
uniform float z, pupil, show, white, rise, hall, open, fine, steps;
${noise}
const float RING = ${ring.r.toFixed(3)}, RINGZ = ${ring.z.toFixed(3)}, BALL = .95, RIB = .77, THICK = .012;
vec3 night = vec3(.00102, .00102, .00124);
// Bright light bends towards white instead of being cut off.
vec3 tone(vec3 x) { return pow(max(x, 0.) * (1. + x * .12) / (1. + x * .32), vec3(1. / 2.2)); }
vec2 onDisc(vec2 q) { float r = length(q); return q / r * (.5 + .5 * clamp((r - pupil) / (IR - pupil), -.1, 1.1)) * .5 * FILL + .5; }
float high(vec2 q) { return texture2D(heights, onDisc(q)).r * HIGH - BED; }

vec3 landscape(vec2 q, vec2 slant, float px) {
  // From the highest crest down, until the line of sight meets a fold; the last step is divided where the two cross.
  float step1 = HIGH / steps, h = HIGH - BED, was = 0., gap = 0.;
  for (int i = 0; i < 8; i++) { if (float(i) >= steps) break; h -= step1; gap = high(q - slant * h * rise) - h; if (gap >= 0.) break; was = gap; }
  h += step1 * clamp(gap / max(gap - was, 1e-4), 0., 1.); q -= slant * h * rise;
  float r = length(q), t = clamp((r - pupil) / (IR - pupil), 0., 1.); vec4 s = texture2D(skin, onDisc(q)); vec2 tilt = (s.xy * 2. - 1.) * rise; vec2 fn = s.zw * s.zw * 2.;
  // Close by, finer threads appear between the baked ones.
  float detail = smoothstep(.0012, .0005, px);
  if (detail > 0.) { float turn = atan(-q.x, q.y) / 6.2831853 + .5, k = noise(vec2(turn * 811. + t * 3., t * 7.), 811., 3.), m = noise(vec2(turn * 1709. - t * 5., t * 11.), 1709., 9.); fn *= 1. + detail * ((k - .5) * .5 + (m - .5) * .4); tilt += vec2(-q.y, q.x) / r * detail * ((k - .5) * .3 + (m - .5) * .3); }
  vec3 n = normalize(vec3(tilt, sqrt(max(.04, 1. - dot(tilt, tilt))))), L = normalize(vec3(-.62, .66, .52)); vec2 way = normalize(L.xy);
  // Raking light from the upper left: folds throw their shadow, and so does the rim of the eye.
  float mine = high(q), sun = 1.;
  for (int i = 1; i < 5; i++) { if (float(i) * 2. > steps) break; float k = float(i) * float(i) * .0045 + .004; sun = min(sun, 1. - smoothstep(0., .014, high(q + way * k) - mine - k * .32)); }
  float rim = smoothstep(-.01, .13, IR - length(q + way * .075));
  vec3 c = (far * fn.x + near * fn.y) * mix(vec3(1.), vec3(.44, .36, .32) + vec3(1.6, 1.2, 1.) * max(0., dot(n, L)) * sun, rise) * mix(1., mix(.26, 1.1, rim), rise);
  c *= mix(1., mix(.55, 1.1, smoothstep(-.02, .06, mine)), rise);
  return c + vec3(1., .7, .45) * pow(max(0., dot(n, normalize(L + vec3(0., 0., 1.)))), 40.) * .1 * sun * rim * rise;
}

// Light in the hall: a pool that falls in through the pupil, and the ring of light at the end.
vec3 lit(vec3 p, vec3 n) {
  vec3 l = vec3(-.2, .24, -.7) - p; float d = length(l), pool = smoothstep(.5, 1., dot(-l / d, vec3(.36, -.394, .846)));
  vec2 flat2 = normalize(p.xy + 1e-5); vec3 e = vec3(flat2 * (RING + .04), RINGZ - .03) - p; float near2 = dot(e, e);
  return vec3(1., .84, .66) * max(0., dot(n, l) / d) * (.1 + .85 * pool) * 1.1 / (d * d + .4) + vec3(1., .88, .74) * max(0., .3 + .7 * dot(n, e) / sqrt(near2)) * .11 / (near2 + .13) + vec3(.014, .011, .009);
}
float grain(vec2 p) { return noise(p, 997., 41.); }
// The layers of plywood, as long as one is wider than a pixel; far away they would flicker.
float dot1;
vec3 ply(float u, float layer, float away) { return mix(vec3(.62, .37, .165), vec3(.36, .195, .08), mix(.15, smoothstep(.35, .5, abs(fract(u) - .5)), smoothstep(.6, .25, dot1 * away / layer))); }
// Colour and, in the last number, whether anything is there: the opening of the ring lets the next scene through.
vec4 room(vec3 o, vec3 d) {
  float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), c = dot(o.xy, o.xy);
  // The edge of the pupil: the orange skin, a dark seam and the plywood that carries it.
  if (o.z < IZ + .1) {
    float q = b * b - a * (c - pupil * pupil), t = (-b + sqrt(max(q, 0.))) / a; vec3 p = o + d * t;
    if (p.z < IZ + .1) {
      float k = clamp((p.z - IZ) / .1, 0., 1.); vec2 n = -p.xy / pupil; float l = .5 + .5 * dot(n, vec2(-.65, .76));
      vec3 w = k < .3 ? mix(near * .75, far * .5, k / .3) * (.7 + .5 * noise(vec2((atan(p.y, p.x) / 6.2831853 + .5) * 118., k * 3.), 118., 8.)) : k < .36 ? vec3(.02, .009, .005) : ply((k - .36) * 7.8, .013, t);
      return vec4(night + w * mix(.12, .75, l * l) * mix(1., .5, k) * rise * mix(smoothstep(.45, .2, k), 1., hall), 1.);
    }
  }
  vec4 none = vec4(night, 1. - open);
  // The second pupil: a steel ring with a line of light, and a short tunnel of steel and plywood.
  float tr = (RINGZ - o.z) / d.z, rr = length(o.xy + d.xy * tr);
  if (o.z > RINGZ || rr < RING) {
    float t = (-b + sqrt(max(b * b - a * (c - RING * RING), 0.))) / a, k = (o.z + d.z * t - RINGZ) / .13; if (k > 1.) return none;
    return vec4((k < .45 ? vec3(.3, .29, .28) : ply(k * 7., .0186, t)) * (.42 * exp(-k * 2.6) + .02) * hall + night, 1.);
  }
  if (rr < RING + .05) {
    vec3 p = o + d * tr; float e = (rr - RING) / .05, ang = atan(p.y, p.x) / 6.2831853 * 24.; vec2 bolt = vec2((fract(ang) - .5) / 24. * 6.2831853 * rr, rr - RING - .033);
    vec3 s = vec3(.42, .41, .4) * lit(p - vec3(0., 0., .06), normalize(vec3(p.xy / rr * (e - .5) * .9, -1.))) * mix(.2, 1., smoothstep(.0045, .0062, length(bolt)));
    return vec4(mix(s, vec3(1.35, 1.12, .9), smoothstep(.18, .13, abs(e - .19))) * hall + night, 1.);
  }
  float len = length(d); d /= len; b = dot(o, d); c = dot(o, o);
  float end = -b + sqrt(max(0., b * b - c + BALL * BALL)), in0 = b * b - c + RIB * RIB, t0 = in0 > 0. ? max(0., -b + sqrt(in0)) : 0.; vec3 hit = vec3(0.); float best = end;
  // Two steel hoops: the inside of a short tube and the flat ring that faces us.
  for (int i = 0; i < 2; i++) {
    float hz = i == 0 ? .44 : -.145, hr = i == 0 ? .733 : .85; // The face of the hoop and its inner radius.
    float tf = (hz - o.z) / d.z; vec2 f = o.xy + d.xy * tf; float fr = length(f);
    if (tf > 0. && tf < best && fr > hr && fr < hr + .1) { best = tf; hit = vec3(1., 0., fr - hr); }
    float A = dot(d.xy, d.xy), B = dot(o.xy, d.xy), tt = (-B + sqrt(max(0., B * B - A * (dot(o.xy, o.xy) - hr * hr)))) / A, hh = o.z + d.z * tt - hz;
    if (tt > 0. && tt < best && hh > 0. && hh < .034) { best = tt; hit = vec3(2., 0., hh); }
  }
  // Twenty ribs stand on the shell. Between its two balls a ray turns one way only, so the first rib it can meet is the next one that way.
  vec3 p0 = o + d * t0; float a0 = atan(p0.y, p0.x) / 6.2831853 * 20., id = floor(a0 + .5), rad = length(p0.xy);
  if (t0 < best && abs(a0 - id) / 20. * 6.2831853 * rad < THICK && p0.z < .86) { best = t0; hit = vec3(3., id, (a0 - id) / 20. * 6.2831853 * rad); }
  else {
    float way = sign(o.x * d.y - o.y * d.x); id = way > 0. ? ceil(a0) : floor(a0); if ((id - a0) * way / 20. * 6.2831853 * rad < THICK) id += way;
    for (int i = 0; i < 2; i++) {
      float an = id / 20. * 6.2831853; vec2 m = vec2(-sin(an), cos(an)); float t = (-way * THICK - dot(o.xy, m)) / dot(d.xy, m); vec3 p = o + d * t; float r = length(p);
      if (t <= t0 || t >= best) break;
      // Round holes keep a rib light, and let us look through it.
      float u = acos(clamp(p.z / r, -1., 1.)) * r; if (length(vec2(mod(u, .2) - .1, r - .866)) > .042) { best = t; hit = vec3(4., id, u); break; }
      id += way;
    }
  }
  vec3 p = o + d * best, n; float r = length(p), deep = (r - RIB) / (BALL - RIB); vec3 col;
  if (hit.x > 3.5) { float an = hit.y / 20. * 6.2831853; n = vec3(-sin(an), cos(an), 0.); n *= -sign(dot(d, n)); col = vec3(.74, .47, .22) * (.86 + .28 * grain(vec2(hit.z * 9., deep * 26. + hit.y * 7.))) * mix(1., .5, deep); }
  else if (hit.x > 2.5) { n = -p / r; col = ply(hit.z / THICK * 2.5, .0048, best) * 1.35; }
  else if (hit.x > .5) { n = hit.x < 1.5 ? vec3(0., 0., -1.) : -vec3(p.xy / length(p.xy), 0.); col = vec3(.34, .335, .33) * (.94 + .12 * grain(vec2(atan(p.y, p.x) * 40., hit.z * 200.))); if (hit.x < 1.5) { float g = atan(p.y, p.x) / 6.2831853 * 40. + .5; col *= mix(.3, 1., smoothstep(.0055, .0075, length(vec2((fract(g) - .5) / 40. * 6.2831853 * length(p.xy), hit.z - .035)))); } }
  else {
    // Orange panels, screwed down along both sides of every rib and darker where ribs and hoops stand on them.
    n = -p / BALL; float g = atan(p.y, p.x) / 6.2831853 * 20., q = length(p.xy), w = abs(g - floor(g + .5)) / 20. * 6.2831853 * q, ph = acos(clamp(p.z / BALL, -1., 1.)), hoop = min(abs(p.z - .457), abs(p.z + .128));
    col = vec3(1., .098, .008) * .54 * mix(.42, 1., smoothstep(.008, .055, w)) * mix(.35, 1., smoothstep(0., .08, hoop)) * mix(.55, 1.1, smoothstep(1.7, .6, ph));
    col *= mix(1., .22, smoothstep(.0062, .0045, length(vec2(w - .034, (fract(ph / .1) - .5) * .1 * BALL))));
  }
  return vec4(col * lit(p, n) * hall + night, 1.);
}
void main() {
  vec2 s = (gl_FragCoord.xy - screen * .5) / (screen.y * .5) - at; float one = 2. / screen.y, D = IZ - z, px = one * LENS * max(D, 0.), over = 0., alpha = 1.;
  dot1 = one * LENS; vec3 o = vec3(side, z), c = vec3(0.); vec2 q = side + s * LENS * D; float r = length(q);
  if (D > 0.) {
    over = smoothstep(pupil - px, pupil + px, r);
    if (over > 0.) {
      if (r < IR * 1.03) c = landscape(q, s * LENS, px);
      // The white, in the light of the render: the photo gets too coarse this close.
      vec3 ball = vec3(.80, .755, .70) * (1. - .3 * smoothstep(-.3, 1.1, dot(q, vec2(.55, -.75)))) * mix(.42, 1., smoothstep(IR, IR + .09, r));
      c = tone(mix(c, mix(vec3(.10, .035, .02), ball, smoothstep(IR, IR + .03, r)), smoothstep(IR - .008, IR + .008, r)));
      alpha = show * mix(smoothstep(IR + .012, IR - .006, r), 1., white);
    }
  }
  float a = 1.;
  if (over < 1.) {
    vec4 h = vec4(0.);
    for (int k = 0; k < 4; k++) {
      if (float(k) >= fine) break; float f = float(k); // Four points on a turned square.
      vec2 off = fine < 1.5 ? vec2(0.) : fine < 2.5 ? vec2(f - .5) * .5 : vec2(mod(f, 2.) * .5 - .375 + floor(f / 2.) * .25, floor(f / 2.) * .5 - .125 - mod(f, 2.) * .25);
      vec4 g = room(o, vec3((s + off * one) * LENS, 1.)); h += vec4(tone(g.rgb) * g.a, g.a);
    }
    h /= fine; c = mix(h.rgb, c, over); a = mix(h.a, 1., over);
  }
  if (D > .1) {
    // The cornea: a lamp that lies over everything, two faint pictures of it deeper in the lens, and a thin sheen along the upper left.
    vec2 e = q / IR; float glass = clamp((D - .12) / .5, 0., 1.) * show, away = length(e - lamp.xy), soft = px / IR;
    c += vec3(1., .72, .5) * .10 * smoothstep(.13, .09, length(e + lamp.xy * .5)) * glass * (1. - over * .7) * hall;
    c += vec3(1., .8, .62) * .06 * smoothstep(.2, .06, length(e + lamp.xy * .8)) * glass * (1. - over * .7) * hall;
    c += vec3(1., .97, .93) * .15 * smoothstep(.06, 0., abs(length(e) - .87)) * smoothstep(.45, .95, dot(normalize(e), vec2(-.66, .75))) * glass;
    float light = lamp.w * smoothstep(lamp.z + soft, lamp.z * .9 - soft, away); c = mix(c, vec3(1., .992, .98), light); a = mix(a, 1., light);
  }
  float dust = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  gl_FragColor = vec4(clamp(c + dust * .012 * a, 0., a), a) * alpha;
}`;

export function createHall(gl: WebGLRenderingContext, vertex: string, glsl: { noise: string; paint: string }, colours: { far: ArrayLike<number>; near: ArrayLike<number> }): Hall {
  type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
  const make = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const link = (fragment: string): Program => {
    const program = gl.createProgram()!, places = new Map<string, WebGLUniformLocation | null>();
    gl.attachShader(program, make(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, fragment)); gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    return { program, at: (name) => { if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name)); return places.get(name)!; } };
  };
  // Asking for the result would wait for the compiler, so where the browser can tell, the first question is whether it is ready.
  const later = gl.getExtension('KHR_parallel_shader_compile'), busy = ({ program }: Program) => !!later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR);
  let baker: Program | undefined, scene: Program | undefined, done = 0, target: WebGLFramebuffer | null = null; const pictures: WebGLTexture[] = [];
  const picture = (unit: number, wide: number) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, wide, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  /** One strip of a picture; the last one of each also makes its small versions. */
  const strip = (k: number) => {
    const heights = k === strips, wide = heights ? size / 2 : size, unit = heights ? 4 : 3; target ??= gl.createFramebuffer();
    if (!k || heights) pictures.push(picture(unit, wide));
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pictures[heights ? 1 : 0], 0);
    gl.useProgram(baker!.program); gl.uniform2f(baker!.at('at'), 1 / wide, 1 / wide); gl.uniform1f(baker!.at('part'), heights ? 1 : 0); gl.viewport(0, 0, wide, wide);
    if (!heights) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, k * size / strips, size, size / strips); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    if (k >= strips - 1) { gl.activeTexture(gl.TEXTURE0 + unit); gl.generateMipmap(gl.TEXTURE_2D); }
  };
  return {
    prepare(rush) {
      if (done > strips) return true;
      if (!baker) { baker = link(bake(glsl.noise + glsl.paint)); scene = link(inside(glsl.noise)); if (!rush) return false; }
      if (!rush && (busy(baker) || busy(scene!))) return false;
      if (!done) {
        const { program, at } = scene!; if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) || 'Shader');
        gl.useProgram(program); gl.uniform1i(at('skin'), 3); gl.uniform1i(at('heights'), 4); gl.uniform3f(at('far'), colours.far[0], colours.far[1], colours.far[2]); gl.uniform3f(at('near'), colours.near[0], colours.near[1], colours.near[2]);
      }
      do strip(done++); while (rush && done <= strips);
      if (done <= strips) return false;
      // Many drivers finish a shader when it is first used, so one hidden pixel is drawn before the wall.
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.useProgram(scene!.program); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
      return true;
    },
    draw(v) {
      const { program, at } = scene!; gl.useProgram(program);
      gl.uniform2f(at('screen'), v.w, v.h); gl.uniform2f(at('at'), v.at[0], v.at[1]); gl.uniform2f(at('side'), v.side[0], v.side[1]); gl.uniform4f(at('lamp'), v.lamp[0], v.lamp[1], v.lamp[2], v.lamp[3]);
      for (const k of ['z', 'pupil', 'show', 'white', 'rise', 'hall', 'open', 'fine', 'steps'] as const) gl.uniform1f(at(k), v[k]);
      // As long as the wall is still there, only the square around the iris counts.
      const reach = v.h / 2 / (iris.z - v.z) * 1.05; if (!v.white) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(v.w / 2 + v.mid[0] * v.h / 2 - reach), Math.floor(v.h / 2 + v.mid[1] * v.h / 2 - reach), Math.ceil(reach * 2), Math.ceil(reach * 2)); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    },
  };
}
