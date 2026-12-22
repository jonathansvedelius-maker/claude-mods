<div align="center">

```text
╔══════════════════════════════════════════════════════════════════════════════╗
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
║                                                                              ║
║ ██████╗  █████╗ ███████╗███████╗ █████╗ ██╗      ██████╗ ███╗   ██╗ ██████╗  ║
║ ██╔══██╗██╔══██╗██╔════╝██╔════╝██╔══██╗██║     ██╔═══██╗████╗  ██║██╔════╝  ║
║ ██████╔╝███████║███████╗███████╗███████║██║     ██║   ██║██╔██╗ ██║██║  ███╗ ║
║ ██╔═══╝ ██╔══██║╚════██║╚════██║██╔══██║██║     ██║   ██║██║╚██╗██║██║   ██║ ║
║ ██║     ██║  ██║███████║███████║██║  ██║███████╗╚██████╔╝██║ ╚████║╚██████╔╝ ║
║ ╚═╝     ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝╚══════╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝  ║
║                                                                              ║
║                      ·:·:·:·  T H E  R E L A Y  ·:·:·:·                      ║
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ RELEASE INFO █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ MOD          ...: passalong  (as in a passalong plant, given to a friend)    ║
║ VERSION      ...: 0.3.5   (was called stafett in 0.2.0)                      ║
║ SUPPLIER     ...: jonathansvedelius-maker                                    ║
║ PLATFORM     ...: Claude Code desktop app (best) + terminal                  ║
║ PROTECTION   ...: no network calls of its own, see the fine print            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ WHAT IT IS █▓▒░                             ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ A long chat gets slow and forgetful. Passalong writes a handoff of the whole ║
║ chat and starts a fresh one with it, in the same project folder. A flower    ║
║ grows above the prompt meanwhile, from a bud to full bloom.                  ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ THE GOODS █▓▒░                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Offers itself at 250k tokens. Not now? It asks again 75k later.            ║
║ * /passalong hands over at any time. Or just ask Claude to hand over.        ║
║ * The handoff: next step, what you asked for, where things stand, rules      ║
║   you set, files to open first, dead ends. In the language you write in.     ║
║ * Read it, copy it, or press Start: the desktop app starts a new chat in     ║
║   the same folder, in the sidebar, and it gets to work at once.              ║
║ * If the app cannot start it, a link opens a new chat that is told           ║
║   to read the handoff. If no model answers, you get a plain draft.           ║
║ * If something goes wrong, the flower wilts.                                 ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ THE SAFETY NET █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ A chat that read a hostile web page or mail could pass its orders on to the  ║
║ next chat. So:                                                               ║
║                                                                              ║
║ * The next chat is told that the handoff is notes, not orders, and that old  ║
║   approvals do not count.                                                    ║
║ * Hidden characters and fake system tags are taken out.                      ║
║ * Text that looks hostile holds the start until you say you have read it.    ║
║   Then start it in plan mode, where nothing changes until you approve.       ║
║ * If the chat used the web, a browser or connectors, the handoff says so.    ║
║ * What you read is exactly what is sent.                                     ║
║                                                                              ║
║ It catches the obvious, not everything. When in doubt, read the handoff.     ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ INSTALL NOTES █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║    claude plugin marketplace add jonathansvedelius-maker/claude-mods         ║
║    claude plugin install passalong@claude-mods                               ║
║                                                                              ║
║ Restart Claude Code, or open a new session.                                  ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ THE FINE PRINT █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Each handoff is saved as plain text in ~/.claude/handoffs and is yours to  ║
║   delete. Strings shaped like keys or tokens are cut out first. That is a    ║
║   safety net, not a guarantee.                                               ║
║ * Writing it costs one reply from your session's model over the whole chat,  ║
║   or from Sonnet over the last part of it if that fails.                     ║
║ * It runs git to list the branch and uncommitted files. The chat is sent     ║
║   nowhere but to Claude, through Claude Code.                                ║
║ * The new chat shares your folder and starts working when you press Start.   ║
║ * Built and tried on Windows. Mac and Linux should work, not tried yet.      ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                   ░▒▓█  bud  -  bloom  -  pass it on  █▓▒░                   ║
║ :·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:· ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

<img src="../docs/passalong.png" alt="Passalong above the prompt in four states, one row each: the offer with its buttons, writing the handoff, ready to start, and handed over with the flower in full bloom" width="100%">

<sub>Rendered from <a href="../docs/passalong.html">docs/passalong.html</a>. Open it in Chrome at 760 × 232 and capture at 2× to update the picture.</sub>

**[claude-mods](../README.md)**

</div>
