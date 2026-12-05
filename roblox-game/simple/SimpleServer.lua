--!strict
-- SimpleServer.lua — Coin Rush Tycoon (ALL-IN-ONE Server Script)
-- ================================================================
-- HOW TO USE:
--   1. In Roblox Studio, go to ServerScriptService
--   2. Click + → Script (NOT ModuleScript!)
--   3. Delete the print("Hello world!") line
--   4. Paste this ENTIRE file into that Script
--   5. Done! No other server scripts needed.
--
-- This one file contains everything: config, saving, plots, game logic.
-- ================================================================

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")
local Workspace = game:GetService("Workspace")

--// ===================== CONFIG (edit balance here) =====================
local Config = {
	GAME_NAME = "Coin Rush Tycoon",
	STARTING_COINS = 50,
	MAX_PLOTS = 8,
	PLOT_SPACING = 60,
	DROP_INTERVAL = 2,
	DROPPER_TIERS = {
		{ Name = "Wooden Dropper",  Cost = 50,    Value = 1,  Color = Color3.fromRGB(139, 69, 19) },
		{ Name = "Stone Dropper",   Cost = 250,   Value = 3,  Color = Color3.fromRGB(128, 128, 128) },
		{ Name = "Iron Dropper",    Cost = 1000,  Value = 8,  Color = Color3.fromRGB(192, 192, 192) },
		{ Name = "Gold Dropper",    Cost = 5000,  Value = 20, Color = Color3.fromRGB(255, 215, 0) },
		{ Name = "Diamond Dropper", Cost = 25000, Value = 50, Color = Color3.fromRGB(100, 200, 255) },
		{ Name = "Void Dropper",    Cost = 100000, Value = 150, Color = Color3.fromRGB(150, 0, 255) },
	},
	UPGRADES = {
		Multiplier = { Name = "Coin Multiplier", BaseCost = 500, CostMultiplier = 1.8, MaxLevel = 20 },
		Speed = { Name = "Dropper Speed", BaseCost = 400, CostMultiplier = 1.7, MaxLevel = 10 },
		Collector = { Name = "Auto Collector", BaseCost = 2000, CostMultiplier = 2.0, MaxLevel = 5 },
	},
	REBIRTH = { BaseCost = 10000, CostMultiplier = 3, MultiplierGain = 1 },
	DATASTORE_NAME = "CoinRushTycoon_v1",
}

local function GetUpgradeCost(upgradeId: string, currentLevel: number): number?
	local upgrade = Config.UPGRADES[upgradeId]
	if not upgrade then return nil end
	if currentLevel >= upgrade.MaxLevel then return nil end
	return math.floor(upgrade.BaseCost * (upgrade.CostMultiplier ^ currentLevel))
end

local function GetRebirthCost(rebirths: number): number
	return math.floor(Config.REBIRTH.BaseCost * (Config.REBIRTH.CostMultiplier ^ rebirths))
end

local function GetTotalMultiplier(data: any): number
	local mult = 1
	mult += (data.Upgrades.Multiplier or 0) * 0.5
	mult += (data.Rebirths or 0) * Config.REBIRTH.MultiplierGain
	return mult
end

--// ===================== REMOTES =====================
local function CreateRemotes()
	local folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
		folder.Parent = ReplicatedStorage
	end
	local names = { "BuyDropper", "BuyUpgrade", "CollectCoins", "Rebirth", "StatsUpdated", "Notify", "PlotAssigned" }
	for _, name in names do
		if not folder:FindFirstChild(name) then
			local r = Instance.new("RemoteEvent")
			r.Name = name
			r.Parent = folder
		end
	end
end

local function GetRemote(name: string): RemoteEvent
	return ReplicatedStorage:WaitForChild("Remotes"):WaitForChild(name) :: RemoteEvent
end

--// ===================== DATA MANAGER =====================
local dataStore = DataStoreService:GetDataStore(Config.DATASTORE_NAME)
local playerData: { [Player]: any } = {}

local function GetDefaultData()
	return {
		Coins = Config.STARTING_COINS,
		TotalCoins = 0,
		Rebirths = 0,
		Droppers = {},
		Upgrades = { Multiplier = 0, Speed = 0, Collector = 0 },
		BankedCoins = 0,
	}
end

local function LoadPlayer(player: Player)
	local key = "player_" .. player.UserId
	local success, savedData = pcall(function()
		return dataStore:GetAsync(key)
	end)
	if success and savedData then
		local defaults = GetDefaultData()
		for k, v in defaults do
			if savedData[k] == nil then savedData[k] = v end
		end
		playerData[player] = savedData
		print("[CoinRush] Loaded data for " .. player.Name)
	else
		playerData[player] = GetDefaultData()
		print("[CoinRush] New player: " .. player.Name)
	end
end

local function SavePlayer(player: Player)
	local data = playerData[player]
	if not data then return end
	pcall(function()
		dataStore:SetAsync("player_" .. player.UserId, data)
	end)
end

local function AddCoins(player: Player, amount: number)
	local data = playerData[player]
	if not data then return end
	data.Coins += amount
	data.TotalCoins += amount
end

local function SpendCoins(player: Player, amount: number): boolean
	local data = playerData[player]
	if not data then return false end
	if data.Coins < amount then return false end
	data.Coins -= amount
	return true
end

-- Auto-save every 2 minutes
task.spawn(function()
	while true do
		task.wait(120)
		for _, p in Players:GetPlayers() do SavePlayer(p) end
	end
end)

--// ===================== PLOT MANAGER =====================
local plots: { [Player]: Model } = {}
local availablePlots: { number } = {}
local PLOT_SIZE = Vector3.new(40, 1, 40)
local PLOT_COLORS = {
	Color3.fromRGB(85, 170, 255), Color3.fromRGB(255, 85, 85),
	Color3.fromRGB(85, 255, 127), Color3.fromRGB(255, 200, 85),
	Color3.fromRGB(200, 85, 255), Color3.fromRGB(255, 127, 200),
	Color3.fromRGB(85, 255, 255), Color3.fromRGB(255, 140, 0),
}

local function CreatePlot(index: number): Model
	local plot = Instance.new("Model")
	plot.Name = "Plot_" .. (index + 1)
	local offsetX = index * Config.PLOT_SPACING
	local basePos = Vector3.new(offsetX, 0, 0)

	local base = Instance.new("Part")
	base.Name = "Baseplate"
	base.Size = PLOT_SIZE
	base.Position = basePos + Vector3.new(0, 0.5, 0)
	base.Anchored = true
	base.Color = PLOT_COLORS[(index % #PLOT_COLORS) + 1]
	base.Material = Enum.Material.SmoothPlastic
	base.Parent = plot

	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "Spawn"
	spawn.Size = Vector3.new(6, 1, 6)
	spawn.Position = basePos + Vector3.new(0, 1.5, 15)
	spawn.Anchored = true
	spawn.Color = Color3.fromRGB(255, 255, 255)
	spawn.Material = Enum.Material.Neon
	spawn.Neutral = true
	spawn.Parent = plot

	local platform = Instance.new("Part")
	platform.Name = "DropperPlatform"
	platform.Size = Vector3.new(30, 1, 10)
	platform.Position = basePos + Vector3.new(0, 1.5, -10)
	platform.Anchored = true
	platform.Color = Color3.fromRGB(60, 60, 60)
	platform.Material = Enum.Material.Slate
	platform.Parent = plot

	local collector = Instance.new("Part")
	collector.Name = "CollectorPad"
	collector.Size = Vector3.new(10, 1, 10)
	collector.Position = basePos + Vector3.new(0, 1.5, 0)
	collector.Anchored = true
	collector.Color = Color3.fromRGB(255, 215, 0)
	collector.Material = Enum.Material.Neon
	collector.Parent = plot

	local collectorGui = Instance.new("SurfaceGui")
	collectorGui.Face = Enum.NormalId.Top
	collectorGui.Parent = collector
	local collectorText = Instance.new("TextLabel")
	collectorText.Size = UDim2.new(1, 0, 1, 0)
	collectorText.BackgroundTransparency = 1
	collectorText.Text = "💰 COLLECTOR"
	collectorText.TextScaled = true
	collectorText.Font = Enum.Font.GothamBold
	collectorText.TextColor3 = Color3.fromRGB(0, 0, 0)
	collectorText.Parent = collectorGui

	local dropperFolder = Instance.new("Folder")
	dropperFolder.Name = "Droppers"
	dropperFolder.Parent = plot

	local sign = Instance.new("Part")
	sign.Name = "Sign"
	sign.Size = Vector3.new(8, 4, 1)
	sign.Position = basePos + Vector3.new(0, 4, 18)
	sign.Anchored = true
	sign.Color = Color3.fromRGB(40, 40, 40)
	sign.Material = Enum.Material.Wood
	sign.Parent = plot

	local signGui = Instance.new("SurfaceGui")
	signGui.Face = Enum.NormalId.Front
	signGui.Parent = sign
	local signText = Instance.new("TextLabel")
	signText.Size = UDim2.new(1, 0, 1, 0)
	signText.BackgroundTransparency = 1
	signText.Text = "Plot " .. (index + 1)
	signText.TextScaled = true
	signText.Font = Enum.Font.GothamBold
	signText.TextColor3 = Color3.fromRGB(255, 255, 255)
	signText.Parent = signGui

	plot.Parent = Workspace
	return plot
end

local function InitPlots()
	for _, child in Workspace:GetChildren() do
		if child.Name:match("^Plot_") then child:Destroy() end
	end
	availablePlots = {}
	for i = 0, Config.MAX_PLOTS - 1 do
		CreatePlot(i)
		table.insert(availablePlots, i)
	end
	print("[CoinRush] Created " .. Config.MAX_PLOTS .. " plots")
end

local function AssignPlot(player: Player): Model?
	if #availablePlots == 0 then return nil end
	local index = table.remove(availablePlots, 1)
	local plot = Workspace:FindFirstChild("Plot_" .. (index + 1)) :: Model?
	if not plot then return nil end
	plots[player] = plot
	plot:SetAttribute("Owner", player.Name)
	local signGui = plot:FindFirstChild("Sign", true)
	if signGui and signGui:IsA("SurfaceGui") then
		local t = signGui:FindFirstChild("Text")
		if t and t:IsA("TextLabel") then t.Text = player.DisplayName .. "'s Plot" end
	end
	return plot
end

local function ReleasePlot(player: Player)
	local plot = plots[player]
	if not plot then return end
	local droppers = plot:FindFirstChild("Droppers")
	if droppers then droppers:ClearAllChildren() end
	local signGui = plot:FindFirstChild("Sign", true)
	if signGui and signGui:IsA("SurfaceGui") then
		local t = signGui:FindFirstChild("Text")
		if t and t:IsA("TextLabel") then t.Text = "Plot " .. plot.Name:gsub("Plot_", "") end
	end
	plot:SetAttribute("Owner", nil)
	local index = tonumber(plot.Name:gsub("Plot_", "")) - 1
	if index then table.insert(availablePlots, index); table.sort(availablePlots) end
	plots[player] = nil
end

local function SpawnDropper(player: Player, tierIndex: number)
	local plot = plots[player]
	if not plot then return end
	local tier = Config.DROPPER_TIERS[tierIndex]
	if not tier then return end
	local folder = plot:FindFirstChild("Droppers")
	local baseplate = plot:FindFirstChild("Baseplate")
	if not folder or not baseplate or not baseplate:IsA("BasePart") then return end
	local count = #folder:GetChildren()
	local dropper = Instance.new("Part")
	dropper.Name = tier.Name
	dropper.Size = Vector3.new(4, 6, 4)
	dropper.Position = baseplate.Position + Vector3.new(-12 + (count % 6) * 5, 5, -10 + math.floor(count / 6) * 5)
	dropper.Anchored = true
	dropper.Color = tier.Color
	dropper.Material = Enum.Material.Metal
	dropper.Parent = folder
	if tierIndex >= 4 then
		local light = Instance.new("PointLight")
		light.Color = tier.Color
		light.Brightness = 2
		light.Range = 15
		light.Parent = dropper
	end
end

--// ===================== GAME LOGIC =====================
local function PushStats(player: Player)
	local data = playerData[player]
	if not data then return end
	GetRemote("StatsUpdated"):FireClient(player, {
		Coins = data.Coins,
		BankedCoins = data.BankedCoins,
		TotalCoins = data.TotalCoins,
		Rebirths = data.Rebirths,
		Multiplier = GetTotalMultiplier(data),
		Droppers = data.Droppers,
		Upgrades = data.Upgrades,
		RebirthCost = GetRebirthCost(data.Rebirths),
	})
end

local function Notify(player: Player, message: string, isError: boolean?)
	GetRemote("Notify"):FireClient(player, message, isError or false)
end

GetRemote -- silence unused warning (used below via CreateRemotes order)

--// ===================== START =====================
CreateRemotes()
InitPlots()

GetRemote("BuyDropper").OnServerEvent:Connect(function(player: Player, tierIndex: number)
	local data = playerData[player]
	if not data then return end
	tierIndex = tonumber(tierIndex)
	if not tierIndex or tierIndex < 1 or tierIndex > #Config.DROPPER_TIERS then
		Notify(player, "Invalid dropper!", true)
		return
	end
	local tier = Config.DROPPER_TIERS[tierIndex]
	if SpendCoins(player, tier.Cost) then
		data.Droppers[tierIndex] = (data.Droppers[tierIndex] or 0) + 1
		SpawnDropper(player, tierIndex)
		Notify(player, "Bought " .. tier.Name .. "!", false)
		PushStats(player)
	else
		Notify(player, "Not enough coins! Need " .. tier.Cost, true)
	end
end)

GetRemote("BuyUpgrade").OnServerEvent:Connect(function(player: Player, upgradeId: string)
	local data = playerData[player]
	if not data then return end
	local cost = GetUpgradeCost(upgradeId, data.Upgrades[upgradeId] or 0)
	if not cost then Notify(player, "Max level reached!", true); return end
	if SpendCoins(player, cost) then
		data.Upgrades[upgradeId] = (data.Upgrades[upgradeId] or 0) + 1
		Notify(player, "Upgraded " .. Config.UPGRADES[upgradeId].Name .. "!", false)
		PushStats(player)
	else
		Notify(player, "Not enough coins! Need " .. cost, true)
	end
end)

GetRemote("CollectCoins").OnServerEvent:Connect(function(player: Player)
	local data = playerData[player]
	if not data then return end
	if data.BankedCoins <= 0 then Notify(player, "No coins to collect yet!", true); return end
	local amount = data.BankedCoins
	data.BankedCoins = 0
	AddCoins(player, amount)
	Notify(player, "Collected " .. amount .. " coins! 💰", false)
	PushStats(player)
end)

GetRemote("Rebirth").OnServerEvent:Connect(function(player: Player)
	local data = playerData[player]
	if not data then return end
	local cost = GetRebirthCost(data.Rebirths)
	if data.Coins < cost then Notify(player, "Need " .. cost .. " coins to rebirth!", true); return end
	data.Coins = Config.STARTING_COINS
	data.BankedCoins = 0
	data.Droppers = {}
	data.Upgrades = { Multiplier = 0, Speed = 0, Collector = 0 }
	data.Rebirths += 1
	local plot = plots[player]
	if plot then
		local d = plot:FindFirstChild("Droppers")
		if d then d:ClearAllChildren() end
	end
	Notify(player, "🎉 REBIRTH! You now earn " .. GetTotalMultiplier(data) .. "x coins!", false)
	PushStats(player)
end)

-- Dropper income loop (every 1 second)
task.spawn(function()
	while true do
		for _, player in Players:GetPlayers() do
			local data = playerData[player]
			if data then
				local income = 0
				for tierRaw, count in data.Droppers do
					local tier = Config.DROPPER_TIERS[tonumber(tierRaw) or 0]
					if tier then income += tier.Value * (tonumber(count) or 0) end
				end
				if income > 0 then
					data.BankedCoins += math.floor(income * GetTotalMultiplier(data))
					if (data.Upgrades.Collector or 0) > 0 then
						local amt = data.BankedCoins
						data.BankedCoins = 0
						AddCoins(player, amt)
					end
					PushStats(player)
				end
			end
		end
		task.wait(1)
	end
end)

Players.PlayerAdded:Connect(function(player: Player)
	LoadPlayer(player)

	-- Leaderboard
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	leaderstats.Parent = player
	local coins = Instance.new("IntValue")
	coins.Name = "Coins"
	coins.Parent = leaderstats
	local rebirths = Instance.new("IntValue")
	rebirths.Name = "Rebirths"
	rebirths.Parent = leaderstats
	task.spawn(function()
		while player.Parent do
			local data = playerData[player]
			if data then coins.Value = data.Coins; rebirths.Value = data.Rebirths end
			task.wait(1)
		end
	end)

	local plot = AssignPlot(player)
	if plot then
		local spawn = plot:FindFirstChild("Spawn")
		if spawn then player.RespawnLocation = spawn end
		GetRemote("PlotAssigned"):FireClient(player, plot.Name)
	end

	local data = playerData[player]
	if data then
		for tierRaw, count in data.Droppers do
			local tierIndex = tonumber(tierRaw)
			if tierIndex then
				for _ = 1, (tonumber(count) or 0) do SpawnDropper(player, tierIndex) end
			end
		end
	end

	PushStats(player)
	Notify(player, "Welcome to " .. Config.GAME_NAME .. "! Buy a dropper to start earning! 💰", false)
end)

Players.PlayerRemoving:Connect(function(player: Player)
	SavePlayer(player)
	ReleasePlot(player)
	playerData[player] = nil
end)

print("[CoinRush] " .. Config.GAME_NAME .. " server started! ✅")
