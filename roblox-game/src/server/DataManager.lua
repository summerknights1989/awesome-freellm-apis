--!strict
-- DataManager.lua
-- Handles player data: loading, saving, and defaults.
-- Uses DataStoreService so progress persists between sessions.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")

local Config = require(game.ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local DataManager = {}

local dataStore = DataStoreService:GetDataStore(Config.DATASTORE_NAME)
local playerData: { [Player]: any } = {}

--// Default data for new players
local function GetDefaultData()
	return {
		Coins = Config.STARTING_COINS,
		TotalCoins = 0, -- lifetime earned (for stats)
		Rebirths = 0,
		Droppers = {}, -- { [tierIndex] = count }
		Upgrades = {
			Multiplier = 0,
			Speed = 0,
			Collector = 0,
		},
		BankedCoins = 0, -- coins generated but not yet collected
	}
end

--// Load data when player joins
function DataManager.LoadPlayer(player: Player)
	local userId = player.UserId
	local key = "player_" .. userId

	local success, savedData = pcall(function()
		return dataStore:GetAsync(key)
	end)

	if success and savedData then
		-- Merge saved data with defaults (in case we added new fields)
		local defaults = GetDefaultData()
		for k, v in defaults do
			if savedData[k] == nil then
				savedData[k] = v
			end
		end
		playerData[player] = savedData
		print("[DataManager] Loaded data for " .. player.Name)
	else
		if not success then
			warn("[DataManager] Failed to load data for " .. player.Name .. ": " .. tostring(savedData))
		end
		playerData[player] = GetDefaultData()
		print("[DataManager] New player data for " .. player.Name)
	end
end

--// Save data when player leaves (and periodically)
function DataManager.SavePlayer(player: Player)
	local data = playerData[player]
	if not data then return end

	local key = "player_" .. player.UserId
	local success, err = pcall(function()
		dataStore:SetAsync(key, data)
	end)

	if success then
		print("[DataManager] Saved data for " .. player.Name)
	else
		warn("[DataManager] Failed to save data for " .. player.Name .. ": " .. tostring(err))
	end
end

--// Get data for a player
function DataManager.Get(player: Player): any
	return playerData[player]
end

--// Add coins (with total tracking)
function DataManager.AddCoins(player: Player, amount: number)
	local data = playerData[player]
	if not data then return end
	data.Coins += amount
	data.TotalCoins += amount
end

--// Remove coins (returns true if successful)
function DataManager.SpendCoins(player: Player, amount: number): boolean
	local data = playerData[player]
	if not data then return false end
	if data.Coins < amount then return false end
	data.Coins -= amount
	return true
end

--// Cleanup when player leaves
function DataManager.RemovePlayer(player: Player)
	playerData[player] = nil
end

--// Auto-save all players every 2 minutes
function DataManager.StartAutoSave()
	task.spawn(function()
		while true do
			task.wait(120)
			for _, player in Players:GetPlayers() do
				DataManager.SavePlayer(player)
			end
		end
	end)
end

return DataManager
