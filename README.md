# Event Horizon

A black hole theme for the Claude desktop app.

- **Home:** "welcome north" over a small, bright black hole, with constellations of ideas, orbit arcs, shooting streaks and smoke around it. Drag anywhere to spin the sky; it keeps turning, then settles. Tap the hole (or "tap to enter") to fall through into the chat.
- **Chat:** the same sky, with the black hole in the top right corner as the home button. Tap it to go back.
- Message boxes with small black hole and constellation icons, a gold glow with orbiting sparks around the box you type in, and an optional low space hum (the speaker button in the title bar).
- `/blackhole` goes home, `/chat` dives in.

The theme shows inside each session; the app's own New session page keeps its look.

## Install

At the prompt of a terminal session:

```
/plugin install event-horizon --marketplace northongit/event-horizon
```

Answer `y` to add the marketplace, then pick the user scope so it loads in every session.

From a shell:

```
claude plugin install event-horizon --marketplace northongit/event-horizon
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `northongit/event-horizon`, then Add plugin.

## Update

```
claude plugin marketplace update event-horizon
claude plugin update event-horizon@event-horizon
```

Then start a new session: a running one keeps the version it started with.

## If the black hole doesn't show

- Check `claude plugin list` shows event-horizon at the latest version and enabled.
- If you see a background that isn't the star map, that's the app's own background, or another theme mod's. Only one theme stands at a time, and another mod that draws every backdrop without passing it on hides this one. Turn the other theme mod off.
- Run `claude --debug` and look for `event-horizon:` lines. They say whether the theme was drawn and which scene the app asked for.
