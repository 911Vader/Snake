const boardSize = 20;
const canvasSize = 480;
const cellSize = canvasSize / boardSize;
const initialSpeed = 150;
const minimumSpeed = 70;
const speedStep = 6;
const highScoreKey = "snake-high-score";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("highScore");
const speedElement = document.getElementById("speed");
const overlay = document.getElementById("overlay");
const overlayEyebrow = document.getElementById("overlayEyebrow");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const restartButton = document.getElementById("restartButton");
const touchButtons = document.querySelectorAll(".touch-button");

let snake;
let direction;
let queuedDirection;
let food;
let score;
let highScore;
let gameLoop;
let tickSpeed;
let gameStarted;
let gameOver;

function loadHighScore() {
  const saved = Number.parseInt(localStorage.getItem(highScoreKey) || "0", 10);
  return Number.isNaN(saved) ? 0 : saved;
}

function saveHighScore(nextHighScore) {
  localStorage.setItem(highScoreKey, String(nextHighScore));
}

function resetGame() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  direction = { x: 1, y: 0 };
  queuedDirection = { ...direction };
  food = generateFood();
  score = 0;
  tickSpeed = initialSpeed;
  gameStarted = false;
  gameOver = false;

  updateStats();
  showOverlay(
    "Ready?",
    "Press any arrow key to start",
    "Use arrow keys or WASD to move. Eat fruit, grow longer, and avoid crashing into the wall or yourself.",
  );
  stopLoop();
  draw();
}

function startGame() {
  if (gameStarted || gameOver) {
    return;
  }

  gameStarted = true;
  hideOverlay();
  runLoop();
}

function endGame() {
  gameOver = true;
  gameStarted = false;
  stopLoop();

  if (score > highScore) {
    highScore = score;
    saveHighScore(highScore);
  }

  updateStats();
  showOverlay(
    "Game Over",
    `Final score: ${score}`,
    "Press Space or Restart to play again.",
  );
}

function updateStats() {
  scoreElement.textContent = String(score);
  highScoreElement.textContent = String(highScore);
  speedElement.textContent = `${Math.max(1, Math.round((initialSpeed / tickSpeed) * 10) / 10)}x`;
}

function showOverlay(eyebrow, title, text) {
  overlayEyebrow.textContent = eyebrow;
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function generateFood() {
  let nextFood;

  do {
    nextFood = {
      x: Math.floor(Math.random() * boardSize),
      y: Math.floor(Math.random() * boardSize),
    };
  } while (snake?.some((segment) => segment.x === nextFood.x && segment.y === nextFood.y));

  return nextFood;
}

function runLoop() {
  stopLoop();
  gameLoop = window.setInterval(() => {
    update();
    draw();
  }, tickSpeed);
}

function stopLoop() {
  if (gameLoop) {
    window.clearInterval(gameLoop);
    gameLoop = null;
  }
}

function update() {
  direction = queuedDirection;

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  const hitWall =
    head.x < 0 || head.x >= boardSize || head.y < 0 || head.y >= boardSize;
  const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y);

  if (hitWall || hitSelf) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    food = generateFood();
    tickSpeed = Math.max(minimumSpeed, tickSpeed - speedStep);
    updateStats();
    runLoop();
  } else {
    snake.pop();
  }
}

function drawCell(x, y, color, radius = 6) {
  const px = x * cellSize;
  const py = y * cellSize;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(px + 1.5, py + 1.5, cellSize - 3, cellSize - 3, radius);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawCell(food.x, food.y, "#ff5964", 10);

  snake.forEach((segment, index) => {
    drawCell(
      segment.x,
      segment.y,
      index === 0 ? "#ffd166" : "#7bd389",
      index === 0 ? 10 : 8,
    );
  });

  const eyeOffsetX = direction.x === 0 ? 5 : direction.x > 0 ? 14 : 8;
  const eyeOffsetY = direction.y === 0 ? 5 : direction.y > 0 ? 14 : 8;
  const head = snake[0];
  const headPx = head.x * cellSize;
  const headPy = head.y * cellSize;

  ctx.fillStyle = "#201c17";
  ctx.beginPath();
  ctx.arc(headPx + eyeOffsetX, headPy + eyeOffsetY, 2.6, 0, Math.PI * 2);
  ctx.arc(
    headPx + (direction.x !== 0 ? eyeOffsetX : cellSize - eyeOffsetX),
    headPy + (direction.y !== 0 ? eyeOffsetY : cellSize - eyeOffsetY),
    2.6,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

function changeDirection(nextDirection) {
  const isReverse =
    nextDirection.x === -direction.x && nextDirection.y === -direction.y;

  if (isReverse || gameOver) {
    return;
  }

  queuedDirection = nextDirection;
  startGame();
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (key === " " && gameOver) {
    resetGame();
    return;
  }

  if (key === "arrowup" || key === "w") {
    changeDirection({ x: 0, y: -1 });
  } else if (key === "arrowdown" || key === "s") {
    changeDirection({ x: 0, y: 1 });
  } else if (key === "arrowleft" || key === "a") {
    changeDirection({ x: -1, y: 0 });
  } else if (key === "arrowright" || key === "d") {
    changeDirection({ x: 1, y: 0 });
  }
});

restartButton.addEventListener("click", resetGame);

touchButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const next = button.dataset.direction;

    if (next === "up") {
      changeDirection({ x: 0, y: -1 });
    } else if (next === "down") {
      changeDirection({ x: 0, y: 1 });
    } else if (next === "left") {
      changeDirection({ x: -1, y: 0 });
    } else if (next === "right") {
      changeDirection({ x: 1, y: 0 });
    }
  });
});

highScore = loadHighScore();
resetGame();
