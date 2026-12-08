<div align="center">

```text
╔══════════════════════════════════════════════════════════════════════════════╗
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
║                                                                              ║
║      ████████╗ █████╗ ███████╗██╗  ██╗██████╗ ███████╗ ██████╗██╗  ██╗       ║
║      ╚══██╔══╝██╔══██╗██╔════╝██║ ██╔╝██╔══██╗██╔════╝██╔════╝██║ ██╔╝       ║
║         ██║   ███████║███████╗█████╔╝ ██║  ██║█████╗  ██║     █████╔╝        ║
║         ██║   ██╔══██║╚════██║██╔═██╗ ██║  ██║██╔══╝  ██║     ██╔═██╗        ║
║         ██║   ██║  ██║███████║██║  ██╗██████╔╝███████╗╚██████╗██║  ██╗       ║
║         ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═════╝ ╚══════╝ ╚═════╝╚═╝  ╚═╝       ║
║                                                                              ║
║                    ·:·:·:·  T H E  C O C K P I T  ·:·:·:·                    ║
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ RELEASE INFO █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ MOD          ...: taskdeck                                                   ║
║ VERSION      ...: 2.4.0                                                      ║
║ SUPPLIER     ...: jonathansvedelius-maker                                    ║
║ PLATFORM     ...: Claude Code desktop app, VS Code, mobile, terminal         ║
║ COMMAND      ...: /taskdeck                                                  ║
║ TESTS        ...: claude plugin test .                                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ WHAT IT IS █▓▒░                             ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ A live overview of what runs in the background: subagents, background        ║
║ shells, dev servers and monitors.                                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ WHAT IT SHOWS █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ The pane opens and closes with /taskdeck, or with the "Background jobs"      ║
║ button in the band above the prompt, which is always there. It holds:        ║
║                                                                              ║
║ * Stats row: how many agents and servers are active, plus shells and         ║
║   monitors once any have run this session.                                   ║
║ * Timeline: up to six jobs from the last five minutes as bars on a shared    ║
║   clock, each name on its own line above its bar, with gridlines on round    ║
║   clock times and a legend. Each tool call an agent makes is a thin tick     ║
║   across its bar, coloured by sort (read, search, edit, bash).               ║
║ * Active cards: spinner, title, how long the job has run, kind and status, a ║
║   localhost:PORT link when a port was found, the last line the job printed,  ║
║   and a Stop button (runs TaskStop). Hover to see the whole command. An      ║
║   agent card is two lines: Clawd, its title, cost, run time and Stop, then   ║
║   what it does now, its tool count and a slim context bar; hover for its     ║
║   type and model. It says in grey how long the model has been thinking or a  ║
║   tool has been running, and turns to a yellow "quiet" after a minute with   ║
║   neither.                                                                   ║
║ * Done: one line per finished job (check = done, cross = failed, square =    ║
║   stopped), with run time and cost in columns that line up, and tools and    ║
║   tokens too in a wide pane. A failure always goes first. Press the ▸ before ║
║   a job's name to open it on its answer, its model and when it ended; a      ║
║   failed shell opens on its exit code and the last three lines it printed.   ║
║   When every agent ran on the same model, the heading names it once. Clear   ║
║   removes them for good, even agents the agent list still reports.           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                    ░▒▓█ MORE THAN THE BUILT-IN LIST █▓▒░                     ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * What the agent is doing right now: every tool call in the agent's loop     ║
║   becomes a line on its card ("> Reading register.tsx", "> Running npm       ║
║   test"), plus a count of tool calls.                                        ║
║ * The agent's answer and cost: when an agent finishes, its Done row shows    ║
║   run time, tool count, tokens and cost; press its ▸ for the first line of   ║
║   its answer.                                                                ║
║ * Is the server alive? Every server with a port is pinged every 5 seconds:   ║
║   "responds 200 · 12 ms" or "no response on :PORT", so a dead server shows   ║
║   at once.                                                                   ║
║ * Scheduled: /loop, ScheduleWakeup and CronCreate show with a countdown ("in ║
║   4m 12s") or their schedule, and are cleared once they have fired or been   ║
║   deleted.                                                                   ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                          ░▒▓█ CONTEXT AND COST █▓▒░                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Idea from savvy-progress: each agent card has a small bar for how full its   ║
║ context is (purple, yellow from 50 %, red from 80 %) and an estimated cost.  ║
║ The top of the pane sums up the session's agents: ~cost, tokens and time.    ║
║ The cost is computed from tokens and a price table (PRICES in                ║
║ hooks/register.tsx), so it is an estimate, not a bill.                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                          ░▒▓█ VECTOR GRAPHICS █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ On surfaces that draw Svg (the desktop app, VS Code, mobile), everything     ║
║ that moves is drawn as SVG and animates by itself with SMIL, without         ║
║ redrawing the pane:                                                          ║
║                                                                              ║
║ * Clawd is pixel art (12x11 pixels): he walks with his legs in step and bobs ║
║   while the job runs, breathes slowly while it waits, and blinks now and     ║
║   then. The propeller cap spins. On a failure he gets x-eyes and turns red;  ║
║   stopped, he turns grey.                                                    ║
║ * The timeline is a single drawing: one bar per job on a shared clock,       ║
║   always in the colour of the job's kind (agent, shell, server, monitor). It ║
║   reaches back five minutes, so a bar keeps room for its ticks. A finished   ║
║   bar ends in a mark (check = done, cross = failed, square = stopped) and    ║
║   says how long it ran. While something runs, the clock is a window of       ║
║   fixed length (2, 5, 10 minutes and up) with a dashed "now" line that       ║
║   stands still near its right end. Bars and gridlines slide left at the      ║
║   clock's pace and a live bar grows to keep its ▸ on now, so a redraw        ║
║   lands where the slide was and nothing jumps; the scale only changes when   ║
║   the run outgrows its window. A light sweeps along each live bar.           ║
║   Once nothing runs, the clock ends just after the last job, so the bars     ║
║   keep the whole width.                                                      ║
║ * Servers that respond get a heartbeat line; a server that does not gets a   ║
║   blinking red dashed line.                                                  ║
║ * Done jobs get a status mark: a green check that draws itself when the job  ║
║   has just ended, a red cross, or a grey square.                             ║
║ * The band above the prompt has an orbit with one dot per running job, in    ║
║   the job's colour.                                                          ║
║ * The context bar is a rounded purple > yellow > orange > red gradient that  ║
║   grows from the old value right after it changed.                           ║
║ * Empty pane: Clawd waits in a bobble hat, with a line on what shows up      ║
║   here.                                                                      ║
║                                                                              ║
║ Each drawing depends only on its arguments (the timeline rounds its clock to ║
║ a few seconds), so a redraw with the same values keeps the drawing and its   ║
║ running animation. The terminal keeps its text version: Clawd in half blocks ║
║ and the timeline in a ticking Client, a braille spinner and Box bars.        ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                         ░▒▓█ MASCOTS AND MODEL █▓▒░                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Every active card has a Clawd (Claude Code's own character) wearing a hat    ║
║ that fits the job:                                                           ║
║                                                                              ║
║ hard hat         general-purpose and shells                                  ║
║ safari hat       Explore                                                     ║
║ top hat          Plan and analysis                                           ║
║ deerstalker      reviewers                                                   ║
║ knight helmet    security                                                    ║
║ mortarboard      docs and writing                                            ║
║ cap              setup, config and CI                                        ║
║ propeller cap    tests and debugging                                         ║
║ wizard hat       guides                                                      ║
║ chef's hat       servers                                                     ║
║ headphones       monitors                                                    ║
║ bobble hat       onboarding and init                                         ║
║ crown            teammates and forks                                         ║
║                                                                              ║
║ Agent cards also show model and effort ("Sonnet 5.5 · high"), read from the  ║
║ spawn and the agent's own model requests.                                    ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                         ░▒▓█ LAYOUT AND BUTTONS █▓▒░                         ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Responsive: Clawd shows down to 30 columns; below that he becomes a        ║
║   spinner. On the terminal he is 6x4 pixels in half blocks (six cells wide,  ║
║   two rows tall), drawn with coloured boxes rather than characters so he     ║
║   also looks right in a proportional font. Below 52 columns the timeline     ║
║   goes away, cards get compact and the command always shows. From 100        ║
║   columns cards sit two abreast.                                             ║
║ * Safe buttons: Stop and Clear want two presses ("Sure? Stop", "Sure? Clear  ║
║   3"). Done shows 5 jobs; "Show N more" shows the rest (up to 30). A failed  ║
║   job goes to the top of Done in red text, and "waiting"/"idle" show in      ║
║   yellow on the cards.                                                       ║
║ * The band above the prompt shows a short row (spinner, count per kind,      ║
║   ports, a Show button) while anything runs. The row goes under whatever     ║
║   other mods draw in the band, so nothing is hidden. During a survey it      ║
║   shows nothing.                                                             ║
║ * The pane opens at once when a chat starts, once per chat. If you close it, ║
║   it stays closed until the next chat or /taskdeck.                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                      ░▒▓█ WHAT IT TRACKS, AND HOW █▓▒░                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Agents: $.agent.list() is polled every second. Agents that drop out of a   ║
║   non-empty list are marked done; an empty list is not taken as proof of     ║
║   that.                                                                      ║
║ * Background Bash: calls that return a backgroundTaskId become a shell card. ║
║   The output file is read every third second for its last lines, and once    ║
║   more when the job's notification arrives.                                  ║
║ * Monitor: calls that return a taskId become a monitor card.                 ║
║ * TaskStop: a successful stop marks the job as stopped.                      ║
║ * Task notifications: a <task-notification> in a user message ends the card  ║
║   with the right status, and with the exit code when its text names one.     ║
║ * The Stop hook: at every stop the engine sends the list of background jobs  ║
║   still running. Shells and monitors not on it count as done.                ║
║                                                                              ║
║ At most 60 jobs are kept. The oldest finished ones go first; active ones are ║
║ never touched.                                                               ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                        ░▒▓█ HOW PORTS ARE FOUND █▓▒░                         ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ 1. From the command: --port N, PORT=N, http.server N, a localhost:N URL in   ║
║    server-like commands (dev/serve/start/preview ...), otherwise default     ║
║    ports (vite 5173, next dev 3000, astro dev 4321, http.server 8000).       ║
║    Client commands such as curl, git, ssh and psql are ignored.              ║
║ 2. From the output: lines like "Local: http://localhost:5173" or "listening  ║
║    on ..." near the start of the output file.                                ║
║                                                                              ║
║ A shell with a port shows as a Server.                                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                           ░▒▓█ INSTALL NOTES █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║    claude plugin marketplace add jonathansvedelius-maker/claude-mods         ║
║    claude plugin install taskdeck@claude-mods                                ║
║                                                                              ║
║ Restart Claude Code or open a new session. The main README has the steps for ║
║ the desktop app.                                                             ║
║                                                                              ║
║ Shell output is read from Claude Code's task folder under /tmp, so live      ║
║ output lines show on Mac and Linux. On Windows the rest of the deck works,   ║
║ without the last output line.                                                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                              ░▒▓█ SECURITY █▓▒░                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Shell output is read only from Claude Code's own task folder                 ║
║ (/tmp/claude-*/.../tasks/*.output), after links are resolved. A path         ║
║ anywhere else in a tool result is never read. Output lines are stripped of   ║
║ terminal control (CSI and OSC, including 8-bit C1, and control characters)   ║
║ before they are drawn.                                                       ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                         ░▒▓█ KNOWN LIMITATIONS █▓▒░                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Ports are found heuristically and can be wrong, or missing.                ║
║ * The exit code is read from the text of the task notification ("failed with ║
║   exit code 1"); where it names none, a failed shell shows only its last     ║
║   lines.                                                                     ║
║ * On the terminal the timeline and spinners are drawn with text (heavy       ║
║   lines, dots, braille characters), not real graphics.                       ║
║ * The pane gives no width in pixels, so the timeline is drawn 560 px wide    ║
║   (440 in a small pane) and keeps its text at full size; in a wider pane it  ║
║   does not stretch, in a narrower one it is scaled down. A live bar can lag  ║
║   up to a few seconds, because the clock is rounded so the drawing is not    ║
║   reloaded on every redraw.                                                  ║
║ * Ticks join the timeline at its clock steps (5 s and up), not at each tool  ║
║   call, so the drawing and its animation are not reloaded on every call.     ║
║ * The pane opens at start even if another mod's pane is already open. A mod  ║
║   cannot see other mods' panes.                                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║  ░▒▓█  watch the jobs  -  Clawd wears hats  -  restart after install  █▓▒░   ║
║ :·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:· ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

**[claude-mods](../README.md)**

</div>
