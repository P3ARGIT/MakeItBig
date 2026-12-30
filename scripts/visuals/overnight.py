"""Renders every film and still again on a computer with a graphics card: twice as large and almost without noise.

    python overnight.py BLENDER WORK [--test] [--only scene ...]

BLENDER is the path of the program (or `python`, with bpy installed). WORK is an empty folder for everything this makes:
`assets` (models and light, CC0 from Poly Haven), `lib` (Python packages), `films`, `stills` and `log.txt`. Films come first.
What is there already is skipped, so it can be stopped at any time and started again. --test renders one frame of every
film and says how long the rest takes. Uses the standard library only; the computer stays awake while it runs.
"""
import argparse, json, os, subprocess, sys, time, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
p = argparse.ArgumentParser(); p.add_argument('blender'); p.add_argument('work', type=Path); p.add_argument('--test', action='store_true'); p.add_argument('--only', nargs='*', default=[])
p.add_argument('--samples', default='512'); p.add_argument('--noise', default='.006'); p.add_argument('--cpu', action='store_true'); p.add_argument('--scale', type=float, default=2)
a = p.parse_args(); work = a.work.resolve(); assets = work / 'assets'
for name in ('films', 'stills', 'assets', 'test'): (work / name).mkdir(parents=True, exist_ok=True)

MODELS = ('marble_bust_01', 'concrete_cat_statue', 'lion_head', 'horse_statue_01', 'carved_wooden_elephant')
TONES = {'cad': '#0e0e10', 'reverse': '#e4dccf', 'prototyping': '#e4dccf'}
# The films in the order in which visitors meet them.
FILMS = ('rotor', 'opening', 'arm', 'elephant', 'printing', 'cad', 'reverse', 'contour', 'lion', 'square', 'prototyping', 'sleeper', 'city')


def say(text):
    line = f'{time.strftime("%H:%M:%S")} {text}'; print(line, flush=True)
    with open(work / 'log.txt', 'a', encoding='utf-8') as f: f.write(line + '\n')


def fetch(url, file):
    if file.exists(): return
    file.parent.mkdir(parents=True, exist_ok=True); part = file.with_suffix('.part')
    request = urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'})
    with urllib.request.urlopen(request, timeout=60) as r: part.write_bytes(r.read())
    part.replace(file)


def listing(name): return json.loads(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + name, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=60).read())


def prepare():
    for name in MODELS:
        if (assets / name / 'done').exists(): continue
        model = listing(name)['gltf']['2k']['gltf']
        fetch(model['url'], assets / name / model['url'].rsplit('/', 1)[1])
        for path, x in model['include'].items():
            if '..' in Path(path).parts or Path(path).is_absolute(): raise SystemExit('Unexpected path ' + path)
            fetch(x['url'], assets / name / path)
        (assets / name / 'done').touch()
    for name, size in (('studio_small_08', '1k'), ('dresden_square', '8k')):
        if not (assets / f'{name}.hdr').exists(): fetch(listing(name)['hdri'][size]['hdr']['url'], assets / f'{name}.hdr')


def blender(args, env=None):
    """Runs a Python file, inside Blender or with a Python that has bpy."""
    plain = 'python' in Path(a.blender).stem.lower()
    call = [a.blender, *args] if plain else [a.blender, '-b', '--factory-startup', '--python-exit-code', '3', '-P', args[0], '--', *args[1:]]
    return subprocess.run(call, env={**os.environ, 'MIB_LIBS': str(work / 'lib'), 'PYTHONDONTWRITEBYTECODE': '1', **(env or {})}, capture_output=True, text=True, encoding='utf-8', errors='replace')


def packages():
    """trimesh, rtree, shapely, scikit-image and friends, next to Blender's own packages and not in them."""
    if (work / 'lib' / 'done').exists(): return
    script = work / 'packages.py'
    script.write_text("import subprocess, sys, glob, os\nexe = sys.executable\nif 'python' not in os.path.basename(exe).lower():\n    exe = next(iter(glob.glob(os.path.join(sys.prefix, 'bin', 'python*')) + glob.glob(os.path.join(sys.prefix, 'python.exe'))))\n"
                      f"subprocess.run([exe, '-m', 'ensurepip'], check=False)\nsubprocess.run([exe, '-m', 'pip', 'install', '--target', {str(work / 'lib')!r}, 'scikit-image', 'trimesh', 'rtree', 'shapely', 'mapbox-earcut', 'pillow'], check=True)\n")
    r = blender([str(script)])
    if r.returncode: raise SystemExit((r.stdout + r.stderr)[-3000:])
    (work / 'lib' / 'done').touch()


def jobs():
    """Every picture: folder, name, scene, arguments, environment, scale."""
    moves = json.loads((HERE.parents[1] / 'lib' / 'moves.json').read_text())
    for scene in FILMS:
        m = moves[scene]; base = m['render'].split() if m.get('render') else []
        if scene == 'opening':
            for k in range(1, 64, 2): yield 'films', f'opening-{k:02d}', scene, [], {'FRAMES': f'{k},1,{k}'}, a.scale
            continue
        for k in range(3 if scene == 'square' else m['frames']):
            env = {'T': str(k if scene == 'square' else k / m['frames'] if m['loop'] else k / (m['frames'] - 1))}
            if scene == 'square' and k == 2: env = {'LAYER': 'height'}
            if m.get('fstop'): env['FSTOP'] = str(m['fstop'])
            yield 'films', f'{scene}-{k:02d}', scene, base + (['--tone', TONES[scene]] if scene in TONES else []), env, a.scale
    for line in (HERE / 'framings.txt').read_text().splitlines():
        part = line.split()
        if not part or part[0] in ('#', 'face'): continue
        name, scene, size, zoom, rise, pan = part[:6]; args = ['--size', size, '--zoom', zoom, '--rise', rise, f'--pan={pan}', *(['--tone', part[6]] if len(part) > 6 else [])]
        wide, high = map(int, size.split('x')); scale = 3840 / max(wide, high)  # 4K on the long side.
        if name.startswith('arm-'):
            for layer in ('off', 'lamps0', 'lamps1', 'lamps2', 'lamps3'): yield 'stills', f'{name}-{layer}', scene, args, {'LAYER': layer}, scale
        else: yield 'stills', name, scene, args, {}, scale


def render(folder, name, scene, args, env, scale):
    out = work / folder / f'{name}.png'; made = out.with_name(f'{scene}-new-{env["FRAMES"][:-4].split(",")[0].zfill(2)}.png') if 'FRAMES' in env else out.with_name(f'{name}.new.png')
    target = out.with_name(f'{scene}-new.png') if 'FRAMES' in env else made; start = time.time()
    light = assets / ('dresden_square.hdr' if scene == 'square' else 'studio_small_08.hdr')
    r = blender([str(HERE / 'render.py'), scene, str(target), *args, '--scale', f'{scale:.4f}', '--samples', a.samples, '--noise', a.noise, '--hdri', str(light), '--models', str(assets), *([] if a.cpu else ['--gpu'])], env)
    if not made.exists():
        say(f'FAILED {name}: ' + ' | '.join((r.stdout + r.stderr).strip().splitlines()[-6:])); return None
    made.replace(out); return time.time() - start


def main():
    if os.name == 'nt':  # Stay awake while this runs; Windows goes back to its own settings afterwards.
        import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)
    prepare(); packages(); todo = [j for j in jobs() if (not a.only or j[2] in a.only) and not (work / j[0] / f'{j[1]}.png').exists()]
    say(f'{len(todo)} pictures to render')
    if a.test:
        total, seen = 0, {}
        for job in todo:
            key = (job[0], job[2])
            if key not in seen: seen[key] = render('test', *job[1:]); say(f'{job[0]} {job[2]}: {seen[key] and round(seen[key])} s')
            total += seen[key] or 0
        say(f'All together about {total / 3600:.1f} hours'); return
    spent, failed = 0, 0
    for i, job in enumerate(todo, 1):
        seconds = render(*job); failed += seconds is None; spent += seconds or 0; done = i - failed
        if done: say(f'{i}/{len(todo)} {job[1]} {seconds or 0:.0f} s, about {spent / done * (len(todo) - i) / 3600:.1f} h left')
    say(f'READY, {failed} failed')


main()
