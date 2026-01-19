class LionRunnerGame {
    constructor() {
        // DOM Elements
        this.gameArea = document.getElementById('game-area');
        this.lion = document.getElementById('lion');
        this.obstaclesContainer = document.getElementById('obstacles');
        this.bricksContainer = document.getElementById('bricks');
        this.throwingArm = document.getElementById('throwing-arm');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('high-score');
        this.finalScoreElement = document.getElementById('final-score');
        this.gameOverScreen = document.getElementById('game-over');
        this.startScreen = document.getElementById('start-screen');
        this.startBtn = document.getElementById('start-btn');
        this.restartBtn = document.getElementById('restart-btn');

        // Game State
        this.isPlaying = false;
        this.isJumping = false;
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('lionRunnerHighScore')) || 0;
        this.gameSpeed = 5;
        this.gravity = 0.6;
        this.jumpForce = -14;
        this.velocity = 0;
        this.groundLevel = 80;
        this.lionBottom = this.groundLevel;
        this.obstacles = [];
        this.bricks = [];
        this.lastObstacleTime = 0;
        this.minObstacleInterval = 1500;
        this.gameLoopId = null;

        // Brick throwing
        this.canThrow = true;
        this.throwCooldown = 500; // ms between throws
        this.brickSpeed = 12;

        // Initialize
        this.init();
    }

    init() {
        // Display high score
        this.highScoreElement.textContent = this.highScore;

        // Event Listeners
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.restartGame());

        // Keyboard controls
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Touch/Click controls
        this.gameArea.addEventListener('click', (e) => this.handleClick(e));
        this.gameArea.addEventListener('touchstart', (e) => this.handleTouch(e));
    }

    handleKeyDown(e) {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();

            if (!this.startScreen.classList.contains('hidden')) {
                this.startGame();
            } else if (this.isPlaying) {
                this.jump();
            } else if (this.gameOverScreen.classList.contains('active')) {
                this.restartGame();
            }
        }

        // X key to throw brick
        if (e.code === 'KeyX' && this.isPlaying) {
            e.preventDefault();
            this.throwBrick();
        }
    }

    handleClick(e) {
        if (e.target.tagName === 'BUTTON') return;

        if (this.isPlaying) {
            this.jump();
        }
    }

    handleTouch(e) {
        if (e.target.tagName === 'BUTTON') return;
        e.preventDefault();

        if (this.isPlaying) {
            // Two finger touch = throw brick, one finger = jump
            if (e.touches.length >= 2) {
                this.throwBrick();
            } else {
                this.jump();
            }
        }
    }

    startGame() {
        this.startScreen.classList.add('hidden');
        this.isPlaying = true;
        this.score = 0;
        this.gameSpeed = 5;
        this.minObstacleInterval = 1500;
        this.scoreElement.textContent = '0';
        this.lastObstacleTime = Date.now();
        this.lion.classList.remove('paused');
        this.canThrow = true;

        this.gameLoop();
    }

    restartGame() {
        // Clear obstacles
        this.obstacles.forEach(obs => obs.element.remove());
        this.obstacles = [];

        // Clear bricks
        this.bricks.forEach(brick => brick.element.remove());
        this.bricks = [];

        // Reset lion position
        this.lionBottom = this.groundLevel;
        this.velocity = 0;
        this.isJumping = false;
        this.lion.style.bottom = this.lionBottom + 'px';

        // Hide game over
        this.gameOverScreen.classList.remove('active');

        // Start game
        this.isPlaying = true;
        this.score = 0;
        this.gameSpeed = 5;
        this.minObstacleInterval = 1500;
        this.scoreElement.textContent = '0';
        this.lastObstacleTime = Date.now();
        this.lion.classList.remove('paused');
        this.canThrow = true;

        this.gameLoop();
    }

    jump() {
        if (!this.isJumping && this.lionBottom <= this.groundLevel + 5) {
            this.isJumping = true;
            this.velocity = this.jumpForce;
        }
    }

    throwBrick() {
        if (!this.canThrow || !this.isPlaying) return;

        this.canThrow = false;

        // Animate throwing arm
        if (this.throwingArm) {
            this.throwingArm.classList.add('throwing');
            setTimeout(() => {
                this.throwingArm.classList.remove('throwing');
            }, 300);
        }

        // Create brick element
        const brick = document.createElement('div');
        brick.classList.add('brick');

        // Position brick at monkey's hand
        const lionLeft = 80; // Lion's left position
        const brickStartX = lionLeft + 100; // Start from right side of lion/monkey
        const brickStartY = this.lionBottom + 80; // Above the lion

        brick.style.left = brickStartX + 'px';
        brick.style.bottom = brickStartY + 'px';

        this.bricksContainer.appendChild(brick);

        this.bricks.push({
            element: brick,
            x: brickStartX,
            y: brickStartY
        });

        // Reset throw cooldown
        setTimeout(() => {
            this.canThrow = true;
        }, this.throwCooldown);
    }

    gameLoop() {
        if (!this.isPlaying) return;

        this.update();
        this.gameLoopId = requestAnimationFrame(() => this.gameLoop());
    }

    update() {
        // Update score
        this.score++;
        this.scoreElement.textContent = Math.floor(this.score / 10);

        // Increase difficulty over time
        if (this.score % 500 === 0) {
            this.gameSpeed = Math.min(this.gameSpeed + 0.5, 15);
            this.minObstacleInterval = Math.max(this.minObstacleInterval - 50, 800);
        }

        // Apply gravity
        this.velocity += this.gravity;
        this.lionBottom -= this.velocity;

        // Ground collision
        if (this.lionBottom <= this.groundLevel) {
            this.lionBottom = this.groundLevel;
            this.velocity = 0;
            this.isJumping = false;
        }

        this.lion.style.bottom = this.lionBottom + 'px';

        // Spawn obstacles
        this.spawnObstacle();

        // Update obstacles
        this.updateObstacles();

        // Update bricks
        this.updateBricks();

        // Check collisions
        this.checkCollisions();

        // Check brick-obstacle collisions
        this.checkBrickCollisions();
    }

    spawnObstacle() {
        const now = Date.now();

        if (now - this.lastObstacleTime > this.minObstacleInterval + Math.random() * 1000) {
            this.createObstacle();
            this.lastObstacleTime = now;
        }
    }

    createObstacle() {
        const types = ['cactus', 'rock', 'bird'];
        const type = types[Math.floor(Math.random() * types.length)];

        const obstacle = document.createElement('div');
        obstacle.classList.add('obstacle');

        let width, height, bottomPos;

        switch (type) {
            case 'cactus':
                obstacle.innerHTML = '<div class="cactus"></div>';
                width = 30;
                height = 60;
                bottomPos = 0;
                break;
            case 'rock':
                obstacle.innerHTML = '<div class="rock"></div>';
                width = 45;
                height = 35;
                bottomPos = 0;
                break;
            case 'bird':
                obstacle.innerHTML = '<div class="bird"><div class="wing"></div></div>';
                width = 40;
                height = 25;
                // Birds fly at different heights
                bottomPos = 30 + Math.random() * 60;
                break;
        }

        obstacle.style.right = '-50px';
        obstacle.style.bottom = (this.groundLevel + bottomPos) + 'px';

        this.obstaclesContainer.appendChild(obstacle);

        this.obstacles.push({
            element: obstacle,
            type: type,
            x: this.gameArea.offsetWidth + 50,
            width: width,
            height: height,
            bottomPos: bottomPos
        });
    }

    updateObstacles() {
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.x -= this.gameSpeed;
            obs.element.style.right = (this.gameArea.offsetWidth - obs.x) + 'px';

            // Remove off-screen obstacles
            if (obs.x < -100) {
                obs.element.remove();
                this.obstacles.splice(i, 1);
            }
        }
    }

    updateBricks() {
        for (let i = this.bricks.length - 1; i >= 0; i--) {
            const brick = this.bricks[i];
            brick.x += this.brickSpeed;
            brick.element.style.left = brick.x + 'px';

            // Remove off-screen bricks
            if (brick.x > this.gameArea.offsetWidth + 50) {
                brick.element.remove();
                this.bricks.splice(i, 1);
            }
        }
    }

    checkBrickCollisions() {
        for (let i = this.bricks.length - 1; i >= 0; i--) {
            const brick = this.bricks[i];
            const brickRect = {
                left: brick.x,
                right: brick.x + 20,
                bottom: parseFloat(brick.element.style.bottom) || this.lionBottom + 80,
                top: (parseFloat(brick.element.style.bottom) || this.lionBottom + 80) + 12
            };

            for (let j = this.obstacles.length - 1; j >= 0; j--) {
                const obs = this.obstacles[j];
                const obsBottom = this.groundLevel + obs.bottomPos;
                const obsRect = {
                    left: obs.x - obs.width / 2,
                    right: obs.x + obs.width / 2,
                    bottom: obsBottom,
                    top: obsBottom + obs.height
                };

                // Check collision
                if (brickRect.right > obsRect.left &&
                    brickRect.left < obsRect.right &&
                    brickRect.top > obsRect.bottom &&
                    brickRect.bottom < obsRect.top) {

                    // Create explosion effect
                    this.createExplosion(obs.x, obsBottom + obs.height / 2);

                    // Remove obstacle
                    obs.element.remove();
                    this.obstacles.splice(j, 1);

                    // Remove brick
                    brick.element.remove();
                    this.bricks.splice(i, 1);

                    // Bonus points for destroying obstacle
                    this.score += 50;

                    break;
                }
            }
        }
    }

    createExplosion(x, y) {
        const explosion = document.createElement('div');
        explosion.classList.add('explosion');
        explosion.style.left = x + 'px';
        explosion.style.bottom = y + 'px';

        this.gameArea.appendChild(explosion);

        // Remove explosion after animation
        setTimeout(() => {
            explosion.remove();
        }, 400);
    }

    checkCollisions() {
        const lionRect = {
            left: 80 + 25, // Adjust for hitbox
            right: 80 + 60,
            bottom: this.lionBottom,
            top: this.lionBottom + 50
        };

        for (const obs of this.obstacles) {
            const obsBottom = this.groundLevel + obs.bottomPos;
            const obsRect = {
                left: obs.x - obs.width / 2,
                right: obs.x + obs.width / 2,
                bottom: obsBottom,
                top: obsBottom + obs.height
            };

            // Check collision
            if (lionRect.right > obsRect.left &&
                lionRect.left < obsRect.right &&
                lionRect.top > obsRect.bottom &&
                lionRect.bottom < obsRect.top) {
                this.gameOver();
                return;
            }
        }
    }

    gameOver() {
        this.isPlaying = false;
        cancelAnimationFrame(this.gameLoopId);

        const finalScore = Math.floor(this.score / 10);
        this.finalScoreElement.textContent = finalScore;

        // Update high score
        if (finalScore > this.highScore) {
            this.highScore = finalScore;
            this.highScoreElement.textContent = this.highScore;
            localStorage.setItem('lionRunnerHighScore', this.highScore);
        }

        this.lion.classList.add('paused');
        this.gameOverScreen.classList.add('active');
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LionRunnerGame();
});
