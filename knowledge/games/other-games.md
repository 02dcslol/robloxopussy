# Other games

## Hide & Block

Place 79899177267858. Measured 2026-12-18. No client-side anticheat; every check is on the server.

- Count only `info.hit == true` in the attack reply. The effect reply also comes for misses.
- Far hit: one position packet up to 3 blocks toward the target, attack 0.05 s later, then restore: hits up to 5.8 blocks (small sample).
- Teleport kill aura via desync: a virtual body moves in the state-send hook and the root part is faked onto it on Heartbeat, restored at `RenderPriority.First`. 24 of 24 hits up to 14 blocks.
- Flight is judged by height above ground: 8 blocks hovered 19 s clean, 10.8 and above snapped. Parking under the map gets "flying isn't allowed" and then a kick.
- Presents: the 2 s hold is timed server-side and range is checked server-side.
- Ranked matches kick on "unusual play"; a kick there is a queue ban. Never probe in ranked.

## Survive Your Ideas

Place 109001332046330. Measured 2026-12-10.

- The full word catalog is client-side: `require(ReplicatedStorage.Diary.DiaryCatalog).all()` returned 610 entries.
- The word preview does not validate words. The server maps an unknown word to the closest catalog entry.

## Any game: FE animations without animation ids

Measured 2026-12-21.

- Removing the limb `Motor6D` joints on the client while the humanoid is alive leaves the limbs client-owned and replicated; others see full health and normal walking. Cutting the Neck kills the character.
- It only works where the server accepts client deletions. `Workspace.RejectCharacterDeletions` set to Default means Enabled; in such places about 20 methods all left the limbs with the server. A Roblox announcement says the property is forced on in every game from 2027-01-12, which would end this method.

## Any game: sound without an asset id

Measured 2026-12-22 in Studio and published.

- Loop a 1/110 s `LoopRegion` of a built-in `rbxasset://sounds/...` file on an `AudioPlayer` and set `PlaybackSpeed = freq / 110`. Pitches 110-880 Hz came out within about 1 %.
- `AudioStreamWriter` refused with "not enabled" outside Studio.
