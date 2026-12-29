# Hero artwork

Original supplied file: `C:/Users/dries.geuns/Documents/PRIVATE/MAKEITBIG/herosection.png`. It remains unchanged.

Clean derivative: `public/assets/hero-clean.png`. Produced with the built-in imagegen edit tool; optimized derivatives `hero-800.webp`, `hero-1200.webp` and `hero-1672.webp` were resized/encoded with Sharp. No interface text, fabricated statistics or screenshot buttons remain in the visible artwork.

Final edit prompt:

> Edit target: supplied hero screenshot. Create a clean image-only website hero photograph. Remove ALL overlaid website UI: wordmark, nav, top right button, all left side text/headings, button and statistics. Inpaint those regions with the existing empty bright white studio and floor. Preserve exactly the orange industrial robot, cables, white sculpture block, milling texture, floor dust, lighting, soft shadows and composition. Wide 16:9 image, robot and sculpture on right, empty seamless warm-white negative space on left. No typography, no buttons, no interface, no ghost text. Save the cleaned image.

The scene is used as illustrative studio imagery, not evidence of a completed client project or an independently articulated robot animation. Decorative motion is a subtle pan/scale of the whole flattened image.

## Sculptural cursor reveal

User-supplied end frame found at `C:/Users/dries.geuns/.codex/generated_images/01a07bc7-6d2e-7633-b70d-46089b268cf8/endframe.png` (the requested `generated/_images` path was stale). Copied intact to `public/assets/hero-endframe.png`; the served `hero-endframe.webp` is an optimized encoding of that same image. No new artwork was generated. `HeroArtwork` aligns both frames and reveals the final sculpture with a 115px radial gradient that fades to transparency. Desktop pointer movement is 30% stronger than before. Intrinsic-ratio sizing preserves the robot cables and allows 60px of additional frame headroom.

## Studio renders (`public/visuals`, `public/og`)

One idea carries every image: one giant, one colour (`#ff5210`), one small person for scale. Everything is rendered with Blender Cycles by `scripts/visuals/render.py` (technical objects) and `scripts/visuals/giants.py` (sculptures). They illustrate services and are not client work.

| Image | Scene | Used for |
| --- | --- | --- |
| `eyes` | `eyes_white`, `eyes_black`, `eyes_shut` | homepage opening |
| `face/` | `opening`, 32 frames | homepage, face sliding open; last frame is `interactive` |
| `retail` | `elephant` | retail installations |
| `cnc`, `modelling`, `visualisation`, `maquette` | `lion`, `contour`, `square`, `city` | service of the same name |
| `cad`, `reverse`, `prototyping`, `printing` | same name in `render.py` | service of the same name |
| `big` | `sleeper` | creative sector |
| `rotor-wide` | `rotor` | homepage, technical work |

Each service and sector image has three crops: `-card` (640 and 1200 wide, 4:5), `-page` (1200, 1920 and 2880 wide, object on the right, headline on the left) and `-tall` (1080 x 1920, portrait screens). Share images in `public/og` are 1200 x 630.

`moves/<scene>/` holds the part of the picture that moves while scrolling, in three widths. `lib/moves.json` has the render call, the number of frames and the place on each crop. The first frame equals the still, so a scene that gets new light needs new stills and new frames together. Publish them with `python scripts/visuals/publish.py --moves <folder> [scene ...]`.

`scripts/visuals/overnight.py` renders everything again on a computer with a graphics card: films at twice their size, stills in 4K, with far more samples.

`scripts/visuals/publish.py` turns the renders into the web images and moves every strong red to the brand orange, so that all scenes share one colour.

No picture shows a square studio lamp. In the eyes the only light is one round lamp, drawn live by `lib/eye-wall.ts`; the lamps of that render are hidden from reflections. Glossy objects elsewhere are lit by long, thin strips (`strip()` in `giants.py`) that follow their form.

The head (`opening` in `giants.py`) opens the way it would be built: a glass fibre shell with a foam core, birch plywood ribs, a galvanised steel frame and telescopic slides that carry the face on an orange frame.

The eye wall is live. `lib/eye-wall.ts` draws the irises, their colours and the reaction of the pupils in WebGL on top of three renders of the same view: white eyeballs, black eyeballs (which leave only the reflections) and closed lids. The first layer is transparent where the visitor stands, so that no eye is painted over them; `eyes_figure` gives that outline. `lib/eyes.json` holds the position of every eye and is shared by the shader and the Blender scene, so render all three layers again after changing it. The colour of each eye is set in `people` in `lib/eye-wall.ts`; the main eye wears the brand orange. `eyes-1600`, `eyes-2400` and `eyes-tall-1080` are stills of that wall, shown while it loads and to visitors who prefer reduced motion.

Scrolling goes through the main eye and an orange passage to the head of the next scene. `lib/dive.ts` holds the way of the camera. `lib/eye-iris.ts` draws the iris as a relief, without any picture file. The passage is a film with transparent ends, made by `scripts/visuals/tunnel.py` and put in the site by `publish.py --tunnel`, which also writes `lib/tunnel.json`: how many frames there are and where the head stands in each. `lib/tunnel.ts` fits the film to the pupil. The head is `face/*-01.webp`, so its first frame must stay the shut face on the night colour.

Models and light are CC0 from Poly Haven: Marble Bust 01, Lion Head, Horse Statue 01, Concrete Cat Statue and Carved Wooden Elephant, with the HDRIs Studio Small 08 and Dresden Square.

`public/models/head.bin` is the homepage viewer model, packed from Marble Bust 01 by `scripts/visuals/viewer-head.py`.

Gentle Monster stores were studied as a reference for scale and staging. No image, form or name of that brand is used on the site.

The robot artwork above is no longer shown on the site. The files are kept.

## Flags (`public/flags`)

One SVG per country code used in `lib/languages.ts`, for the language menu (`components/language-menu.tsx`). All are 3:2, the shape in which flags hang side by side at international events, so every flag fills the same frame. Bands, crosses and emblems keep their official measurements relative to the height; a flag that is longer or shorter in law (GB, DE, HU, AE, MY, SE, NO, FI, DK, PL, IL) only gains or loses length at the free end or between its parts. Spain is the civil flag, without arms.

Drawn for this site, except three details taken from flag-icons 7.10.0 (https://github.com/lipis/flag-icons, MIT, copyright 2013 Panayiotis Lipiridis): the arms of Portugal, the flower of Hong Kong, and the crescent and star of Malaysia.

The page loads only its own flag. The others load when the menu opens.
