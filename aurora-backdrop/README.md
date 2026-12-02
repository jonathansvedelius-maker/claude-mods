# aurora-backdrop

A Claude Code mod that puts a slow, moving scene behind the conversation in the Claude desktop and mobile apps, with a matching color theme for panels, text and code in both light and dark mode. The animation pauses when the system asks for reduced motion.

The terminal can't draw a backdrop, so there each scene becomes one animated row above the prompt instead, drawn in characters and the scene's own colors: `aurora` is a ribbon of light rolling sideways and shifting from green through teal to violet, `stars` twinkles, and `blizzard`, `inferno` and `storm` drift. The row hides while a survey holds the band or when you collapse it (ctrl+x ctrl+a). Editors draw neither, so nothing changes there.

## Scenes

| Scene | What moves | Palette |
| --- | --- | --- |
| `aurora` (default) | Soft light drifting along the edges | Cool blue |
| `dusk` | A low sun glowing in a warm evening haze | Warm rose and plum |
| `tide` | Slow swells rolling along the top edge | Sea green and teal |
| `stars` | A night sky with twinkling stars | Deep indigo |
| `hero` | A city skyline with sweeping searchlights, a glowing crest and a caped figure flying past | Night navy with crimson and gold |
| `blizzard` | Snow blowing through a pine forest, mist rolling along the ground | Cold slate |
| `ink` | Brush strokes and ink blooms spreading on rice paper | Paper white or ink black, red seal |
| `nebula` | A prismatic flare of light beside drifting cosmic dust | Deep violet |
| `inferno` | An old town burning in silhouette, embers rising | Ember orange on soot |
| `pixel` | A small pixel ghost bobbing through a pixel night | Black with retro accents |
| `storm` | Dark clouds, slanting rain, sparks, gliding wings and the odd lightning bolt | Storm grey |
| `emerald` | Light glowing through a green leaded-glass window | Deep green |
| `sanctum` | A vaulted hall lit by two flickering braziers and a shaft of light | Candle gold |
| `silk` | Folds of satin sweeping across | Violet by night, gold and cream by day |

Switch with the slash command:

```
/backdrop          list the scenes, ● marks the one in use
/backdrop dusk     switch to a scene
/backdrop off      go back to the app's own look
```

The choice is saved and comes back in the next session.

## Install

```bash
claude plugin marketplace add jonathansvedelius-maker/claude-mods
claude plugin install aurora-backdrop@claude-mods
```

Restart Claude Code, then type `/backdrop` to pick a scene. See the [main README](../README.md) for the desktop app.
