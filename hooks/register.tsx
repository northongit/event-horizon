import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { ALT, scene } from './scene'
import type { Mode } from './scene'

// Event Horizon: a black hole star map for the desktop app.
//
// Home: "welcome north" over a small bright black hole, constellations of
// ideas swirling round it. Drag round the hole to spin the sky, toward or
// away from it to tip the disk in 3D; it keeps turning, then settles. Tap the hole and you fall in, landing in the chat: the same sky,
// with the hole in the top right corner. Tap that to come home.
// /blackhole and /chat do the same from the prompt.

const { theme: colors, problems } = makeColors({
  label: 'Event Horizon',
  only: 'dark',
  roles: { accent: '#f5c27a', danger: '#ff5a6e', success: '#5ee0a0', warning: '#f5b942', pro: '#b9a6ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#050507',
        'surface-1': '#0b0b0f',
        'surface-2': '#111116',
        'surface-3': '#17171d',
        'text-primary': '#f4f2ee',
        'text-secondary': '#c9c6c0',
        'text-muted': '#9e9b95',
      },
    },
  },
})

// Message boxes with a small mark in a corner: a tiny black hole with its flare
// on Claude's replies, a three-star constellation on yours.
const ROUNDED = 'M12 0H84A12 12 0 0 1 96 12V84A12 12 0 0 1 84 96H12A12 12 0 0 1 0 84V12A12 12 0 0 1 12 0Z'
const ROUNDED_EDGE = 'M12 0.5H84A11.5 11.5 0 0 1 95.5 12V84A11.5 11.5 0 0 1 84 95.5H12A11.5 11.5 0 0 1 0.5 84V12A11.5 11.5 0 0 1 12 0.5Z'

const STYLE: ThemeStyle = {
  Text: { fontFamily: ['sans'] },
  Heading: { color: '#f5c27a', fontWeight: 'semibold', letterSpacing: 0.5 },
  AssistantMessage: {
    color: '#f1eee8',
    backgroundColor: '#0b0b0f',
    paddingY: 14,
    paddingLeft: 16,
    paddingRight: 32,
    shadow: { y: 0, blur: 22, color: '#f5c27a14' },
    fill: {
      vector: {
        viewBox: 96,
        slice: 24,
        paths: [
          { d: ROUNDED, color: '#0b0b0f' },
          { d: ROUNDED_EDGE, strokeWidth: 1, color: '#ffffff1f' },
          // a tiny black hole: glow, bright ring, dark middle, flat flare
          { d: 'M77 12A8 8 0 1 0 93 12A8 8 0 1 0 77 12Z', color: '#f5c27a22' },
          { d: 'M80.5 12A4.5 4.5 0 1 0 89.5 12A4.5 4.5 0 1 0 80.5 12Z', color: '#fff1d6' },
          { d: 'M81.6 12A3.4 3.4 0 1 0 88.4 12A3.4 3.4 0 1 0 81.6 12Z', color: '#000000' },
          { d: 'M74 12Q85 11.2 95 12Q85 12.8 74 12Z', color: '#ffe6bf' },
        ],
      },
    },
  },
  UserMessage: {
    color: '#f4f2ee',
    backgroundColor: '#15151b',
    paddingY: 12,
    paddingLeft: 32,
    paddingRight: 16,
    shadow: { y: 0, blur: 18, color: '#ffffff12' },
    fill: {
      vector: {
        viewBox: 96,
        slice: 24,
        paths: [
          { d: ROUNDED, color: '#15151b' },
          { d: ROUNDED_EDGE, strokeWidth: 1, color: '#f5c27a55' },
          // three stars and their threads
          { d: 'M6 16L11 7L19 12', strokeWidth: 0.8, color: '#ffffff88' },
          { d: 'M4.6 16A1.4 1.4 0 1 0 7.4 16A1.4 1.4 0 1 0 4.6 16Z', color: '#ffffff' },
          { d: 'M9.2 7A1.8 1.8 0 1 0 12.8 7A1.8 1.8 0 1 0 9.2 7Z', color: '#f5c27a' },
          { d: 'M17.8 12A1.2 1.2 0 1 0 20.2 12A1.2 1.2 0 1 0 17.8 12Z', color: '#ffffff' },
        ],
      },
    },
  },
  ToolUse: {
    color: '#ecd9b6',
    fontFamily: ['code'],
    backgroundColor: '#0d0d12',
    borderColor: '#ffffff1a',
    radius: 10,
    paddingX: 10,
    paddingY: 4,
  },
}

// A low hum from the hole and faint far chimes; a falling note as you send a
// message in. Plays once you press the speaker in the title bar.
const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.6,
    layers: [
      { wave: 'brown', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 240, to: 380 } },
      { wave: 'sine', drone: true, notes: ['A1', 'E2'], gain: 0.09, tremolo: { hz: 0.1, depth: 0.4 } },
      { wave: 'bell', notes: ['E6', 'B5', 'G#6', 'C#6'], scatter: 0.05, gain: 0.035, release: 3 },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['C5'], glide: -12, gain: 0.16, release: 0.5 }] },
    done: { layers: [{ wave: 'bell', notes: ['E5', 'B5'], step: 0.12, gain: 0.15, release: 1.2 }], reverb: 0.4 },
    click: { layers: [{ wave: 'sine', notes: ['C4', 'E4', 'G4', 'B4', 'D5'], gain: 0.12, release: 0.6 }] },
  },
}

const SCENE: Record<Mode, string> = { home: 'eh-home', warp: 'eh-warp', chat: 'eh-chat' }
const GLASS = {
  home: { blur: 4, tint: '#050507', opacity: 0.25 },
  warp: { blur: 0, tint: '#050507', opacity: 0.15 },
  chat: { blur: 12, tint: '#050507', opacity: 0.55 },
}

// Seconds for one turn of the hole's own disk.
const DISK = 14

let warping = false

// Which scene is up, so the button above the prompt can offer the other way.
const current = atom({ plugin: 'event-horizon', key: 'mode' } as const, 'home' as Mode)

function look(mode: Mode, withExtras: boolean): ThemeSetArgs {
  const base: ThemeSetArgs = {
    colors,
    overrideColorScheme: 'dark',
    backdrop: { scene: SCENE[mode], glass: GLASS[mode] },
  }

  return withExtras ? { ...base, style: STYLE, sound: SOUND } : base
}

async function show($: EngineInterface, mode: Mode): Promise<void> {
  await update($, current, () => mode)
  try {
    const set = await $.theme.set(look(mode, true))

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
  } catch (error) {
    // An older app that takes no style or sound: the scene alone.
    $.ui.log(String(error))
    await $.theme.set(look(mode, false))
  }
}

async function enter($: EngineInterface): Promise<void> {
  if (warping) {
    return
  }
  warping = true
  await show($, 'warp')
  $.clock.after(1500, () => {
    warping = false
    void show($, 'chat')
  })
}

// The AFK screen: a full-window pane that paints nothing, laid over the
// chat, so the black hole is all there is. Escape or its button goes back.
const AFK = 'eh-afk'

async function goHome($: EngineInterface): Promise<void> {
  await show($, 'home')
  void $.ui.open({
    id: AFK,
    title: 'Event Horizon',
    placement: 'full',
    backgroundColor: 'transparent',
    closeOnEscape: true,
  })
}

async function leave($: EngineInterface): Promise<void> {
  await $.ui.close({ id: AFK })
  await enter($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await $.command.register({ name: 'blackhole', description: 'Go back to the black hole home screen' })
    await $.command.register({ name: 'chat', description: 'Fall through the black hole into the chat' })
    await show($, 'home')

    return next(e)
  })

  on('command.run', { command: 'blackhole' }, async $ => {
    await goHome($)

    return { text: 'Back at the event horizon. Drag around the hole to spin it, up and down to tip it, tap the hole to dive in.' }
  })

  on('command.run', { command: 'chat' }, async $ => {
    await leave($)

    return { text: 'Falling in…' }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    // Installed, the name can carry its marketplace: event-horizon@event-horizon.
    if (e.props.plugin.split('@')[0] !== 'event-horizon') {
      return next(e)
    }
    const mode = (Object.keys(SCENE) as Mode[]).find(m => SCENE[m] === e.props.scene)

    if (mode === undefined) {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    const picture = <Svg source={scene(mode, DISK)} alt={ALT[mode]} isInteractive />

    if (mode === 'warp') {
      return picture
    }

    return (
      <Shader module="./spin.ts" values={{ mode: mode === 'chat' ? 1 : 0 }}>
        {picture}
      </Shader>
    )
  })

  // The line just above the box you type in, with the way home (or in). The
  // backdrop only hears taps where no part of the app lies over it, so this
  // button is the sure way across.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Box, Button, Text } = $.ui.resolve(e)
    const mode = await read($, current)

    return (
      <Box>
        <Text color="#f5c27a">✦ </Text>
        <Text color="#c9c6c0">north</Text>
        <Text color="#6f6c67"> · transmitting across the event horizon  </Text>
        {mode === 'home' ? (
          <Button key="enter" label="◉ Enter chat" onPress={() => leave($)} />
        ) : (
          <Button key="home" label="⌂ Home" onPress={() => goHome($)} />
        )}
      </Box>
    )
  })

  // The AFK screen itself: empty but for a quiet way back, top right.
  on('ui.render', { component: 'Pane', requestId: AFK }, ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" alignItems="flex-end">
        <Button key="back" label="◉ Back to chat" onPress={() => leave($)} />
        <Text color="#6f6c67">drag to spin · up and down to tip · Esc to go back</Text>
      </Box>
    )
  })

  // Left with Escape or the window's own close: fall back into the chat.
  on('ui.close', async ($, e, next) => {
    const closed = await next(e)

    if (e.id === AFK && (await read($, current)) === 'home') {
      await enter($)
    }

    return closed
  })

  on('ui.pointer', async ($, e, next) => {
    if (e.scene === SCENE.home) {
      // The hole, or the "tap to enter" just under it.
      if (Math.abs(e.x - 0.5) < 0.09 && Math.abs(e.y - 0.5) < 0.14) {
        await leave($)
      }
    } else if (e.scene === SCENE.chat) {
      // The corner hole and its home button, top right but in from the edge,
      // so the desktop app's side panel doesn't cover it. Generous, as a
      // narrow window slices the scene's sides and moves them a little.
      if (e.x > 0.6 && e.x < 0.88 && e.y < 0.42) {
        await goHome($)
      }
    }

    return next(e)
  })
}
