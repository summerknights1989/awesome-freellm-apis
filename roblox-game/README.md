# 💰 Coin Rush Tycoon — Roblox Game

A multiplayer **Tycoon / Simulator** game for Roblox, built with **Luau** and **Rojo**.

Each player gets their own plot, buys **Droppers** that generate coins, collects them, buys **Upgrades**, and **Rebirths** for permanent multipliers. Progress is saved with DataStores.

---

## 🎮 How to Play

1. Join the game — you spawn on your own plot
2. Open the **🛒 SHOP** (right side) and buy a **Wooden Dropper** (50 coins)
3. Your dropper generates coins every second into your **Bank**
4. Press the big **💰 COLLECT** button to collect banked coins
5. Buy better droppers (Stone → Iron → Gold → Diamond → Void)
6. Buy **⬆️ Upgrades**: Multiplier, Speed, Auto-Collector
7. When you have enough coins, **🎉 REBIRTH** to reset but earn +1x forever
8. Climb the leaderboard (Coins + Rebirths)!

---

## 📁 Project Structure

```
roblox-game/
├── default.project.json      # Rojo project file
├── README.md                 # This file
└── src/
    ├── shared/
    │   ├── Config.lua        # ⚙️ All game balance (prices, tiers, upgrades)
    │   └── Remotes.lua       # RemoteEvents setup
    ├── server/
    │   ├── init.server.lua   # Server entry point
    │   ├── TycoonServer.lua  # Core game logic (buying, ticking, rebirth)
    │   ├── DataManager.lua   # DataStore save/load
    │   └── PlotManager.lua   # Creates player plots automatically
    └── client/
        ├── init.client.lua   # Client entry point
        └── GUIController.lua # Builds all GUI in code (no manual Studio work!)
```

**Why code-built GUI + plots?** You don't need to build anything in Roblox Studio by hand. Just press Play and everything appears. Perfect for beginners!

---

## 🚀 Setup — Option A: With Rojo (Recommended)

Rojo syncs these files into Roblox Studio automatically.

### 1. Install Rojo
- Download from [rojo.space](https://rojo.space/) OR
- `cargo install rojo` OR
- VS Code extension: search "Rojo" in extensions

### 2. Install the Rojo plugin in Roblox Studio
- Open Roblox Studio → Plugins → Manage Plugins → search "Rojo" → Install
- Or download from the [Roblox Creator Store](https://create.roblox.com/store/asset/6546447996)

### 3. Sync the project
```bash
cd roblox-game
rojo serve
```
Then in Roblox Studio, click the **Rojo** plugin button → Connect.

### 4. Press Play ▶️
That's it! Plots, GUI, and game logic all appear automatically.

---

## 🚀 Setup — Option B: Manual (No Rojo)

If you don't want to install Rojo, copy-paste the scripts into Studio:

### Server scripts
1. In Roblox Studio, open **ServerScriptService**
2. Create a **Script** named `Server` → paste contents of `src/server/init.server.lua`
3. Inside it, create **ModuleScripts**: `TycoonServer`, `DataManager`, `PlotManager` → paste each file's contents
4. In **ReplicatedStorage**, create a **Folder** named `Shared`
5. Inside `Shared`, create **ModuleScripts**: `Config`, `Remotes` → paste contents

### Client scripts
1. In **StarterPlayer → StarterPlayerScripts**, create a **LocalScript** named `Client` → paste `src/client/init.client.lua`
2. Inside it, create a **ModuleScript** named `GUIController` → paste contents

### Then press Play ▶️

> ⚠️ **Important:** The server scripts must run before the client. Rojo handles this automatically. For manual setup, make sure `Remotes.Init()` runs on server startup (it does, via `TycoonServer.Init()`).

---

## ⚙️ Customizing the Game

Edit **`src/shared/Config.lua`** to balance the game:

| Setting | What it does |
|---------|--------------|
| `STARTING_COINS` | Coins new players start with |
| `MAX_PLOTS` | Max players with a plot at once |
| `DROPPER_TIERS` | Dropper names, costs, values, colors |
| `UPGRADES` | Upgrade costs and effects |
| `REBIRTH` | Rebirth cost and multiplier gain |

Example — make droppers cheaper:
```lua
{ Name = "Wooden Dropper", Cost = 25, Value = 2, Color = Color3.fromRGB(139, 69, 19) },
```

---

## ✨ Features

- ✅ **Multiplayer plots** — up to 8 players, each with their own base
- ✅ **6 dropper tiers** — from Wooden to Void, each more valuable
- ✅ **3 upgrade paths** — Multiplier, Speed, Auto-Collector
- ✅ **Rebirth system** — permanent +1x multiplier per rebirth
- ✅ **DataStore saving** — progress persists between sessions
- ✅ **Leaderboard** — Coins + Rebirths (classic Roblox leaderboard)
- ✅ **Auto-built GUI** — shop, upgrades, collect, rebirth, notifications
- ✅ **Auto-built plots** — no manual map building needed
- ✅ **Type-safe Luau** — `--!strict` mode throughout

---

## 🔧 Troubleshooting

| Problem | Fix |
|---------|-----|
| "Remotes folder not found" | Server scripts didn't run. Check Output for errors. Make sure `init.server.lua` is a **Script** (not ModuleScript) in ServerScriptService. |
| GUI doesn't appear | Check client LocalScript is in StarterPlayerScripts. Check Output for errors. |
| Plots don't appear | Check server Output. PlotManager runs on startup. |
| Data not saving | DataStores only work in published games (not just Studio Play Solo with API access off). Enable "Enable Studio Access to API Services" in Game Settings → Security. |
| "No plots available" | More than 8 players joined. Increase `MAX_PLOTS` in Config. |

---

## 📚 Learning Resources

- [Roblox Creator Documentation](https://create.roblox.com/docs)
- [Rojo Documentation](https://rojo.space/docs/)
- [Luau Language Guide](https://luau.org/)

---

## 📄 License

MIT — free to use, modify, and publish. Have fun! 🎉
