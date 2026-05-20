const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const gameOverScreen = document.getElementById('gameOver');
const finalScoreElement = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');

let animationId;
let score = 0;
let lives = 3;
let isGameOver = false;
let gameSpeedMultiplier = 1; 

// ==========================================
// 1. АДАПТИВНІСТЬ ТА РОЗМІР ЕКРАНА
// ==========================================
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas(); 

// ==========================================
// 2. КЕРУВАННЯ (Клавіатура + Сенсор)
// ==========================================
const keys = { ArrowLeft: false, ArrowRight: false, a: false, d: false };

window.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = true; });
window.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key)) keys[e.key] = false; });

function setupMobile(btnId, keyName) {
    const btn = document.getElementById(btnId);
    if(btn) {
        btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[keyName] = true; }, { passive: false });
        btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[keyName] = false; }, { passive: false });
    }
}
setupMobile('btnLeft', 'ArrowLeft');
setupMobile('btnRight', 'ArrowRight');

// ==========================================
// 3. ЗАВАНТАЖЕННЯ ЗОБРАЖЕНЬ (Міняйте файли тут)
// ==========================================
const playerImg = new Image();
const badImg = new Image();
const goodImages = []; 

// ---> КАРТИНКА ГРАВЦЯ ТА ПОГАНОГО ПРЕДМЕТА <---
playerImg.src = "player.png"; 
badImg.src = "bad.png"; 

// ---> СПИСОК ХОРОШИХ ПРЕДМЕТІВ <---
const goodImgSources = [
   "1.png",
   "2.png",
   "3.png"
];

let loadedImages = 0;
const totalImages = 2 + goodImgSources.length; 

function checkLoad() {
    loadedImages++;
    if (loadedImages === totalImages) { 
        init(); 
        animate(); 
    }
}

playerImg.onload = checkLoad;
badImg.onload = checkLoad;

for (let i = 0; i < goodImgSources.length; i++) {
    let img = new Image();
    img.src = goodImgSources[i];
    img.onload = checkLoad;
    goodImages.push(img);
}

// ==========================================
// 4. ІГРОВІ КЛАСИ
// ==========================================
class Player {
    constructor() {
        this.width = 120; 
        this.height = 200;
        this.x = canvas.width / 2 - this.width / 2; 
        this.y = canvas.height - this.height - 20; 
        this.speed = 8;
    }
    draw() { 
        ctx.save();
        ctx.shadowColor = '#0ff'; // Блакитне світіння для гравця
        ctx.shadowBlur = 15;
        ctx.drawImage(playerImg, this.x, this.y, this.width, this.height); 
        ctx.restore();
    }
    update() {
        if ((keys.ArrowLeft || keys.a) && this.x > 0) {
            this.x -= this.speed;
        }
        if ((keys.ArrowRight || keys.d) && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
        this.draw();
    }
}

class FallingItem {
    constructor(type) {
        this.type = type; 
        this.width = 50;
        this.height = 50;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = (Math.random() * 3 + 3) * gameSpeedMultiplier; 

        if (this.type === 'good') {
            const randomIndex = Math.floor(Math.random() * goodImages.length);
            this.image = goodImages[randomIndex];
        } else {
            this.image = badImg;
        }
    }
    draw() {
        ctx.save(); // Зберігаємо чистий стан полотна
        
        // Додаємо неонове світіння
        if (this.type === 'good') {
            ctx.shadowColor = '#0f0'; // Неоновий зелений для хороших предметів
        } else {
            ctx.shadowColor = '#f00'; // Неоновий червоний для поганих
        }
        ctx.shadowBlur = 20; // Інтенсивність світіння
        
        ctx.drawImage(this.image, this.x, this.y, this.width, this.height);
        
        ctx.restore(); // Скидаємо світіння, щоб воно не впливало на інші об'єкти
    }
    update() {
        this.y += this.speed;
        this.draw();
    }
}

// ==========================================
// 5. ЛОГІКА ГРИ ТА ЦИКЛ
// ==========================================
let player;
let items = [];
let frames = 0;

function updateLivesDisplay() {
    let hearts = "";
    for(let i = 0; i < lives; i++) hearts += "❤️";
    livesElement.innerText = hearts;
}

function init() {
    player = new Player();
    items = [];
    score = 0;
    lives = 3;
    gameSpeedMultiplier = 1;
    frames = 0;
    isGameOver = false;
    
    scoreElement.innerText = score;
    updateLivesDisplay();
}

function animate() {
    if (isGameOver) return;
    animationId = requestAnimationFrame(animate);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    player.update();

    let spawnRate = Math.max(30, Math.floor(60 / gameSpeedMultiplier)); 
    
    if (frames % spawnRate === 0) {
        let type = Math.random() < 0.75 ? 'good' : 'bad';
        items.push(new FallingItem(type));
    }

    for (let i = items.length - 1; i >= 0; i--) {
        let item = items[i];
        item.update();

        let hitboxShrink = 10; 
        
        if (player.x < item.x + item.width - hitboxShrink &&
            player.x + player.width > item.x + hitboxShrink &&
            player.y < item.y + item.height - hitboxShrink &&
            player.y + player.height > item.y + hitboxShrink) {
            
            if (item.type === 'good') {
                score += 10;
                scoreElement.innerText = score;
                
                if (score % 50 === 0) {
                    gameSpeedMultiplier += 0.15;
                }
            } else {
                lives -= 1;
                updateLivesDisplay();
                
                ctx.fillStyle = "rgba(255, 0, 0, 0.3)";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                if (lives <= 0) {
                    endGame();
                }
            }
            
            items.splice(i, 1);
            continue;
        }

        if (item.y > canvas.height) {
            items.splice(i, 1);
        }
    }
    
    frames++;
}

function endGame() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    finalScoreElement.innerText = score;
    gameOverScreen.style.display = 'block';
}

if(restartBtn) {
    restartBtn.addEventListener('click', () => {
        gameOverScreen.style.display = 'none';
        init(); 
        animate();
    });
}