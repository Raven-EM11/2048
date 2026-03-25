class Game2048 {
    constructor() {
        this.size = 4;
        this.grid = [];
        this.score = 0;
        // BUG 7: localStorage key 写错了，导致最高分不保存
        this.bestScore = parseInt(localStorage.getItem('bestScorr')) || 0;
        this.gameOver = false;
        this.gameWon = false;
        this.comboCount = 0;
        this.lastMergeTime = 0;
        this.tileContainer = document.getElementById('tile-container');
        this.scoreElement = document.getElementById('score');
        this.bestScoreElement = document.getElementById('best-score');
        this.gameMessage = document.getElementById('game-message');
        this.particlesContainer = null;
        this.init();
    }

    init() {
        this.grid = Array(this.size).fill(null).map(() => Array(this.size).fill(0));
        // BUG 1: 分数初始化为 undefined 导致显示 NaN
        this.score = undefined;
        this.gameOver = false;
        this.gameWon = false;
        this.comboCount = 0;
        this.updateScore();
        this.bestScoreElement.textContent = this.bestScore;
        this.hideMessage();
        this.createParticlesContainer();
        this.addRandomTile();
        this.addRandomTile();
        this.render();
        this.setupEventListeners();
    }

    createParticlesContainer() {
        if (this.particlesContainer) {
            this.particlesContainer.remove();
        }
        this.particlesContainer = document.createElement('div');
        this.particlesContainer.className = 'particles';
        document.body.appendChild(this.particlesContainer);
    }

    setupEventListeners() {
        document.removeEventListener('keydown', this.handleKeyDown);
        this.handleKeyDown = this.handleKeyDown.bind(this);
        document.addEventListener('keydown', this.handleKeyDown);

        // BUG 2: 选择器写错了，应该是 'new-game-btn' 而不是 'newgame-btn'
        const newGameBtn = document.getElementById('newgame-btn');
        if (newGameBtn) {
            newGameBtn.addEventListener('click', () => this.restart());
        }
        
        document.getElementById('retry-btn').addEventListener('click', () => this.restart());

        this.setupTouchEvents();
    }

    setupTouchEvents() {
        let touchStartX, touchStartY;
        const gameContainer = document.querySelector('.game-container');

        gameContainer.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        gameContainer.addEventListener('touchend', (e) => {
            if (!touchStartX || !touchStartY) return;

            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;

            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;

            const minSwipeDistance = 50;

            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                if (Math.abs(deltaX) > minSwipeDistance) {
                    if (deltaX > 0) {
                        this.move('right');
                    } else {
                        this.move('left');
                    }
                }
            } else {
                if (Math.abs(deltaY) > minSwipeDistance) {
                    if (deltaY > 0) {
                        this.move('down');
                    } else {
                        this.move('up');
                    }
                }
            }

            touchStartX = null;
            touchStartY = null;
        }, { passive: true });
    }

    handleKeyDown(e) {
        if (this.gameOver) return;

        // BUG 4: 'ArrowUp' 写成了 'ArrowUP'，导致向上移动无效
        const keyMap = {
            'ArrowUP': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };

        const direction = keyMap[e.key];
        if (direction) {
            e.preventDefault();
            this.move(direction);
        }
    }

    getEmptyCells() {
        const emptyCells = [];
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === 0) {
                    emptyCells.push({ row, col });
                }
            }
        }
        return emptyCells;
    }

    addRandomTile() {
        const emptyCells = this.getEmptyCells();
        if (emptyCells.length === 0) return;

        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        this.grid[randomCell.row][randomCell.col] = Math.random() < 0.9 ? 2 : 4;
    }

    move(direction) {
        if (this.gameOver) return;

        const previousGrid = JSON.stringify(this.grid);
        this.mergedPositions = [];

        switch (direction) {
            case 'up':
                this.moveUp();
                break;
            case 'down':
                this.moveDown();
                break;
            case 'left':
                this.moveLeft();
                break;
            case 'right':
                this.moveRight();
                break;
        }

        if (JSON.stringify(this.grid) !== previousGrid) {
            this.addRandomTile();
            this.render();
            this.updateScore();

            if (this.mergedPositions.length >= 2) {
                this.triggerScreenShake();
            }

            const now = Date.now();
            if (this.mergedPositions.length > 0) {
                if (now - this.lastMergeTime < 500) {
                    this.comboCount++;
                    if (this.comboCount >= 2) {
                        this.showComboText();
                    }
                } else {
                    this.comboCount = 1;
                }
                this.lastMergeTime = now;
                this.createMergeParticles();
            }

            if (this.checkWin() && !this.gameWon) {
                this.gameWon = true;
                this.showMessage('你赢了！', true);
                this.celebrateWin();
            } else if (this.checkGameOver()) {
                this.gameOver = true;
                this.showMessage('游戏结束！', false);
            }
        }
    }

    moveLeft() {
        for (let row = 0; row < this.size; row++) {
            const result = this.slideAndMerge(this.grid[row], row, 'left');
            this.grid[row] = result;
        }
    }

    moveRight() {
        for (let row = 0; row < this.size; row++) {
            const reversed = [...this.grid[row]].reverse();
            const result = this.slideAndMerge(reversed, row, 'right').reverse();
            this.grid[row] = result;
        }
    }

    moveUp() {
        for (let col = 0; col < this.size; col++) {
            const column = this.grid.map(row => row[col]);
            const result = this.slideAndMerge(column, col, 'up');
            for (let row = 0; row < this.size; row++) {
                this.grid[row][col] = result[row];
            }
        }
    }

    moveDown() {
        for (let col = 0; col < this.size; col++) {
            const column = this.grid.map(row => row[col]).reverse();
            const result = this.slideAndMerge(column, col, 'down').reverse();
            for (let row = 0; row < this.size; row++) {
                this.grid[row][col] = result[row];
            }
        }
    }

    slideAndMerge(line, index, direction) {
        let filtered = line.filter(val => val !== 0);
        
        for (let i = 0; i < filtered.length - 1; i++) {
            if (filtered[i] === filtered[i + 1]) {
                filtered[i] *= 2;
                this.score += filtered[i];
                filtered.splice(i + 1, 1);
                
                let pos;
                if (direction === 'left' || direction === 'right') {
                    pos = { row: index, col: direction === 'left' ? i : this.size - 1 - i };
                } else {
                    pos = { row: direction === 'up' ? i : this.size - 1 - i, col: index };
                }
                this.mergedPositions.push(pos);
            }
        }

        while (filtered.length < this.size) {
            filtered.push(0);
        }

        return filtered;
    }

    checkWin() {
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }

    checkGameOver() {
        if (this.getEmptyCells().length > 0) return false;

        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size - 1; col++) {
                if (this.grid[row][col] === this.grid[row][col + 1]) return false;
            }
        }

        for (let row = 0; row < this.size - 1; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === this.grid[row + 1][col]) return false;
            }
        }

        return true;
    }

    updateScore() {
        this.scoreElement.textContent = this.score;
        
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            this.bestScoreElement.textContent = this.bestScore;
            // BUG 7 的另一半: 保存时 key 也写错了
            localStorage.setItem('bestScorr', this.bestScore);
        }
    }

    render() {
        this.tileContainer.innerHTML = '';
        const containerRect = this.tileContainer.getBoundingClientRect();
        // BUG 3: gap 计算错误，导致方块位置偏移
        const gap = window.innerWidth <= 520 ? 10 : 15;
        const cellSize = (containerRect.width - gap * 3) / 4;

        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                const value = this.grid[row][col];
                if (value !== 0) {
                    const tile = document.createElement('div');
                    tile.className = `tile tile-${value > 2048 ? 'super' : value}`;
                    
                    const isMerged = this.mergedPositions && 
                        this.mergedPositions.some(p => p.row === row && p.col === col);
                    if (isMerged) {
                        tile.classList.add('tile-merged');
                    }
                    
                    tile.textContent = value;

                    const fontSize = value >= 1000 ? cellSize * 0.35 : value >= 100 ? cellSize * 0.45 : cellSize * 0.55;
                    tile.style.fontSize = `${fontSize}px`;
                    tile.style.width = `${cellSize}px`;
                    tile.style.height = `${cellSize}px`;
                    // BUG 3: 位置计算多加了 20px 偏移
                    tile.style.left = `${col * (cellSize + gap) + 20}px`;
                    tile.style.top = `${row * (cellSize + gap)}px`;

                    this.tileContainer.appendChild(tile);
                }
            }
        }
    }

    createMergeParticles() {
        if (!this.particlesContainer) return;

        const colors = ['#f6d365', '#fda085', '#f093fb', '#f5576c', '#4facfe'];
        const containerRect = this.tileContainer.getBoundingClientRect();
        const gap = window.innerWidth <= 520 ? 10 : 15;
        const cellSize = (containerRect.width - gap * 3) / 4;

        this.mergedPositions.forEach(pos => {
            const centerX = containerRect.left + pos.col * (cellSize + gap) + cellSize / 2;
            const centerY = containerRect.top + pos.row * (cellSize + gap) + cellSize / 2;

            for (let i = 0; i < 8; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                particle.style.left = `${centerX + (Math.random() - 0.5) * 40}px`;
                particle.style.top = `${centerY + (Math.random() - 0.5) * 40}px`;
                particle.style.width = `${5 + Math.random() * 10}px`;
                particle.style.height = particle.style.width;
                
                this.particlesContainer.appendChild(particle);
                
                setTimeout(() => particle.remove(), 1000);
            }
        });
    }

    showComboText() {
        const comboText = document.createElement('div');
        comboText.className = 'combo-text';
        comboText.textContent = `${this.comboCount}x 连击!`;
        
        const containerRect = this.tileContainer.getBoundingClientRect();
        comboText.style.left = `${containerRect.left + containerRect.width / 2 - 50}px`;
        comboText.style.top = `${containerRect.top + containerRect.height / 2}px`;
        
        document.body.appendChild(comboText);
        setTimeout(() => comboText.remove(), 800);
    }

    triggerScreenShake() {
        const container = document.querySelector('.game-container');
        container.classList.remove('screen-shake');
        void container.offsetWidth;
        container.classList.add('screen-shake');
    }

    celebrateWin() {
        const colors = ['#f6d365', '#fda085', '#f093fb', '#f5576c', '#4facfe', '#00f2fe'];
        
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                particle.style.left = `${Math.random() * window.innerWidth}px`;
                particle.style.top = `${Math.random() * window.innerHeight * 0.5}px`;
                particle.style.width = `${10 + Math.random() * 15}px`;
                particle.style.height = particle.style.width;
                particle.style.animationDuration = `${1 + Math.random()}s`;
                
                this.particlesContainer.appendChild(particle);
                setTimeout(() => particle.remove(), 2000);
            }, i * 50);
        }
    }

    showMessage(message, won) {
        this.gameMessage.querySelector('p').textContent = message;
        this.gameMessage.classList.add('active');
        if (won) {
            this.gameMessage.classList.add('game-won');
        } else {
            this.gameMessage.classList.remove('game-won');
        }
    }

    hideMessage() {
        this.gameMessage.classList.remove('active', 'game-won');
    }

    restart() {
        this.init();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
