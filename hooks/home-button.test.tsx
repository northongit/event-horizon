import { expect, test } from 'claude-code/testing'

const BAND = { plugin: 'event-horizon', surface: 'desktop', component: 'AbovePrompt' } as const

test('the band button goes home from the chat, and into the chat from home', async ($, on) => {
  const scenes: string[] = []
  on('theme.set', (_, e) => {
    scenes.push(e.backdrop?.scene ?? '')

    return { value: { isDrawn: true } }
  })
  // The fall's timer: held, so the scene stays mid-fall for the next press.
  on('clock.after', () => ({ value: {} }) as never)
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(scenes).toEqual(['eh-home'])

  let ui = await $.ui.mount({ ...BAND, props: {} as never })
  await ui.press({ key: 'enter' })
  expect(scenes[1]).toBe('eh-warp')
  await ui.unmount()

  ui = await $.ui.mount({ ...BAND, props: {} as never })
  await ui.press({ key: 'home' })
  expect(scenes.at(-1)).toBe('eh-home')
  await ui.unmount()
})
