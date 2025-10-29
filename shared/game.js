class TicTacToe {
    constructor() {
        this.reset();
    }

    reset() {
        this.board = Array(9).fill(null);
        this.nextTurn = 'X';
        this.winner = null;
        this.draw = false;
    }

    isValidMove(index, player) {
        if (this.winner || this.draw) return false;
        if (player !== this.nextTurn) return false;
        if (this.board[index] !== null) return false;
        return true;
    }

    makeMove(index, player) {
        if (!this.isValidMove(index, player)) return false;
        this.board[index] = player;
        this.checkWinner();
        if (!this.winner) this.nextTurn = player === 'X' ? 'O' : 'X';
        return true;
    }

    checkWinner() {
        const combos = [
            [0,1,2],[3,4,5],[6,7,8], // rows
            [0,3,6],[1,4,7],[2,5,8], // cols
            [0,4,8],[2,4,6]          // diagonals
        ];

        for (let [a,b,c] of combos) {
            if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
                this.winner = this.board[a];
                return;
            }
        }

        if (this.board.every(cell => cell !== null)) {
            this.draw = true;
        }
    }
}

module.exports = TicTacToe;
