# 🎮 Coin Rush Tycoon — Super Simple Setup Guide

> **Stuck on Rojo?** Skip to **Option B (No Rojo)** at the bottom — it's easier and works the same. Rojo is just a helper tool. You do NOT need it to play the game.

---

## First, what is Rojo? (30 seconds)

Think of it like this:

```
Your files (on your computer)  ←→  Rojo  ←→  Roblox Studio
       .lua files              bridge      your game
```

- **Rojo** lives on your computer. It watches your files.
- When you change a file, Rojo sends the change to Roblox Studio.
- You press **Connect** in Studio so Studio listens to Rojo.

You need **3 things**:
1. ✅ The `rojo.exe` program (download once)
2. ✅ The Rojo plugin inside Roblox Studio (install once)
3. ✅ Run `rojo serve` in the game folder (every time you work)

That's it. Let's do it step by step.

---

## OPTION A: Using Rojo (Recommended for editing code)

### Step 1 — Download Rojo (one time only)

1. Go to: **https://github.com/rojo-rbx/rojo/releases**
2. Find the latest release (e.g. `v7.4.4`)
3. Download the file that says **`windows`** — it looks like:
   `rojo-7.4.4-windows-x86_64.zip`
4. **Unzip it.** You should get a file called `rojo.exe`
5. **Move `rojo.exe` into the `roblox-game` folder** (same folder as `default.project.json`)

   ```
   roblox-game/
   ├── default.project.json
   ├── rojo.exe          ← put it here!
   ├── README.md
   └── src/
   ```

> 💡 **Mac/Linux?** Download the matching file from the same page (`macos` or `linux`). Same idea.

### Step 2 — Install the Rojo plugin in Roblox Studio (one time only)

1. Open **Roblox Studio**
2. At the top, click the **Plugins** tab
3. Click **Manage Plugins** (or the puzzle-piece icon)
4. Search for **"Rojo"**
5. Click **Install**
6. You should now see a **Rojo** button in the Plugins tab

> If you can't find it: go to https://create.roblox.com/store/asset/6546447996 and click **Get** — it installs the same plugin.

### Step 3 — Start the Rojo server (every time you work)

1. Open the **`roblox-game`** folder in File Explorer
2. Click in the address bar, type `powershell`, press Enter
   (this opens PowerShell *inside* the game folder — important!)
3. Type this and press Enter:

   ```powershell
   .\rojo.exe serve
   ```

4. You should see something like:

   ```
   Serving on http://localhost:34872
   ```

   ✅ **Leave this window open!** Don't close it. This IS the server.
   If you close it, Studio disconnects.

> ⚠️ **"rojo.exe is not recognized"?**
> You typed `rojo serve` instead of `.\rojo.exe serve`. The `.\` means "run the file in this folder". Use the full command above.

> ⚠️ **"cannot be loaded because running scripts is disabled"?**
> Type this once, then try again:
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> ```

### Step 4 — Connect Roblox Studio to Rojo

1. Open **Roblox Studio** (if not open already)
2. Open any **Baseplate** (or your game file)
3. Click the **Rojo** button in the Plugins tab
4. A small Rojo window pops up. Click **Connect**
5. It should turn green and say **Connected!**
6. In the **Explorer** panel (right side of Studio), you should now see:
   - `ReplicatedStorage → Shared` (with Config + Remotes)
   - `ServerScriptService → Server` (with your server scripts)
   - `StarterPlayer → StarterPlayerScripts → Client`

   🎉 If you see those, **it worked!**

### Step 5 — Press Play ▶️

Click the big **Play** button at the top of Studio. Your plots and GUI should appear!

> **Check for errors:** Open **View → Output** in Studio. If there are red errors, screenshot them and ask for help.

---

## 🔧 Troubleshooting — "I can't connect!"

Work through this checklist top to bottom:

| # | Check | How to fix |
|---|-------|------------|
| 1 | Is `rojo serve` still running? | The PowerShell window must stay open. If you closed it, run `.\rojo.exe serve` again. |
| 2 | Are you in the right folder? | PowerShell must be inside `roblox-game`. Type `pwd` — it should end with `roblox-game`. |
| 3 | Did you type `.\rojo.exe serve`? | Not `rojo serve`. The `.\` is required if rojo.exe is in the folder. |
| 4 | Is the plugin installed? | Plugins tab → Rojo button must exist. If not, install it (Step 2). |
| 5 | Did you click **Connect**? | Click the Rojo button in Studio, then **Connect** in the popup. |
| 6 | Firewall blocking? | When Windows asks "Allow Rojo?", click **Allow**. |
| 7 | Port busy? | Close other `rojo serve` windows, then try again. |
| 8 | Still stuck? | Close Studio, close PowerShell, reopen both, redo Steps 3–4. |

**Still stuck?** Tell me:
- What does the PowerShell window say?
- What does the Rojo popup in Studio say?
- Screenshot of the Output window (View → Output)

---

## OPTION B: No Rojo — Copy & Paste (Easiest!)

Don't want to deal with Rojo at all? No problem. You can paste the scripts directly into Studio. Takes about 5 minutes.

### What you need
- Roblox Studio
- The 8 `.lua` files in this folder (open them in Notepad)

### Server scripts (do these first!)

1. Open **Roblox Studio** → open a Baseplate
2. In the **Explorer** panel (right side), find **ServerScriptService**
3. Hover over it → click the **+** button → choose **Script**
   - Rename it to `Server`
   - Delete the `print("Hello world!")` inside
   - Open `src/server/init.server.lua` in Notepad → copy all → paste into the Script
4. Hover over your new `Server` script → **+** → **ModuleScript**
   - Rename to `TycoonServer` → paste `src/server/TycoonServer.lua`
5. Repeat for `DataManager` and `PlotManager` (same way — hover `Server` → + → ModuleScript)

   Your Explorer should look like:
   ```
   ServerScriptService
   └── Server (Script)
       ├── TycoonServer (ModuleScript)
       ├── DataManager (ModuleScript)
       └── PlotManager (ModuleScript)
   ```

6. Now go to **ReplicatedStorage** in Explorer → hover → **+** → **Folder**
   - Rename to `Shared`
7. Hover over `Shared` → **+** → **ModuleScript** → rename to `Config` → paste `src/shared/Config.lua`
8. Hover over `Shared` → **+** → **ModuleScript** → rename to `Remotes` → paste `src/shared/Remotes.lua`

### Client scripts

9. Go to **StarterPlayer** → **StarterPlayerScripts** in Explorer
10. Hover over `StarterPlayerScripts` → **+** → **LocalScript**
    - Rename to `Client`
    - Delete the print, paste `src/client/init.client.lua`
11. Hover over `Client` → **+** → **ModuleScript**
    - Rename to `GUIController` → paste `src/client/GUIController.lua`

    ```
    StarterPlayer
    └── StarterPlayerScripts
        └── Client (LocalScript)
            └── GUIController (ModuleScript)
    ```

### Play!

12. Press **Play ▶️** at the top of Studio
13. You should spawn on your plot with the GUI on screen!

> ⚠️ **Order matters:** Create the server scripts BEFORE the client scripts, so the server is ready when players join. (If you do client first, just restart — it fixes itself.)

> ⚠️ **Data saving:** DataStores don't work in Studio unless you enable them:
> **Home tab → Game Settings → Security → Enable Studio Access to API Services** → turn ON.

---

## ✅ Quick test — did it work?

After pressing Play, you should see:
- [ ] A colored plot (blue/red/green...) with a sign
- [ ] Top bar showing `💰 Coins: 50`
- [ ] A big `💰 COLLECT` button at the bottom
- [ ] `🛒 SHOP` and `⬆️ UPGRADES` buttons on the right
- [ ] No red errors in **View → Output**

If all 5 are checked — **your game works!** 🎉

---

## 📞 Still stuck?

Tell me exactly where you got stuck:
1. Which option did you try (A or B)?
2. What step number?
3. What does your screen say? (screenshot helps!)

I'll walk you through it from there.
