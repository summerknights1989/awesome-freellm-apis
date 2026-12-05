--!strict
-- init.server.lua
-- Server entry point. Just starts the tycoon server.
-- In Rojo, this file becomes a Script in ServerScriptService.

local TycoonServer = require(script:WaitForChild("TycoonServer"))

TycoonServer.Init()
