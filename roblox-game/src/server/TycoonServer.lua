--!strict
-- TycoonServer.lua
-- Core game logic: dropper ticking, buying, collecting, rebirth.
-- This is the "brain" of the game.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))
local DataManager = require(script.Parent:WaitForChild("DataManager"))
local PlotManager = require(script.Parent:WaitForChild("PlotManager"))

local TycoonServer = {}

--// Send updated stats to a player
local function PushStats(player: Player)
	local data = DataManager.Get(player)
	if not data then return end

	local stats = {
		Coins = data.Coins,
		BankedCoins = data.BankedCoins,
		TotalCoins = data.TotalCoins,
		Rebirths = data.Rebirths,
		Multiplier = Config.GetTotalMultiplier(data),
		Droppers = data.Droppers,
		Upgrades = data.Upgrades,
		RebirthCost = Config.GetRebirthCost(data.Rebirths),
	}

	Remotes.Get("StatsUpdated"):FireClient(player, stats)
end

--// Notify a player with a message
local function Notify(player: Player, message: string, isError: boolean?)
	Remotes.Get("Notify"):FireClient(player, message, isError or false)
end

--// Handle buying a dropper
local function OnBuyDropper(player: Player, tierIndex: number)
	local data = DataManager.Get(player)
	if not data then return end

	tierIndex = tonumber(tierIndex)
	if not tierIndex or tierIndex < 1 or tierIndex > #Config.DROPPER_TIERS then
		Notify(player, "Invalid dropper!", true)
		return
	end

	local tier = Config.DROPPER_TIERS[tierIndex]
	if DataManager.SpendCoins(player, tier.Cost) then
		data.Droppers[tierIndex] = (data.Droppers[tierIndex] or 0) + 1
		PlotManager.SpawnDropper(player, tierIndex)
		Notify(player, "Bought " .. tier.Name .. "!", false)
		PushStats(player)
	else
		Notify(player, "Not enough coins! Need " .. tier.Cost, true)
	end
end

--// Handle buying an upgrade
local function OnBuyUpgrade(player: Player, upgradeId: string)
	local data = DataManager.Get(player)
	if not data then return end

	local cost = Config.GetUpgradeCost(upgradeId, data.Upgrades[upgradeId] or 0)
	if not cost then
		Notify(player, "Max level reached!", true)
		return
	end

	if DataManager.SpendCoins(player, cost) then
		data.Upgrades[upgradeId] = (data.Upgrades[upgradeId] or 0) + 1
		local upgrade = Config.UPGRADES[upgradeId]
		Notify(player, "Upgraded " .. upgrade.Name .. "!", false)
		PushStats(player)
	else
		Notify(player, "Not enough coins! Need " .. cost, true)
	end
end

--// Handle collecting banked coins
local function OnCollectCoins(player: Player)
	local data = DataManager.Get(player)
	if not data then return end

	if data.BankedCoins <= 0 then
		Notify(player, "No coins to collect yet!", true)
		return
	end

	local amount = data.BankedCoins
	data.BankedCoins = 0
	DataManager.AddCoins(player, amount)
	Notify(player, "Collected " .. amount .. " coins! 💰", false)
	PushStats(player)
end

--// Handle rebirth
local function OnRebirth(player: Player)
	local data = DataManager.Get(player)
	if not data then return end

	local cost = Config.GetRebirthCost(data.Rebirths)
	if data.Coins < cost then
		Notify(player, "Need " .. cost .. " coins to rebirth!", true)
		return
	end

	-- Reset progress but keep rebirth multiplier
	data.Coins = Config.STARTING_COINS
	data.BankedCoins = 0
	data.Droppers = {}
	data.Upgrades = { Multiplier = 0, Speed = 0, Collector = 0 }
	data.Rebirths += 1

	-- Clear dropper visuals
	local plot = PlotManager.GetPlot(player)
	if plot then
		local droppers = plot:FindFirstChild("Droppers")
		if droppers then droppers:ClearAllChildren() end
	end

	Notify(player, "🎉 REBIRTH! You now earn " .. Config.GetTotalMultiplier(data) .. "x coins!", false)
	PushStats(player)
end

--// Dropper tick loop — generates coins for all players
local function StartDropperLoop()
	task.spawn(function()
		while true do
			for _, player in Players:GetPlayers() do
				local data = DataManager.Get(player)
				if data then
					-- Calculate income from all droppers
					-- Note: DataStore may return string keys, so tonumber() everything
					local income = 0
					for tierIndexRaw, count in data.Droppers do
						local tierIndex = tonumber(tierIndexRaw)
						local tier = tierIndex and Config.DROPPER_TIERS[tierIndex]
						if tier then
							income += tier.Value * (tonumber(count) or 0)
						end
					end

					if income > 0 then
						local multiplier = Config.GetTotalMultiplier(data)
						local earned = math.floor(income * multiplier)
						data.BankedCoins += earned

						-- Auto-collector: if owned, collect immediately
						if (data.Upgrades.Collector or 0) > 0 then
							local collectAmount = data.BankedCoins
							data.BankedCoins = 0
							DataManager.AddCoins(player, collectAmount)
						end

						PushStats(player)
					end
				end
			end

			-- Wait based on fastest dropper speed (use 1s tick, income scales)
			task.wait(1)
		end
	end)
end

--// Setup leaderboard (the classic Roblox leaderboard)
local function SetupLeaderboard(player: Player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player

	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Value = 0
	coins.Parent = leaderstats

	local rebirths = Instance.new("IntValue")
	rebirths.Name = "Rebirths"
	rebirths.Value = 0
	rebirths.Parent = leaderstats

	-- Sync leaderboard values periodically
	task.spawn(function()
		while player.Parent do
			local data = DataManager.Get(player)
			if data then
				coins.Value = data.Coins
				rebirths.Value = data.Rebirths
			end
			task.wait(1)
		end
	end)
end

--// Initialize the server
function TycoonServer.Init()
	Remotes.Init()
	PlotManager.Init()
	DataManager.StartAutoSave()

	-- Connect RemoteEvents
	Remotes.Get("BuyDropper").OnServerEvent:Connect(OnBuyDropper)
	Remotes.Get("BuyUpgrade").OnServerEvent:Connect(OnBuyUpgrade)
	Remotes.Get("CollectCoins").OnServerEvent:Connect(OnCollectCoins)
	Remotes.Get("Rebirth").OnServerEvent:Connect(OnRebirth)

	-- Player join/leave
	Players.PlayerAdded:Connect(function(player: Player)
		DataManager.LoadPlayer(player)
		SetupLeaderboard(player)

		local plot = PlotManager.AssignPlot(player)
		if plot then
			-- Teleport player to their plot spawn
			local spawn = plot:FindFirstChild("Spawn")
			if spawn then
				player.RespawnLocation = spawn
			end
			Remotes.Get("PlotAssigned"):FireClient(player, plot.Name)
		end

		-- Restore droppers from saved data
		local data = DataManager.Get(player)
		if data then
			for tierIndexRaw, count in data.Droppers do
				local tierIndex = tonumber(tierIndexRaw)
				local n = tonumber(count) or 0
				if tierIndex then
					for _ = 1, n do
						PlotManager.SpawnDropper(player, tierIndex)
					end
				end
			end
		end

		PushStats(player)
		Notify(player, "Welcome to " .. Config.GAME_NAME .. "! Buy a dropper to start earning! 💰", false)
	end)

	Players.PlayerRemoving:Connect(function(player: Player)
		DataManager.SavePlayer(player)
		PlotManager.ReleasePlot(player)
		DataManager.RemovePlayer(player)
	end)

	StartDropperLoop()
	print("[TycoonServer] " .. Config.GAME_NAME .. " server started!")
end

return TycoonServer
