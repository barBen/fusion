const WebSocket = require('ws');
const TicTacToe = require('./shared/game');
const { v4: uuidv4 } = require('uuid');

const PORT = Number(process.argv[2]) || 3001;
const PEER_PORT = Number(process.argv[3]) || 3002;

let peerSocket = null;
const clients = new Map(); 
const game = new TicTacToe();

const wss = new WebSocket.Server({ port: PORT }, () => {
    console.log(`Server running on ws://localhost:${PORT}`);
});

function connectToPeer() {
    peerSocket = new WebSocket(`ws://localhost:${PEER_PORT}`);

    peerSocket.on('open', () => console.log(`Connected to peer server on ${PEER_PORT}`));
    peerSocket.on('message', (msg) => handlePeerMessage(JSON.parse(msg)));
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
    for (let ws of clients.values()) {
        ws.send(JSON.stringify({
            type: 'UPDATE',
            board: game.board,
            nextTurn: game.nextTurn,
            winner: game.winner,
            draw: game.draw
        }));
    }
}

wss.on('connection', (ws) => {
    const clientId = uuidv4();
    clients.set(clientId, ws);

    ws.on('message', (msg) => {
        const data = JSON.parse(msg);

        if (data.type === 'JOIN') {
            ws.send(JSON.stringify({
                type: 'UPDATE',
                board: game.board,
                nextTurn: game.nextTurn,
                winner: game.winner,
                draw: game.draw
            }));
        }

        if (data.type === 'MOVE' && game.isValidMove(data.index, data.player)) {
            game.makeMove(data.index, data.player);
            broadcastToClients();

            if (peerSocket && peerSocket.readyState === WebSocket.OPEN) {
                peerSocket.send(JSON.stringify(data));
            }
        }
    });

    ws.on('close', () => clients.delete(clientId));
});
