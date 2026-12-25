# Shooters: Fearless and Voxel Wars

## Fearless

Measured 2026-12-10.

- Wallbang: shift the bullet origin up, left, right or forward. The learned origin limit is about 3.49 studs (the nominal 7 is not usable); 25 of 29 wall shots hit with 0 rejects. The server ack carries no reject reason.
- Materials decide penetration. Kasbah walls are two invisible 0.2-stud Concrete plates; a Medium gun passes at 0.34-0.44x damage. Beach walls are Cobblestone, which is not in the penetration table: 0 of 72.
- The server takes the eye position from the character, not from the reported view.
- Fire rate: the only check rejects when `shotTime - lastShotTime < fireInterval * 0.9`. The client stamps `shotTime`, bounded to [now - 1, now + 0.1]. Sustained ceiling is +11 %; an idle second can be spent as a back-dated burst (whether the server lag-compensates by `shotTime` is unknown).
- Anti-aim: the spin check constants exist but the spin check is a stub that never flags. The live rule is body-to-aim mismatch (78 degrees, 48 without a view report). Clamp the body yaw near the shot yaw for 0.3 s after firing.

## Voxel Wars

Place 78884249003161. Measured 2026-12-21 at about 206 ms ping.

- The server rejects shots whose reported view direction (`AimShare`, fed by the view frame) does not match the shot.
- Silent shots with a still camera: 1 of 78. With the view direction spoofed: about 21 of 89. Turning the real camera onto the target: about 23 of 44.
- Rifle cannot break reinforced or fortified walls (armor 20 / 45 against a peak of 20). Hills are Terrain with no voxel health. The server puts drilled voxels back.
