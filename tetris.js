const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

let board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
let score = 0;
let lines = 0;
let level = 1;
let gameRunning = false;
let gamePaused = false;
let dropCounter = 0;
let dropInterval = 1000;

// Tetromino pieces
const PIECES = [
    { shape: [[1, 1, 1, 1]], color: '#00ffff' }, // I
    { shape: [[1, 1], [1, 1]], color: '#ffff00' }, // O
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#ff00ff' }, // T
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#ff6600' }, // L
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#0066ff' }, // J
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#00ff00' }, // S
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#ff0000' } // Z
];

let currentPiece = null;
let nextPiece = null;

class Tetromino {
    constructor(piece) {
        this.shape = piece.shape.map(row => [...row]);
        this.color = piece.color;
        this.x = Math.floor(COLS / 2) - Math.floor(this.shape[0].length / 2);
        this.y = 0;
    }

    rotate() {
        const rotated = this.shape[0].map((_, i) =>
            this.shape.map(row => row[i]).reverse()
        );
        const temp = this.shape;
        this.shape = rotated;
        if (!isValidMove(this.x, this.y, this)) {
            this.shape = temp;
        }
    }

    draw(context, offsetX = 0, offsetY = 0) {
        context.fillStyle = this.color;
        for (let row = 0; row < this.shape.length; row++) {
            for (let col = 0; col < this.shape[row].length; col++) {
                if (this.shape[row][col]) {
                    context.fillRect(
                        (offsetX + this.x + col) * BLOCK_SIZE + 1,
                        (offsetY + this.y + row) * BLOCK_SIZE + 1,
                        BLOCK_SIZE - 2,
                        BLOCK_SIZE - 2
                    );
                }
            }
        }
    }
}

function getRandomPiece() {
    return new Tetromino(PIECES[Math.floor(Math.random() * PIECES.length)]);
}

function isValidMove(x, y, piece) {
    for (let row = 0; row < piece.shape.length; row++) {
        for (let col = 0; col < piece.shape[row].length; col++) {
            if (piece.shape[row][col]) {
                const newX = x + col;
                const newY = y + row;

                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return false;
                }
                if (newY >= 0 && board[newY][newX]) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePiece() {
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const y = currentPiece.y + row;
                const x = currentPiece.x + col;
                if (y >= 0) {
                    board[y][x] = currentPiece.color;
                }
            }
        }
    }

    const completedLines = clearLines();
    score += completedLines * 100 * level;
    lines += completedLines;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 50);

    currentPiece = nextPiece;
    nextPiece = getRandomPiece();

    if (!isValidMove(currentPiece.x, currentPiece.y, currentPiece)) {
        gameOver();
    }

    updateUI();
}

function clearLines() {
    let clearedLines = 0;
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell)) {
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(0));
            clearedLines++;
            row++;
        }
    }
    return clearedLines;
}

function moveLeft() {
    if (isValidMove(currentPiece.x - 1, currentPiece.y, currentPiece)) {
        currentPiece.x--;
    }
}

function moveRight() {
    if (isValidMove(currentPiece.x + 1, currentPiece.y, currentPiece)) {
        currentPiece.x++;
    }
}

function rotate() {
    currentPiece.rotate();
    if (!isValidMove(currentPiece.x, currentPiece.y, currentPiece)) {
        currentPiece.rotate();
        currentPiece.rotate();
        currentPiece.rotate();
    }
}

function softDrop() {
    if (isValidMove(currentPiece.x, currentPiece.y + 1, currentPiece)) {
        currentPiece.y++;
        score += 1;
    } else {
        placePiece();
    }
}

function hardDrop() {
    while (isValidMove(currentPiece.x, currentPiece.y + 1, currentPiece)) {
        currentPiece.y++;
    }
    placePiece();
}

function drawBoard() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 0.5;
    for (let row = 0; row <= ROWS; row++) {
        ctx.beginPath();
        ctx.moveTo(0, row * BLOCK_SIZE);
        ctx.lineTo(canvas.width, row * BLOCK_SIZE);
        ctx.stroke();
    }
    for (let col = 0; col <= COLS; col++) {
        ctx.beginPath();
        ctx.moveTo(col * BLOCK_SIZE, 0);
        ctx.lineTo(col * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }

    // Draw placed pieces
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (board[row][col]) {
                ctx.fillStyle = board[row][col];
                ctx.fillRect(col * BLOCK_SIZE + 1, row * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
            }
        }
    }

    // Draw current piece
    if (currentPiece) {
        currentPiece.draw(ctx);
    }
}

function drawNextPiece() {
    nextCtx.fillStyle = '#000';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    if (nextPiece) {
        nextCtx.fillStyle = nextPiece.color;
        const offsetX = 2;
        const offsetY = 2;
        for (let row = 0; row < nextPiece.shape.length; row++) {
            for (let col = 0; col < nextPiece.shape[row].length; col++) {
                if (nextPiece.shape[row][col]) {
                    nextCtx.fillRect(
                        (offsetX + col) * 20 + 1,
                        (offsetY + row) * 20 + 1,
                        18,
                        18
                    );
                }
            }
        }
    }
}

function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('lines').textContent = lines;
    document.getElementById('level').textContent = level;
}

function gameOver() {
    gameRunning = false;
    alert(`Game Over! Final Score: ${score}`);
    resetGame();
}

function resetGame() {
    board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
    score = 0;
    lines = 0;
    level = 1;
    dropInterval = 1000;
    gameRunning = false;
    gamePaused = false;
    currentPiece = getRandomPiece();
    nextPiece = getRandomPiece();
    updateUI();
    document.getElementById('startBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
}

function gameLoop(currentTime) {
    if (gameRunning && !gamePaused) {
        dropCounter += 16;
        if (dropCounter > dropInterval) {
            softDrop();
            dropCounter = 0;
        }
    }

    drawBoard();
    drawNextPiece();
    requestAnimationFrame(gameLoop);
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    // Allow spacebar to work anytime game is running (even when paused)
    if (e.key === ' ') {
        e.preventDefault();
        togglePause();
        return;
    }

    if (!gameRunning || gamePaused) return;

    switch (e.key) {
        case 'ArrowLeft':
            e.preventDefault();
            moveLeft();
            break;
        case 'ArrowRight':
            e.preventDefault();
            moveRight();
            break;
        case 'ArrowUp':
            e.preventDefault();
            rotate();
            break;
        case 'ArrowDown':
            e.preventDefault();
            softDrop();
            break;
    }
});

// Button controls
document.getElementById('startBtn').addEventListener('click', () => {
    if (!gameRunning) {
        gameRunning = true;
        gamePaused = false;
        currentPiece = getRandomPiece();
        nextPiece = getRandomPiece();
        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;
    }
});

document.getElementById('pauseBtn').addEventListener('click', togglePause);

function togglePause() {
    if (gameRunning) {
        gamePaused = !gamePaused;
        document.getElementById('pauseBtn').textContent = gamePaused ? 'RESUME' : 'PAUSE';
    }
}

// Start game loop
requestAnimationFrame(gameLoop);
