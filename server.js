const WebSocket = require('ws');
const TicTacToe = require('./shared/game');
const { v4: uuidv4 } = require('uuid');

const PORT = Number(process.argv[2]) || 3001;
const PEER_PORT = Number(process.argv[3]) || 3002;

if (isNaN(PORT) || PORT < 1024 || PORT > 65535) {
    console.error('Error: PORT must be between 1024 and 65535');
    process.exit(1);
}

if (isNaN(PEER_PORT) || PEER_PORT < 1024 || PEER_PORT > 65535) {
    console.error('Error: PEER_PORT must be between 1024 and 65535');
    process.exit(1);
}

if (PORT === PEER_PORT) {
    console.error('Error: PORT and PEER_PORT must be different');
    process.exit(1);
}

let peerSocket = null;
const clients = new Map(); 
const playerAssignments = new Map(); 
const game = new TicTacToe();

const wss = new WebSocket.Server({ port: PORT }, () => {
    console.log(`Server running on ws://localhost:${PORT}`);
});

function connectToPeer() {
    peerSocket = new WebSocket(`ws://localhost:${PEER_PORT}`);

    peerSocket.on('open', () => {
        console.log(`Connected to peer server on ${PEER_PORT}`);
        peerSocket.send(JSON.stringify({ type: 'PEER_HANDSHAKE' }));
    });

    peerSocket.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            handlePeerMessage(data);
        } catch (error) {
            console.error('Error parsing peer message:', error.message);
        }
    });

    peerSocket.on('close', () => {
        console.log('Peer disconnected, retrying in 3s...');
        setTimeout(connectToPeer, 3000);
    });
    peerSocket.on('error', () => {});
}

connectToPeer();

function handlePeerMessage(data) {
    if (data.type === 'MOVE' && game.isValidMove(data.index, data.player)) {
        game.makeMove(data.index, data.player);
        broadcastToClients();
    }
}

function broadcastToClients() {
    const message = JSON.stringify({
        type: 'UPDATE',
        board: game.board,
        nextTurn: game.nextTurn,
        winner: game.winner,
        draw: game.draw
    });

    for (let [clientId, ws] of clients.entries()) {
        if (ws.readyState === WebSocket.OPEN) {
            try {
                ws.send(message);
            } catch (error) {
                console.error(`Error sending to client ${clientId}:`, error.message);
            }
        }
    }
}

wss.on('connection', (ws) => {
    const clientId = uuidv4();
    let isPeerServer = false;
    let assignedPlayer = null;

    ws.on('message', (msg) => {
        const data = JSON.parse(msg);

        if (data.type === 'PEER_HANDSHAKE') {
            isPeerServer = true;
            console.log('Peer server connected');
            return;
        }

        if (data.type === 'JOIN' && !isPeerServer) {
            clients.set(clientId, ws);
                    
        if (playerAssignments.size === 0) {
            assignedPlayer = 'X';
            playerAssignments.set(clientId, assignedPlayer);
            console.log(`Client ${clientId} assigned as player ${assignedPlayer}`);
        } else if (playerAssignments.size === 1) {
            const firstPlayer = [...playerAssignments.values()][0];
            assignedPlayer = firstPlayer === 'X' ? 'O' : 'X';
            playerAssignments.set(clientId, assignedPlayer);
            console.log(`Client ${clientId} assigned as player ${assignedPlayer}`);
        } else {
            console.log(`Client ${clientId} connected as spectator (game full)`);
        }

            ws.send(JSON.stringify({
                type: 'ASSIGNED',
                player: assignedPlayer,
                board: game.board,
                nextTurn: game.nextTurn,
                winner: game.winner,
                draw: game.draw
            }));
        }

        if (data.type === 'MOVE') {
            if (isPeerServer) {
                if (game.isValidMove(data.index, data.player)) {
                    game.makeMove(data.index, data.player);
                    broadcastToClients();
                }
                return;
            }

            const player = playerAssignments.get(clientId);
            
            if (!player) {
                ws.send(JSON.stringify({ type: 'ERROR', message: 'You are not a player in this game' }));
                return;
            }

            if (!game.isValidMove(data.index, player)) {
                ws.send(JSON.stringify({ type: 'ERROR', message: 'Invalid move' }));
                return;
            }

            game.makeMove(data.index, player);
            broadcastToClients();

            if (peerSocket && peerSocket.readyState === WebSocket.OPEN) {
                peerSocket.send(JSON.stringify({ type: 'MOVE', index: data.index, player: player }));
            }
        }
    });

    ws.on('close', () => {
        if (isPeerServer) {
            console.log('Peer server disconnected');
            return;
        }

        clients.delete(clientId);
        const player = playerAssignments.get(clientId);
        if (player) {
            playerAssignments.delete(clientId);
            console.log(`Player ${player} (${clientId}) disconnected`);
        }
    });
});
