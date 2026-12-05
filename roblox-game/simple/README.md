# ✅ SIMPLE SETUP — No Rojo, Just 2 Scripts (5 minutes)

> **This is the easiest way.** No downloads, no terminal, no connecting. Just paste 2 scripts into Roblox Studio and press Play.

---

## What you need

- Roblox Studio (free, from Microsoft Store or roblox.com)
- The 2 files in this folder:
  - `SimpleServer.lua` (server code)
  - `SimpleClient.lua` (client code)

---

## Step-by-step (follow exactly)

### Part 1 — Server script (1 paste)

1. Open **Roblox Studio**
2. Click **File → New** → choose **Baseplate** (or open your game)
3. On the right side, find the **Explorer** panel
   - If you don't see it: **View** tab at top → click **Explorer**
4. In Explorer, find **ServerScriptService** (near the bottom)
5. Hover your mouse over **ServerScriptService** → a **+** button appears → click it
6. A menu pops up → click **Script**
   - ⚠️ Must say **Script**, NOT ModuleScript!
7. A new script appears. Click its name to rename it to **`Server`**
   (click once, then click again slowly — or right-click → Rename)
8. **Double-click** the `Server` script to open it
9. Select all text inside (`Ctrl + A`) → press **Delete**
10. Open `SimpleServer.lua` in Notepad → `Ctrl + A` → `Ctrl + C` (copy all)
11. Click back in Studio → `Ctrl + V` (paste)
12. Press **`Ctrl + S`** to save

   ✅ Done with server! Your Explorer should show:
   ```
   ServerScriptService
   └── Server (Script)
   ```

### Part 2 — Client script (1 paste)

13. In Explorer, find **StarterPlayer** → click the **+** next to **StarterPlayerScripts**
    (or: StarterPlayer → StarterPlayerScripts → hover → +)
14. Click **LocalScript**
    - ⚠️ Must say **LocalScript**, NOT Script!
15. Rename it to **`Client`**
16. **Double-click** `Client` to open it
17. `Ctrl + A` → `Delete` (clear the Hello world line)
18. Open `SimpleClient.lua` in Notepad → `Ctrl + A` → `Ctrl + C`
19. Click back in Studio → `Ctrl + V`
20. `Ctrl + S` to save

    ✅ Done! Your Explorer should show:
    ```
    StarterPlayer
    └── StarterPlayerScripts
        └── Client (LocalScript)
    ```

### Part 3 — Play!

21. Click the big **Play ▶️** button at the top of Studio
22. You should spawn on a colored plot with the game GUI on screen!

---

## ✅ How to know it worked

After pressing Play, check for these 5 things:

- [ ] A colored plot (blue/red/green...) with a sign saying "Plot 1"
- [ ] Top bar showing `💰 Coins: 50`
- [ ] Big `💰 COLLECT` button at the bottom center
- [ ] `🛒 SHOP` button on the right side
- [ ] `⬆️ UPGRADES` button on the right side

**All 5 checked?** 🎉 Your game works! Click SHOP → buy a Wooden Dropper → wait → COLLECT!

---

## 🔧 If something's wrong

Open **View → Output** in Studio (bottom panel). Look for red text.

| Problem | Fix |
|---------|-----|
| No GUI on screen | Client script is wrong type. It must be **LocalScript** in **StarterPlayerScripts**. Delete it and redo Part 2. |
| No plots appear | Server script is wrong type. It must be **Script** in **ServerScriptService**. Delete it and redo Part 1. |
| Red errors in Output | Screenshot the red text and ask for help. Usually means a paste went wrong — redo that part. |
| "Remotes not found" | Server didn't run. Check Part 1 — Script must be in ServerScriptService, named anything, type **Script**. |
| Data not saving | **Home tab → Game Settings → Security → Enable Studio Access to API Services** → turn ON. (Only matters for saving, game still plays without it.) |

---

## 🎮 How to play

1. Open **🛒 SHOP** (right side) → buy **Wooden Dropper** (50 coins)
2. Your dropper makes coins every second into your **Bank**
3. Press **💰 COLLECT** to collect banked coins
4. Buy better droppers, upgrades, then **🎉 REBIRTH** for permanent bonus!

---

## 💡 Tips

- **Want to change prices?** Open `SimpleServer.lua` in Notepad, find `DROPPER_TIERS`, change the `Cost` numbers, re-paste.
- **Want to test with friends?** Publish the game (File → Publish to Roblox), then share the link. Or use **Test → Friends** in Studio.
- **Stuck?** Tell me which step number you're on and what you see. Screenshot helps!

---

That's it — **2 pastes and Play.** No Rojo needed! 🎉
