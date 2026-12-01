# Desktop FourFiveOne

*A fire along the bottom of the Claude desktop app, after Fahrenheit 451.* A Claude Code mod.

[Français](README.fr.md)

![Four views: the dark midnight thread over the fire; the light vellum thread over a page scorched along its lower edge; the tongues+particles engine; the volume engine](docs/preview.png?v=2026-12-01b)

![The fire in motion](docs/preview-animated.gif?v=2026-12-01b)

## What it does

- **A simulated fire, not a loop.** Every frame the GPU advances a small fluid: velocity, pressure and heat, with buoyancy, curl-noise turbulence and vorticity confinement, sixteen Jacobi iterations of the pressure and a projection that keeps the flow divergence-free. The flame tongues themselves are domain-warped noise rising through that flow: the simulation brings the gusts, the flare-ups and the pointer's wind, the noise the fine licks of flame.
- **Light that reads as fire.** Black-body color in high dynamic range with a filmic tone map: white-hot roots, orange bodies, red tips. Two layers (a slower, softer one behind), a bloom computed from the flames themselves, rising embers drawn as short streaks, smoke carried on the same flow, heat haze above the flames.
- **The app's mode, followed.** Dark mode is a blue-black night. Light mode is a page, its lower edge charred and toasted, the same flames burning along it. No negative: the flame colors stay the same in both modes.
- **Three palettes per mode** for the conversation above the fire, with a glass of adjustable transparency.
- **The context gauge, in degrees Fahrenheit.** 451 °F is the thread's relaunch threshold. A heat halo behind the fire runs from dull red to white heat; a burn front creeps along the bottom edge; a small reading at the bottom right gives the temperature. Past 451 the halo breathes and the whole edge burns.
- **Cold cache.** After an hour without a request (the prompt cache's lifetime) the fire banks down to embers and smoke; the next request rekindles it.
- **The pointer.** Moving it stirs the air and bends the flames; a click drops a page into the fire, which flares up.

## Install

The plugin is named `desktop-fourfiveone`; its marketplace is this repository, `MoebiuS451/claude-desktop-fourfiveone`. Pick the way that matches where you run Claude Code.

### In the Claude desktop app (Code tab)

`/plugin` does not run in the desktop app's prompt box: install through the app's menus.

1. Click **+** next to the prompt box, then **Plugins**.
2. Choose **Add marketplace** and enter `MoebiuS451/claude-desktop-fourfiveone`.
3. Choose **Add plugin**, then **desktop-fourfiveone**, and accept the user scope.
4. Start a new thread: a thread keeps the plugins it started with.

### In Claude Code in a terminal

Either one line, which adds the marketplace and installs the plugin:

```
/plugin install desktop-fourfiveone --marketplace MoebiuS451/claude-desktop-fourfiveone
```

or the same in two steps. **Send them one at a time**: wait for the first to finish (answer `y` to *Add marketplace?*) before sending the second. Pasted together, the second line is not run.

```
/plugin marketplace add MoebiuS451/claude-desktop-fourfiveone
```

```
/plugin install desktop-fourfiveone@desktop-fourfiveone
```

From a shell, outside Claude Code: `claude plugin install desktop-fourfiveone --marketplace MoebiuS451/claude-desktop-fourfiveone`.

Installed at the user scope from a terminal, the mod also loads in the desktop app's threads. Start a new thread afterwards, and use one background mod at a time (turn off any other background theme).

## Try every look now

`/desktop-fourfiveone` lists the settings and their values; `/desktop-fourfiveone engine particles`, `/desktop-fourfiveone night kerosene`, `/desktop-fourfiveone mode light`… change them at once (kept until `/desktop-fourfiveone reset`). `/desktop-fourfiveone cold on` and `/desktop-fourfiveone fill 1.05` preview the cold cache and the gauge past 451 °F for this session. Useful when the mod is loaded for a session only, where the app shows no settings page.

## Settings

| Setting | Values (default in bold) | What it does |
| :-- | :-- | :-- |
| Dark palette | **midnight**, kerosene, salamander | The conversation in dark mode. midnight: cool ivory text, ember-orange accent. kerosene: graphite-blue, brass accent. salamander: navy-black, vermilion accent. |
| Light palette | **vellum**, newsprint, foolscap | The conversation in light mode. vellum: cream and sepia, burnt-sienna accent. newsprint: grey paper, oxblood accent. foolscap: pale yellow paper, navy ink, fountain-pen blue accent. |
| Light or dark | **auto**, dark, light | auto follows the app. dark or light forces one and tints the glass to the palette. |
| Flame colors | **pyre**, salamander, phoenix, gas, chemical | pyre: black-body orange and yellow. salamander: deeper red-orange. phoenix: gold to white. gas: a blue gas flame. chemical: copper green, potassium violet, strontium crimson. |
| Flame engine | **tongues+particles**, tongues, particles, volume | tongues: sharp rising tongues shaped by noise, bent by the simulated air. particles: thousands of soft wisps carried by the air, a denser wall of fire. volume: a slab of fire traced in depth, softer. tongues+particles: the sharp tongues over a softer body of wisps. |
| Intensity | **normal**, muted | muted: softer, dimmer, slower flames. |
| Flame height | low, **medium**, high, towering | How high the flames reach; towering is half the window. |
| Pace | slow, **normal**, fast | How fast the fire moves. |
| Glow | soft, **normal**, strong | The bloom round the flames. |
| Brightness | dim, **normal**, bright | Overall brightness of the fire. |
| Glass | transparent, **clear**, normal, frosted | How much the glass dims the scene behind the conversation. |
| Context gauge | **on** | Halo, burn front and °F reading (Opus ~250K, Sonnet ~200K, Haiku 70% of the window = 451 °F). |
| Embers | **on** | Rising sparks. |
| Heat haze | **on** | The air above the flames trembles. |
| Pointer effects | **on** | Wind from the pointer, a page dropped in on click. |

## How it works

`hooks/fire-shader.ts` is written in the app's shader language and checked by `claude plugin validate`: a float texture of 224 × 112 cells runs 18 times a frame (advection and forces, 16 pressure iterations, projection), a second one carries the smoke, a quarter-resolution mipmapped buffer gives the bloom, and the picture composes it all. Weak GPUs show a still vector picture instead (`hooks/scene.ts`), as does Reduce Motion. The shader learns the app's light or dark mode by reading a corner of that picture, whose ground follows the mode.

`hooks/register.tsx` builds the theme with `makeColors`, measures the context against the relaunch threshold, and keeps the time of the last request per session in the mod's store to show the cold cache. It reads the modification time of the session transcript (never its content), and makes no network call, runs no process, writes no file.

`tools/fire-preview.html` is a WebGL2 copy of the shader (`tech=0` tongues, `1` particles, `2` combustion study, `3` volume, `4` tongues + particles; `compare.ps1` renders them side by side) for renders outside the app (`fire-shoot.ps1`, `compose.py`, `gif-frames.ps1`).

## The four flame engines

![The four flame engines at the same moment: tongues, particles, tongues+particles, volume](docs/engines.png?v=2026-12-01b)

## Credits and licence

MIT, see [LICENSE](LICENSE). No image, text or font from the novel or its adaptations is used; the title is a number.
