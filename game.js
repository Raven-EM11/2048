
class SpongebobGame {
    constructor() {
        this.score = 0;
        this.combo = 0;
        this.timeLeft = 30;
        this.highScore = parseInt(localStorage.getItem('spongebobHighScore')) || 0;
        this.timerInterval = null;
        this.comboTimeout = null;
        this.gameRunning = false;
        
        this.elements = {
            startScreen: document.getElementById('startScreen'),
            gameScreen: document.getElementById('gameScreen'),
            endScreen: document.getElementById('endScreen'),
            startBtn: document.getElementById('startBtn'),
            restartBtn: document.getElementById('restartBtn'),
            score: document.getElementById('score'),
            combo: document.getElementById('combo'),
            timer: document.getElementById('timer'),
            highScore: document.getElementById('highScore'),
            finalScore: document.getElementById('finalScore'),
            newRecord: document.getElementById('newRecord'),
            legs: document.getElementById('legs'),
            comboText: document.getElementById('comboText'),
            particles: document.getElementById('particles')
        };
        
        this.init();
    }
    
    init() {
        this.elements.highScore.textContent = this.highScore;
        this.bindEvents();
    }
    
    bindEvents() {
        this.elements.startBtn.addEventListener('click', () =&gt; this.startGame());
        this.elements.restartBtn.addEventListener('click', () =&gt; this.startGame());
    }
    
    startGame() {
        this.score = 0;
        this.combo = 0;
        this.timeLeft = 30;
        this.gameRunning = true;
        
        this.showScreen('game');
        this.updateUI();
        this.startTimer();
        this.generateLegs();
    }
    
    showScreen(screen) {
        this.elements.startScreen.classList.add('hidden');
        this.elements.gameScreen.classList.add('hidden');
        this.elements.endScreen.classList.add('hidden');
        
        if (screen === 'start') {
            this.elements.startScreen.classList.remove('hidden');
        } else if (screen === 'game') {
            this.elements.gameScreen.classList.remove('hidden');
        } else if (screen === 'end') {
            this.elements.endScreen.classList.remove('hidden');
        }
    }
    
    updateUI() {
        this.elements.score.textContent = this.score;
        this.elements.combo.textContent = this.combo;
        this.elements.timer.textContent = this.timeLeft;
    }
    
    startTimer() {
        this.timerInterval = setInterval(() =&gt; {
            this.timeLeft--;
            this.elements.timer.textContent = this.timeLeft;
            
            if (this.timeLeft &lt;= 10) {
                this.elements.timer.style.color = '#FF0000';
            }
            
            if (this.timeLeft &lt;= 0) {
                this.endGame();
            }
        }, 1000);
    }
    
    generateLegs() {
        this.elements.legs.innerHTML = '';
        const legCount = Math.floor(Math.random() * 4) + 4;
        
        for (let i = 0; i &lt; legCount; i++) {
            const leg = document.createElement('div');
            leg.className = 'leg';
            leg.addEventListener('click', (e) =&gt; this.onLegClick(e, leg));
            this.elements.legs.appendChild(leg);
        }
    }
    
    onLegClick(e, leg) {
        if (!this.gameRunning || leg.classList.contains('clicked')) return;
        
        leg.classList.add('clicked');
        
        this.score++;
        this.combo++;
        
        clearTimeout(this.comboTimeout);
        this.comboTimeout = setTimeout(() =&gt; {
            this.combo = 0;
            this.elements.combo.textContent = 0;
        }, 1000);
        
        this.createParticles(e.clientX, e.clientY);
        
        if (this.combo &gt;= 3) {
            this.showComboText();
        }
        
        this.updateUI();
        
        setTimeout(() =&gt; {
            if (this.gameRunning) {
                this.regenerateLegs();
            }
        }, 300);
    }
    
    regenerateLegs() {
        this.generateLegs();
    }
    
    createParticles(x, y) {
        const colors = ['#FFD700', '#FF69B4', '#87CEEB', '#FF1493', '#00CED1'];
        
        for (let i = 0; i &lt; 10; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.width = (Math.random() * 20 + 10) + 'px';
            particle.style.height = particle.style.width;
            particle.style.background = colors[Math.floor(Math.random() * colors.length)];
            
            this.elements.particles.appendChild(particle);
            
            setTimeout(() =&gt; particle.remove(), 800);
        }
    }
    
    showComboText() {
        const comboText = this.elements.comboText;
        comboText.textContent = `${this.combo}连击！🎉`;
        comboText.style.left = '50%';
        comboText.style.top = '50%';
        comboText.style.transform = 'translate(-50%, -50%)';
        
        setTimeout(() =&gt; {
            comboText.textContent = '';
        }, 600);
    }
    
    endGame() {
        this.gameRunning = false;
        clearInterval(this.timerInterval);
        
        this.elements.finalScore.textContent = this.score;
        
        if (this.score &gt; this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('spongebobHighScore', this.highScore);
            this.elements.highScore.textContent = this.highScore;
            this.elements.newRecord.classList.remove('hidden');
        } else {
            this.elements.newRecord.classList.add('hidden');
        }
        
        this.showScreen('end');
    }
}

document.addEventListener('DOMContentLoaded', () =&gt; {
    new SpongebobGame();
});

