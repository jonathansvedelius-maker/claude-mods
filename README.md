# claude-mods

Three mods for [Claude Code](https://claude.com/claude-code). They work in the desktop app and in the terminal, on Mac and Windows.

| Mod | What it does |
| --- | --- |
| [aurora-backdrop](aurora-backdrop) | A slow, moving scene behind the conversation, with a matching colour theme in light and dark. Fourteen scenes, switched with `/backdrop`. In the terminal it becomes an animated band above the prompt. |
| [session-line](session-line) | One line above the prompt: how full the context window is, and a progress bar for the session's task list. |
| [taskdeck](taskdeck) | A live pane of background work: subagents, background shells, dev servers and monitors, with a small mascot per job. The interface is in Swedish. |

## Install

Add this repository as a marketplace, then install the mods you want:

```bash
claude plugin marketplace add jonathansvedelius-maker/claude-mods
claude plugin install aurora-backdrop@claude-mods
claude plugin install session-line@claude-mods
claude plugin install taskdeck@claude-mods
```

Restart Claude Code, or open a new session.

In the desktop app without a terminal: click + next to the prompt box, choose Plugins, then Add marketplace with `jonathansvedelius-maker/claude-mods`, and install from there.

Update later with `claude plugin marketplace update claude-mods` and then `claude plugin update <mod>@claude-mods`.

## Good to know

- None of the mods send anything over the network. taskdeck checks your own local dev servers (`127.0.0.1`) to show whether they respond, and reads the output files Claude Code writes for background shells.
- taskdeck follows background shells through Claude Code's task folder under `/tmp`, which exists on Mac and Linux. On Windows it still shows agents, servers and monitors, but not the last line a shell printed.
- Each mod has its own tests: run `claude plugin test .` inside its folder.
