Generated with Claude for a test or contest

# GREYZONE

Online top-down fighting game for the browser. Mobile first, PC supported. Black, white and grey only.

## Play
- **In the browser right now:** https://torgtim.github.io/GREYZONE/ (offline vs bots).
- **Offline vs bots:** open `docs/index.html` (or the server address) and press **Play**.
- **Online:** one person hosts, everyone else opens the host's address in a browser and presses **Servers → Join**.

## Host a server
1. Install [Node.js](https://nodejs.org) (18 or newer).
2. In this folder: `npm install` (once), then `npm start`.
3. The console prints your LAN address, e.g. `http://192.168.1.20:8080`. Friends on the same network open that address.
4. Options: `node server.js --bots 6 --max 16 --port 8080 --name "My server"`

Online play needs the Node server: the GitHub Pages version is https, and browsers block it from joining an unencrypted ws:// server. Open the game from the server's own address instead.

To play over the internet, forward the port (TCP 8080) on your router and share your public IP.

## Content
- 20 guns (real names), 20 swords, 5 knives/daggers, 5 other melee, 10 heals (real names), 11 abilities.
- Equip up to 5 things (any mix).
- Settings: rebind every action to any key, mouse button or scroll wheel. On mobile, drag every button anywhere, resize it, change what it does, add or remove buttons.

## Files
- `server.js` – HTTP + WebSocket server, runs the authoritative match at 30 ticks/s.
- `docs/data.js` – all items and stats.
- `docs/sim.js` – game simulation and bot AI (shared by server and offline mode).
- `docs/render.js` – greyscale weapon art, world and effects.
- `docs/input.js` – keybinds, touch controls, layout editor.
- `docs/main.js` – menus, equipment, servers, HUD, networking.
