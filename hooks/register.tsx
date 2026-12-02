import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { FIRE_STILL } from './scene'

// The fire owns the color, at the bottom of the window. The conversation stays
// quiet above it: night palettes over a blue-black ground, paper palettes over a
// page, each spending its hue on actions only. Headings are set in serif: books.
type Hex = `#${string}`

type Half = {
  label: string
  accent: Hex
  danger: Hex
  success: Hex
  warning: Hex
  pro: Hex
  surfaces: [Hex, Hex, Hex, Hex]
  text: [Hex, Hex, Hex]
  glass: Hex
  user: { bg: Hex; border: Hex }
  assistant: Hex
  tool: Hex
}

// Night: blue-black grounds, warm accents taken from the fire.
const NIGHT: Record<string, Half> = {
  // Midnight: cool ivory text, an ember-orange accent
  midnight: {
    label: 'Midnight',
    accent: '#f0874a',
    danger: '#ff6b6b',
    success: '#7fd49a',
    warning: '#ffc969',
    pro: '#b9a2ff',
    surfaces: ['#05070c', '#0a0e16', '#10151f', '#161c28'],
    text: ['#ece7df', '#b3b0aa', '#8c8b8d'],
    glass: '#05070c',
    user: { bg: '#18120f', border: '#7a3e1c' },
    assistant: '#070a11',
    tool: '#0c111a',
  },
  // Kerosene: graphite-blue, white text, a brass accent
  kerosene: {
    label: 'Kerosene',
    accent: '#e3b25c',
    danger: '#ff6363',
    success: '#78d29b',
    warning: '#ffd27a',
    pro: '#ad9cff',
    surfaces: ['#06080b', '#0c1015', '#12171e', '#191f27'],
    text: ['#eef0f2', '#a9afb8', '#868d97'],
    glass: '#06080b',
    user: { bg: '#16140f', border: '#5f4b22' },
    assistant: '#080a0e',
    tool: '#0e1217',
  },
  // Salamander: deep navy-black, a vermilion accent
  salamander: {
    label: 'Salamander',
    accent: '#ff6a4a',
    danger: '#ff5c7a',
    success: '#6fd6a8',
    warning: '#ffbe5c',
    pro: '#b19bff',
    surfaces: ['#04060d', '#090d19', '#0f1424', '#161c30'],
    text: ['#ebe8f0', '#aeb0c2', '#8a8da3'],
    glass: '#04060d',
    user: { bg: '#1c0f10', border: '#83301f' },
    assistant: '#060914',
    tool: '#0b1020',
  },
}

// Paper: pages before the fire. In light mode surface-2 and surface-3 must match.
const PAPER: Record<string, Half> = {
  // Vellum: warm cream, sepia ink, a burnt-sienna accent
  vellum: {
    label: 'Vellum',
    accent: '#a8461b',
    danger: '#b3261e',
    success: '#2f7a46',
    warning: '#8f5c00',
    pro: '#6b4bc4',
    surfaces: ['#ede4d3', '#f5eee2', '#fbf7ef', '#fbf7ef'],
    text: ['#2b2016', '#5a4a3b', '#6f6052'],
    glass: '#f8f2e8',
    user: { bg: '#f1e2cc', border: '#c98d5d' },
    assistant: '#fcf9f3',
    tool: '#f3eadc',
  },
  // Newsprint: grey paper, black ink, an oxblood accent
  newsprint: {
    label: 'Newsprint',
    accent: '#962a24',
    danger: '#cc2f28',
    success: '#2e7343',
    warning: '#8a5a00',
    pro: '#5d47b8',
    surfaces: ['#e8e7e2', '#f1f0ec', '#f9f8f5', '#f9f8f5'],
    text: ['#1b1b1d', '#4a4a4f', '#636369'],
    glass: '#f4f3ef',
    user: { bg: '#e9e5dc', border: '#a99f8c' },
    assistant: '#fbfaf7',
    tool: '#efeee9',
  },
  // Foolscap: pale yellow paper, navy ink, a fountain-pen blue accent
  foolscap: {
    label: 'Foolscap',
    accent: '#2a56a6',
    danger: '#b3261e',
    success: '#2d7a48',
    warning: '#8a5a00',
    pro: '#7048c0',
    surfaces: ['#efe8cf', '#f6f0dc', '#fcf8ea', '#fcf8ea'],
    text: ['#1c2232', '#48506a', '#606780'],
    glass: '#faf5e4',
    user: { bg: '#e9e8db', border: '#8fa0c8' },
    assistant: '#fdfaef',
    tool: '#f2ecd6',
  },
}

type Mode = 'auto' | 'dark' | 'light'

const HEADING = { fontFamily: ['serif'], fontWeight: 'semibold' } as const

function roles(h: Half) {
  return { accent: h.accent, danger: h.danger, success: h.success, warning: h.warning, pro: h.pro }
}

function themeOf(n: Half, l: Half, veil: number, mode: Mode): { base: ThemeSetArgs; look: ThemeSetArgs; problems: string[] } {
  const { theme, problems } = makeColors({
    label: `Desktop FourFiveOne · ${n.label} / ${l.label}`,
    ...(mode === 'auto' ? {} : { only: mode }),
    dark: {
      roles: roles(n),
      gray: {
        anchors: {
          'surface-0': n.surfaces[0],
          'surface-1': n.surfaces[1],
          'surface-2': n.surfaces[2],
          'surface-3': n.surfaces[3],
          'text-primary': n.text[0],
          'text-secondary': n.text[1],
          'text-muted': n.text[2],
        },
      },
    },
    light: {
      roles: roles(l),
      gray: {
        anchors: {
          'surface-0': l.surfaces[0],
          'surface-1': l.surfaces[1],
          'surface-2': l.surfaces[2],
          'surface-3': l.surfaces[2],
          'text-primary': l.text[0],
          'text-secondary': l.text[1],
          'text-muted': l.text[2],
        },
      },
    },
  })
  if (mode === 'auto') {
    // Message colors that differ by mode, added after makeColors (it does not take them)
    const t = theme as unknown as { inputs: { light?: Record<string, string>; dark?: Record<string, string> } }
    const colors = {
      ...theme,
      inputs: {
        ...t.inputs,
        light: { ...t.inputs.light, 'bg-user-message': l.user.bg, 'bg-assistant-message': l.assistant },
        dark: { ...t.inputs.dark, 'bg-user-message': n.user.bg, 'bg-assistant-message': n.assistant },
      },
    } as unknown as ThemeSetArgs['colors']
    // The glass follows the app's mode untinted (a tint is one raw color)
    const base: ThemeSetArgs = { colors, backdrop: { scene: 'desktop-fourfiveone', glass: { blur: 8, opacity: veil } } }
    const look: ThemeSetArgs = {
      ...base,
      style: {
        Heading: HEADING,
        UserMessage: { backgroundColor: 'bg-user-message', radius: 8, padding: 12 },
        AssistantMessage: { backgroundColor: 'bg-assistant-message', radius: 8, padding: 12 },
        ToolUse: { backgroundColor: 'surface-1', radius: 6, paddingX: 8 },
      },
    }
    return { base, look, problems }
  }
  const h = mode === 'dark' ? n : l
  const base: ThemeSetArgs = {
    colors: theme,
    overrideColorScheme: mode,
    backdrop: { scene: 'desktop-fourfiveone', glass: { blur: 8, tint: h.glass, opacity: veil } },
  }
  const look: ThemeSetArgs = {
    ...base,
    style: {
      Heading: { ...HEADING, color: h.text[0] },
      UserMessage: { backgroundColor: h.user.bg, borderColor: h.user.border, borderWidth: 1, radius: 8, padding: 12 },
      AssistantMessage: { backgroundColor: h.assistant, radius: 8, padding: 12 },
      ToolUse: { color: h.text[1], backgroundColor: h.tool, radius: 6, paddingX: 8 },
    },
  }
  return { base, look, problems }
}

const FLAMES: Record<string, number> = { pyre: 0, salamander: 1, phoenix: 2, gas: 3, chemical: 4 }
const INTENSITY: Record<string, number> = { normal: 0, muted: 1 }
const ENGINE: Record<string, number> = { tongues: 0, particles: 1, volume: 2, 'tongues+particles': 3 }
const HEIGHT: Record<string, number> = { low: 0.55, medium: 0.85, high: 1.15, towering: 1.5 }
const PACE: Record<string, number> = { slow: 0.7, normal: 1, fast: 1.3 }
const GLOW: Record<string, number> = { soft: 0.6, normal: 1, strong: 1.4 }
const BRIGHTNESS: Record<string, number> = { dim: 0.65, normal: 0.9, bright: 1.2 }
const VEIL: Record<string, number> = { transparent: 0.3, clear: 0.45, normal: 0.62, frosted: 0.78 }

// The thread's relaunch threshold (roll-thread doctrine), not the whole window:
// Opus ~250K, Sonnet ~200K, Haiku 70%; any other model 75% of the window.
function relaunchAt(model: string, window: number): number {
  const m = model.toLowerCase()
  const at = m.includes('opus') ? 250_000 : m.includes('sonnet') ? 200_000 : m.includes('haiku') ? window * 0.7 : window * 0.75
  return Math.max(Math.min(at, window), 1)
}

export const register: Register = (on, options) => {
  const pick = (table: Record<string, number>, key: unknown, fallback: number) =>
    typeof key === 'string' ? (table[key] ?? fallback) : fallback

  // Context against the relaunch threshold: 0 to 1 (451 °F), then up to 1.2 past
  // it. No figure before the first reply or right after a compaction: 0.
  let fill = 0
  // The reading shows the context itself, in thousands of tokens (231K reads 231 °F);
  // `at` is the last threshold, to turn a previewed fill into tokens
  let kilo = 0
  let at = 250_000
  const measure = async (model: () => Promise<string>, ctx: { tokens?: number; window: number }): Promise<boolean> => {
    at = relaunchAt(await model(), ctx.window)
    const next = ctx.tokens === undefined ? 0 : Math.min(ctx.tokens / at, 1.2)
    const k = ctx.tokens === undefined ? 0 : Math.min(Math.round(ctx.tokens / 1000), 999)
    const moved = Math.abs(next - fill) > 0.002 || k !== kilo
    fill = next
    kilo = k
    return moved
  }
  {
    on('session.measure', async ($, e, next) => {
      if (gaugeOn && e.changed.includes('context') && (await measure(() => $.session.model(), e.context))) {
        $.ui.invalidate('ui.render')
      }
      return next(e)
    })
  }

  // The settings, overridden by /desktop-fourfiveone (kept in the store across sessions):
  // a mod loaded for a session has no settings page, and the command lets anyone
  // try every look without reinstalling.
  const CHOICES: Record<string, readonly string[]> = {
    mode: ['auto', 'dark', 'light'],
    night: Object.keys(NIGHT),
    paper: Object.keys(PAPER),
    engine: Object.keys(ENGINE),
    flames: Object.keys(FLAMES),
    intensity: Object.keys(INTENSITY),
    height: Object.keys(HEIGHT),
    pace: Object.keys(PACE),
    glow: Object.keys(GLOW),
    brightness: Object.keys(BRIGHTNESS),
    veil: Object.keys(VEIL),
    gauge: ['on', 'off'],
    embers: ['on', 'off'],
    haze: ['on', 'off'],
    pointer: ['on', 'off'],
    thinking: ['on', 'off'],
  }
  let tune: Record<string, string> = {}
  // Preview only, never stored: force the cold cache, or a context fill (0 to 1.2)
  let coldForce: number | undefined
  let fillForce: number | undefined
  const opt = (k: string): unknown => tune[k] ?? options[k]
  const on_ = (k: string) => opt(k) !== false && opt(k) !== 'off'

  let gaugeOn = on_('gauge')
  let problems: string[] = []
  let base: ThemeSetArgs = {}
  let look: ThemeSetArgs = {}
  let tuning = { flame: 30, scale: 5, shine: 4, flags: 0 }
  // The position of a choice in its table (the shader decodes positions)
  const slot = (table: Record<string, number>, k: unknown, fallback: number): number => {
    const i = typeof k === 'string' ? Object.keys(table).indexOf(k) : -1
    return i < 0 ? fallback : i
  }
  const rebuild = () => {
    const nk = opt('night')
    const pk = opt('paper')
    const night = (typeof nk === 'string' && NIGHT[nk]) || NIGHT.midnight
    const paper = (typeof pk === 'string' && PAPER[pk]) || PAPER.vellum
    const mode: Mode = opt('mode') === 'dark' || opt('mode') === 'light' ? (opt('mode') as Mode) : 'auto'
    const t = themeOf(night as Half, paper as Half, pick(VEIL, opt('veil'), 0.45), mode)
    base = t.base
    look = t.look
    problems = t.problems
    gaugeOn = on_('gauge')
    tuning = {
      // Flame palette, intensity and engine share one value: palette + 5 x muted +
      // 10 x engine (the app keeps 10 bits of each value's range)
      flame: pick(FLAMES, opt('flames'), 0) + 5 * pick(INTENSITY, opt('intensity'), 0) + 10 * pick(ENGINE, opt('engine'), 3),
      // height and pace share one value: height + 4 x pace, by position
      scale: slot(HEIGHT, opt('height'), 1) + 4 * slot(PACE, opt('pace'), 1),
      // glow and brightness share one value: glow + 3 x brightness, by position
      shine: slot(GLOW, opt('glow'), 1) + 3 * slot(BRIGHTNESS, opt('brightness'), 1),
      // Switches in one value: +1 embers, +2 pointer, +4 context gauge, +32 heat
      // haze; +16 light and +64 dark when the mode is forced; +8 cold cache is
      // added when drawing.
      flags:
        (on_('embers') ? 1 : 0) +
        (on_('pointer') ? 2 : 0) +
        (gaugeOn ? 4 : 0) +
        (on_('haze') ? 32 : 0) +
        (mode === 'light' ? 16 : 0) +
        (mode === 'dark' ? 64 : 0),
    }
  }
  rebuild()
  // Cold cache: no main-thread request for the cache's lifetime (1 h). The fire
  // then banks down to embers and smoke. The last request's time is kept per
  // session in $.store, so a thread reopened after a long pause shows cold at once.
  const CACHE_TTL = 3_600_000
  const KEEP = 3 * 86_400_000
  let lastAt: number | undefined
  let cold = 0
  const flip = (next: number): boolean => {
    const moved = next !== cold
    cold = next
    return moved
  }

  // Claude at work: the phase of the main loop's turn (0 idle, 1 thinking or
  // calling tools, 2 writing text) and a bit flipped at each tool call, at most
  // one knock every 350 ms (no flashing). Only a state is sent; the shader times
  // the rise and the fall.
  let phase = 0
  let knocking = false
  let toolAt = 0
  let phaseForce: number | undefined
  let demo = 0
  // 1 while /desktop-fourfiveone drop shows its test page
  let dropOn = 0
  // Each returns whether the backdrop must be redrawn
  const toPhase = (p: number): boolean => {
    const moved = p !== phase
    phase = p
    return moved
  }
  const knockAt = (now: number): boolean => {
    if (now - toolAt < 350) {
      return false
    }
    toolAt = now
    knocking = true
    return true
  }

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && on_('thinking')) {
      if (toPhase(1)) {
        $.ui.invalidate('ui.render')
      }
    }
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (toPhase(0)) {
        $.ui.invalidate('ui.render')
      }
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const main = e.agentId === undefined
    if (main) {
      lastAt = await $.clock.now()
      if (flip(0)) {
        $.ui.invalidate('ui.render')
      }
      try {
        await $.store.set(`last:${await $.session.id()}`, lastAt)
      } catch (error) {
        $.ui.log(String(error), { to: 'debug' })
      }
    }
    const stream = next(e)
    for (;;) {
      const s = await stream.next()
      if (s.done) {
        return s.value
      }
      if (main && on_('thinking')) {
        const kind = s.value.kind
        if (kind === 'thinking') {
          if (toPhase(1)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'text') {
          if (toPhase(2)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'tool') {
          const knocked = knockAt(await $.clock.now())
          if (toPhase(1) || knocked) {
            $.ui.invalidate('ui.render')
          }
          if (knocked) {
            $.clock.after(300, () => {
              knocking = false
              $.ui.invalidate('ui.render')
            })
          }
        }
      }
      yield s.value
    }
  })

  // A resumed or forked thread: the app says how long since its last reply.
  on('classic.SessionStart', async ($, e, next) => {
    const r = await next(e)
    try {
      if ((e.source === 'resume' || e.source === 'fork') && typeof e.seconds_since_last_response === 'number') {
        const now = await $.clock.now()
        lastAt = now - e.seconds_since_last_response * 1000
        if (flip(now - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
    } catch (error) {
      $.ui.log(String(error), { to: 'debug' })
    }
    return r
  }).catch(($, e, next) => next(e))

  on('session.start', async ($, e, next) => {
    try {
      const saved = await $.store.get('tune')
      if (saved && typeof saved === 'object') {
        tune = saved as Record<string, string>
        rebuild()
      }
      await $.command.register({ name: 'desktop-fourfiveone', description: 'Change the fire and palettes now: /desktop-fourfiveone <setting> <value>, /desktop-fourfiveone reset, /desktop-fourfiveone with nothing lists them.' })
    } catch (error) {
      $.ui.log(String(error))
    }
    if (gaugeOn) {
      try {
        await measure(() => $.session.model(), (await $.session.usage()).context)
      } catch (error) {
        $.ui.log(String(error))
      }
    }
    try {
      const now = await $.clock.now()
      const stored = await $.store.get(`last:${await $.session.id()}`)
      if (lastAt === undefined && typeof stored === 'number') {
        lastAt = stored
      }
      // A thread the mod never saw a request in and that the app did not announce
      // as resumed: its transcript's last write is its last activity. Only the
      // file's time is read, never its content.
      if (lastAt === undefined) {
        try {
          const { transcriptPath } = await $.session.info()
          if (typeof transcriptPath === 'string' && transcriptPath !== '') {
            lastAt = (await $.fs.stat(transcriptPath)).mtimeMs
          }
        } catch (error) {
          $.ui.log(String(error), { to: 'debug' })
        }
      }
      // Housekeeping: forget sessions with no request for three days.
      for (const key of await $.store.keys()) {
        const at = key.startsWith('last:') ? await $.store.get(key) : undefined
        if (typeof at === 'number' && now - at > KEEP) {
          await $.store.delete(key)
        }
      }
      const check = async () => {
        if (lastAt !== undefined && flip((await $.clock.now()) - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
      await check()
      $.clock.every(30_000, () => void check())
    } catch (error) {
      $.ui.log(String(error))
    }

    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set(look)
    } catch (error) {
      // A build without `style`, or a refused value: the theme without message styling.
      $.ui.log(String(error))
      set = await $.theme.set(base)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  // /desktop-fourfiveone: lists the settings, sets one (kept), resets them; `cold` and
  // `fill` preview the cold cache and the context gauge (this session only).
  on('command.run', { command: 'desktop-fourfiveone' }, async ($, e) => {
    const [key = '', value = ''] = e.args.trim().toLowerCase().split(/\s+/)
    const show = () =>
      Object.entries(CHOICES)
        .map(([k, vs]) => `${k}: ${opt(k) === true ? 'on' : opt(k) === false ? 'off' : String(opt(k) ?? '(default)')}  [${vs.join(', ')}]`)
        .concat([`cold: ${coldForce === undefined ? 'auto' : coldForce ? 'on' : 'off'}  [auto, on, off]`, `fill: ${fillForce ?? 'auto'}  [auto, 0 to 1.2; 1 = the relaunch threshold]`, `think: ${phaseForce === undefined ? 'auto' : ['off', 'on', 'answer'][phaseForce]}  [auto, demo, on, tool, answer, off]`])
        .join('\n')
    let text: string
    if (key === '') {
      text = `Desktop FourFiveOne settings (/desktop-fourfiveone <setting> <value>, /desktop-fourfiveone reset):\n${show()}`
    } else if (key === 'reset') {
      tune = {}
      coldForce = undefined
      fillForce = undefined
      phaseForce = undefined
      demo++
      text = 'Back to the plugin settings.'
    } else if (key === 'cold') {
      coldForce = value === 'on' ? 1 : value === 'off' ? 0 : undefined
      text = `Cold cache: ${value === 'on' || value === 'off' ? value : 'auto'}.`
    } else if (key === 'drop') {
      // A page dropped at the window's middle, without the pointer
      dropOn = 1
      $.clock.after(1500, () => {
        dropOn = 0
        $.ui.invalidate('ui.render')
      })
      text = 'A page falls from the middle of the window.'
    } else if (key === 'think') {
      // Preview of the flying pages, this session only: hold a phase, or knock once
      if (value === 'demo') {
        // The whole cycle in 36 s: thinking (growing), three tool calls, the
        // answer, the fall, then back to live. A new demo cancels the last one.
        const run = ++demo
        const at = (s: number, fn: () => void) =>
          $.clock.after(s * 1000, () => {
            if (run === demo) {
              fn()
              $.ui.invalidate('ui.render')
            }
          })
        phaseForce = 1
        for (const s of [6, 9, 12]) {
          at(s, () => {
            toolAt = 0
            knockAt(350)
          })
          at(s + 0.3, () => (knocking = false))
        }
        at(22, () => (phaseForce = 2))
        at(28, () => (phaseForce = 0))
        at(36, () => (phaseForce = undefined))
      } else if (value === 'tool') {
        phaseForce = 1
        if (knockAt(await $.clock.now())) {
          $.clock.after(300, () => {
            knocking = false
            $.ui.invalidate('ui.render')
          })
        }
      } else {
        phaseForce = value === 'on' ? 1 : value === 'answer' ? 2 : value === 'off' ? 0 : undefined
      }
      text = value === 'demo'
        ? 'Pages demo, 36 s: thinking from 0 s, tool calls at 6, 9 and 12 s, answering from 22 s, turn over at 28 s, live again at 36 s.'
        : `Pages: ${phaseForce === undefined ? 'live' : ['off', 'thinking', 'answering'][phaseForce]}${value === 'tool' ? ', a tool call' : ''}.`
    } else if (key === 'fill') {
      const n = Number(value)
      fillForce = value === 'auto' || value === '' || !Number.isFinite(n) ? undefined : Math.min(Math.max(n, 0), 1.2)
      text = fillForce === undefined ? 'Context gauge: live.' : `Context gauge at ${Math.round(fillForce * 100)}% of the threshold, read as ${Math.round((fillForce * at) / 1000)} °F.`
    } else if (CHOICES[key]?.includes(value)) {
      tune = { ...tune, [key]: value }
      text = `${key}: ${value}.`
    } else {
      return { text: `Unknown: ${key} ${value}. ${key in CHOICES ? `Values: ${CHOICES[key]?.join(', ')}.` : `Settings: ${Object.keys(CHOICES).join(', ')}, cold, fill, think, drop, reset.`}` }
    }
    rebuild()
    try {
      await $.store.set('tune', tune)
      // Setting the theme again restarts the scene (a black frame, the buffers
      // emptied): only for the settings that change the look
      if (key === 'reset' || key in CHOICES) {
        await $.theme.set(look)
      }
    } catch (error) {
      $.ui.log(String(error))
    }
    $.ui.invalidate('ui.render')
    return { text }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    // The shader draws the whole scene; the still picture shows alone under Reduce
    // Motion, on an app without shaders, or when the shader is refused.
    return (
      <Shader module="./fire-shader.ts" values={{ ...tuning, fill: fillForce ?? fill, kilo: fillForce === undefined ? kilo : Math.min(Math.round((fillForce * at) / 1000), 999), flags: tuning.flags + (coldForce ?? cold) * 8, drop: dropOn, mind: on_('thinking') || phaseForce !== undefined ? (knocking ? 2 : [0, 1, 0.55][phaseForce ?? phase] ?? 0) : 0 }}>
        <Svg source={FIRE_STILL} alt="Flames along the bottom of the window, over a blue-black night or a page whose lower edge is scorched" />
      </Shader>
    )
  })
}
