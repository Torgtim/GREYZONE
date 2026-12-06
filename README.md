Generated with Claude for a test or contest

# GREYZONE

Online top-down fighting game for the browser. Mobile first, PC supported. Black, white and grey only.

## Play
- **In the browser right now:** https://torgtim.github.io/GREYZONE/
- **Offline vs bots:** press **Play**.
- **Host from any browser, also a phone:** **Servers → Start server**. You get a 5-letter code (shown top left in game and in the pause menu). Friends open the same page, go to **Servers**, type the code and press **Join**. Up to 8 players plus bots. The host's tab must stay open; the match keeps running while the host is in the pause menu.
- **Dedicated PC server:** see below. Join it with `IP:port` instead of a code.

In-browser hosting uses WebRTC through [PeerJS](https://peerjs.com/) (its free public signaling and relay servers), so it works from GitHub Pages without any server of your own.

## Host a server
1. Install [Node.js](https://nodejs.org) (18 or newer).
2. In this folder: `npm install` (once), then `npm start`.
3. The console prints your LAN address, e.g. `http://192.168.1.20:8080`. Friends on the same network open that address.
4. Options: `node server.js --bots 6 --max 16 --port 8080 --name "My server"`

Joining a dedicated server by `IP:port` does not work from the GitHub Pages version (https pages may not connect to an unencrypted ws:// server). Open the game from the server's own address instead, or use in-browser hosting with a code.

To play over the internet, forward the port (TCP 8080) on your router and share your public IP.

## Content
- 20 guns (real names), 20 swords, 5 knives/daggers, 5 other melee, 10 heals (real names), 11 abilities.
- Equip up to 5 things (any mix).
- Settings: rebind every action to any key, mouse button or scroll wheel. On mobile, drag every button anywhere, resize it, change what it does, add or remove buttons.

## Files
- `server.js` – HTTP + WebSocket server, runs the authoritative match at 30 ticks/s.
- `docs/data.js` – all items and stats.
- `docs/sim.js` – game simulation and bot AI (shared by server and offline mode).
- `docs/host.js` – host logic (join, input, snapshots) shared by the Node server and in-browser hosting.
- `docs/render.js` – greyscale weapon art, world and effects.
- `docs/input.js` – keybinds, touch controls, layout editor.
- `docs/main.js` – menus, equipment, servers, HUD, networking.
