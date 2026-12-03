<div align="center">

```text
╔══════════════════════════════════════════════════════════════════════════════╗
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
║                                                                              ║
║                         ███████╗███╗   ██╗██╗   ██╗                          ║
║                         ██╔════╝████╗  ██║██║   ██║                          ║
║                         █████╗  ██╔██╗ ██║██║   ██║                          ║
║                         ██╔══╝  ██║╚██╗██║╚██╗ ██╔╝                          ║
║                         ███████╗██║ ╚████║ ╚████╔╝                           ║
║                         ╚══════╝╚═╝  ╚═══╝  ╚═══╝                            ║
║                                                                              ║
║    ██████╗ ██████╗ ███████╗███████╗██╗     ██╗ ██████╗ ██╗  ██╗████████╗     ║
║    ██╔══██╗██╔══██╗██╔════╝██╔════╝██║     ██║██╔════╝ ██║  ██║╚══██╔══╝     ║
║    ██████╔╝██████╔╝█████╗  █████╗  ██║     ██║██║  ███╗███████║   ██║        ║
║    ██╔═══╝ ██╔══██╗██╔══╝  ██╔══╝  ██║     ██║██║   ██║██╔══██║   ██║        ║
║    ██║     ██║  ██║███████╗██║     ███████╗██║╚██████╔╝██║  ██║   ██║        ║
║    ╚═╝     ╚═╝  ╚═╝╚══════╝╚═╝     ╚══════╝╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝        ║
║                                                                              ║
║                  ·:·:·:·  T H E  C H E C K L I S T  ·:·:·:·                  ║
║ █▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░▒▓█▓▒░ ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ RELEASE INFO █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ MOD          ...: env-preflight                                              ║
║ VERSION      ...: 1.2.0                                                      ║
║ SUPPLIER     ...: jonathansvedelius-maker                                    ║
║ PLATFORM     ...: Claude Code desktop app + terminal                         ║
║ COMMAND      ...: /preflight                                                 ║
║ PROTECTION   ...: probes only the URLs you give it                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ WHAT IT IS █▓▒░                             ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ Keeps an eye on the environments you test against (staging, test,            ║
║ production, an issue tracker) and shows their state in a band above the      ║
║ prompt: is it reachable, is the VPN on, are you still logged in, and when    ║
║ was it last deployed. When Claude is about to call an environment that can't ║
║ be reached, the call is stopped before it runs and you're asked to connect   ║
║ the VPN, instead of Claude burning a turn on timeouts.                       ║
║                                                                              ║
║ It ships with no environments. Until you add yours it checks nothing, stops  ║
║ nothing and draws nothing.                                                   ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                             ░▒▓█ SET IT UP █▓▒░                              ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ The install asks for these settings, and you can change them later in Claude ║
║ Code's settings.                                                             ║
║                                                                              ║
║ environments                                                                 ║
║     One line per environment: <name> <probe URL> [<deploy workflow>.yml]     ║
║     [public]                                                                 ║
║     default: none                                                            ║
║ githubRepo                                                                   ║
║     owner/name whose GitHub Actions runs deploy those environments           ║
║     default: none: no deploy status                                          ║
║ playwrightEnv                                                                ║
║     The environment a playwright test run goes to when its command names no  ║
║     URL                                                                      ║
║     default: none: such runs aren't checked                                  ║
║ onUnreachable                                                                ║
║     block: stop a call to an unreachable environment. warn: let it run and   ║
║     show a warning                                                           ║
║     default: block                                                           ║
║ bandPosition                                                                 ║
║     top: the environments row goes above other mods' rows above the prompt.  ║
║     default: it goes wherever it loads                                       ║
║     default: top                                                             ║
║ loginPattern                                                                 ║
║     A regular expression for your login page's URL                           ║
║     default: Login\.aspx|/login(\?|$)                                        ║
║ probeSeconds                                                                 ║
║     How often each environment is checked                                    ║
║     default: 60                                                              ║
║ deployMinutes                                                                ║
║     How often the last deploy is read                                        ║
║     default: 10                                                              ║
║                                                                              ║
║ An environment line has:                                                     ║
║                                                                              ║
║ * name: what the band shows, such as Staging.                                ║
║ * probe URL: a page that answers when the environment is up. Any HTTP answer ║
║   counts as reachable, even an error page. It's only down when a DNS lookup, ║
║   connection or timeout fails twice in a row; if curl can't run at all, the  ║
║   environment stays unknown and nothing is stopped.                          ║
║ * deploy workflow (optional): the .yml file in githubRepo that deploys it.   ║
║   Needs the GitHub CLI (https://cli.github.com/) signed in.                  ║
║ * public (optional): it's reachable without the VPN. A public environment    ║
║   that's down is shown as down, but never stops a call or lights the VPN     ║
║   warning.                                                                   ║
║                                                                              ║
║ Example, in ~/.claude/settings.json:                                         ║
║                                                                              ║
║   {                                                                          ║
║     "pluginConfigs": {                                                       ║
║       "env-preflight@claude-mods": {                                         ║
║         "options": {                                                         ║
║           "environments": [                                                  ║
║             "Test https://test.corp.example.com/ deploy-test.yml",           ║
║             "Staging https://staging.corp.example.com/ deploy-staging.yml",  ║
║             "Tracker https://tracker.example.org/ public"                    ║
║           ],                                                                 ║
║           "githubRepo": "example-org/example-app",                           ║
║           "playwrightEnv": "Test",                                           ║
║           "onUnreachable": "block"                                           ║
║         }                                                                    ║
║       }                                                                      ║
║     }                                                                        ║
║   }                                                                          ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                            ░▒▓█ WHAT IT DOES █▓▒░                            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Band above the prompt: one light per environment (green reachable, red     ║
║   unreachable, yellow logged out, grey not checked yet) with its last deploy ║
║   ("today 03:58"). When none of the non-public environments answer, a "VPN   ║
║   off" plug shows instead. The desktop app draws the lights as small SVGs;   ║
║   the terminal uses text marks.                                              ║
║ * /preflight: checks everything now and prints one line per environment.     ║
║ * Stops calls that can't work: before Claude runs a network command (curl,   ║
║   wget, ssh, ping, gh api, inline python -c and the like) or navigates the   ║
║   Playwright browser to one of your environments, it checks that environment ║
║   if it hasn't in the last 30 seconds. If it's unreachable and not public,   ║
║   the call is stopped and you get a toast (or, with onUnreachable set to     ║
║   warn, the call runs and you only get the toast). Commands that only        ║
║   mention an environment's name, like grep Staging notes.md, are left alone. ║
║ * Notices when you're logged out: the browser landing on a page that matches ║
║   loginPattern, a Playwright run failing with a redirect to login, or a call ║
║   whose status line says 401 marks that environment logged out until a later ║
║   call gets through. The word "Unauthorized" alone in the output doesn't.    ║
║ * Deploy notifications: a toast when a running deploy finishes or fails.     ║
║                                                                              ║
║ A call counts as going to an environment when it names the environment's     ║
║ host, or the last part of its probe URL's path. Two environments on one      ║
║ server can be told apart by path: with https://apps.example.com/shop.Test/   ║
║ and https://apps.example.com/shop.Staging/, a call naming shop.Staging goes  ║
║ to Staging. If several environments share a host and the path doesn't say    ║
║ which one, the first listed is assumed. Give each environment a path that is ║
║ its own, or none: a path two environments share would match both.            ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                               ░▒▓█ NOTES █▓▒░                                ║
╟──────────────────────────────────────────────────────────────────────────────╢
║ * Nothing is sent anywhere except the probes to your own URLs and gh run     ║
║   list against your own repository.                                          ║
║ * Mac and Linux are what it's tested on. On Windows the probes use the curl  ║
║   that ships with Windows 10 and later; deploy times may show in UTC there.  ║
╟──────────────────────────────────────────────────────────────────────────────╢
║                          ░▒▓█ QUALITY CONTROL █▓▒░                           ║
╟──────────────────────────────────────────────────────────────────────────────╢
║    claude plugin test .                                                      ║
╟──────────────────────────────────────────────────────────────────────────────╢
║░▒▓█  bring your own envs  -  connect the VPN  -  restart after install  █▓▒░ ║
║ :·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:·:· ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

**[claude-mods](../README.md)** · [GitHub CLI](https://cli.github.com/)

</div>
