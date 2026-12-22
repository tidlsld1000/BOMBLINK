# BOMBLINK V0.2.4 — Day 13 multiplayer verification

## Windows local run

Use Node.js 22.13 or newer. From the repository:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
node --test
npm.cmd run check:multiplayer
node server/index.mjs
```

Open http://127.0.0.1:8080/ in two browser windows and choose Online 1:1. Create and join a room, mark both players ready, then start as host. The server owns the game state and records ranked matches only for two distinct local accounts. The diagnostic page is at http://127.0.0.1:8080/online-lab.html.

## Multiplayer check

`npm.cmd run check:multiplayer` starts an isolated loopback server with an in-memory database, creates 8 rooms and 16 WebSocket clients, sends inputs, checks matching snapshots and disconnect isolation, and closes all rooms. It prints a JSON report with acknowledgement latency, event loop delay and received bytes. No accounts are created.

For a bounded larger run:

```powershell
node tools/multiplayer-check.mjs --rooms=16 --duration=3000
```

Rooms may be 1–16 and duration 600–10000 ms. The command exits with a nonzero code if validation fails. Latencies are measurements of the local computer, not pass thresholds. The test does not certify public hosting, internet latency or production capacity.

## Protocol and limitations

- `GET /health` reports status and `GET /rooms` lists only open, opted-in rooms. `/ws` carries validated room and input messages. The server simulates at 20 ticks/sec and broadcasts snapshots at 10 ticks/sec.
- The automated HTTP test checks that every browser module is available and private server and database files remain inaccessible.
- Local account endpoints require loopback and same-origin requests. The SQLite database in `data/` is excluded from Git. Sessions expire after 12 hours or a restart. Two distinct logged-in accounts are required for records.
- Public deployment, HTTPS/WSS, reconnect, matchmaking and anti-collusion remain outside this local prototype. Do not expose the server directly to the Internet.
