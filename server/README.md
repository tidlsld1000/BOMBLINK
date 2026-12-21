# BOMBLINK V0.2.2 — online server prototype

This development checkpoint integrates the same-origin HTTP/WebSocket server into the original Christmas game. Offline AI, local 2P and practice are preserved; the separate online lab is retained for diagnostics.

## Run locally on Windows

Install Node.js 22 or newer. From the repository:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
node --test
node server/index.mjs
```

Open http://127.0.0.1:8080/ in two browser windows and choose Online 1:1. In one window select the map and character and create a room. Enter the six-character room code in the second window and join; both players click Ready, then the host clicks Start. Rooms are private by default; the host can choose to list a room before creating it. Refresh the open-room list or join by code. Each player uses WASD/arrow keys, Space, Shift, Q, direction buttons, left-click movement and right-click gate placement. Online pause is disabled. The server uses the same engine, max HP, core damage and ability rules as the offline game.

The diagnostic page remains at http://127.0.0.1:8080/online-lab.html.

## Protocol

- HTTP GET /health reports server status.
- HTTP GET /rooms returns only listed rooms with one free slot. WebSocket /ws accepts JSON create, join, ready, start, input and leave commands. Only the host can start and only when both members are ready.
- The server owns room membership, player identity, movement, gates, abilities, cores, HP, timer and match result.
- Per-client command sequence numbers and shape/parameter validation reject invalid or replayed commands. The server simulates at 20 ticks/sec and broadcasts snapshots at 10 ticks/sec.
- A room waits for at most five minutes; a waiting guest leaving resets readiness and permits another guest, while a waiting host leaving closes the room; completed rooms expire after one minute. Disconnect during a match ends it with the remaining player as the winner.
- The prototype uses bounded rooms and connections, a 1 KiB maximum WebSocket message size, rate limiting, heartbeat and same-origin browser handshake checks. These are basic local prototype protections, not a production security certification.

## Accounts and records
Open Account / Ranking on the main page. Register a nickname (3–16 Korean or Latin letters, numbers or underscores) and a test password (12–128 characters). Login and logout use an HttpOnly, SameSite=Strict cookie and same-origin JSON POST requests on localhost. The database at data/bomblink.sqlite is excluded from Git; user data and match outcomes persist across restarts. Sessions are in memory and expire after 12 hours or restart. The server records completed games and disconnect forfeits for two distinct logged-in accounts only; guest matches, shutdowns and offline games do not count. Wins award 3 points, draws 1 and losses 0. Rankings are provisional and do not yet prevent collusion. No personal email or real password is required. Do not reuse an existing password.

## Limitations

The default bind address is loopback (127.0.0.1). A public deployment requires a suitable Node host, HTTPS/WSS, identity/authentication, stronger abuse controls and deployment testing. This checkpoint does not support reconnect, password recovery, email verification, anti-collusion, Internet matchmaking, or production Internet hosting. Account endpoints are loopback-only; HTTP is for local development, not real credentials or public deployment. The integrated UI uses bounded visual interpolation between authoritative snapshots; it never advances game rules locally. The separate lab page remains simplified. Do not expose the prototype directly to the public Internet.

The server uses ws with the exact version in package-lock.json. No existing game assets or game logic were removed.
