# session-line

A line above the prompt in Claude Code: how much of the context window is used, and a progress bar for the session's task list.

- **Context**: a bar that runs purple, then yellow from 50 %, then red from 80 %, with the token count (`123K / 1M`).
- **Tasks**: one segment per step. Done steps fill green, the current step pulses, and the bar flashes when the last one finishes. The current step's title shows next to it.
- Works in the desktop app (animated) and in the terminal (plain coloured bars). Reads the desktop app's task list and the CLI's TodoWrite / TaskCreate / TaskUpdate.
- Runs no shell commands, makes no network calls and reads no files.

## Install

```bash
claude plugin marketplace add jonathansvedelius-maker/claude-mods
claude plugin install session-line@claude-mods
```

Restart Claude Code, or open a new session. If you already have a status line of your own, you'll see both.
