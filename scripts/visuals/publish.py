"""Turns the finished renders into the web images: python publish.py <folder with PNG renders>
Or only a part of them:                        python publish.py --stills|--face|--moves <folder> [names]

Expects one PNG per line of framings.txt, named after its first word. The line `face` stands for 32 frames of the scene `opening`:
op-01.png, op-03.png ... op-63.png.
`--moves` expects the frames of the films in lib/moves.json as <scene>-<kk>.png, kk from 00, in one folder.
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
        image.resize(size, Image.LANCZOS).save(VISUALS / f'{name}-{width}.webp', quality=quality, method=5)


def share(image, name):
    image.resize((1200, 630), Image.LANCZOS).save(PUBLIC / 'og' / f'{name}.jpg', quality=86)


def widths(name, full):
    return (640, 1200) if name.endswith('card') else (1080,) if name.endswith('tall') else (1200, full)


def still(source, name, size):
    """The eye layers stay exactly as rendered: lib/eye-wall.ts puts them on top of each other."""
    image = Image.open(source / f'{name}.png').convert('RGB').resize(size, Image.LANCZOS)
    if name.startswith('eyes'):
        # eyes-white-tall is served as eyes-tall-white-1080
        tall, layer = name.endswith('tall'), name.split('-')[1]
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
        cut = grade(Image.open(source / f'op-{2 * k + 1:02d}.png').convert('RGBA'))
        face = Image.new('RGBA', cut.size, (*NIGHT, 255))
        face.alpha_composite(cut)
        face = face.convert('RGB')
        for width in (640, 1100):
            face.resize((width, width), Image.LANCZOS).save(VISUALS / 'face' / f'{width}-{k + 1:02d}.webp', quality=70, method=6)
    save(on_night(face, (1200, 1500), 1240, (-20, 360)), 'interactive-card', (640, 1200))
    save(on_night(face, (1080, 1920), 990, (45, 840)), 'interactive-tall', (1080,))
    page = on_night(face, (1920, 1080), 1120, (815, -20))
    save(page, 'interactive-page', (1200, 1920))
    share(page.crop((0, 72, 1920, 1080)), 'interactive')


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
            for width in (m['small'][0], m['size'][0]):
                file = folder / f'{width}-{k + 1:02d}.webp'
                image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(file, quality=66, method=6)
                total[width] = total.get(width, 0) + file.stat().st_size
        print(f'{scene}: {k + 1} frames, ' + ', '.join(f'{w} px {t / 1000:.0f} KB' for w, t in total.items()))


def stills(source, wanted):
    for line in (HERE / 'framings.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        name, _, size = line.split()[:3]
        if name != 'face' and (not wanted or name in wanted):
            still(source, name, tuple(map(int, size.split('x'))))


if __name__ == '__main__':
    part = sys.argv.pop(1) if sys.argv[1].startswith('--') else ''
    folder, names = Path(sys.argv[1]), sys.argv[2:]
    if part in ('', '--stills'):
        stills(folder, names)
    if part in ('', '--face'):
        opening(folder)
    if part == '--moves':
        moves(folder, names)
