"""Turns the finished renders into the web images: python publish.py <folder with PNG renders>

Expects one PNG per line of framings.txt, named after its first word. The line `face` stands for 32 frames of the scene `opening`:
op-01.png, op-03.png ... op-63.png.
Writes to public/visuals and public/og. Needs Pillow and numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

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
        for width, quality in ((640, 78), (1100, 80)):
            face.resize((width, width), Image.LANCZOS).save(VISUALS / 'face' / f'{width}-{k + 1:02d}.webp', quality=quality, method=6)
    save(on_night(face, (1200, 1500), 1240, (-20, 360)), 'interactive-card', (640, 1200))
    save(on_night(face, (1080, 1920), 990, (45, 840)), 'interactive-tall', (1080,))
    page = on_night(face, (1920, 1080), 1120, (815, -20))
    save(page, 'interactive-page', (1200, 1920))
    share(page.crop((0, 72, 1920, 1080)), 'interactive')


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for line in (HERE / 'framings.txt').read_text().splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        name, _, size = line.split()[:3]
        if name != 'face':
            still(folder, name, tuple(map(int, size.split('x'))))
    opening(folder)
