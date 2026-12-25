# Executor runtime

What the scripts in this repo rely on, and the traps found while using it. Check your executor's own docs before assuming a global exists; `identifyexecutor()` tells you which one you are on.

## Globals used

| Group | Functions |
|---|---|
| Environments | `getgenv`, `getrenv`, `getreg`, `shared` |
| Garbage collector | `getgc`, `filtergc` (not on every executor) |
| Scripts | `getloadedmodules`, `getscripts`, `getnilinstances`, `getcallingscript`, `decompile`, `getscriptbytecode` |
| Closures | `hookfunction` / `replaceclosure`, `newcclosure`, `iscclosure`, `islclosure`, `getproto` |
| Upvalues and constants | `getupvalue(s)`, `setupvalue`, `getconstants`, `setconstants` |
| Metatables | `hookmetamethod`, `getrawmetatable`, `setreadonly`, `isreadonly`, `make_writeable`, `getnamecallmethod`, `setnamecallmethod`, `checkcaller` |
| Signals | `getconnections`, `firesignal`, `fireclickdetector`, `fireproximityprompt`, `firetouchinterest` |
| Files | `readfile`, `writefile`, `isfile`, `listfiles`, `makefolder`, `getcustomasset` |
| Misc | `loadstring`, `request`, `gethui`, `cloneref`, `compareinstances`, `get/setthreadidentity`, `setfpscap`, `setclipboard`, `Drawing` |

## The game's environment

- The game's `_G` is `getrenv()._G`. The executor's own `_G` is a different table. Game-wide helpers (for example a `Util` table) live in the game's one.
- Game modules are reachable without `require` by walking `getgc(true)` / `filtergc` for tables that carry a known pair of keys (for example a table with both `GetMousePosition` and `__Activate` is a gun class).
- `debug.getupvalue(fn, i)` indices are per game build. Store them in the config table with the date, and validate the type you get back.

## Traps (measured)

- **Capability drop after a game closure.** Calling any game function from your thread gives the thread the game script's capabilities until it yields. Touching an instance inside a protected ScreenGui (or anything under `gethui()`) afterwards throws "lacking capability Plugin". `task.wait()` restores it; `coroutine.wrap` does not isolate it; `task.spawn` does. Run game calls on `task.spawn` threads, and touch your GUI from its own RenderStepped connection, never after a game call in the same callback.
- **200 locals per function.** Luau allows 200 locals in one function, including the main chunk. A big single-file script hits "Out of local registers when trying to allocate X". Put new modules inside `do ... end` blocks and keep shared helpers as fields of a state table.
- **`getgc(true)` on a timer** ran the client out of memory ("not enough memory"). Scan once, or use `filtergc` with a tight filter.
- **Decompiling game-wide** crashed the client. Decompile single modules, with a yield between them.
- **Hooks survive reloads.** Install hooks once per session behind a flag in `getgenv()` with a version number, and let a reload swap the handler, not stack a second hook.
- **Executor MCP / bridge down.** If an executor's tool bridge refuses, many executors also answer the same JSON-RPC over a local HTTP port; check your executor's docs.

## Patterns

- **Hook layers on `__namecall`.** One `hookmetamethod(game, '__namecall', ...)` that dispatches to a list of small handlers keyed by remote, so features can be added and removed without re-hooking. Use `checkcaller()` to skip your own calls.
- **Dispatching `__newindex`.** When the game rewrites a property every frame (WalkSpeed, Lighting), one `__newindex` hook with a table of per-key handlers can scale or drop those writes.
- **Table-field proxy.** When the game writes every frame to a field of a Lua table (not an Instance), replace that field with a proxy table whose `__index` forwards to the real object and whose `__newindex` drops the keys you are forcing. Keep the real object on the side.
- **Render-step ordering.** `RunService:BindToRenderStep(name, Enum.RenderPriority.Last.Value + 100, fn)` runs before RenderStepped handlers of the next frame, so it sees the last writer of the previous frame. Use it to measure who overwrites what.
- **Desync.** Fake the root part onto a virtual position on Heartbeat (what replicates), restore it at `RenderPriority.First` (what you see). Works where the server trusts client physics; check each game's movement rules first.
