--!strict
-- SimpleClient.lua — Coin Rush Tycoon (ALL-IN-ONE Client Script)
-- ================================================================
-- HOW TO USE:
--   1. In Roblox Studio, go to StarterPlayer → StarterPlayerScripts
--   2. Click + → LocalScript (NOT Script!)
--   3. Delete the print("Hello world!") line
--   4. Paste this ENTIRE file into that LocalScript
--   5. Done! No other client scripts needed.
--
-- This one file builds the entire GUI in code. No manual GUI building!
-- ================================================================

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

--// ===================== CONFIG (must match server!) =====================
local Config = {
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
}

local function GetUpgradeCost(upgradeId: string, currentLevel: number): number?
	local upgrade = Config.UPGRADES[upgradeId]
	if not upgrade then return nil end
	if currentLevel >= upgrade.MaxLevel then return nil end
	return math.floor(upgrade.BaseCost * (upgrade.CostMultiplier ^ currentLevel))
end

local function GetRemote(name: string): RemoteEvent
	return ReplicatedStorage:WaitForChild("Remotes"):WaitForChild(name) :: RemoteEvent
end

--// ===================== STATS =====================
local stats = {
	Coins = 0, BankedCoins = 0, Rebirths = 0, Multiplier = 1,
	Droppers = {}, Upgrades = { Multiplier = 0, Speed = 0, Collector = 0 },
	RebirthCost = 10000,
}

--// ===================== GUI HELPERS =====================
local function CreateButton(parent: Instance, text: string, position: UDim2, size: UDim2, bgColor: Color3): TextButton
	local btn = Instance.new("TextButton")
	btn.Text = text
	btn.Position = position
	btn.Size = size
	btn.BackgroundColor3 = bgColor
	btn.TextColor3 = Color3.fromRGB(255, 255, 255)
	btn.Font = Enum.Font.GothamBold
	btn.TextScaled = true
	btn.AutoButtonColor = true
	btn.Parent = parent
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 8)
	corner.Parent = btn
	return btn
end

local function CreateLabel(parent: Instance, text: string, position: UDim2, size: UDim2): TextLabel
	local label = Instance.new("TextLabel")
	label.Text = text
	label.Position = position
	label.Size = size
	label.BackgroundTransparency = 1
	label.TextColor3 = Color3.fromRGB(255, 255, 255)
	label.Font = Enum.Font.GothamBold
	label.TextScaled = true
	label.Parent = parent
	return label
end

--// ===================== BUILD GUI =====================
local screenGui = Instance.new("ScreenGui")
screenGui.Name = "TycoonGUI"
screenGui.ResetOnSpawn = false
screenGui.Parent = playerGui

local topBar = Instance.new("Frame")
topBar.Size = UDim2.new(1, 0, 0, 60)
topBar.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
topBar.BorderSizePixel = 0
topBar.Parent = screenGui

local coinsLabel = CreateLabel(topBar, "💰 Coins: 0", UDim2.new(0, 15, 0, 5), UDim2.new(0.3, 0, 1, -10))
local bankedLabel = CreateLabel(topBar, "🏦 Banked: 0", UDim2.new(0.33, 0, 0, 5), UDim2.new(0.3, 0, 1, -10))
local multiplierLabel = CreateLabel(topBar, "✖️ Multiplier: 1.0x", UDim2.new(0.66, 0, 0, 5), UDim2.new(0.3, 0, 1, -10))

local collectButton = CreateButton(screenGui, "💰 COLLECT (0)", UDim2.new(0.5, -110, 1, -80), UDim2.new(0, 220, 0, 50), Color3.fromRGB(100, 100, 100))
collectButton.MouseButton1Click:Connect(function()
	GetRemote("CollectCoins"):FireServer()
end)

local shopToggle = CreateButton(screenGui, "🛒 SHOP", UDim2.new(1, -130, 0, 80), UDim2.new(0, 120, 0, 45), Color3.fromRGB(60, 140, 255))

local shopContainer = Instance.new("Frame")
shopContainer.Size = UDim2.new(0, 300, 0, 420)
shopContainer.Position = UDim2.new(1, -310, 0, 140)
shopContainer.BackgroundColor3 = Color3.fromRGB(40, 40, 55)
shopContainer.BorderSizePixel = 0
shopContainer.Visible = false
shopContainer.Parent = screenGui

local shopTitle = CreateLabel(shopContainer, "🛒 DROPPERS", UDim2.new(0, 10, 0, 5), UDim2.new(1, -20, 0, 30))
shopTitle.TextXAlignment = Enum.TextXAlignment.Left

local shopScroll = Instance.new("ScrollingFrame")
shopScroll.Size = UDim2.new(1, 0, 1, -40)
shopScroll.Position = UDim2.new(0, 0, 0, 40)
shopScroll.BackgroundTransparency = 1
shopScroll.ScrollBarThickness = 6
shopScroll.CanvasSize = UDim2.new(0, 0, 0, #Config.DROPPER_TIERS * 65 + 10)
shopScroll.Parent = shopContainer

local upgradeToggle = CreateButton(screenGui, "⬆️ UPGRADES", UDim2.new(1, -130, 0, 135), UDim2.new(0, 120, 0, 45), Color3.fromRGB(80, 200, 120))

local upgradeFrame = Instance.new("Frame")
upgradeFrame.Size = UDim2.new(0, 300, 0, 240)
upgradeFrame.Position = UDim2.new(1, -310, 0, 190)
upgradeFrame.BackgroundColor3 = Color3.fromRGB(40, 40, 55)
upgradeFrame.BorderSizePixel = 0
upgradeFrame.Visible = false
upgradeFrame.Parent = screenGui

local upgradeTitle = CreateLabel(upgradeFrame, "⬆️ UPGRADES", UDim2.new(0, 10, 0, 5), UDim2.new(1, -20, 0, 30))
upgradeTitle.TextXAlignment = Enum.TextXAlignment.Left

local rebirthButton = CreateButton(screenGui, "🎉 REBIRTH", UDim2.new(0, 10, 0, 80), UDim2.new(0, 160, 0, 60), Color3.fromRGB(100, 100, 100))
rebirthButton.MouseButton1Click:Connect(function()
	GetRemote("Rebirth"):FireServer()
end)

shopToggle.MouseButton1Click:Connect(function()
	shopContainer.Visible = not shopContainer.Visible
	upgradeFrame.Visible = false
end)

upgradeToggle.MouseButton1Click:Connect(function()
	upgradeFrame.Visible = not upgradeFrame.Visible
	shopContainer.Visible = false
end)

local notifyLabel = CreateLabel(screenGui, "", UDim2.new(0.5, -200, 0, 70), UDim2.new(0, 400, 0, 40))
notifyLabel.Visible = false
notifyLabel.BackgroundColor3 = Color3.fromRGB(30, 30, 40)
notifyLabel.BackgroundTransparency = 0.3
local notifyCorner = Instance.new("UICorner")
notifyCorner.CornerRadius = UDim.new(0, 8)
notifyCorner.Parent = notifyLabel

--// ===================== REFRESH =====================
local function RefreshShop()
	for _, child in shopScroll:GetChildren() do
		if child:IsA("TextButton") then child:Destroy() end
	end
	for i, tier in Config.DROPPER_TIERS do
		local owned = stats.Droppers[i] or stats.Droppers[tostring(i)] or 0
		local canAfford = stats.Coins >= tier.Cost
		local btn = CreateButton(
			shopScroll,
			string.format("%s\n💰 %d  (Owned: %d)", tier.Name, tier.Cost, owned),
			UDim2.new(0, 10, 0, (i - 1) * 65),
			UDim2.new(1, -20, 0, 55),
			canAfford and tier.Color or Color3.fromRGB(80, 80, 80)
		)
		btn.MouseButton1Click:Connect(function()
			GetRemote("BuyDropper"):FireServer(i)
		end)
	end
end

local function RefreshUpgrades()
	for _, child in upgradeFrame:GetChildren() do
		if child:IsA("TextButton") then child:Destroy() end
	end
	local y = 0
	for id, upgrade in Config.UPGRADES do
		local level = stats.Upgrades[id] or 0
		local cost = GetUpgradeCost(id, level)
		local text: string
		local canAfford = false
		if cost then
			text = string.format("%s (Lv %d/%d)\n💰 %d", upgrade.Name, level, upgrade.MaxLevel, cost)
			canAfford = stats.Coins >= cost
		else
			text = string.format("%s (MAX!)", upgrade.Name)
		end
		local btn = CreateButton(
			upgradeFrame, text,
			UDim2.new(0, 10, 0, y),
			UDim2.new(1, -20, 0, 55),
			canAfford and Color3.fromRGB(60, 140, 255) or Color3.fromRGB(80, 80, 80)
		)
		btn.MouseButton1Click:Connect(function()
			GetRemote("BuyUpgrade"):FireServer(id)
		end)
		y += 65
	end
end

local function RefreshGUI()
	coinsLabel.Text = "💰 Coins: " .. stats.Coins
	bankedLabel.Text = "🏦 Banked: " .. stats.BankedCoins
	multiplierLabel.Text = "✖️ Multiplier: " .. string.format("%.1f", stats.Multiplier) .. "x"
	collectButton.Text = "💰 COLLECT (" .. stats.BankedCoins .. ")"
	collectButton.BackgroundColor3 = stats.BankedCoins > 0 and Color3.fromRGB(255, 180, 0) or Color3.fromRGB(100, 100, 100)
	rebirthButton.Text = string.format("🎉 REBIRTH (%d)\nCost: %d coins", stats.Rebirths, stats.RebirthCost)
	rebirthButton.BackgroundColor3 = stats.Coins >= stats.RebirthCost and Color3.fromRGB(200, 80, 255) or Color3.fromRGB(100, 100, 100)
	RefreshShop()
	RefreshUpgrades()
end

--// ===================== EVENTS =====================
GetRemote("StatsUpdated").OnClientEvent:Connect(function(newStats)
	stats = newStats
	RefreshGUI()
end)

GetRemote("Notify").OnClientEvent:Connect(function(message, isError)
	notifyLabel.Text = message
	notifyLabel.TextColor3 = isError and Color3.fromRGB(255, 100, 100) or Color3.fromRGB(100, 255, 150)
	notifyLabel.Visible = true
	task.delay(3, function()
		if notifyLabel then notifyLabel.Visible = false end
	end)
end)

RefreshGUI()
print("[CoinRush] GUI ready! ✅")
