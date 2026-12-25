local name, ver = 'unknown', ''
local suc, res, res2 = pcall(function() return identifyexecutor() end)
if suc and res then name, ver = tostring(res), tostring(res2 or '') end

local env = getgenv and getgenv() or getfenv()
local want = {
	'getgenv', 'getrenv', 'getreg', 'getgc', 'filtergc', 'getloadedmodules', 'getscripts', 'getnilinstances',
	'getcallingscript', 'decompile', 'getscriptbytecode', 'hookfunction', 'replaceclosure', 'newcclosure',
	'iscclosure', 'islclosure', 'getproto', 'hookmetamethod', 'getrawmetatable', 'setreadonly', 'getnamecallmethod',
	'checkcaller', 'getconnections', 'firesignal', 'fireclickdetector', 'fireproximityprompt', 'firetouchinterest',
	'readfile', 'writefile', 'isfile', 'listfiles', 'makefolder', 'getcustomasset', 'loadstring', 'request',
	'gethui', 'cloneref', 'getthreadidentity', 'setthreadidentity', 'setfpscap', 'setclipboard', 'Drawing',
}

local has, miss = {}, {}
for _, k in want do
	local v = env[k]
	if v == nil then v = rawget(getfenv(), k) end
	if v == nil and debug[k] then v = debug[k] end
	table.insert(v ~= nil and has or miss, k)
end

print('executor: '..name..(ver ~= '' and ' '..ver or ''))
print('place: '..game.PlaceId..' v'..game.PlaceVersion)
print('has ('..#has..'): '..table.concat(has, ', '))
print('missing ('..#miss..'): '..(#miss > 0 and table.concat(miss, ', ') or 'none'))
