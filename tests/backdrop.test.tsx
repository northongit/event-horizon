import { expect, test } from 'claude-code/testing'

for (const plugin of ['event-horizon', 'event-horizon@event-horizon', 'plugin:event-horizon:event-horizon']) {
  for (const scene of ['eh-home', 'eh-chat', 'eh-warp']) {
    test(`the ${scene} backdrop draws for ${plugin}`, async $ => {
      const ui = await $.ui.mount({
        plugin: 'event-horizon',
        surface: 'desktop',
        component: 'Backdrop',
        props: { scene, plugin, glass: { blur: 4, opacity: 0.25 } },
      })
      expect(await ui.find({ type: 'Svg' })).toBeDefined()
      if (scene !== 'eh-warp') {
        expect(await ui.find({ type: 'Shader' })).toBeDefined()
      }
      await ui.unmount()
    })
  }
}

test('another plugin scene is left alone', async $ => {
  const ui = await $.ui.mount({
    plugin: 'event-horizon',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'purple-city', plugin: 'someone-else', glass: false },
  })
  expect(await ui.find({ type: 'Shader' })).toBeUndefined()
  await ui.unmount()
})
