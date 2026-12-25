# Bypassing any game

No single script bypasses every Roblox game: each server checks different things with different limits. What does carry over is the procedure. Prism runs this on any new game, and it is how every gap in `bypasses.md` was found.

## 1. Recon (read only, nothing sent)

1. `game.PlaceId`, `game.PlaceVersion`, `identifyexecutor()`. Write them in the findings file; every number after this belongs to them.
2. Find the net layer. List remotes and who fires them:
   - `for _, v in game:GetDescendants() do if v:IsA('RemoteEvent') or v:IsA('RemoteFunction') or v:IsA('UnreliableRemoteEvent') then print(v:GetFullName()) end end`
   - Many games wrap remotes in one module (`Net`, `Remotes`, `CommandNetworker`). Find it with `filtergc` / `getgc(true)` for a table holding `FireServer`-calling closures, or by hooking `__namecall` for 10 s and logging method, remote and argument types.
3. Find the server's copy of you. Look for a snapshot or state remote coming back, an attribute the server sets on your character or player, or a replicated part. Without this you cannot tell a bypass from a local illusion.
4. Find the anticheat's own vocabulary. Search constants (`getconstants`) and decompiled client modules for words like `flag`, `kick`, `ban`, `cheat`, `exploit`, `setback`, `decoy`, `would`, `validate`, `check`, `MAX_`. Replay viewers and staff panels often ship the full check list to every client.
5. Check for a client-side anticheat script: a LocalScript that reads `WalkSpeed`, `Gravity`, `HipHeight`, CoreGui children, or calls a remote on a timer with your stats. If one exists, the dispatching `__index` / `__newindex` hooks in `executor.md` hand it the values it expects.
6. Check `Workspace` properties that decide what the client may do: `RejectCharacterDeletions`, `StreamingEnabled`, `SignalBehavior`, and whether the character's network owner is you (`root:GetNetworkOwner()` is server-only; test by moving the root and watching the server copy).

## 2. Classify each check

For every feature you want, find which side decides it:

| Decided by | Sign | What you can do |
|---|---|---|
| Client only | The client computes the result and sends it (hit part, damage, position) and the server takes it | Hook the client function that computes it |
| Server from client data | The server re-checks what you send against a limit | Measure the limit, stay under it |
| Server from its own data | Rewritten fields change nothing | Wall. Say so and stop |

Hooking the client computation is the strongest route when it exists (Road to Area 51 bullets). Spoofing the data the server trusts is next (Bedwars Move packet). Fighting a server-owned value is a waste of time (ammo, timers).

## 3. Measure

- Snap to the server position before each run.
- Change one variable at a time: speed, height, distance, rate.
- Bisect the limit: a clean value and a failing value, then halve the gap.
- Run each value at least three times and write the count.
- Count only server-confirmed outcomes: health it lowers, items it removes, `hit = true`, attributes it sets.
- Watch for delayed reactions: setbacks after a burst, kicks a minute later, ranked queue bans.
- Never probe in ranked or rated modes.

Typical shapes to expect (see `server-checks.md`): rate budget with burst, air time, height above ground, distance from server position, origin error, timestamp window, view-direction match, decoys.

## 4. Spend

- Stay a margin under every measured limit, not on it.
- One owner for the position packet. Every feature that offsets or holds it shares one budget, and lower-priority ones stand down.
- Prefer the game's own code path: its fields, methods, input tables, remotes. No simulated keys.
- Put every measured limit in `cfg` with the date in the findings file.

## 5. Write it down

Add the game to `knowledge/games/` with place id, date, each check, the measured limit with sample size, what was spent, and the walls. Add each gap to `bypasses.md`.

## Universal hooks worth installing on any game

These are generic and safe to start from; each one still needs the game's names filled in from recon:

- `__namecall` dispatcher with layers (log, edit, drop outgoing remotes).
- `__index` / `__newindex` dispatcher for properties a client anticheat reads or the game rewrites.
- Table-field proxy for per-frame writes to Lua tables.
- Heartbeat/RenderStep desync pair for server-trusted physics.
- Server-position tracker from whatever the game sends back, with a client-to-server gap readout.

The template in `templates/script.luau` already carries the `__namecall` dispatcher, the reload kill switch and the versioned hook flag.
