# How Roblox game servers check you

Patterns seen across several games. Every number belongs to the game and date named in `knowledge/games/`; here they only show the shape of the check.

## Method

1. Find the server's copy of you. Many games send it back (a snapshot remote, an attribute, a replicated part). Compare it with your local position before and after every movement test.
2. Start every test synced: snap the client to the server position first. An unsynced test once showed "nothing above 0.3 blocks/tick is accepted", which was false.
3. Count only what the server confirms: health it lowers, attributes it sets, items it removes, a `hit = true` field. A hit effect or a reply packet can arrive for misses too.
4. Treat a growing client-to-server gap as a flag, even with no visible setback.
5. Report the sample size. Three clean runs is three clean runs.

## Common check shapes

| Shape | What it looks like | How it was spent |
|---|---|---|
| Movement rate budget | A leaky bucket: a sustained rate plus a burst. Going over gets a setback after the burst runs out, not on the first fast move. | Burst, then decay to the sustained rate; refill by standing still. |
| Air time | A hover gets teleported down after a few seconds, whatever on-ground bit you send. The server derives ground from its own world. | Touch a real block top for a few ticks on a timer. |
| Flight height | Judged as height above the ground under you. Low hovers pass, high ones snap. | Cap the height. |
| Bogus move | A move far off the last accepted position locks all movement for a while. | Never send one. |
| Reach / melee distance | Judged from the server's copy of your position, not the client's. | Offset the position packet toward the target within the movement budget. |
| Shot origin | The server compares the bullet origin with the character's eye; a few studs of error are allowed. | Shift the origin inside that limit for wallbang. |
| Fire rate | A minimum gap between client-stamped shot times, with the timestamp bounded to a window around server time. | Fire at the gap ceiling; back-date shots inside the window for a burst. |
| View direction | The server checks that your reported aim direction matches the shot. | Spoof the reported view direction too, not only the shot. |
| Owned resources | Ammo, currency, cooldowns live on the server; rewritten packet fields are ignored. | Usually not spendable. Say so. |
| Timed actions | Hold-to-open prompts and channels timed on the server. | Not skippable; only automatable. |
| Proximity | Prompt and pickup range checked server-side from the server position. | Teleport hop within the movement budget, or a position offset. |
| Staff tools | Decoy targets for kill aura, would-ban lists, replay review. | Filter decoys before targeting; avoid patterns a replay shows. |

## Things that broke other features

- Two features that both offset or hold the position packet cancel each other and drain the shared movement budget. One must stand down while the other works.
- Dropping position packets mid-fall to fake a fall gave setbacks once another feature also dropped packets.
- Probing limits in ranked or rated modes earned kicks and queue bans. Probe in casual lobbies only.
