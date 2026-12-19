# Planet in progress: dots

![Planet in progress, dark](logo-dark.png)

<img src="zoom-dark.png" width="240" alt="zoom, dark"> <img src="zoom-light.png" width="240" alt="zoom, light">

A planet that's still being built, for a company that's still growing, made of dots instead of tiles. The side facing the build direction is already printed as a halftone, the rest is bare pinholes, and a dotted outline marks the full sphere. Three gray dots are flying in toward their dotted sockets along the build edge. The wordmark underneath is set in Google Sans Flex Bold. Same build as [gray](../gray), with each tile swapped for a dot and the wireframe for pinholes.

The script lays rings of latitude on a sphere, fits as many dots into each ring as its size allows and shifts every other ring by half a step, so the dots pack evenly from the equator up to the poles. Each dot is then marked as laid or pinhole by how far it faces the build direction, plus some random jitter so the edge comes out ragged. Laid dots grow and lighten the more they face the light, and every dot is squashed toward the rim as if it lay flat on the surface. Laid dots on the far side are drawn darker and only where no front dot covers them, so they show through the bare part as the shell's inside. [opentype.js](https://github.com/opentypejs/opentype.js) turns the wordmark into outlines, and [resvg](https://github.com/thx/resvg-js) renders the PNGs.

```sh
bun install
bun run build
```

| file | what |
| --- | --- |
| `logo-dark.svg` / `logo-dark.png` | sphere + wordmark on black |
| `logo-light.svg` / `logo-light.png` | sphere + wordmark on off-white |
| `mark.svg` / `mark.png` | sphere only, transparent, works on light and dark |
| `zoom-dark.svg` / `zoom-dark.png` | no text, planet fills a square, on black |
| `zoom-light.svg` / `zoom-light.png` | no text, planet fills a square, on off-white |
| `zoom-transparent.svg` / `zoom-transparent.png` | no text, planet fills a square, transparent |

The settings at the top of `index.js` control the camera tilt (`T`), spin (`YAW`), dot spacing (`STEP`), build direction (`B`), light (`L`), dot size (`SIZE`), how ragged the build edge is (`JITTER`) and how far each incoming dot still has to travel (`FLIGHTS`). The random seed is fixed, so every build comes out the same.
