--!strict
-- PlotManager.lua
-- Creates and manages player plots (bases).
-- Each plot is built programmatically so you don't need to build the map by hand!
-- Plots are arranged in a row along the X axis.

local Workspace = game:GetService("Workspace")
local ServerStorage = game:GetService("ServerStorage")

local Config = require(game.ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local PlotManager = {}

-- Plot state
local plots: { [Player]: Model } = {}
local availablePlots: { number } = {} -- plot indices that are free

--// Plot visual settings
local PLOT_SIZE = Vector3.new(40, 1, 40)
local PLOT_COLORS = {
	Color3.fromRGB(85, 170, 255), -- blue
	Color3.fromRGB(255, 85, 85),  -- red
	Color3.fromRGB(85, 255, 127), -- green
	Color3.fromRGB(255, 200, 85), -- yellow
	Color3.fromRGB(200, 85, 255), -- purple
	Color3.fromRGB(255, 127, 200), -- pink
	Color3.fromRGB(85, 255, 255), -- cyan
	Color3.fromRGB(255, 140, 0),  -- orange
}

--// Create a single plot at index i (0-based)
local function CreatePlot(index: number): Model
	local plot = Instance.new("Model")
	plot.Name = "Plot_" .. (index + 1)

	local offsetX = index * Config.PLOT_SPACING
	local basePos = Vector3.new(offsetX, 0, 0)

	-- Baseplate
	local base = Instance.new("Part")
	base.Name = "Baseplate"
	base.Size = PLOT_SIZE
	base.Position = basePos + Vector3.new(0, 0.5, 0)
	base.Anchored = true
	base.Color = PLOT_COLORS[(index % #PLOT_COLORS) + 1]
	base.Material = Enum.Material.SmoothPlastic
	base.Parent = plot

	-- Spawn location
	local spawn = Instance.new("SpawnLocation")
	spawn.Name = "Spawn"
	spawn.Size = Vector3.new(6, 1, 6)
	spawn.Position = basePos + Vector3.new(0, 1.5, 15)
	spawn.Anchored = true
	spawn.Color = Color3.fromRGB(255, 255, 255)
	spawn.Material = Enum.Material.Neon
	spawn.Neutral = true
	spawn.AllowTeamChangeOnTouch = false
	spawn.Parent = plot

	-- Dropper platform (where droppers appear)
	local dropperPlatform = Instance.new("Part")
	dropperPlatform.Name = "DropperPlatform"
	dropperPlatform.Size = Vector3.new(30, 1, 10)
	dropperPlatform.Position = basePos + Vector3.new(0, 1.5, -10)
	dropperPlatform.Anchored = true
	dropperPlatform.Color = Color3.fromRGB(60, 60, 60)
	dropperPlatform.Material = Enum.Material.Slate
	dropperPlatform.Parent = plot

	-- Collector pad (visual — collecting is done via GUI button)
	local collector = Instance.new("Part")
	collector.Name = "CollectorPad"
	collector.Size = Vector3.new(10, 1, 10)
	collector.Position = basePos + Vector3.new(0, 1.5, 0)
	collector.Anchored = true
	collector.Color = Color3.fromRGB(255, 215, 0)
	collector.Material = Enum.Material.Neon
	collector.Parent = plot

	-- Collector label
	local collectorLabel = Instance.new("SurfaceGui")
	collectorLabel.Name = "CollectorLabel"
	collectorLabel.Face = Enum.NormalId.Top
	collectorLabel.Parent = collector

	local collectorText = Instance.new("TextLabel")
	collectorText.Name = "Text"
	collectorText.Size = UDim2.new(1, 0, 1, 0)
	collectorText.BackgroundTransparency = 1
	collectorText.Text = "💰 COLLECTOR"
	collectorText.TextScaled = true
	collectorText.Font = Enum.Font.GothamBold
	collectorText.TextColor3 = Color3.fromRGB(0, 0, 0)
	collectorText.Parent = collectorLabel

	-- Dropper folder (droppers get added here)
	local dropperFolder = Instance.new("Folder")
	dropperFolder.Name = "Droppers"
	dropperFolder.Parent = plot

	-- Plot sign
	local sign = Instance.new("Part")
	sign.Name = "Sign"
	sign.Size = Vector3.new(8, 4, 1)
	sign.Position = basePos + Vector3.new(0, 4, 18)
	sign.Anchored = true
	sign.Color = Color3.fromRGB(40, 40, 40)
	sign.Material = Enum.Material.Wood
	sign.Parent = plot

	local signGui = Instance.new("SurfaceGui")
	signGui.Name = "SignGui"
	signGui.Face = Enum.NormalId.Front
	signGui.Parent = sign

	local signText = Instance.new("TextLabel")
	signText.Name = "Text"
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

--// Initialize all plots
function PlotManager.Init()
	-- Clear existing plots
	for _, child in Workspace:GetChildren() do
		if child.Name:match("^Plot_") then
			child:Destroy()
		end
	end

	availablePlots = {}
	for i = 0, Config.MAX_PLOTS - 1 do
		CreatePlot(i)
		table.insert(availablePlots, i)
	end

	print("[PlotManager] Created " .. Config.MAX_PLOTS .. " plots")
end

--// Assign a plot to a player (returns plot model or nil if full)
function PlotManager.AssignPlot(player: Player): Model?
	if #availablePlots == 0 then
		warn("[PlotManager] No plots available for " .. player.Name)
		return nil
	end

	local index = table.remove(availablePlots, 1)
	local plot = Workspace:FindFirstChild("Plot_" .. (index + 1)) :: Model?
	if not plot then return nil end

	plots[player] = plot
	plot:SetAttribute("Owner", player.Name)
	plot:SetAttribute("OwnerId", player.UserId)

	-- Update sign
	local signGui = plot:FindFirstChild("Sign", true)
	if signGui and signGui:IsA("SurfaceGui") then
		local text = signGui:FindFirstChild("Text")
		if text and text:IsA("TextLabel") then
			text.Text = player.DisplayName .. "'s Plot"
		end
	end

	print("[PlotManager] Assigned Plot " .. (index + 1) .. " to " .. player.Name)
	return plot
end

--// Release a player's plot
function PlotManager.ReleasePlot(player: Player)
	local plot = plots[player]
	if not plot then return end

	-- Remove droppers
	local droppers = plot:FindFirstChild("Droppers")
	if droppers then
		droppers:ClearAllChildren()
	end

	-- Reset sign
	local signGui = plot:FindFirstChild("Sign", true)
	if signGui and signGui:IsA("SurfaceGui") then
		local text = signGui:FindFirstChild("Text")
		if text and text:IsA("TextLabel") then
			local plotNum = plot.Name:gsub("Plot_", "")
			text.Text = "Plot " .. plotNum
		end
	end

	plot:SetAttribute("Owner", nil)
	plot:SetAttribute("OwnerId", nil)

	-- Return to available pool
	local index = tonumber(plot.Name:gsub("Plot_", "")) - 1
	if index then
		table.insert(availablePlots, index)
		table.sort(availablePlots)
	end

	plots[player] = nil
	print("[PlotManager] Released plot for " .. player.Name)
end

--// Get a player's plot
function PlotManager.GetPlot(player: Player): Model?
	return plots[player]
end

--// Spawn a dropper visual on the player's plot
function PlotManager.SpawnDropper(player: Player, tierIndex: number)
	local plot = plots[player]
	if not plot then return end

	local tier = Config.DROPPER_TIERS[tierIndex]
	if not tier then return end

	local droppersFolder = plot:FindFirstChild("Droppers")
	if not droppersFolder then return end

	local baseplate = plot:FindFirstChild("Baseplate")
	if not baseplate or not baseplate:IsA("BasePart") then return end

	local count = #droppersFolder:GetChildren()
	local dropper = Instance.new("Part")
	dropper.Name = tier.Name
	dropper.Size = Vector3.new(4, 6, 4)
	-- Arrange droppers in a row on the platform (relative to baseplate center)
	local xOffset = -12 + (count % 6) * 5
	local zOffset = math.floor(count / 6) * 5
	dropper.Position = baseplate.Position + Vector3.new(xOffset, 5, -10 + zOffset)
	dropper.Anchored = true
	dropper.Color = tier.Color
	dropper.Material = Enum.Material.Metal
	dropper.Parent = droppersFolder

	-- Add a point light for higher tiers
	if tierIndex >= 4 then
		local light = Instance.new("PointLight")
		light.Color = tier.Color
		light.Brightness = 2
		light.Range = 15
		light.Parent = dropper
	end
end

return PlotManager
