# Bypasses

Every gap below was measured on the game and date named. Nothing here is a general Roblox bypass: each one is a specific server check and the specific room it leaves. Re-measure after a game update.

Roblox's own client anticheat (Hyperion) is not covered. Nothing about it was measured for this repo, so nothing about it is claimed. Executor scripts here run inside whatever the executor already provides.

## Movement

| Game | Check | Bypass | Measured |
|---|---|---|---|
| 1.8 Bedwars | Leaky-bucket movement budget, about 0.55 blocks/tick + about 13 blocks burst | Burst at 1.0 blocks/tick, decay (0.977 per tick) to a 0.5 floor; governor 0.5 + 11 burst refilled by hovering | 67.7 blocks in 10 s, 0 visible setbacks |
| 1.8 Bedwars | Air time: teleport about 5.5 s after leaving ground, on-ground bit ignored | Stand 4 ticks on a real block top every 4 s | 24 s hover, 0 setbacks |
| 1.8 Bedwars | Fall damage from fall packets | Send the first 2.5 blocks of the fall, hold the rest; for void, hold the drop packets until the rescue | 0 damage |
| 1.8 Bedwars | Step height | Write the game's own physics step-height field | 1-block steps, no setback |
| 1.8 Bedwars | Gravity freezes | Factor at or above 1 only (1.5 and 2.0 clean; 0.5 and 0.8 froze) | 20 s runs |
| 1.8 Bedwars | Spider: constant climb and chained air kicks flag | One ground kick sized to the wall (at most 1.3) | clean |
| Hide & Block | Flight judged as height above ground | Cap the hover height at 8 blocks (10.8+ snaps) | 19 s clean |
| Hide & Block | Server keeps its own position, pulls back fast moves | Desync: virtual body in the state-send hook, root faked on Heartbeat, restored at `RenderPriority.First` | 24/24 hits up to 14 blocks |
| Road to Area 51 | Leash: 900 studs / 10 s behind the truck | Hop onto the truck bed every 5 s; revert the server pull next Heartbeat and drop the warning text | 30 s at 1000 studs, no pull |
| Road to Area 51 | Game rewrites WalkSpeed every frame | Dispatching `__newindex` hook scales the write | works |

## Combat

| Game | Check | Bypass | Measured |
|---|---|---|---|
| 1.8 Bedwars | Reach judged from the server's copy of your position | Offset the Move packet toward the target; Dodge and FakeLag stand down meanwhile | hits at 5.7-6.2 blocks, 32/32 |
| 1.8 Bedwars | Decoy targets (`decoyhit`, `decoytrack`) | Filter decoys before targeting; keep real filler bots only on request | not measured |
| 1.8 Bedwars | Bed break through cover | Put the server eye (Move offset) inside the top half of the bed cell | works; rotation alone reverts |
| Hide & Block | Hit range | One 3-block position packet toward the target, attack 0.05 s later, restore | hits to 5.8 blocks |
| Fearless | Shot origin vs character eye | Shift the origin within about 3.49 studs | 25/29 wall shots hit, 0 rejects |
| Fearless | Fire rate: gap >= 0.9 x interval on client-stamped shot time | Fire at the 0.9 gap; back-date up to the window for a burst | +11 % sustained |
| Fearless | Body-to-aim mismatch (78 degrees) | Clamp body yaw to within 40 degrees of the shot yaw for 0.3 s after firing; spin the rest of the time | 562 deg/s spin, continuous |
| Voxel Wars | Reported view direction must match the shot | Spoof `AimShare` along with the shot, or turn the real camera | 1/78 still, 21/89 spoofed, 23/44 camera |
| Road to Area 51 | Bullet hit decided client-side | Hook `Util.Ray.Bullet` for wallbang; hook `GetMousePosition` for silent aim; aim Head for crits | redirect verified on the gun object |

## Pickups and items

| Game | Check | Bypass | Measured |
|---|---|---|---|
| 1.8 Bedwars | Pickup from the server position, radius under 3 blocks | Offset Move x/z toward the drop, 0.5/tick, budget 6, ease back | 4 pickups at 3.2-4.9 blocks |
| 1.8 Bedwars | Shop needs no GUI | Buy within the 8-block server radius directly | works |
| Road to Area 51 | Stash range about 25 studs | Stay inside 24 studs | 25 ok, 29 refused |

## Walls found (not bypassable as measured)

- Server-owned ammo and damage (Road to Area 51): rewritten fields are ignored.
- Server-timed holds (Hide & Block presents).
- Melee distance (Road to Area 51): only a teleport hop landed.
- Impenetrable materials (Fearless Cobblestone, Voxel Wars reinforced walls).
- Air parking under the map (Hide & Block): kick.
- Character deletions where `RejectCharacterDeletions` is on.

## Rules that keep bypasses alive

- One movement budget per game. Features that touch the position packet share it and must yield to each other.
- Snap to the server position before and after each test.
- Never probe in ranked or rated modes.
- A "no setback" result with a rubberband-hiding mode on means "none visible", not "none".
