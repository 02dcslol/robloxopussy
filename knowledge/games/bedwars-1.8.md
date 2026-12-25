# 1.8 Bedwars (Skypixel Minigames)

Place 127823563508219. Measured 2026-12-03 to 2026-12-06. Upvalue indices and names are per build.

## Network

- Movement goes out as a Move packet through the game's net layer; position x at offset 0 and z at offset 8 of the payload. Spoof through a `__namecall` layer.
- `Remotes.Snapshot` returns the server's position for you: f64 UserId, then f32 x/y/z at +8/+12/+16, 31-byte entries. This is the check that a spoof was accepted.
- `UIState.set` sends `Inv.act('ui', list)`: the server knows which UI is open. Never call it from a feature.
- Queue: `Inv.act('play', mode)` with solo / doubles / threes / fours. Hub lobby is `Map.HUB` with match state `lobby`.

## Server checks

- The check names (27) are the replay viewer's label table, reachable through `ReplayView.open` upvalues. They include `decoyhit`, `decoytrack` (decoy targets against kill aura) and `wouldban`. Staff tools in `Shared.DevSpec`: decoy spawner, would-ban list, review queue, replays with flags.
- Movement: leaky bucket of about 0.55 blocks/tick plus about 13 blocks of burst. 1.0 and 1.5 blocks/tick were set back after about 28 blocks. A move more than 12 blocks off locks all moves for about 18 s.
- Air time: a still hover is teleported about 5.5 s after leaving ground (4 runs, 5.43-5.86 s). The on-ground bit does not reset it. Four ticks standing on a real block top every 4 s does (24 s, 0 setbacks).
- Building: the server derives the place target from its own raycast, so only face-adjacent placement works. A block in open air is impossible by rule.

## Features that worked live

| Feature | Route | Measured |
|---|---|---|
| Fly | Burst 1.0 decaying to 0.5 blocks/tick, ground touch every ~4 s, governor (0.5 + 11 burst) | 67.7 blocks in 10 s, 0 visible setbacks |
| Reach | Move-packet offset toward the kill aura target | hits at flat 5.7-6.2 blocks, 32/32, 0 setbacks |
| ItemReach | Move-packet x/z offset toward drops, 0.5/tick, budget 6. Pickup is server-side from your server position; natural radius under 3 blocks. Drop table is `debug.getupvalue(Drops.resync, 1)` | 4 pickups at 3.2-4.9 blocks |
| AntiVoid | Hold the void-drop packets until the client rescue | 0 damage |
| Dodge | Move offset away from the nearest enemy on enemy swing (`Others.event`) or Health drop | 3-block snaps accepted; the first hit always lands |
| Step | The game's own physics step-height field | 1-block steps, no setback |
| Shop buy | No GUI needed; server radius 8 blocks | works |
| Bed break through cover | Server eye (Move offset) inside the top half of the bed cell | works; rotation alone always reverted |

## Rules between features

Reach, Dodge, FakeLag and ItemReach all spend the same movement budget. While Reach has a kill aura target, Dodge stands down and FakeLag releases.

## Client facts

- Entity id > 0 is a real player (UserId); id < 0 is a server filler bot (`ReplicatedStorage.Bots`, attribute `Plan`) or a mob. Filler bots play for real.
- On hit, the controller multiplies motion by 0.6 and stops sprinting.
- The game rewrites name tag `AlwaysOnTop` / `MaxDistance` every frame after your RenderStepped; override with a table-field proxy on the tag's `gui` field.
- Gravity factor below 1 got server freezes; 1.5 and 2.0 were clean.
