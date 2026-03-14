const io = require("socket.io")(process.env.PORT || 3000, {
    cors: { origin: "*" }
});

let players = {}; // { socketId: side }
let gameState = {
    ball: { x: 200, y: 300, dx: 4, dy: 4 },
    paddles: { top: 160, bottom: 160 },
    scores: { top: 0, bottom: 0 }
};

io.on("connection", (socket) => {
    console.log("New Connection: " + socket.id);

    socket.on("join_game", (userId) => {
        const playerCount = Object.keys(players).length;
        if (playerCount === 0) {
            players[socket.id] = "top";
            socket.emit("assign_player", "top");
        } else if (playerCount === 1) {
            players[socket.id] = "bottom";
            socket.emit("assign_player", "bottom");
            // နှစ်ယောက်ပြည့်မှ ဘောလုံးစလှုပ်မည်
            startGameLoop();
        }
    });

    socket.on("move_paddle", (data) => {
        if (data.side === "top") gameState.paddles.top = data.x;
        if (data.side === "bottom") gameState.paddles.bottom = data.x;
    });

    socket.on("disconnect", () => {
        delete players[socket.id];
        if (Object.keys(players).length === 0) {
            stopGameLoop();
        }
    });
});

let gameInterval;
function startGameLoop() {
    if (gameInterval) return;
    gameInterval = setInterval(() => {
        // ဘောလုံးရွှေ့လျားမှု
        gameState.ball.x += gameState.ball.dx;
        gameState.ball.y += gameState.ball.dy;

        // နံရံနှင့်တိုက်မိခြင်း (ဘေးဘက်)
        if (gameState.ball.x <= 0 || gameState.ball.x >= 400) gameState.ball.dx *= -1;

        // Paddle နှင့်တိုက်မိခြင်း (Top)
        if (gameState.ball.y <= 30 && gameState.ball.x >= gameState.paddles.top && gameState.ball.x <= gameState.paddles.top + 80) {
            gameState.ball.dy *= -1;
        }

        // Paddle နှင့်တိုက်မိခြင်း (Bottom)
        if (gameState.ball.y >= 570 && gameState.ball.x >= gameState.paddles.bottom && gameState.ball.x <= gameState.paddles.bottom + 80) {
            gameState.ball.dy *= -1;
        }

        // ရမှတ်ရခြင်း (Game Reset)
        if (gameState.ball.y < 0) {
            gameState.scores.bottom++;
            resetBall();
        } else if (gameState.ball.y > 600) {
            gameState.scores.top++;
            resetBall();
        }

        io.emit("update_state", gameState);
    }, 1000 / 60); // 60 FPS
}

function resetBall() {
    gameState.ball = { x: 200, y: 300, dx: 4, dy: 4 };
}

function stopGameLoop() {
    clearInterval(gameInterval);
    gameInterval = null;
}