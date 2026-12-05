# 🪟 Windows Setup — Exact Clicks (No Guessing)

> **Do I use Windows + R?** You *can*, but you don't need to. Windows + R just opens a small "Run" box. For this setup, use **File Explorer** instead — it's easier. I'll show you exactly where to click.

---

## Part 1 — Get the game files on your computer

### If you already downloaded the repo (ZIP file):

1. Press **Windows + E** — File Explorer opens
2. Click **Downloads** on the left side
3. Find the file `awesome-freellm-apis-main.zip` (or similar)
4. **Right-click** it → **Extract All...** → click **Extract**
5. Open the new folder it created (e.g. `awesome-freellm-apis-main`)
6. Open the **`roblox-game`** folder inside it

   Your folder should look like this:
   ```
   roblox-game/              ← YOU ARE HERE
   ├── default.project.json  ← you should see this file
   ├── README.md
   ├── SETUP-GUIDE.md
   └── src/
       ├── client/
       ├── server/
       └── shared/
   ```

   ✅ **Check:** Do you see `default.project.json`? If yes, you're in the right folder. If not, go one folder up or down until you see it.

### If you don't have the files yet:

1. Go to your GitHub repo in a browser
2. Click the green **Code** button → **Download ZIP**
3. Follow the steps above to unzip it

---

## Part 2 — Put `rojo.exe` in the right folder

1. Go to **https://github.com/rojo-rbx/rojo/releases**
2. Click the latest release (top one)
3. Download the file that says **`windows`** — e.g. `rojo-7.4.4-windows-x86_64.zip`
4. Open your **Downloads** folder (Windows + E → Downloads)
5. **Right-click** the zip → **Extract All** → Extract
6. Open the extracted folder — you should see **`rojo.exe`**
7. **Copy** `rojo.exe` (right-click → Copy)
8. Go back to your **`roblox-game`** folder (the one with `default.project.json`)
9. **Paste** it there (right-click → Paste)

   Now your folder looks like this:
   ```
   roblox-game/              ← THIS folder
   ├── default.project.json
   ├── rojo.exe              ← YOU PUT THIS HERE
   ├── README.md
   └── src/
   ```

   ✅ **Check:** `rojo.exe` and `default.project.json` are in the **same** folder.

---

## Part 3 — Open PowerShell INSIDE the game folder

This is the part most people get wrong. You must open PowerShell *inside* `roblox-game`, not anywhere else.

### Method 1 — Address bar (easiest)

1. Open the **`roblox-game`** folder in File Explorer
   (the one with `default.project.json` + `rojo.exe`)
2. Click in the **address bar** at the top
   (the white bar that shows the folder path — click it)
3. Type exactly this, then press **Enter**:
   ```
   powershell
   ```
4. A blue PowerShell window opens. Look at the top line — it should say something like:
   ```
   PS C:\Users\YourName\Downloads\awesome-freellm-apis-main\roblox-game>
   ```
   ✅ **Check:** The path ends with `\roblox-game`. If it doesn't, you opened it in the wrong folder — close it and try again.

### Method 2 — Right-click (alternative)

1. Open the **`roblox-game`** folder
2. **Shift + Right-click** on empty space inside the folder
3. Click **"Open PowerShell window here"** (or "Open in Terminal")
4. Same check: path must end with `\roblox-game`

### About Windows + R

- **Windows + R** opens a small "Run" box where you can type a program name (like `powershell` or `notepad`).
- You *can* use it, but it opens PowerShell in your home folder (`C:\Users\YourName`), **not** in `roblox-game`.
- So for this setup, **don't use Windows + R** — use Method 1 or 2 above so PowerShell opens in the right folder.

---

## Part 4 — Start the server

In the PowerShell window (must show `...\roblox-game>`):

1. Type exactly this (copy-paste it):
   ```
   .\rojo.exe serve
   ```
2. Press **Enter**
3. You should see:
   ```
   Serving on http://localhost:34872
   ```

   ✅ **Leave this window OPEN.** Don't close it. This is your server.

> ❌ **".\rojo.exe is not recognized"?**
> You might have typed `rojo serve` (without `.\`). The `.\` means "run the file in THIS folder". Copy the exact command above.
>
> ❌ **"running scripts is disabled"?**
> Type this first, press Enter, then try `.\rojo.exe serve` again:
> ```
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> ```

---

## Part 5 — Connect in Roblox Studio

1. Open **Roblox Studio**
2. Open any **Baseplate** (File → New → Baseplate, or open your game file)
3. At the top, click the **Plugins** tab
4. Click the **Rojo** button (if you don't see it, install it first — see SETUP-GUIDE.md Step 2)
5. A small Rojo popup appears → click **Connect**
6. It should turn **green** and say **Connected!**

   In the **Explorer** panel (right side), check you see:
   - `ReplicatedStorage → Shared`
   - `ServerScriptService → Server`
   - `StarterPlayer → StarterPlayerScripts → Client`

   ✅ If you see those 3, **it worked!** Press **Play ▶️**.

---

## Quick recap — the folder journey

```
Downloads/
└── awesome-freellm-apis-main/     ← unzip the repo here
    └── roblox-game/               ← OPEN THIS FOLDER
        ├── default.project.json   ← must be here
        ├── rojo.exe               ← you put this here
        └── src/                   ← game code
```

**You always work inside `roblox-game`.** PowerShell opens there, `rojo.exe` lives there, `default.project.json` lives there.

---

## Still stuck?

Tell me:
1. What folder path does your PowerShell show at the top? (e.g. `PS C:\Users\...`)
2. What error message do you see?
3. Screenshot of File Explorer showing your `roblox-game` folder contents

I'll tell you exactly what's wrong from that.
