# Writing code like a human

Published scripts must read like a person in the scene wrote them, fast, for themselves. This file is how.

## Layout

- Tabs, never spaces.
- Single quotes. `'a'..b..'c'` with no spaces around `..`.
- One blank line between blocks, never two. No blank line right after `function(...)` or before `end`.
- Short one-line `if` when it fits: `if not hrp then return end`.
- `for k, v in t do` (generalized iteration) over `pairs`/`ipairs` when order does not matter.
- No trailing semicolons, no type annotations in published scripts, no `--!strict`.

## Names

- Short and local: `lp`, `ch`, `hrp`, `hum`, `cam`, `plrs`, `rs`, `uis`, `ws`, `cfg`, `st`, `fl`, `con`, `mk`, `rnd`, `tp`, `tgt`, `dist`, `vec`.
- Library methods short too: `win:tab`, `tab:sec`, `sec:toggle`, `sec:slider`, `sec:drop`, `sec:bind`, `mod:set`.
- `suc, res` for pcall results, `old` for the original of a hook, `i, gp` for input callbacks, `dt` for delta time.
- Never `playerCharacterHumanoidRootPart`, `handleInputBeganEvent`, `TargetSelectionModule`. If the name needs a sentence, the function is doing two things.

## Things that give away AI code

Remove all of these:

- Any comment. No `--`, no `--[[ ]]`, no section headers like `-- Services`, no banners, no "Made by".
- Emoji, box-drawing art, `print('[Script] Loaded successfully!')`.
- `local Services = {}` tables that just rename `game:GetService`.
- Defensive checks for things that cannot happen (`if typeof(Vector3) ~= 'table'`).
- `assert` and `error` with paragraph messages.
- Long `if ... elseif` chains where a lookup table does it.
- Over-split one-line helpers called once.
- Perfectly symmetric code where every module has the same five-function shape.
- Wrapper OOP (`Module.__index = Module`, `.new()`) for things that exist once.
- `task.wait()` loops where a signal exists.

## Things that read as human

- Executor fallbacks at the top, terse:
  `local cloneref = cloneref or function(o) return o end`
- `cloneref(game:GetService('Players'))` once, cached in a short local.
- `local suc, res = pcall(function() ... end)` and then `if not suc then return end`.
- Config as a flat table of short keys: `cfg = {fov = 120, smooth = 4, key = Enum.KeyCode.Q}`.
- State in one table: `st = {conns = {}, on = {}}`.
- Kill switch on reload: `if getgenv().x and getgenv().x.kill then getgenv().x.kill() end`.
- Hooks behind a versioned flag in `getgenv()` so a reload swaps handlers instead of stacking hooks.
- Modules in `do ... end` blocks with only what is shared declared outside.
- Numbers inline where they are obvious (`0.5`, `16`), named in `cfg` when someone will tune them.

## Example

Not this:

```lua
-- Services
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

-- Get the local player
local LocalPlayer = Players.LocalPlayer

-- Function to get the closest player to the mouse
local function getClosestPlayerToMouse()
    local closestPlayer = nil
    local shortestDistance = math.huge
    ...
end
```

This:

```lua
local plrs = cloneref(game:GetService('Players'))
local lp = plrs.LocalPlayer
local cam = workspace.CurrentCamera

local function near()
	local best, bd = nil, cfg.fov
	local m = uis:GetMouseLocation()
	for _, p in plrs:GetPlayers() do
		local h = p ~= lp and p.Character and p.Character:FindFirstChild('Head')
		if h then
			local v, on = cam:WorldToViewportPoint(h.Position)
			local d = on and (Vector2.new(v.X, v.Y) - m).Magnitude
			if d and d < bd then best, bd = h, d end
		end
	end
	return best
end
```

## Behavior rules

- No simulated key presses. Act through the game's own fields, methods, input tables and remotes.
- Every build-dependent value (remote names, upvalue indices, attribute names) sits in `cfg` and is checked before use.
- Everything a comment would have said (units, why a number is what it is, which build) goes in the README.
