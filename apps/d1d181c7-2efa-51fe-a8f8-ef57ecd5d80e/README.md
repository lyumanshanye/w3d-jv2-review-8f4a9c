# Normal Map Lab

A no-build Three.js page for exploring a procedural normal map and the Surface-module settings.

## Run

```sh
npm install
npm start
```

Open <http://127.0.0.1:4173/>.

## Pipeline

The fixture is generated in memory at 64 × 64 texels using
`R = 0.5 + 0.4*sin(6*pi*u)`, `G = 0.5 + 0.4*sin(6*pi*v)`, `B = 1`.
The sampled vector then passes through:

1. Optional Scale & Bias (`2*s - 1` per channel)
2. Optional Flip X, Flip Y, and Flip Z
3. Optional Generate Z (normalize xy, then `z = sqrt(max(0, 1 - x² - y²))`)
4. Normalize
5. Tangent-space to world-space with `T=+X`, `B=+Y`, `N=+Z`, unless Object Space is enabled

The plane is in the XY plane and is not rotated, so tangent and object vectors have the same
world components. The shader and probe both apply the documented pipeline. The shader maps the
result into view space before lighting.

`window.getSettings()` returns the six current booleans, and
`window.probeNormal(u, v)` returns the final world normal components rounded to four decimals.

Use **Reset settings** (or `R`) to restore the defaults (`Scale & Bias` only).

## Test

```sh
npm test
```
