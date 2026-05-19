// ==========================================================
// CYBER SNAKE - GAME ENGINE & LOGIC
// ==========================================================

// --- DOM ELEMENTS ---
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Overlays & HUD
const uiLayer = document.getElementById("ui-layer");
const startScreen = document.getElementById("start-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const leaderboardScreen = document.getElementById("leaderboard-screen");
const hud = document.getElementById("hud");

// Buttons & Inputs
const startBtn = document.getElementById("start-btn");
const leaderboardBtn = document.getElementById("leaderboard-btn");
const saveScoreBtn = document.getElementById("save-score-btn");
const restartBtn = document.getElementById("restart-btn");
const backBtn = document.getElementById("back-btn");
const playerNameInput = document.getElementById("player-name");

// Text Displays
const scoreDisplay = document.getElementById("score-display");
const levelDisplay = document.getElementById("level-display");
const finalScoreDisplay = document.getElementById("final-score");
const leaderboardList = document.getElementById("leaderboard-list");

// --- GAME CONFIGURATION ---
const gridSize = 20;                  // 20x20 pixels per grid block
const tileCount = canvas.width / gridSize; // Total tiles (30x30 grid for 600px canvas)
const baseSpeed = 120;                // Starting interval in ms (lower is faster)
const speedDecreasePerLevel = 5;      // How much ms to subtract per level up
const localDataKey = "cyberSnakeLeaders"; // Local Storage key

// --- GAME STATE VARIABLES ---
let snake = [];        // Array of coordinates {x, y} representing the snake body
let food = {};         // Coordinate {x, y} representing the food
let dx = 1;            // X velocity (-1, 0, 1)
let dy = 0;            // Y velocity (-1, 0, 1)
let score = 0;         // Current score
let level = 1;         // Current level
let currentSpeed = baseSpeed; // Current game tick speed
let gameLoopTimeout;   // Timeout reference to handle the game loop
let isGameRunning = false;
let nextDx = 1;        // Queued X velocity (prevents rapid double-turns causing self-collision)
let nextDy = 0;        // Queued Y velocity

// ==========================================================
// CORE GAME LOOP & INITIALIZATION
// ==========================================================

/**
 * Initializes/Resets the game state and starts the loop.
 */
function initGame() {
    // Reset snake to center of grid
    snake = [
        { x: 15, y: 15 },
        { x: 14, y: 15 },
        { x: 13, y: 15 }
    ];
    
    // Reset directions
    dx = 1;
    dy = 0;
    nextDx = 1;
    nextDy = 0;
    
    // Reset stats
    score = 0;
    level = 1;
    currentSpeed = baseSpeed;
    
    // Update HUD
    updateHUD();
    
    // Generate initial food position
    spawnFood();
    
    // UI transitions
    uiLayer.classList.add("hidden"); // Hide glass layer entirely
    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    leaderboardScreen.classList.add("hidden");
    hud.classList.remove("hidden"); // Show in-game HUD
    
    isGameRunning = true;
    
    // Start loop
    clearTimeout(gameLoopTimeout);
    gameLoop();
}

/**
 * The main game loop recursive function.
 * Uses setTimeout instead of requestAnimationFrame to easily control grid-based movement speed.
 */
function gameLoop() {
    if (!isGameRunning) return;

    // Apply the queued directions (prevents instant reverse self-kill bugs)
    dx = nextDx;
    dy = nextDy;

    // 1. Move the snake head based on direction
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // 2. Check for collisions (Walls or Self) BEFORE adding the new head
    if (checkCollision(head)) {
        handleGameOver();
        return; // Stop the loop
    }

    // 3. Add the new head to the front of the snake array
    snake.unshift(head);

    // 4. Check if food was eaten
    if (head.x === food.x && head.y === food.y) {
        handleFoodEaten();
    } else {
        // If no food eaten, remove the tail end so the snake "moves"
        snake.pop();
    }

    // 5. Render the new frame
    drawFrame();

    // 6. Schedule the next frame based on current speed
    gameLoopTimeout = setTimeout(gameLoop, currentSpeed);
}

// ==========================================================
// GAME LOGIC HELPERS
// ==========================================================

/**
 * Validates if the next position hits a wall or the snake's own body.
 * @param {Object} head - The calculated next {x, y} position of the head.
 * @returns {boolean} True if collision detected, False otherwise.
 */
function checkCollision(head) {
    // Wall Collision Check (Out of bounds)
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }

    // Self Collision Check
    // Loop through current body parts. If head coords match any body coord, crash!
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }

    return false;
}

/**
 * Handles logic when snake head lands on food.
 * Increases score, calculates level ups, and spawns new food.
 */
function handleFoodEaten() {
    score += 10; // 10 points per food
    
    // Calculate level (Level up every 10 foods eaten, which is 100 points)
    const newLevel = Math.floor(score / 100) + 1;
    
    // If level increases, decrease interval timeout to make game faster
    if (newLevel > level) {
        level = newLevel;
        // Ensure speed doesn't drop to 0 or become unplayable (cap at ~40ms)
        currentSpeed = Math.max(40, baseSpeed - ((level - 1) * speedDecreasePerLevel));
    }
    
    updateHUD();
    spawnFood();
}

/**
 * Generates a random coordinate for food that is NOT currently occupied by the snake.
 */
function spawnFood() {
    let validPosition = false;
    while (!validPosition) {
        // Pick random grid coordinates
        food = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
        
        // Assume valid until proven otherwise
        validPosition = true;
        
        // Verify food didn't spawn inside the snake
        for (let part of snake) {
            if (part.x === food.x && part.y === food.y) {
                validPosition = false;
                break;
            }
        }
    }
}

/**
 * Updates DOM elements for the in-game HUD.
 */
function updateHUD() {
    scoreDisplay.innerText = score;
    levelDisplay.innerText = level;
}

/**
 * Stops the game and triggers the Game Over UI state.
 */
function handleGameOver() {
    isGameRunning = false;
    hud.classList.add("hidden");
    uiLayer.classList.remove("hidden");
    gameOverScreen.classList.remove("hidden");
    
    // Apply final score
    finalScoreDisplay.innerText = score;
    playerNameInput.value = ""; // clear input
    playerNameInput.focus();
}

// ==========================================================
// GRAPHICS & RENDERING
// ==========================================================

/**
 * Wipes the canvas and redraws all elements.
 */
function drawFrame() {
    // 1. Clear Canvas (semi-transparent black for slight trailing effect)
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Draw Food
    drawFood();

    // 3. Draw Snake
    drawSnake();
}

/**
 * Renders the neon food item on the canvas with a glow effect.
 */
function drawFood() {
    const x = food.x * gridSize;
    const y = food.y * gridSize;

    // Set Glow Effects
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#f0f"; // Neon Pink
    ctx.fillStyle = "#ff00ff";

    // Draw slightly smaller than grid size to maintain margins
    ctx.fillRect(x + 2, y + 2, gridSize - 4, gridSize - 4);
    
    // Reset shadow for performance
    ctx.shadowBlur = 0;
}

/**
 * Renders the snake segments with gradient and glow effects.
 */
function drawSnake() {
    snake.forEach((part, index) => {
        const x = part.x * gridSize;
        const y = part.y * gridSize;

        // Head vs Body coloring
        if (index === 0) {
            // Head is bright white with cyan glow
            ctx.shadowBlur = 20;
            ctx.shadowColor = "#0ff"; // Neon Cyan
            ctx.fillStyle = "#ffffff";
        } else {
            // Body is neon cyan with slight glow
            ctx.shadowBlur = 10;
            ctx.shadowColor = "#0ff";
            ctx.fillStyle = "#00ffff";
        }

        // Draw segment
        ctx.fillRect(x + 1, y + 1, gridSize - 2, gridSize - 2);
    });
    
    // Reset shadow
    ctx.shadowBlur = 0;
}

// ==========================================================
// CONTROLS / INPUT HANDLING
// ==========================================================

window.addEventListener("keydown", (e) => {
    // Prevent default scrolling for arrow keys
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
    }

    // Determine direction based on input. 
    // IMPORTANT: Conditionals prevent 180-degree turns (e.g., going Left while currently going Right)
    switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
            if (dy === 0) { nextDx = 0; nextDy = -1; }
            break;
        case "ArrowDown":
        case "s":
        case "S":
            if (dy === 0) { nextDx = 0; nextDy = 1; }
            break;
        case "ArrowLeft":
        case "a":
        case "A":
            if (dx === 0) { nextDx = -1; nextDy = 0; }
            break;
        case "ArrowRight":
        case "d":
        case "D":
            if (dx === 0) { nextDx = 1; nextDy = 0; }
            break;
        case "Enter":
            // Quick start/restart mapped to Enter key
            if (!isGameRunning) {
                if (!gameOverScreen.classList.contains("hidden")) {
                    saveScoreBtn.click(); // Save score and reset if in game over screen
                } else if (!startScreen.classList.contains("hidden")) {
                    initGame(); // Start from start screen
                }
            }
            break;
    }
});

// ==========================================================
// LOCAL STORAGE & LEADERBOARD SYSTEM
// ==========================================================

/**
 * Retrieves the Top 5 leaderboard array from the browser's Local Storage.
 * @returns {Array} Array of score objects {name, score}.
 */
function getLeaderboard() {
    try {
        const data = localStorage.getItem(localDataKey);
        if (data) {
            let parsed = JSON.parse(data);
            // Validate data structure to prevent old/corrupted data from breaking the game
            if (Array.isArray(parsed)) {
                return parsed.filter(entry => 
                    entry && 
                    typeof entry === 'object' && 
                    entry.name !== undefined && 
                    entry.score !== undefined &&
                    !isNaN(entry.score)
                );
            }
        }
    } catch (e) {
        console.error("Corrupted local storage data", e);
    }
    return []; // Return empty if nothing saved yet or invalid
}

/**
 * Saves a new score to Local Storage, sorts the leaderboard, and keeps only Top 5.
 * @param {string} name - Player's callsign.
 * @param {number} finalScore - The score achieved.
 */
function saveScore(name, finalScore) {
    if (!name || !name.trim()) name = "UNKNOWN"; // Default name
    
    const leaderboard = getLeaderboard();
    
    // Add new entry
    leaderboard.push({ name: name.trim().toUpperCase(), score: Number(finalScore) });
    
    // Sort descending by score
    leaderboard.sort((a, b) => b.score - a.score);
    
    // Keep only top 5
    const top5 = leaderboard.slice(0, 5);
    
    // Save back to local storage as JSON string
    try {
        localStorage.setItem(localDataKey, JSON.stringify(top5));
    } catch (e) {
        console.error("Failed to save to LocalStorage", e);
    }
}

/**
 * Fetches data from Local Storage and renders HTML list items for the UI.
 */
function renderLeaderboard() {
    const data = getLeaderboard();
    leaderboardList.innerHTML = ""; // Clear existing list
    
    if (data.length === 0) {
        leaderboardList.innerHTML = "<li>NO DATA FOUND</li>";
        return;
    }

    data.forEach((entry, index) => {
        // Fallbacks added just in case of any remaining edge case formatting issues
        const displayName = entry.name || "UNKNOWN";
        const displayScore = entry.score !== undefined ? entry.score : 0;
        
        const li = document.createElement("li");
        li.innerHTML = `<span>#${index + 1} ${displayName}</span> <span class="neon-text">${displayScore}</span>`;
        leaderboardList.appendChild(li);
    });
}

// ==========================================================
// EVENT LISTENERS (UI BUTTONS)
// ==========================================================

// Start screen -> Initialize game
startBtn.addEventListener("click", initGame);

// View Leaderboard from Start
leaderboardBtn.addEventListener("click", () => {
    startScreen.classList.add("hidden");
    leaderboardScreen.classList.remove("hidden");
    renderLeaderboard();
});

// Back from Leaderboard -> Start Screen
backBtn.addEventListener("click", () => {
    leaderboardScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
});

// Save Score from Game Over -> Leaderboard
saveScoreBtn.addEventListener("click", () => {
    const name = playerNameInput.value;
    saveScore(name, score);
    
    gameOverScreen.classList.add("hidden");
    leaderboardScreen.classList.remove("hidden");
    renderLeaderboard();
});

// Restart Game directly from Game Over
restartBtn.addEventListener("click", initGame);

// Ensure initial state shows start screen
drawFrame(); // Draw a blank frame behind UI
