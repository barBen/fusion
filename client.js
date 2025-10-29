const WebSocket = require('ws');
const readline = require('readline');

const SERVER_URL = process.argv[2] || 'ws://localhost:3001';
const PLAYER = process.argv[3] || 'X'; 

let board = Array(9).fill(null);
let nextTurn = null;
let winner = null;
let draw = false;

const ws = new WebSocket(SERVER_URL);

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function drawBoard() {
    const symbols = board.map(c => c || ' ');
    console.clear();
    console.log(`You are ${PLAYER}`);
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
        console.log('Game over.');
        rl.close();
        return;
    }
    if (nextTurn !== PLAYER) return;

    rl.question('Enter move (row,col): ', (input) => {
        const [row, col] = input.split(',').map(Number);
        const index = row * 3 + col;
        if (board[index] !== null || row < 0 || row > 2 || col < 0 || col > 2) {
            console.log('Invalid move! Try again.');
            promptMove();
            return;
        }
        ws.send(JSON.stringify({ type: 'MOVE', index, player: PLAYER }));
    });
}

ws.on('open', () => {
    console.log(`Connected to ${SERVER_URL}`);
    ws.send(JSON.stringify({ type: 'JOIN' }));
});

ws.on('message', (msg) => {
    const data = JSON.parse(msg);
    if (data.type === 'UPDATE') {
        board = data.board;
        nextTurn = data.nextTurn;
        winner = data.winner;
        draw = data.draw;
        drawBoard();
        promptMove();
    }
});

ws.on('close', () => {
    console.log('Disconnected from server.');
    rl.close();
});

ws.on('error', (err) => {
    console.error('WebSocket error:', err);
    rl.close();
});
