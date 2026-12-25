local cloneref = cloneref or function(o) return o end
local gethui = gethui or function() return cloneref(game:GetService('CoreGui')) end
local isfile = isfile or function(f)
	local suc, res = pcall(readfile, f)
	return suc and res ~= nil
end

local plrs = cloneref(game:GetService('Players'))
local rs = cloneref(game:GetService('RunService'))
local uis = cloneref(game:GetService('UserInputService'))
local lp = plrs.LocalPlayer

local cfg = {
	place = 0,
	ver = 1,
}

local env = getgenv()
if env.prism and env.prism.kill then env.prism.kill() end

local st = {conns = {}, hooks = env.prismHooks or {}, on = {}}
env.prismHooks = st.hooks

local function con(sig, fn)
	local c = sig:Connect(fn)
	table.insert(st.conns, c)
	return c
end

local function mk(cls, props, par)
	local o = Instance.new(cls)
	for k, v in props do o[k] = v end
	o.Parent = par
	return o
end

local gui = mk('ScreenGui', {Name = tostring(math.random(1e6, 9e6)), ResetOnSpawn = false}, gethui())

do
	if game.PlaceId ~= cfg.place and cfg.place ~= 0 then
		warn('prism: wrong place '..game.PlaceId)
	end
end

do
	if not st.hooks.nc or st.hooks.ver ~= cfg.ver then
		st.hooks.ver = cfg.ver
		st.hooks.layers = st.hooks.layers or {}
		if not st.hooks.nc then
			local old
			old = hookmetamethod(game, '__namecall', newcclosure(function(self, ...)
				if not checkcaller() then
					local m = getnamecallmethod()
					for _, f in st.hooks.layers do
						local suc, res = pcall(f, self, m, ...)
						if suc and res == false then return end
					end
				end
				return old(self, ...)
			end))
			st.hooks.nc = old
		end
	end
	table.clear(st.hooks.layers)
end

do
	local keys = {}
	con(uis.InputBegan, function(i, gp)
		if gp then return end
		local k = keys[i.KeyCode]
		if k then
			st.on[k] = not st.on[k]
		end
	end)
	st.keys = keys
end

con(rs.RenderStepped, function(dt)
	local ch = lp.Character
	local hrp = ch and ch:FindFirstChild('HumanoidRootPart')
	st.hrp = hrp
	st.dt = dt
end)

env.prism = {
	kill = function()
		for _, c in st.conns do c:Disconnect() end
		table.clear(st.conns)
		table.clear(st.hooks.layers)
		gui:Destroy()
		env.prism = nil
	end,
}
