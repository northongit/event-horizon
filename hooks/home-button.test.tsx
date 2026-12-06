import { expect, test } from 'claude-code/testing'

const BAND = { plugin: 'event-horizon', surface: 'desktop', component: 'AbovePrompt' } as const

test('Home opens the see-through AFK screen; Enter chat leaves it', async ($, on) => {
  const scenes: string[] = []
  const opened: unknown[] = []
  const closed: string[] = []
  on('theme.set', (_, e) => {
    scenes.push(e.backdrop?.scene ?? '')

    return { value: { isDrawn: true } } as never
  })
  // The fall's timer: answered, so the fall lands in the chat.
  on('clock.after', () => ({ value: {} }) as never)
  on('ui.open', (_, e) => {
    opened.push(e)

    return { value: { isPlaced: true } } as never
  })
  on('ui.close', (_, e) => {
    closed.push(e.id)

    return { value: undefined }
  })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  expect(scenes).toEqual(['eh-home'])
  expect(opened).toEqual([])

  let ui = await $.ui.mount({ ...BAND, props: {} as never })
  await ui.press({ key: 'enter' })
  expect(closed).toEqual(['eh-afk'])
  expect(scenes).toEqual(['eh-home', 'eh-warp', 'eh-chat'])
  await ui.unmount()

  ui = await $.ui.mount({ ...BAND, props: {} as never })
  await ui.press({ key: 'home' })
  expect(scenes.at(-1)).toBe('eh-home')
  expect(opened).toEqual([
    expect.objectContaining({ id: 'eh-afk', placement: 'full', backgroundColor: 'transparent' }),
  ])
  await ui.unmount()
})
