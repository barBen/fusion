const WebSocket = require('ws');
const readline = require('readline');

const SERVER_URL = process.argv[2] || 'ws://localhost:3001';

let PLAYER = null; 
let board = Array(9).fill(null);
let nextTurn = null;
let winner = null;
let draw = false;
let ws;
let isConnected = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function connectToServer() {
    ws = new WebSocket(SERVER_URL);

    ws.on('open', () => {
        console.log(`Connected to ${SERVER_URL}`);
        isConnected = true;
        reconnectAttempts = 0;
        ws.send(JSON.stringify({ type: 'JOIN' }));
    });

    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            if (data.type === 'ASSIGNED') {
                PLAYER = data.player;
                board = data.board;
                nextTurn = data.nextTurn;
                winner = data.winner;
                draw = data.draw;
                
                if (PLAYER) {
                    console.log(`\nYou have been assigned as player ${PLAYER}`);
                } else {
                    console.log('\nGame is full. You are spectating.');
                }
                
                drawBoard();
                promptMove();
            } else if (data.type === 'UPDATE') {
                board = data.board;
                nextTurn = data.nextTurn;
                winner = data.winner;
                draw = data.draw;
                drawBoard();
                promptMove();
            } else if (data.type === 'ERROR') {
                console.error('Server error:', data.message);
                promptMove();
            }
        } catch (error) {
            console.error('Error parsing server message:', error.message);
        }
    });

    ws.on('close', () => {
        isConnected = false;
        console.log('Disconnected from server.');
        
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS && !winner && !draw) {
            reconnectAttempts++;
            console.log(`Reconnecting... (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
            setTimeout(connectToServer, 3000);
        } else {
            rl.close();
        }
    });

    ws.on('error', (err) => {
        if (err.code === 'ECONNREFUSED') {
            console.error('Cannot connect to server. Is it running?');
        } else {
            console.error('WebSocket error:', err.message);
        }
    });
}

function drawBoard() {
    const symbols = board.map(c => c || ' ');
    console.clear();
    
    if (PLAYER) {
        console.log(`You are player ${PLAYER}`);
    } else {
        console.log('You are spectating');
    }
    
    console.log(`Next turn: ${nextTurn}`);
    console.log('   0   1   2');
    console.log(`0  ${symbols[0]} | ${symbols[1]} | ${symbols[2]}`);
    console.log('  ---+---+---');
    console.log(`1  ${symbols[3]} | ${symbols[4]} | ${symbols[5]}`);
    console.log('  ---+---+---');
    console.log(`2  ${symbols[6]} | ${symbols[7]} | ${symbols[8]}`);
    if (winner) console.log(`Winner: ${winner}`);
    if (draw) console.log("It's a draw!");
}

function promptMove() {
    if (winner || draw) {
        console.log('Game over. Press Ctrl+C to exit.');
        return;
    }
    
    if (!isConnected || !PLAYER || nextTurn !== PLAYER) {
        return;
    }

    rl.question('Enter move (row,col): ', (input) => {
        if (!input || !input.trim()) {
            console.log('Please enter a move.');
            promptMove();
            return;
        }

        const parts = input.split(',');
        if (parts.length !== 2) {
            console.log('Invalid format! Use: row,col (e.g., 0,2)');
            promptMove();
            return;
        }

        const row = Number(parts[0].trim());
        const col = Number(parts[1].trim());

        if (isNaN(row) || isNaN(col)) {
            console.log('Invalid numbers! Use digits 0-2.');
            promptMove();
            return;
        }

        if (row < 0 || row > 2 || col < 0 || col > 2) {
            console.log('Out of range! Use 0-2 for row and column.');
            promptMove();
            return;
        }

        const index = row * 3 + col;
        if (board[index] !== null) {
            console.log('Cell already taken! Try another position.');
            promptMove();
            return;
        }

        if (isConnected) {
            try {
                ws.send(JSON.stringify({ type: 'MOVE', index }));
            } catch (error) {
                console.error('Error sending move:', error.message);
                promptMove();
            }
        } else {
            console.log('Not connected to server.');
            promptMove();
        }
    });
}

connectToServer();

process.on('SIGINT', () => {
    console.log('\nExiting...');
    if (ws && isConnected) {
        ws.close();
    }
    rl.close();
    process.exit(0);
});
