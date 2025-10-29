# Tic-Tac-Toe WebSocket CLI Game

A **real-time multiplayer Tic-Tac-Toe** game over WebSockets. Players can connect to two independent backend servers and play from the CLI (no browser needed). The servers synchronize moves in real-time.

---

## Features

* Two independent WebSocket servers with federation.
* CLI-based client with ASCII board display.
* Move validation, turn management, and win/draw detection.
* Real-time updates across servers.

---

## Installation

1. Clone the repository:

```bash
git clone https://github.com/barBen/fusion.git
cd fusion
```

2. Install dependencies:

```bash
npm install
```

---

## Usage

### Start Servers

Run two servers on different ports:

```bash
# Server A
node server.js 3001 3002

# Server B
node server.js 3002 3001
```

* **First argument:** server port.
* **Second argument:** peer server port.

### Start Clients

Connect a client to either server:

```bash
# Player X on Server A
node client.js ws://localhost:3001 X

# Player O on Server B
node client.js ws://localhost:3002 O
```

* Arguments: `<SERVER_URL> <PLAYER>`
* Use the same `GAME_ID` for both players to join the same game.

---

## Controls

* Enter moves as `row,col` (e.g., `0,2` for top-right cell).
* The board updates automatically in the terminal.

---