<div align="center">

```text
╔══════════════════════════════════════════════════════════════════════════════╗
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
║                                                                              ║
║               ██████╗██╗      █████╗ ██╗   ██╗██████╗ ███████╗               ║
║              ██╔════╝██║     ██╔══██╗██║   ██║██╔══██╗██╔════╝               ║
║              ██║     ██║     ███████║██║   ██║██║  ██║█████╗                 ║
║              ██║     ██║     ██╔══██║██║   ██║██║  ██║██╔══╝                 ║
║              ╚██████╗███████╗██║  ██║╚██████╔╝██████╔╝███████╗               ║
║               ╚═════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚══════╝               ║
║                                                                              ║
║                     ███╗   ███╗ ██████╗ ██████╗ ███████╗                     ║
║                     ████╗ ████║██╔═══██╗██╔══██╗██╔════╝                     ║
║                     ██╔████╔██║██║   ██║██║  ██║███████╗                     ║
║                     ██║╚██╔╝██║██║   ██║██║  ██║╚════██║                     ║
║                     ██║ ╚═╝ ██║╚██████╔╝██████╔╝███████║                     ║
║                     ╚═╝     ╚═╝ ╚═════╝ ╚═════╝ ╚══════╝                     ║
║                                                                              ║
║     ·:·:·:·  F I V E   M O D S   F O R   C L A U D E   C O D E  ·:·:·:·      ║
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ RELEASE INFO █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ RELEASE NAME ...: Claude.Mods.2026.PUBLiC.MAC.WiN-JSM                        ║
║ RELEASE DATE ...: 2026-12-07                                                 ║
║ SUPPLIER     ...: jonathansvedelius-maker  [ one-man group, one-man QA ]     ║
║ PLATFORM     ...: Claude Code (desktop app / CLI)  -  Mac + Windows          ║
║ LANGUAGE     ...: TypeScript + TSX, a little hand-rolled SVG                 ║
║ FORMAT       ...: 5 x mod, one marketplace                                   ║
║ LICENSE      ...: MIT  -  copy it, fork it, mod it                           ║
║ PROTECTION   ...: none. no network calls home, tests included                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ THE GOODS █▓▒░                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ [01] AURORA-BACKDROP  ........................ v0.5.0                        ║
║      A slow, drifting scene behind the conversation with a matching          ║
║      colour theme, light and dark. 8 scenes, switched with /backdrop.        ║
║      In the terminal it becomes an animated band above the prompt.           ║
║                                                                              ║
║ [02] SESSION-LINE  ........................... v0.2.0                        ║
║      One slim line above the prompt: how full the context window is,         ║
║      and a progress bar for the session's task list.                         ║
║                                                                              ║
║ [03] TASKDECK  ............................... v2.4.0                        ║
║      Live, animated deck of background work: subagents, shells,              ║
║      dev servers, monitors. Context and cost per agent, server               ║
║      heartbeats, a timeline of who ran when. Clawd wears hats.               ║
║                                                                              ║
║ [04] ENV-PREFLIGHT  .......................... v1.2.0                        ║
║      Lights above the prompt for your own environments: reachable,           ║
║      VPN on, still logged in, last deploy. Stops a call to an                ║
║      unreachable environment before it runs. Bring your own envs.            ║
║                                                                              ║
║ [05] PASSALONG  .............................. v0.3.4                        ║
║      Chat getting long? Writes a handoff of all of it and starts a           ║
║      fresh chat with it, same project. A flower blooms as it works.          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ INSTALL NOTES █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Add the marketplace once, then install what you want:                        ║
║                                                                              ║
║    claude plugin marketplace add jonathansvedelius-maker/claude-mods         ║
║                                                                              ║
║    claude plugin install aurora-backdrop@claude-mods                         ║
║    claude plugin install session-line@claude-mods                            ║
║    claude plugin install taskdeck@claude-mods                                ║
║    claude plugin install env-preflight@claude-mods                           ║
║    claude plugin install passalong@claude-mods                               ║
║                                                                              ║
║ Restart Claude Code, or open a new session.                                  ║
║                                                                              ║
║ No terminal? Desktop app: + next to the prompt > Plugins >                   ║
║ Add marketplace > jonathansvedelius-maker/claude-mods > install.             ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                         ░▒▓█ UPDATE  /  REMOVE █▓▒░                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║    claude plugin marketplace update claude-mods                              ║
║    claude plugin update <mod>@claude-mods                                    ║
║    claude plugin uninstall <mod>@claude-mods                                 ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                  ░▒▓█ HACK ON IT  /  RUN FROM A CLONE █▓▒░                   ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Clone the repo and load a mod straight from its folder instead of the        ║
║ marketplace. Edits show up live. In ~/.claude/settings.json:                 ║
║                                                                              ║
║    "env": {                                                                  ║
║      "CLAUDE_CODE_PLUGIN_DIRS": "<clone>/taskdeck:<clone>/session-line",     ║
║      "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1" }                                   ║
║    (one line, folders separated by colons)                                   ║
║                                                                              ║
║ Uninstall the marketplace copy of a mod you load this way, so it does        ║
║ not run twice. Restart Claude Code after changing the list.                  ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                          ░▒▓█ QUALITY CONTROL █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Inside any mod folder:                                                       ║
║                                                                              ║
║    claude plugin test .          # the mod's own test suite                  ║
║                                                                              ║
║ Last run:  aurora-backdrop 25/25  -  session-line 7/7  -  taskdeck 34/34     ║
║            env-preflight 22/22  -  passalong 20/20                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ NFO  /  LAYOUT █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ claude-mods/                                                                 ║
║   |-- .claude-plugin/     marketplace.json                                   ║
║   |-- aurora-backdrop/   hooks/  tests/  README.md     <- the mood lighting  ║
║   |-- session-line/      hooks/  tests/  README.md     <- the gauge          ║
║   |-- taskdeck/          hooks/  tests/  README.md     <- the cockpit        ║
║   |-- env-preflight/     hooks/  tests/  README.md     <- the checklist      ║
║   `-- passalong/         hooks/  tests/  README.md     <- the relay          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                               ░▒▓█ NOTES █▓▒░                                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Nothing phones home. taskdeck pings only your own local dev servers        ║
║   (127.0.0.1); env-preflight probes only the URLs you give it.               ║
║ * taskdeck reads shell output from Claude Code's task folder under /tmp,     ║
║   so the "last line" shows on Mac and Linux. The rest works on Windows.      ║
║ * Costs in taskdeck are estimates from tokens, not your bill.                ║
║ * passalong saves each handoff as plain text in ~/.claude/handoffs.          ║
║ * Each mod folder has its own README with the details.                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                               ░▒▓█ GREETZ █▓▒░                               ║
╟──────────────────────────────────────────────────────────────────────────────╢
║      Respects to the terminal, the 80-column grid, every hub that ever       ║
║    had a 4 GB share minimum, and Clawd, who wears every hat with dignity.    ║
╟──────────────────────────────────────────────────────────────────────────────╢
║      ░▒▓█  have fun  -  share the link  -  restart after install  █▓▒░       ║
║ :·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:· ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

<img src="docs/claude-mods.png" alt="All five mods in one Claude window: the aurora backdrop behind the chat, the passalong offer, the env-preflight and session-line rows above the prompt, and the taskdeck pane on the right with its two-line agent cards" width="100%">

<sub>Rendered from <a href="docs/claude-mods.html">docs/claude-mods.html</a>. Open it in Chrome at 1600 × 1000 and capture at 2× to update the picture.</sub>

**[aurora-backdrop](aurora-backdrop)** · **[session-line](session-line)** · **[taskdeck](taskdeck)** · **[env-preflight](env-preflight)** · **[passalong](passalong)** · [MIT](LICENSE)

</div>
