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
║    ·:·:·:·  T H R E E   M O D S   F O R   C L A U D E   C O D E  ·:·:·:·     ║
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ RELEASE INFO █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ RELEASE NAME ...: Claude.Mods.2026.PUBLiC.MAC.WiN-JSM                        ║
║ RELEASE DATE ...: 2026-12-02                                                 ║
║ SUPPLIER     ...: jonathansvedelius-maker  [ one-man group, one-man QA ]     ║
║ PLATFORM     ...: Claude Code (desktop app / CLI)  -  Mac + Windows          ║
║ LANGUAGE     ...: TypeScript + TSX, a little hand-rolled SVG                 ║
║ FORMAT       ...: 3 x mod, one marketplace                                   ║
║ LICENSE      ...: MIT  -  copy it, fork it, mod it                           ║
║ PROTECTION   ...: none. no network calls home, tests included                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ THE GOODS █▓▒░                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ [01] AURORA-BACKDROP  ........................ v0.4.1                        ║
║      A slow, drifting scene behind the conversation with a matching          ║
║      colour theme, light and dark. 14 scenes, switched with /backdrop.       ║
║      In the terminal it becomes an animated band above the prompt.           ║
║                                                                              ║
║ [02] SESSION-LINE  ........................... v0.1.0                        ║
║      One slim line above the prompt: how full the context window is,         ║
║      and a progress bar for the session's task list.                         ║
║                                                                              ║
║ [03] TASKDECK  ............................... v2.0.2                        ║
║      Live, animated deck of background work: subagents, shells,              ║
║      dev servers, monitors. Context and cost per agent, server               ║
║      heartbeats, a timeline. Clawd wears hats.                               ║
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
║                          ░▒▓█ QUALITY CONTROL █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Inside any mod folder:                                                       ║
║                                                                              ║
║    claude plugin test .          # the mod's own test suite                  ║
║                                                                              ║
║ Last run:  aurora-backdrop 24/24  -  session-line 5/5  -  taskdeck 29/29     ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ NFO  /  LAYOUT █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ claude-mods/                                                                 ║
║   |-- .claude-plugin/     marketplace.json                                   ║
║   |-- aurora-backdrop/   hooks/  tests/  README.md     <- the mood lighting  ║
║   |-- session-line/      hooks/  tests/  README.md     <- the gauge          ║
║   `-- taskdeck/          hooks/  tests/  README.md     <- the cockpit        ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                               ░▒▓█ NOTES █▓▒░                                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Nothing phones home. taskdeck pings only your own local dev servers        ║
║   (127.0.0.1) and reads the output files Claude Code writes itself.          ║
║ * taskdeck reads shell output from Claude Code's task folder under /tmp,     ║
║   so the "last line" shows on Mac and Linux. The rest works on Windows.      ║
║ * Costs in taskdeck are estimates from tokens, not your bill.                ║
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

**[aurora-backdrop](aurora-backdrop)** · **[session-line](session-line)** · **[taskdeck](taskdeck)** · [MIT](LICENSE)

</div>
