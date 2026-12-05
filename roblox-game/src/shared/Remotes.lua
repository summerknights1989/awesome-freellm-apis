--!strict
-- Remotes.lua
-- Creates / gets all RemoteEvents used between server and client.
-- Call Remotes.Init() on the server once at startup.
-- On the client, just call Remotes.Get() — the server creates them first.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = {}

local REMOTE_NAMES = {
	"BuyDropper",      -- client -> server: buy dropper by tier index
	"BuyUpgrade",      -- client -> server: buy upgrade by id
	"CollectCoins",    -- client -> server: collect banked coins
	"Rebirth",         -- client -> server: request rebirth
	"StatsUpdated",    -- server -> client: push updated stats
	"Notify",          -- server -> client: show notification text
	"PlotAssigned",    -- server -> client: tell client which plot is theirs
}

function Remotes.Init()
	local folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
		folder.Parent = ReplicatedStorage
	end

	for _, name in REMOTE_NAMES do
		if not folder:FindFirstChild(name) then
			local remote = Instance.new("RemoteEvent")
			remote.Name = name
			remote.Parent = folder
		end
	end
end

function Remotes.Get(name: string): RemoteEvent
	local folder = ReplicatedStorage:WaitForChild("Remotes", 10)
	assert(folder, "[Remotes] Remotes folder not found! Server must call Remotes.Init() first.")
	local remote = folder:WaitForChild(name, 10)
	assert(remote, "[Remotes] RemoteEvent '" .. name .. "' not found!")
	return remote :: RemoteEvent
end

return Remotes
