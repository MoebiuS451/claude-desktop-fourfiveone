# Desktop FourFiveOne

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-fourfiveone)
[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.12-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#install)
[![Light + dark](https://img.shields.io/badge/theme-light%20%2B%20dark-8a6d3b.svg)](#light-and-dark)

*A fire along the bottom of the Claude desktop app, after Fahrenheit 451.* A Claude Code mod.

English | [Français](README.fr.md)

![Four views: the dark midnight thread over the fire; the light vellum thread over a page scorched along its lower edge; the tongues+particles engine; the volume engine](docs/preview.png?v=2026-12-01b)

![The fire in motion: pages rise on the hot air while Claude works, then fall back and burn](docs/preview-animated.gif?v=2026-12-02)

**Try it in a browser**: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-fourfiveone/main/web-version/index.html) runs the same shader live in a page, with the pointer, dark by default (`?mode=light` for the light mode, `?mode=auto` to follow the system); a scripted turn every 50 s shows Claude at work (`?think=0` stops it).

## What it does

- **A simulated fire, not a loop.** Every frame the GPU advances a small fluid: velocity, pressure and heat, with buoyancy, curl-noise turbulence and vorticity confinement, sixteen Jacobi iterations of the pressure and a projection that keeps the flow divergence-free. Sharp tongues of flame rise through that flow over a softer body of thousands of wisps it carries.
- **Light that reads as fire.** Black-body color in high dynamic range with a filmic tone map: white-hot roots, orange bodies, red tips. A bloom computed from the flames themselves, rising embers, smoke carried on the same flow, heat haze above the flames.
- **The app's light or dark mode, followed** (see [Light and dark](#light-and-dark)).
- **Three palettes per mode** for the conversation above the fire, with a glass of adjustable transparency.
- **The context gauge, in degrees Fahrenheit.** The reading at the bottom right is the thread's context in thousands of tokens: 231K of context reads **231 °F**. A heat halo behind the fire runs from dull red to white heat and a burn front creeps along the bottom edge as the context nears the thread's relaunch threshold (Opus ~250K, Sonnet ~200K, Haiku 70% of the window); past it the halo breathes and the whole edge burns.
- **Cold cache.** After an hour without a request (the prompt cache's lifetime) the fire banks down to embers and smoke; the next request rekindles it.
- **Claude at work.** While Claude thinks or calls tools, printed book pages rise from the fire on the hot air, one every five seconds up to four, their lines catching light one by one from the top as if read; each tool call lifts them. When Claude starts writing or the turn ends, they fall back into the fire and burn. No spinner: the scene itself changes.
- **The pointer.** Moving the pointer over the lower part of the window blows on the fire: the flames bend and flare along the stroke. A click drops a printed book page from where you clicked: it falls into the fire, burns from its lower edge up, and the fire flares where it lands. The pages are set like a book (justified lines, words and letters) and, in light mode, cast a soft shadow on the paper. The page and the gust also play in the [web version](https://raw.githack.com/MoebiuS451/claude-desktop-fourfiveone/main/web-version/index.html).

## The conversation over the fire

Mockups of the thread in each palette, over a real render of the fire (the app's own layout differs in detail):

![The three dark palettes (midnight, kerosene, salamander) and the three light ones (vellum, newsprint, foolscap)](docs/mockup-palettes.png?v=2026-12-01c)

The four glass settings, from `transparent` to `frosted`, in dark (midnight) and light (vellum):

![The glass behind the conversation: transparent, clear, normal, frosted, in dark and light](docs/mockup-glass.png?v=2026-12-01c)

## Install

Requirements: Claude Code, through the Claude desktop app or the CLI. The repository is public: no GitHub account is needed. The plugin is named `desktop-fourfiveone`; it is listed, with the other Desktop themes, in the `moebius451` marketplace, `MoebiuS451/claude-plugins`.

Already installed from this repository's own marketplace (`desktop-fourfiveone@desktop-fourfiveone`)? It keeps working and updating; to move to `moebius451`, uninstall it, then install as below (your settings are kept by the plugin's name).

### In the Claude desktop app (Code tab)

`/plugin` does not run in the desktop app's prompt box: install through the app's menus.

1. Click **+** next to the prompt box, then **Plugins**.
2. Choose **Add marketplace** and enter `MoebiuS451/claude-plugins`.
3. Choose **Add plugin**, then **desktop-fourfiveone**, and accept the user scope.
4. Quit the app completely (including its notification-area icon) and reopen it: each thread keeps the plugin version it started with.

### In a terminal (PowerShell, or a shell on macOS or Linux)

1. Add the marketplace:

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Install the plugin (user scope):

```
claude plugin install desktop-fourfiveone@moebius451
```

3. Check:

```
claude plugin list
```

Expected: `desktop-fourfiveone@moebius451`, `Scope: user`, `Status: enabled`.

4. Quit the Claude app completely and reopen it, or start a new terminal session.

Installed at the user scope from a terminal, the mod also loads in the desktop app's threads.

**Inside a Claude Code terminal session**, the same in one line: `/plugin install desktop-fourfiveone --marketplace MoebiuS451/claude-plugins`. If you use the two `/plugin` commands instead (`/plugin marketplace add …`, then `/plugin install …`), send them **one at a time**: wait for the first to finish (answer `y` to *Add marketplace?*); pasted together, the second line is not run.

Use one background mod at a time: turn off any other background theme (such as matrix-rain).

### Update

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-fourfiveone@moebius451
```

Then restart the app. The **Update** button on the plugin's page in the desktop app compares with the local copy of the marketplace, not with GitHub: it stays greyed out until the first command above has run.

### Automatic updates

For a third-party marketplace, automatic updates are off by default. To turn them on, merge into `~/.claude/settings.json` (`%USERPROFILE%\.claude\settings.json` on Windows):

```json
{
  "env": { "FORCE_AUTOUPDATE_PLUGINS": "1" },
  "extraKnownMarketplaces": {
    "moebius451": {
      "source": { "source": "github", "repo": "MoebiuS451/claude-plugins" },
      "autoUpdate": true
    }
  }
}
```

`FORCE_AUTOUPDATE_PLUGINS` is needed with the desktop app, which starts Claude Code with auto-updates off.

### Uninstall

```
claude plugin uninstall desktop-fourfiveone@moebius451
```

## Settings

Two ways to change them:

1. **The settings dialog.** Desktop app: click **+** next to the prompt box, **Plugins**, then **desktop-fourfiveone** and its settings; save, then start a new thread. Terminal session: `/plugin`, **Installed**, **desktop-fourfiveone**, **Configure**. From a shell: `claude plugin configure desktop-fourfiveone@desktop-fourfiveone`. These are kept by Claude Code and apply to every new thread.
2. **The command, live.** In any thread, `/desktop-fourfiveone` lists the settings and their current values; `/desktop-fourfiveone <setting> <value>` changes one at once, for example `/desktop-fourfiveone engine volume`, `/desktop-fourfiveone night kerosene`, `/desktop-fourfiveone veil frosted`. The change is kept by the mod across threads and overrides the dialog until `/desktop-fourfiveone reset`. Previews last for the thread only: `/desktop-fourfiveone cold on` (the cold cache), `/desktop-fourfiveone fill 1.05` (the gauge past the threshold), `/desktop-fourfiveone think demo` (a whole turn in 36 s: thinking, three tool calls, the answer; also `think on`, `tool`, `answer`, `off`, `auto`) and `/desktop-fourfiveone drop` (a page dropped from the middle of the window, without the pointer). The command also works where the app shows no settings page, such as a mod loaded for one session.

| Setting (command name) | Values (default in bold) | What it does |
| :-- | :-- | :-- |
| Light or dark (`mode`) | **auto**, dark, light | auto follows the app. dark or light forces one and tints the glass to the palette. |
| Dark palette (`night`) | **midnight**, kerosene, salamander | The conversation in dark mode. midnight: cool ivory text, ember-orange accent. kerosene: graphite-blue, brass accent. salamander: navy-black, vermilion accent. |
| Light palette (`paper`) | **vellum**, newsprint, foolscap | The conversation in light mode. vellum: cream and sepia, burnt-sienna accent. newsprint: grey paper, oxblood accent. foolscap: pale yellow paper, navy ink, fountain-pen blue accent. |
| Flame colors (`flames`) | **pyre**, salamander, phoenix, gas, chemical | pyre: black-body orange and yellow. salamander: deeper red-orange. phoenix: gold to white. gas: a blue gas flame. chemical: copper green, potassium violet, strontium crimson. |
| Flame engine (`engine`) | **tongues+particles**, tongues, particles, volume | tongues+particles: sharp tongues over a softer body of wisps. tongues: sharp rising tongues shaped by noise, bent by the simulated air. particles: thousands of soft wisps, a denser wall of fire. volume: a slab of fire traced in depth, softer. |
| Intensity (`intensity`) | **normal**, muted | muted: softer, dimmer, slower flames. |
| Flame height (`height`) | low, **medium**, high, towering | How high the flames reach; towering is half the window. |
| Pace (`pace`) | slow, **normal**, fast | How fast the fire moves. |
| Glow (`glow`) | soft, **normal**, strong | The bloom round the flames. |
| Brightness (`brightness`) | dim, **normal**, bright | Overall brightness of the fire. |
| Glass (`veil`) | transparent, **clear**, normal, frosted | How much the glass dims the scene behind the conversation (see the mockups above). |
| Context gauge (`gauge`) | **on**, off | Halo, burn front and the reading in °F (thousands of tokens). |
| Embers (`embers`) | **on**, off | Rising sparks. |
| Heat haze (`haze`) | **on**, off | The air above the flames trembles. |
| Pointer effects (`pointer`) | **on**, off | The pointer blows on the fire; a click drops a page that burns. |
| Claude at work (`thinking`) | **on**, off | Pages rise while Claude thinks or calls tools, and fall back to burn when it writes. |

### Light and dark

With `mode` at **auto** (the default) the mod follows the light or dark mode chosen in the app and never imposes one: dark mode is a blue-black night, light mode a page whose lower edge is charred and toasted, the same flames burning along it. Each mode has its own three palettes, chosen separately (`night`, `paper`). `dark` or `light` forces one mode whatever the app shows.

## How it works

`hooks/fire-shader.ts` is written in the app's shader language and checked by `claude plugin validate`: a float texture of 224 × 112 cells runs 18 times a frame (advection and forces, 16 pressure iterations, projection), a second one carries the smoke, a particle buffer feeds the wisps, a quarter-resolution mipmapped buffer gives the bloom, and the picture composes it all. Weak GPUs show a still vector picture instead (`hooks/scene.ts`), as does Reduce Motion. The shader learns the app's light or dark mode by reading a corner of that picture, whose ground follows the mode.

`hooks/register.tsx` builds the theme with `makeColors`, measures the context against the relaunch threshold, keeps the time of the last request per session in the mod's store to show the cold cache, and follows the main turn (thinking, tool calls, text) to send the shader one eased value; a small buffer times the pages' rise and fall. It reads the modification time of the session transcript (never its content), and makes no network call, runs no process, writes no file.

`tools/fire-preview.html` is a WebGL2 copy of the shader (`tech=0` tongues, `1` particles, `2` combustion study, `3` volume, `4` tongues + particles, `k=` the °F reading) for renders outside the app: `fire-shoot.ps1`, `compare.ps1`, `gif-frames.ps1`, `compose.py`; `mockups.ps1` renders the mockups above; `make-web.ps1` builds `web-version/index.html` from it.

## The four flame engines

![The four flame engines at the same moment: tongues, particles, tongues+particles, volume](docs/engines.png?v=2026-12-01b)

## Credits and licence

- Author: **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code: MIT, © Olivier BERTHIER Msc 2026. See [LICENSE](LICENSE).
- No image, text or font from the novel or its adaptations is used; the title is a number.

## Links

- Repository: [MoebiuS451/claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone)
- Live web version: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-fourfiveone/main/web-version/index.html)
- Other Claude desktop themes by the same author: [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code: [plugins](https://code.claude.com/docs/en/plugins), [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), [discover plugins](https://code.claude.com/docs/en/discover-plugins)
