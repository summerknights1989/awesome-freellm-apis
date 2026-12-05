--!strict
-- init.client.lua
-- Client entry point. Starts the GUI controller.
-- In Rojo, this file becomes a LocalScript in StarterPlayerScripts.

local GUIController = require(script:WaitForChild("GUIController"))

GUIController.Init()
