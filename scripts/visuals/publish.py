"""Turns the finished renders into the web images: python publish.py <folder with PNG renders>
Or only a part of them:                        python publish.py --stills|--face|--arm|--moves|--tunnel <folder> [names]

Expects one PNG per line of framings.txt, named after its first word: the folder `stills` of overnight.py. The line `face` stands
for 32 frames of the scene `opening`: op-01.png or opening-01.png, op-03.png ... op-63.png, in its folder `films`.
`--arm` expects the layers of the finished arm (see framings.txt) and writes public/visuals/arm and lib/arm.json.
`--moves` expects the frames of the films in lib/moves.json as <scene>-<kk>.png, kk from 00, in one folder.
`--tunnel` expects the folder of tunnel.py and writes public/visuals/passage and lib/tunnel.json.
Writes to public/visuals and public/og. Needs Pillow and numpy.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / 'public'
VISUALS = PUBLIC / 'visuals'
NIGHT = (11, 11, 12)


def grade(image):
    """One orange everywhere: saturated reds move towards the brand hue, all other colours stay."""
    pixels = np.asarray(image).copy()
    r, g, b = (pixels[..., k].astype(np.int16) for k in range(3))
    red = (r > g) & (r - np.minimum(g, b) > r * .4) & (b <= g + (r - g) * .25)
    R, G, B = pixels[red][:, :3].astype(np.float32).T
    low = np.minimum(G, B)
    strength = np.clip(((R - low) / np.maximum(R, 1) - .4) / .3, 0, 1)
    strength = strength * strength * (3 - 2 * strength)
    # 0 is pure red, .36 is the point where a tone is orange enough already.
    pull = strength * np.clip(1 - (G - B) / np.maximum(R - low, 1) / .36, 0, 1)
    pixels[..., 1][red] = np.clip(G + .14 * pull * (R - G), 0, 255)
    pixels[..., 2][red] = np.clip(B * (1 - .25 * pull), 0, 255)
    return Image.fromarray(pixels)


def save(image, name, widths, quality=84):
    for width in widths:
        size = (width, round(image.height * width / image.width))
        image.resize(size, Image.LANCZOS).save(VISUALS / f'{name}-{width}.webp', quality=quality, method=5, exact=True)  # exact keeps the colour of transparent pixels


def share(image, name):
    image.resize((1200, 630), Image.LANCZOS).save(PUBLIC / 'og' / f'{name}.jpg', quality=86)


def widths(name, full):
    return (640, 1200) if name.endswith('card') else (1080,) if name.endswith('tall') else (1200, full, full * 3 // 2)


def still(source, name, size):
    """The eye layers stay exactly as rendered: lib/eye-wall.ts puts them on top of each other."""
    image = Image.open(source / f'{name}.png').convert('RGB')
    if name.startswith('eyes'):
        image = image.resize(size, Image.LANCZOS)
        # eyes-white-tall is served as eyes-tall-white-1080
        tall, layer = name.endswith('tall'), name.split('-')[1]
        if layer == 'figure':
            return
        if layer == 'white':
            # Transparent where the visitor stands, so that the page paints no eye over them. Their shadow is not part of it.
            figure, wall = (np.asarray(Image.open(source / f"eyes-{k}{'-tall' * tall}.png").convert('RGB').resize(size, Image.LANCZOS)).astype(np.float32).mean(-1) for k in ('figure', 'shut'))
            alpha = 1 - np.clip((1 - (figure / np.maximum(wall, 1)) ** 2.2 - .35) / .6, 0, 1)
            image.putalpha(Image.fromarray((alpha * 255).round().astype(np.uint8)))
        save(image, f'eyes-tall-{layer}' if tall else name, size[:1], 92)
        return
    image = grade(image)
    save(image, name, widths(name, size[0]))
    if name.endswith('-page'):
        height = round(image.width * 630 / 1200)
        share(image.crop((0, image.height - height, *image.size)), name[:-5])


def on_night(face, canvas, size, at):
    image = Image.new('RGB', canvas, NIGHT)
    image.paste(face.resize((size, size), Image.LANCZOS), at)
    return image


def opening(source):
    """The sliding face, on the black of the page. The last frame is also the image of the kinetic sculptures service."""
    (VISUALS / 'face').mkdir(exist_ok=True)
    for k in range(32):
        file = next(f for f in (source / f'{name}-{2 * k + 1:02d}.png' for name in ('op', 'opening')) if f.exists())
        cut = grade(Image.open(file).convert('RGBA'))
        face = Image.new('RGBA', cut.size, (*NIGHT, 255))
        face.alpha_composite(cut)
        face = face.convert('RGB')
        for width in (640, 1100, 1650):
            face.resize((width, width), Image.LANCZOS).save(VISUALS / 'face' / f'{width}-{k + 1:02d}.webp', quality=78, method=6)
    save(on_night(face, (1200, 1500), 1240, (-20, 360)), 'interactive-card', (640, 1200))
    save(on_night(face, (1080, 1920), 990, (45, 840)), 'interactive-tall', (1080,))
    page = on_night(face, (2880, 1620), 1680, (1222, -30))
    save(page, 'interactive-page', (1200, 1920, 2880))
    share(page.crop((0, 108, 2880, 1620)), 'interactive')


def peeled(source):
    """The cat in 24 steps out of three renders: whole (00), without glaze (01) and the height of the glaze (02)."""
    whole, bare = (np.asarray(grade(Image.open(source / f'square-{k}.png').convert('RGB'))).astype(np.float32) for k in ('00', '01'))
    height = np.asarray(Image.open(source / 'square-02.png').convert('L').filter(ImageFilter.MaxFilter(5))) / 255
    for k in range(24):
        gone = k / 23
        share = np.where(height > .01, np.clip((height - (1 - gone) * 1.02) / .012 + 1, 0, 1), gone)[..., None] if gone else 0
        yield Image.fromarray((whole * (1 - share) + bare * share).round().astype(np.uint8))


def moves(source, wanted):
    """The films that follow the scroll position (lib/moves.json). A scene of which a frame is missing is left alone."""
    for scene, m in json.loads((HERE.parents[1] / 'lib' / 'moves.json').read_text()).items():
        if scene == 'opening' or wanted and scene not in wanted:
            continue
        files = [source / f'{scene}-{k:02d}.png' for k in range(3 if scene == 'square' else m['frames'])]
        if missing := [f.name for f in files if not f.exists()]:
            print(f'{scene}: skipped, {len(missing)} missing, first {missing[0]}')
            continue
        folder, total = VISUALS / 'moves' / scene, {}
        folder.mkdir(parents=True, exist_ok=True)
        for k, image in enumerate(peeled(source) if scene == 'square' else (grade(Image.open(f).convert('RGB')) for f in files)):
            for width in (m['small'][0], m['size'][0], m['size'][0] * 3 // 2):
                file = folder / f'{width}-{k + 1:02d}.webp'
                image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(file, quality=74, method=6)
                total[width] = total.get(width, 0) + file.stat().st_size
        print(f'{scene}: {k + 1} frames, ' + ', '.join(f'{w} px {t / 1000:.0f} KB' for w, t in total.items()))


def stills(source, wanted):
    for line in (HERE / 'framings.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        name, _, size = line.split()[:3]
        if name != 'face' and not name.startswith('arm-') and (not wanted or name in wanted):
            still(source, name, tuple(map(int, size.split('x'))))


def lit(off, layers, lamps, value):
    """The arm with every lamp at its own brightness: the same sum as the shader on the homepage makes.

    `off` is an sRGB picture; `layers` hold the square root of linear light, one lamp group per channel, full power is .35.
    The glow follows the mean of a group, the opal of a lamp its own value. Returns sRGB, 0 to 1.
    """
    high, wide = off.shape[:2]
    group = np.array([lamp[4] for lamp in lamps])
    mean = np.array([value[group == k].mean() for k in range(12)])
    light = np.concatenate([layer ** 2 for layer in layers], -1) / .35
    glow, opal = (light * mean).sum(-1), np.zeros((high, wide))
    Y, X = np.mgrid[:high, :wide]
    for (x, y, r, _, k, minor, angle), v in zip(lamps, value):
        dx, dy, c, s = X + .5 - x * wide, Y + .5 - y * high, np.cos(angle), np.sin(angle)
        inside = np.clip((.835 - np.hypot((dx * c + dy * s) / minor, dy * c - dx * s) / (r * wide)) * r * wide + .5, 0, 1)
        glow += inside * (v - mean[k]) * light[..., k]
        opal = np.maximum(opal, inside)
    # The opal is #ff5210. Its glow is a little more yellow, because pure #ff5210 turns pink on a white skin.
    opal = opal[..., None]
    out = np.where(off <= .04045, off / 12.92, ((off + .055) / 1.055) ** 2.4)
    out = out + ((1, .13, 0) * (1 - opal) + (1, .0844, .0052) * opal) * np.maximum(glow, 0)[..., None]
    low = out.min(-1, keepdims=True)
    out = out - np.where(low < .08, low - 6.25 * low * low, .04)
    peak = out.max(-1, keepdims=True)
    out = np.where(peak > .76, out * (1 - .0576 / np.maximum(peak - .52, .24)) / np.maximum(peak, 1e-6), out)
    return np.where(out <= .0031308, out * 12.92, 1.055 * np.maximum(out, 1e-9) ** (1 / 2.4) - .055)


def arm(source):
    """The layers for the homepage, and a poster of the moment the light has just passed the top of the arch."""
    (VISUALS / 'arm').mkdir(exist_ok=True)
    data = {}
    for kind, full, lamp_widths, off_widths in (('wide', 2400, (960, 1920), (1200, 2400)), ('tall', 1080, (1080,), (1080,))):
        places = source / f'arm-{kind}.json'  # Without it the lamps are where they were.
        data[kind] = json.loads(places.read_text() if places.exists() else (HERE.parents[1] / 'lib' / 'arm.json').read_text())
        data[kind] = data[kind].get(kind, data[kind])
        off = Image.open(source / f'arm-{kind}-off.png').convert('RGB')
        lamps = [Image.open(source / f'arm-{kind}-lamps{k}.png').convert('RGB') for k in range(4)]
        # No grading here: the shader adds the layers up, and a dark gradient needs the quality.
        save(off, f'arm/{kind}-off', off_widths, 92)
        for k, layer in enumerate(lamps):
            save(layer, f'arm/{kind}-lamps{k}', lamp_widths, 90)
        place, at = np.array([lamp[3] for lamp in data[kind]['lamps']]), .62
        value = np.where(place < at, .12 + .95 * np.exp(-((place - at) / .3) ** 2), .95 * np.exp(-((place - at) / .05) ** 2))
        numbers = [np.asarray(i.resize(off.size, Image.LANCZOS)) / 255 for i in (off, *lamps)]
        poster = lit(numbers[0], numbers[1:], data[kind]['lamps'], value)
        save(Image.fromarray((poster * 255).round().clip(0, 255).astype(np.uint8)), f'arm/{kind}-poster', off_widths, 88)
    rows = ',\n'.join(f'  "{kind}": {{ "shape": {d["shape"]}, "lamps": [\n' + ',\n'.join('    ' + json.dumps(lamp) for lamp in d['lamps']) + '\n  ] }' for kind, d in data.items())
    (HERE.parents[1] / 'lib' / 'arm.json').write_text('{\n' + rows + '\n}\n')


def tunnel(source):
    """The passage behind the pupil. Both ends stay transparent."""
    rows = []
    for kind, sizes in (('wide', (960, 1600)), ('tall', (540, 960))):
        film = json.loads((source / f'{kind}.json').read_text())
        full = Image.open(source / kind / '000.png').width
        film['widths'] = [width for width in sizes if width <= max(full, sizes[0])]
        rows.append(f'  "{kind}": {json.dumps(film)}')
        (VISUALS / 'passage' / kind).mkdir(parents=True, exist_ok=True)
        for k in range(film['count']):
            image = Image.open(source / kind / f'{k:03d}.png').convert('RGBA')
            for width in film['widths']:
                file = VISUALS / 'passage' / kind / f'{width}-{k + 1:02d}.webp'
                image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(file, quality=90, method=6)  # less shows as steps in the soft light
    (HERE.parents[1] / 'lib' / 'tunnel.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n')


if __name__ == '__main__':
    part = sys.argv.pop(1) if sys.argv[1].startswith('--') else ''
    folder, names = Path(sys.argv[1]), sys.argv[2:]
    if part in ('', '--stills'):
        stills(folder, names)
    if part in ('', '--face'):
        opening(folder)
    if part in ('', '--arm'):
        arm(folder)
    if part == '--moves':
        moves(folder, names)
    if part == '--tunnel':
        tunnel(folder)
