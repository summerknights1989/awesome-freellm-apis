--!strict
-- Config.lua
-- Central game configuration for Coin Rush Tycoon
-- Edit prices/balance here — everything else reads from this file.

local Config = {}

--// Game Settings
Config.GAME_NAME = "Coin Rush Tycoon"
Config.STARTING_COINS = 50
Config.MAX_PLOTS = 8 -- how many players can have a plot at once
Config.PLOT_SPACING = 60 -- studs between plots

--// Dropper Tiers
-- Each dropper generates coins every DROP_INTERVAL seconds
Config.DROP_INTERVAL = 2 -- seconds per drop tick
Config.DROPPER_TIERS = {
	{ Name = "Wooden Dropper",  Cost = 50,    Value = 1,  Color = Color3.fromRGB(139, 69, 19) },
	{ Name = "Stone Dropper",   Cost = 250,   Value = 3,  Color = Color3.fromRGB(128, 128, 128) },
	{ Name = "Iron Dropper",    Cost = 1000,  Value = 8,  Color = Color3.fromRGB(192, 192, 192) },
	{ Name = "Gold Dropper",    Cost = 5000,  Value = 20, Color = Color3.fromRGB(255, 215, 0) },
	{ Name = "Diamond Dropper", Cost = 25000, Value = 50, Color = Color3.fromRGB(100, 200, 255) },
	{ Name = "Void Dropper",    Cost = 100000, Value = 150, Color = Color3.fromRGB(150, 0, 255) },
}

--// Upgrades (repeatable)
Config.UPGRADES = {
	Multiplier = {
		Name = "Coin Multiplier",
		Description = "+0.5x coins per drop",
		BaseCost = 500,
		CostMultiplier = 1.8, -- cost *= this each level
		MaxLevel = 20,
	},
	Speed = {
		Name = "Dropper Speed",
		Description = "Droppers drop 10% faster",
		BaseCost = 400,
		CostMultiplier = 1.7,
		MaxLevel = 10,
	},
	Collector = {
		Name = "Auto Collector",
		Description = "Automatically collect coins",
		BaseCost = 2000,
		CostMultiplier = 2.0,
		MaxLevel = 5, -- 0 = off, 1+ = on (level = collect interval divisor)
	},
}

--// Rebirth
Config.REBIRTH = {
	BaseCost = 10000, -- coins needed for first rebirth
	CostMultiplier = 3, -- each rebirth costs this much more
	MultiplierGain = 1, -- +1x multiplier per rebirth
}

--// Leaderboard
Config.LEADERSTATS = { "Coins", "Rebirths" }

--// DataStore
Config.DATASTORE_NAME = "CoinRushTycoon_v1"

--// Helper: get upgrade cost at a given level
function Config.GetUpgradeCost(upgradeId: string, currentLevel: number): number?
	local upgrade = Config.UPGRADES[upgradeId]
	if not upgrade then return nil end
	if currentLevel >= upgrade.MaxLevel then return nil end -- maxed
	return math.floor(upgrade.BaseCost * (upgrade.CostMultiplier ^ currentLevel))
end

--// Helper: get rebirth cost
function Config.GetRebirthCost(rebirths: number): number
	return math.floor(Config.REBIRTH.BaseCost * (Config.REBIRTH.CostMultiplier ^ rebirths))
end

--// Helper: calculate dropper interval with speed upgrade
function Config.GetDropInterval(speedLevel: number): number
	local speedBonus = 1 - (speedLevel * 0.1) -- 10% faster per level
	speedBonus = math.max(speedBonus, 0.2) -- cap at 80% faster
	return Config.DROP_INTERVAL * speedBonus
end

--// Helper: calculate total multiplier
function Config.GetTotalMultiplier(data: any): number
	local mult = 1
	mult += (data.Upgrades.Multiplier or 0) * 0.5
	mult += (data.Rebirths or 0) * Config.REBIRTH.MultiplierGain
	return mult
end

return Config
