# Road to Area 51

Place 115862955981341. Measured 2026-12-20.

## Combat

- Silent aim: hook the gun class's `GetMousePosition` (find the class with `getgc` as a table holding both `GetMousePosition` and `__Activate`). The client raycasts from `FireOrigin` toward it and sends the hit. Hook `CalculateSpread` to return `Vector3.zero`.
- Aim Head first: the server crits on `Hit.Name == 'Head'`.
- Bullet hits are decided client-side by `getrenv()._G.Util.Ray.Bullet` inside `CreateBullet`; hooking it gives wallbang.
- Targets: `GunKernel.Damageable.GetAll()` covers mobs, pumps, power cells, crates and cows. Objective hit parts are invisible `CanQuery` hitboxes. Zombie health is the model attribute `HP` / `HPMax`, not the Humanoid.
- Shot packet: `CommandNetworker:FireServer(3, 'Activate', {bulletPack, Speed, Promises, R51Clip, Damage})`. The server ignores rewritten clip and damage (5000 came out as the normal 106.4).
- Infinite ammo: not possible. The server charges per bullet and refuses shots with nothing loaded and no reserve.
- Kill aura: melee swing rays can be redirected client-side, but the server checks melee distance. Only a teleport hop landed a ranged hit (36 m start, 75 damage).

## Movement and world

- The game rewrites WalkSpeed (`Parkour:Run`) and Lighting every frame; a dispatching `__newindex` hook scales or drops those writes.
- Stamina is the client table `getrenv()._G.Stamina {Value, Max, Exhausted}`; holding `Value = Max` works.
- Auto drive: write upvalue 3 of `Drive._axis` (the input table). It is recreated on every seat entry, so re-read it each tick. 0 to 15.7 in 4 s.
- Leash: workspace values `R51_LeftBehindDistance` 900 and `R51_LeftBehindTime` 10, server-side. A brief hop onto the truck bed every 5 s resets it.
- Pickups: corpse stash range capped server-side at about 25 studs (25 ok, 29 refused). Far `PackTake` and grab offsets were refused.
- Third person: use the game's own camera mode path, not a raw camera offset, or the viewmodel stays at the camera.
- Desync attempts sank the player into the road; removed.
