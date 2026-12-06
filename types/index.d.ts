export type Mode = 'home' | 'warp' | 'chat'

declare module 'claude-code' {
  interface PluginState {
    'event-horizon': { mode: Mode }
  }
}
