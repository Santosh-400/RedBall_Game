// ==== MENU & LEVEL SELECT LOGIC ====
let maxLevel = 5;
let currentLevel = 1;
let unlockedLevel = Number(localStorage.getItem('rb_unlockedLevel')) || 1;
let inMenu = true; // Show menu on load
let coinSpinAngle = 0; // Start at 0 radians


function generateLevel(n) {
    // Difficulty parameters
    let platformCount = Math.min(5 + n, 10); // More platforms as level increases (up to 10)
    let hazardCount = Math.max(1, Math.floor(n / 2));
    let coinCount = 3 + Math.floor(n * 1.1);

    // Ball start position
    let ball = { x: 60, y: 340 };

    // Finish flag on far upper right
    let finish = { x: 710, y: 110 + 30 * ((n-1)%3), w: 22, h: 54 };

    // Generate platforms: mix of moving/static, random heights, widths
    let platforms = [];
    let lastY = 370, lastX = 80;
    for (let i = 0; i < platformCount; i++) {
        // Height goes up as you progress
        let y = lastY - 50 - Math.floor(Math.random() * 24);
        let w = Math.max(70, 140 - n * 3 + Math.floor(Math.random()*22));
        let x = lastX + 60 + Math.floor(Math.random() * 60);

        let moving = i && i%2 === 1;
        let vx = moving ? (Math.random() * 1.1 + 0.4) * (Math.random() < 0.5 ? 1 : -1) : 0;
        let minX = x - Math.floor(Math.random() * 60);
        let maxX = x + Math.floor(Math.random() * 80);

        platforms.push(moving
            ? { x, y, w, h: 13, moving, vx, minX, maxX }
            : { x, y, w, h: 13, moving: false }
        );
        lastX = x, lastY = y;
    }
    // Ground platform
    platforms.unshift({ x: 70, y: 370, w: 110, h: 13, moving: false });

    // Generate coins randomly on platforms
    let coins = [];
    for (let i = 0; i < coinCount; i++) {
        let p = platforms[Math.floor(Math.random()*platforms.length)];
        coins.push({ x: p.x + 25 + Math.random() * (p.w - 50), y: p.y - 22, r: 8 });
    }

    // Place hazards randomly on platforms except last/first
    let hazards = [];
    for (let i = 1; i <= hazardCount && i < platforms.length-1; i++) {
        let p = platforms[i];
        hazards.push({ x: p.x + Math.random()*(p.w-34), y: p.y + 11, w: 32, h: 17 });
    }

    return { ball, platforms, coins, hazards, finish };
}

function drawDynamicBackground(levelNum) {
    // Levels cycle through: morning, day, rain, evening, night
    const envIdx = (levelNum-1) % 5;
    if (envIdx === 0) { // Morning
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#ffeeb2");
        grad.addColorStop(1, "#b5e9fe");
        ctx.fillStyle = grad; ctx.fillRect(0,0,canvas.width,canvas.height);
        // Sun
        ctx.save();
        ctx.beginPath();
        ctx.arc(120+levelNum*10, 75+10*Math.sin(Date.now()/1200), 40, 0, Math.PI*2);
        ctx.fillStyle = "#fff7ac";
        ctx.shadowColor = "#ffdb5c";
        ctx.shadowBlur = 30;
        ctx.globalAlpha = 0.86;
        ctx.fill(); ctx.restore();
        // Mountains & green grass as before...
    } else if (envIdx === 1) { // Day/sunny
        ctx.fillStyle = "#97e4ff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Sun, white clouds...
    } else if (envIdx === 2) { // Rain
        ctx.fillStyle = "#7ab0ca"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Rain drops
        for(let i=0; i<80; i++){
            ctx.strokeStyle = "#fff";
            ctx.globalAlpha = 0.12+0.26*Math.random();
            let rx = (i*17 + Date.now()/29) % canvas.width;
            let ry = (i*77 + Date.now()/11) % canvas.height;
            ctx.beginPath();
            ctx.moveTo(rx, ry); ctx.lineTo(rx, ry+10 + Math.random()*6); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // Gray clouds, dark ground...
    } else if (envIdx === 3) { // Evening
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#ff835a");
        grad.addColorStop(0.6, "#feb02e");
        grad.addColorStop(1, "#43597a");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Orange sun, clouds...
    } else { // Night
        let grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, "#152d59");
        grad.addColorStop(0.7, "#356ebd");
        grad.addColorStop(1, "#4cb2fd");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Stars
        for(let i=0; i<65; i++){
            ctx.save();
            ctx.globalAlpha = 0.12+0.66*Math.random();
            ctx.beginPath();
            let sx = (i*23 + Date.now()/51) % canvas.width;
            let sy = (i*91 + Date.now()/37) % (canvas.height*0.72);
            ctx.arc(sx, sy, Math.random()*1.5+0.2, 0, Math.PI*2);
            ctx.fillStyle = "#fff";
            ctx.shadowColor = "#c2eafd"; ctx.shadowBlur = 7;
            ctx.fill();
            ctx.restore();
        }
        ctx.globalAlpha = 1;
        // Moon, hills...
    }
    // ...draw moving sun/moon/stars, rain, mountains, clouds, etc., as above
}


function loadLevelObjects(levelNum) {
    let levelData;
    if (levels[levelNum - 1]) {
        // Use custom advanced level config for levels 1-5
        levelData = levels[levelNum - 1];
    } else {
        // Use procedural generation for higher levels
        levelData = generateLevel(levelNum);
    }
    ball.x = levelData.ball.x;
    ball.y = levelData.ball.y;
    ball.dx = ball.dy = 0;
    ball.isJumping = false;
    ball.rotation = 0;
    mouth.expression = "smile";
    platforms = levelData.platforms;
    coins = levelData.coins.map(c => ({...c, taken: false}));
    hazards = levelData.hazards;
    finish.x = levelData.finish.x;
    finish.y = levelData.finish.y;
    finish.w = levelData.finish.w;
    finish.h = levelData.finish.h;
    finish.reached = false;
    score = 0;
    stars = (levelData.stars || []).map(s => ({...s, taken: false}));
    activePowerup = null;
    powerupTimer = 0;
}



function showMenu() {
    document.getElementById('startMenu').style.display = 'flex';
    document.getElementById('levelSelect').style.display = 'none';
    inMenu = true;
}
function hideMenu() {
    document.getElementById('startMenu').style.display = 'none';
    document.getElementById('levelSelect').style.display = 'none';
    inMenu = false;
}
function showLevelSelect() {
    document.getElementById('levelSelect').style.display = 'flex';
    document.getElementById('startMenu').style.display = 'none';
    const container = document.getElementById('levelButtons');
    container.innerHTML = "";
    for (let i = 1; i <= maxLevel; i++) {
        let btn = document.createElement('button');
        btn.textContent = "Level " + i;
        btn.disabled = i > unlockedLevel;
        btn.style.opacity = btn.disabled ? "0.5" : "1";
        btn.onclick = function() {
            startLevel(i);
            hideMenu();
        };
        container.appendChild(btn);
    }
}
document.getElementById('playBtn').onclick = function() {
    startLevel(1);
    hideMenu();
    playMusic(); // Ensure music resumes if stopped
};
document.getElementById('levelSelectBtn').onclick = showLevelSelect;
document.getElementById('backToMenuBtn').onclick = showMenu;
document.getElementById('quitBtn').onclick = function() {
    alert("Thanks for playing!");
};
window.onload = function() {
    showMenu();
    playMusic();
};

// ==== GAME/LEVEL STATE ====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let score = 0;

let ball = {
    x: 50, y: 310, radius: 30, color: '#ff5454',
    dx: 0, dy: 0, speed: 2.5, gravity: 0.45, jumpPower: -10.5, // slower speed, less gravity, softer jump
    isJumping: false, rotation: 0, bounce: 0.45
};

const finish = {x: 710, y: 165, w: 24, h: 54, flagY: 32, flagWave: 0, reached: false};
const startSign = {x: 95, y: 340, w: 40, h: 30};

let keys = { left: false, right: false };
let eyes = {
    blink: false, nextBlink: performance.now() + 900 + Math.random()*1600,
    blinkDuration: 115, eyelid: 0, targetEyelid: 0, pupilOffsetX: 0, pupilOffsetY: 0
};
let mouth = {
    expression: "smile",
    expressions: ["smile", "neutral", "sad"],
    openness: 0, targetOpenness: 0
};

// Platforms (add/move per level for multi-level support)
let platforms = [
    {x: 100, y: 370, w: 180, h:14, moving: false},
    {x: 340, y: 300, w: 120, h:14, moving: true, vx: 1.2, minX: 320, maxX: 530},
    {x: 540, y: 230, w: 100, h:12, moving: false},
    {x: 260, y: 170, w: 70, h:9, moving: true, vx: 0.8, minX: 250, maxX: 440}
];
// Hazards (spikes under one platform)
let hazards = [{x: 370, y: 370, w: 64, h: 20}];
// Coins
let coins = [
    {x: 170, y: 333, r: 8, taken: false},
    {x: 390, y: 261, r: 8, taken: false},
    {x: 570, y: 195, r: 8, taken: false},
    {x: 295, y: 129, r: 8, taken: false}
];
// BG clouds
let bgClouds = [
    {x: 170, y: 75, s: 1, dx: 0.13},
    {x: 580, y: 60, s: 0.8, dx: -0.09},
    {x: 320, y: 120, s: 0.7, dx: 0.11}
];

// ==== CONTROLS ====
document.addEventListener('keydown', (e) => {
    if (e.code === 'KeyA') keys.left = true;
    if (e.code === 'KeyD') keys.right = true;
    if (e.code === 'KeyW' && !ball.isJumping) {
        ball.dy = ball.jumpPower;
        ball.isJumping = true;
        mouth.targetOpenness = 1;
        playSfx(sfxJump);
    }
    if (e.code === 'KeyE') {
        let idx = mouth.expressions.indexOf(mouth.expression);
        mouth.expression = mouth.expressions[(idx+1)%mouth.expressions.length];
    }
});

document.getElementById('settingsBtn').onclick = function() {
    // Pause the game just as inMenu, and show the level select
    inMenu = true;
    showLevelSelect();
};


document.addEventListener('keyup', (e) => {
    if (e.code === 'KeyA') keys.left = false;
    if (e.code === 'KeyD') keys.right = false;
});

// ==== AUDIO FALLBACK ==== //
function safeAudio(src) {
    try {
        let audio = new Audio(src);
        audio.onerror = function() { audio.play = function(){}; };
        return audio;
    } catch { return { play: function(){}, pause: function(){}, currentTime:0, volume:0 } }
}
let music = safeAudio('assets/music.mp3');
music.loop = true;
music.volume = 0.45;
let sfxCoin = safeAudio('assets/coin.wav');
let sfxStar = safeAudio('assets/star.wav');
let sfxJump = safeAudio('assets/jump.wav');

function playMusic() {
    if (music && music.play) {
        // Only restart if not already playing
        if (music.paused || music.currentTime === 0) {
            music.currentTime = 0;
            music.play();
        }
    }
}
function stopMusic() {
    if (music && music.pause) music.pause();
}
function playSfx(sfx) {
    if (sfx && sfx.play) {
        sfx.currentTime = 0;
        sfx.play();
    }
}

// ==== BACKGROUND & OBJECTS ====
function drawBackground() {
    drawDynamicBackground(currentLevel);  // Use dynamic backgrounds as shown above

    // Parallax mountains (farthest layer)
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = "#2c3e5c";
    let mountainOffset = (Date.now() / 12000) % canvas.width;
    for (let i = -1; i < 3; i++) {
        let baseX = i * 320 - mountainOffset;
        ctx.beginPath();
        ctx.moveTo(baseX, 320);
        ctx.lineTo(baseX + 80, 180);
        ctx.lineTo(baseX + 160, 320);
        ctx.lineTo(baseX + 240, 220);
        ctx.lineTo(baseX + 320, 320);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    // Parallax trees (middle layer)
    ctx.save();
    ctx.globalAlpha = 0.55;
    let treeOffset = (Date.now() / 6000) % canvas.width;
    for (let i = -1; i < 5; i++) {
        let tx = i * 160 - treeOffset;
        // Trunk
        ctx.fillStyle = "#4b2e1e";
        ctx.fillRect(tx + 70, 320, 12, 38);
        // Leaves
        ctx.beginPath();
        ctx.arc(tx + 76, 320, 28, Math.PI * 0.7, Math.PI * 2.3);
        ctx.arc(tx + 96, 320, 18, Math.PI * 0.9, Math.PI * 2.2);
        ctx.arc(tx + 60, 330, 16, Math.PI, Math.PI * 2);
        ctx.fillStyle = "#2b5c29";
        ctx.fill();
    }
    ctx.restore();
}


function drawCloud(x, y, scale) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x, y, 38*scale, 18*scale, 0, 0, Math.PI*2);
    ctx.ellipse(x-22*scale, y+5*scale, 24*scale, 12*scale, 0, 0, Math.PI*2);
    ctx.ellipse(x+24*scale, y+7*scale, 22*scale, 10*scale, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
}
function drawBush(x, y, scale) {
    ctx.save();
    ctx.fillStyle = "#2b5c29";
    ctx.beginPath();
    ctx.arc(x, y, 18*scale, Math.PI*0.7, Math.PI*2.3);
    ctx.arc(x+22*scale, y, 14*scale, Math.PI*0.9, Math.PI*2.2);
    ctx.arc(x+40*scale, y+6*scale, 10*scale, Math.PI, Math.PI*2);
    ctx.fill(); ctx.restore();
}
function drawPlatforms() {
    for (let p of platforms) {
        if (!p.visible) continue;
        ctx.save();
        ctx.fillStyle = p.blink ? "#b6e3ff" : "#3e6e3e";
        ctx.globalAlpha = p.blink ? 0.7 : 1;
        ctx.strokeStyle = "#1c2e1c";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.rect(p.x, p.y, p.w, p.h);
        ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.save();
        ctx.fillStyle = p.blink ? "#eaf6ff" : "#8ed35e";
        ctx.globalAlpha = p.blink ? 0.7 : 1;
        ctx.fillRect(p.x+2, p.y+2, p.w-4, 5.5);
        ctx.restore();
    }
}
function drawHazards() {
    for (let hz of hazards) {
        for (let x = hz.x; x < hz.x + hz.w; x += 16) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x, hz.y + hz.h);
            ctx.lineTo(x + 8, hz.y);
            ctx.lineTo(x + 16, hz.y + hz.h);
            ctx.closePath();
            ctx.fillStyle = "#d9e7ef";
            ctx.strokeStyle = "#8496ad";
            ctx.lineWidth = 1.4;
            ctx.fill(); ctx.stroke(); ctx.restore();
        }
    }
}
function drawCoins() {
    for (let coin of coins) {
        if (coin.taken) continue;
        drawCoin(coin.x, coin.y, coin.r);
    }
}
function drawCoin(cx, cy, r) {
    // Animate spinning angle
    // In your update(), increment: coinSpinAngle += 0.07;
    // Value wraps with modulus for smooth looping, not needed but can if > 2*PI

    // Compute scale for spinning effect (1 = face-on, close to 0 = edge-on)
    let scaleX = Math.abs(Math.cos(coinSpinAngle)); // from 1 to 0 to 1
    let isEdge = scaleX < 0.14;
    let edgeWidth = Math.max(3, r * 0.14);

    ctx.save();
    ctx.translate(cx, cy);

    // Draw edge if near profile view:
    if(isEdge) {
        ctx.beginPath();
        ctx.ellipse(0, 0, edgeWidth, r, 0, 0, Math.PI * 2); // edge is skinny
        ctx.fillStyle = "#f9e068";
        ctx.strokeStyle = "#d0aa1d";
        ctx.lineWidth = 1.1;
        ctx.shadowColor = "#f6f088"; ctx.shadowBlur = 2;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();
    } else {
        // Face-on: ellipse (squished when turning)
        ctx.beginPath();
        ctx.ellipse(0, 0, r * scaleX, r, 0, 0, Math.PI * 2);

        // Golden coin gradient (simulate shading)
        let grad = ctx.createLinearGradient(-r * scaleX, -r, r * scaleX, r);
        grad.addColorStop(0, "#fffad8");
        grad.addColorStop(0.08, "#fee680");
        grad.addColorStop(0.23, "#ffe235");
        grad.addColorStop(0.65, "#fec60b");
        grad.addColorStop(1, "#be9831");
        ctx.fillStyle = grad;
        ctx.shadowColor = "#fffac4";
        ctx.shadowBlur = 4;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#d0aa1d";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Draw Rupee symbol only if not edge-on
        ctx.save();
        // Flip symbol if facing away (back of coin)
        let flip = Math.cos(coinSpinAngle) < 0 ? -1 : 1;
        ctx.scale(scaleX * flip, 1);

        ctx.font = `${1.3*r}px 'Arial Black',Arial,sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 0.54;
        ctx.strokeStyle = "#fffcc6";
        ctx.fillStyle = "#995925";
        ctx.globalAlpha = 0.82;
        // Slight shadow for depth
        ctx.shadowColor = "#ffe47e";
        ctx.shadowBlur = 1.5;
        ctx.strokeText("₹", 0, 3);
        ctx.fillText("₹", 0, 3);
        ctx.shadowBlur = 0;
        ctx.restore();

        // Optionally: shine reflection
        ctx.save();
        ctx.globalAlpha = 0.17 + 0.15 * Math.abs(Math.sin(coinSpinAngle * 2));
        ctx.beginPath();
        ctx.ellipse(-0.17*r, -0.34*r, 0.26*r*scaleX, 0.17*r, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}

function drawStartSign() {
    // Flagpole
    ctx.save();
    ctx.fillStyle = "#000000ff"; // Light metallic
    ctx.fillRect(startSign.x + 2, startSign.y, 5, startSign.h);

    // Waving flag shape
    let t = Date.now() / 400; // Animation wave for gentle movement
    let wave = Math.sin(t) * 5;

    ctx.beginPath();
    ctx.moveTo(startSign.x + 7, startSign.y + 10);
    ctx.bezierCurveTo(startSign.x + 40 + wave, startSign.y + 12, startSign.x + 36, startSign.y + 34, startSign.x + 11, startSign.y + 34);
    ctx.lineTo(startSign.x + 7, startSign.y + 10);
    ctx.closePath();
    ctx.fillStyle = "#fff"; // White flag
    ctx.shadowColor = "#010f15ff";
    ctx.shadowBlur = 7;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#aeafaf";
    ctx.stroke();

    // "START" text in bold, centered
    ctx.save();
    ctx.font = "bold 14px 'Arial Black', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#5980b9"; // Blue or stylish color for contrast
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 0.6;
    ctx.globalAlpha = 0.96;
    ctx.strokeText("START", startSign.x + 26, startSign.y + 21);
    ctx.fillText("START", startSign.x + 26, startSign.y + 21);
    ctx.restore();

    ctx.restore();
}

function drawFinishFlag() {
    let f = finish;
    ctx.save();
    ctx.fillStyle = "#baae91";
    ctx.fillRect(f.x, f.y, 5, f.h);
    let t = Date.now() / 350;
    let wave = Math.sin(t) * 6;
    ctx.beginPath();
    ctx.moveTo(f.x + 5, f.y + 12);
    ctx.bezierCurveTo(f.x + 30 + wave, f.y + 14, f.x + 24, f.y + 38, f.x + 6, f.y + 38);
    ctx.lineTo(f.x + 5, f.y + 12);
    ctx.closePath();
    ctx.fillStyle = f.reached ? "#fbda24" : "#ff2e38";
    ctx.strokeStyle = "#a91217";
    ctx.lineWidth = 2;
    ctx.fill(); ctx.stroke(); ctx.restore();
}
function drawScore() {
    ctx.save();
    ctx.font = "bold 22px Arial";
    ctx.fillStyle = "#fbda24";
    ctx.strokeStyle = "#6e6808";
    ctx.lineWidth = 2;
    ctx.strokeText("Coins: " + score, 20, 34);
    ctx.fillText("Coins: " + score, 20, 34);
    ctx.restore();
}

// ==== BALL / FACE ====
function drawBallCartoon(ctx, r) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2);
    ctx.fillStyle = ball.color; ctx.shadowColor = "#e37b7e";
    ctx.shadowBlur = 1.7; ctx.fill();
    ctx.lineWidth = 4.2; ctx.strokeStyle = "#7c1519";
    ctx.stroke(); ctx.closePath();
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.ellipse(-r/2.7, -r/2.3, r/2.1, r/4, -0.21, 0, Math.PI*2);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(-r/5, -r/2.7, r/7, r/13, -0.2, 0, Math.PI*2);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.86, r * 0.36, r * 0.07, 0, 0, Math.PI*2);
    ctx.fillStyle = "#221822"; ctx.fill();
    ctx.restore();
}
function drawBall() {
    ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(ball.rotation);
    drawBallCartoon(ctx, ball.radius); drawEyes(); drawMouth(); ctx.restore();
}
function drawEyes() {
    const eyeCenterY = -0.36 * ball.radius;
    const eyeCenterDX = 0.34 * ball.radius;
    const eyeRadius = 0.25 * ball.radius;
    const eyelidProgress = eyes.eyelid;
    for (let i = 0; i < 2; i++) {
        let ex = (i === 0 ? -eyeCenterDX : eyeCenterDX);
        let ey = eyeCenterY;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, eyeRadius, eyeRadius*1.04, (i===0 ? -0.07 : 0.12), 0, Math.PI*2);
        ctx.fillStyle = "#fff"; ctx.shadowColor = "#b2b2b2";
        ctx.shadowBlur = 0.8; ctx.fill();
        ctx.lineWidth = 1.4; ctx.strokeStyle = "#7c1519";
        ctx.stroke();
        if (eyelidProgress > 0.01) {
            ctx.save(); ctx.beginPath();
            let lidY = ey - eyeRadius*1.04 + (eyeRadius*2*eyelidProgress)/2;
            ctx.ellipse(ex, lidY, eyeRadius, eyeRadius*1.04, (i===0 ? -0.07 : 0.12), Math.PI, 2*Math.PI, false);
            ctx.lineTo(ex + eyeRadius*1.06, ey + eyeRadius*1.04);
            ctx.lineTo(ex - eyeRadius*1.06, ey + eyeRadius*1.04);
            ctx.closePath();
            ctx.fillStyle = "#e64545"; ctx.globalAlpha = 0.94;
            ctx.fill();
            ctx.restore();
        }
        let px = ex + eyes.pupilOffsetX * (i === 0 ? -1 : 1);
        let py = ey + eyes.pupilOffsetY;
        if (eyelidProgress < 0.95) {
            ctx.beginPath();
            ctx.ellipse(px, py-0.9, 0.14*ball.radius, 0.21*ball.radius, 0, 0, Math.PI*2);
            ctx.fillStyle = "#152233"; ctx.fill();
            ctx.beginPath();
            ctx.ellipse(px-0.09*ball.radius, py-0.22*ball.radius, 0.045*ball.radius, 0.065*ball.radius, 0, 0, Math.PI*2);
            ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.82; ctx.fill(); ctx.globalAlpha = 1;
        }
        ctx.restore();
    }
}
function drawMouth() {
    ctx.save();
    ctx.lineWidth = 0.075 * ball.radius;
    ctx.strokeStyle = "#7c1519";
    ctx.fillStyle = "#ffb07e";
    const mx = 0, my = 0.44 * ball.radius, mw = 0.5 * ball.radius, mh_open = (0.17 + 0.21 * mouth.openness) * ball.radius;
    ctx.beginPath();
    if (mouth.expression === "smile") {
        ctx.arc(mx, my, mw/2, 0.12*Math.PI, 0.88*Math.PI, false); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx-mw/2+1, my+2);
        ctx.bezierCurveTo(mx-mw/3, my+mh_open-1, mx+mw/3, my+mh_open-1, mx+mw/2-1, my+2);
        ctx.closePath();
        ctx.fillStyle = "#6a1818";
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(mx, my+mh_open-1, mw/9, mw/20, 0, 0, Math.PI*2);
        ctx.fillStyle = "#ffb07e";
        ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1;
    } else if (mouth.expression === "sad") {
        ctx.arc(mx, my+0.3*ball.radius, mw/2, 1.10*Math.PI, 1.90*Math.PI, true); ctx.stroke();
        if (mouth.openness > 0.03) {
            ctx.beginPath();
            ctx.moveTo(mx-mw/2+2, my+0.33*ball.radius);
            ctx.bezierCurveTo(mx-mw/3, my+0.35*ball.radius+mh_open, mx+mw/3, my+0.35*ball.radius+mh_open, mx+mw/2-2, my+0.33*ball.radius);
            ctx.closePath(); ctx.fillStyle = "#6a1818"; ctx.fill();
        }
    } else {
        ctx.moveTo(mx-mw/2, my+0.12*ball.radius);
        ctx.lineTo(mx+mw/2, my+0.12*ball.radius); ctx.stroke();
    }
    ctx.restore();
}

// ==== ANIMATION, COLLISION & GAME LOGIC ====
function updateMovingPlatforms() {
    for (let p of platforms) {
        // Horizontal moving
        if (p.moving && !p.vertical) {
            p.x += p.vx;
            if (p.x < p.minX || p.x + p.w > p.maxX) p.vx *= -1;
        }
        // Vertical moving
        if (p.vertical) {
            p.y += p.vy;
            if (p.y < p.minY || p.y > p.maxY) p.vy *= -1;
        }
        // Blinking (disappearing/reappearing)
        if (p.blink) {
            let blinkTime = Math.floor(Date.now() / (p.blinkSpeed || 900)) % 2;
            p.visible = blinkTime === 0;
        } else {
            p.visible = true;
        }
    }
}
function updateEyes(now) {
    eyes.pupilOffsetX += ((ball.dx/ball.speed)*3 - eyes.pupilOffsetX) * 0.13;
    let verticalGaze = ball.isJumping ? -1.2 : 1.3;
    eyes.pupilOffsetY += (verticalGaze - eyes.pupilOffsetY) * 0.08;
    if (!eyes.blink && now > eyes.nextBlink) {
        eyes.blink = true;
        eyes.targetEyelid = 1;
        eyes.blinkEnd = now + eyes.blinkDuration;
    }
    if (eyes.blink && now > eyes.blinkEnd) {
        eyes.blink = false;
        eyes.targetEyelid = 0;
        eyes.nextBlink = now + 1400 + Math.random()*1100;
    }
    eyes.eyelid += (eyes.targetEyelid - eyes.eyelid) * 0.19;
}
function updateMouth() {
    let baseOpenness = ball.isJumping ? 1 : 0;
    let desired = Math.max(baseOpenness, mouth.targetOpenness);
    mouth.openness += (desired - mouth.openness)*0.13;
    if (!ball.isJumping && mouth.openness > 0.01) mouth.openness *= 0.66;
    if (!ball.isJumping) mouth.targetOpenness = 0;
}
function checkPlatformCollisions() {
    let landed = false;
    // Ground
    if (ball.y + ball.radius >= canvas.height) {
        ball.y = canvas.height - ball.radius;
        if (Math.abs(ball.dy) > 2) {
            ball.dy = -ball.dy * ball.bounce;
        } else {
            ball.dy = 0;
            landed = true;
        }
    }
    // Platforms
    for (let p of platforms) {
        if (!p.visible) continue;
        if (ball.x + ball.radius > p.x && ball.x - ball.radius < p.x + p.w) {
            if (ball.dy >= 0 &&
                ball.y + ball.radius > p.y &&
                ball.y + ball.radius - ball.dy <= p.y + p.h &&
                ball.y < p.y + p.h) {
                ball.y = p.y - ball.radius;
                if (Math.abs(ball.dy) > 2) {
                    ball.dy = -ball.dy * ball.bounce;
                } else {
                    ball.dy = 0;
                    landed = true;
                }
            }
        }
    }
    ball.isJumping = !landed;
}
function checkCoinCollection() {
    for (let coin of coins) {
        if (coin.taken) continue;
        let dx = ball.x - coin.x;
        let dy = ball.y - coin.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < ball.radius + coin.r - 5) {
            coin.taken = true;
            score += 1;
            playSfx(sfxCoin);
        }
    }
}
function checkHazardCollision() {
    for (let hz of hazards) {
        if (
            ball.x + ball.radius > hz.x &&
            ball.x - ball.radius < hz.x + hz.w &&
            ball.y + ball.radius > hz.y
        ) {
            resetGame();
            return;
        }
    }
}
function checkLevelFinish() {
    if (!finish.reached &&
        ball.x + ball.radius > finish.x &&
        ball.x - ball.radius < finish.x + finish.w &&
        ball.y + ball.radius > finish.y &&
        ball.y - ball.radius < finish.y + finish.h) {
        if (currentLevel === unlockedLevel && unlockedLevel < maxLevel) {
            unlockedLevel++;
            localStorage.setItem('rb_unlockedLevel', unlockedLevel);
        }
        finish.reached = true;
        playSfx(sfxStar); // Play finish sound effect
        setTimeout(() => {
            if (currentLevel < maxLevel) {
                startLevel(currentLevel + 1); // Advance to next level
            } else {
                allLevelsCompleted = true;
                // Show 'All Levels Completed' banner for 2 seconds, then go to main menu
                setTimeout(() => {
                    allLevelsCompleted = false;
                    showMenu();
                }, 2000);
            }
            finish.reached = false;
        }, 1500);
    }
}


function drawLevelCompleteBanner() {
    if (!finish.reached) return;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#212733";
    ctx.fillRect(canvas.width/2 - 160, 120, 320, 90);
    ctx.globalAlpha = 1;
    ctx.font = "bold 36px Verdana";
    ctx.fillStyle = "#fbda24";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3.8;
    ctx.textAlign = "center";
    ctx.strokeText("Level Complete!", canvas.width/2, 170);
    ctx.fillText("Level Complete!", canvas.width/2, 170);
    ctx.font = "18px Arial";
    ctx.fillStyle = "#fff";
    ctx.fillText("Coins: " + score, canvas.width/2, 200);
    ctx.restore();
}

function drawAllLevelsCompletedBanner() {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = "#212733";
    ctx.fillRect(canvas.width/2 - 180, 120, 360, 100);
    ctx.globalAlpha = 1;
    ctx.font = "bold 38px Verdana";
    ctx.fillStyle = "#fbda24";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4.2;
    ctx.textAlign = "center";
    ctx.strokeText("All Levels Completed!", canvas.width/2, 170);
    ctx.fillText("All Levels Completed!", canvas.width/2, 170);
    ctx.font = "20px Arial";
    ctx.fillStyle = "#fff";
    ctx.fillText("Congratulations!", canvas.width/2, 205);
    ctx.restore();
}

// ==== GAME/LEVEL MANAGEMENT ====
function resetGame() {
    // Reset for level start
    ball.x = 50; ball.y = 310; ball.dx = 0; ball.dy = 0;
    ball.isJumping = false; ball.rotation = 0;
    mouth.expression = "smile";
    for (let coin of coins) coin.taken = false;
    score = 0;
    finish.reached = false;
    // Optionally, reset moving platforms here if per-level logic is used
}
function startLevel(levelNum) {
    currentLevel = levelNum;
    loadLevelObjects(levelNum);
    hideMenu();
    inGameOver = false;
    document.getElementById('gameOverOverlay').style.display = 'none';
    score = 0;
    allLevelsCompleted = false;
    playMusic(); // Ensure music continues on level change
}


// ==== MAIN GAME LOOP ====
function update() {
    if (inMenu) {
        requestAnimationFrame(update);
        return;
    }
    coinSpinAngle += 0.07; // Adjust speed as you like
    if (coinSpinAngle > Math.PI * 2) coinSpinAngle -= Math.PI * 2;

    const now = performance.now();
    updateEyes(now);
    updateMouth();
    updateMovingPlatforms();
    drawBackground();
    drawPlatforms();
    drawHazards();
    drawCoins();
    drawScore();
    drawStartSign();
    drawFinishFlag();
    if (!finish.reached) {
        // Smooth movement: interpolate dx for left/right
        let targetDx = 0;
        if (keys.left) targetDx = -ball.speed;
        else if (keys.right) targetDx = ball.speed;
        ball.dx += (targetDx - ball.dx) * 0.18; // smooth acceleration
        ball.x += ball.dx;
        let circumference = 2 * Math.PI * ball.radius;
        ball.rotation += (ball.dx / circumference) * 2 * Math.PI;
        if (ball.x - ball.radius < 0) ball.x = ball.radius;
        if (ball.x + ball.radius > canvas.width) ball.x = canvas.width - ball.radius;
        ball.dy += ball.gravity;
        ball.y += ball.dy;
        checkPlatformCollisions();
        checkCoinCollection();
        checkHazardCollision();
        checkLevelFinish();
    }
    // Draw level name at top
    if (!inMenu && !allLevelsCompleted) {
        ctx.save();
        ctx.font = "bold 26px 'Luckiest Guy', 'Bangers', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe919";
        ctx.strokeStyle = "#222";
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.97;
        ctx.strokeText("Level " + currentLevel, canvas.width/2, 38);
        ctx.fillText("Level " + currentLevel, canvas.width/2, 38);
        ctx.restore();
    }
    drawBall();
    drawStars();
    drawStarEffect();
    drawLevelCompleteBanner();
    if (allLevelsCompleted === true) {
        drawAllLevelsCompletedBanner();
    }
    applyPowerup();
    requestAnimationFrame(update);
}
update();

const levels = [
    {
        // Level 1: Simple horizontal platforms
        ball: { x: 60, y: 310 },
        platforms: [
            {x: 80, y: 370, w: 180, h:14, moving: false},
            {x: 320, y: 300, w: 120, h:14, moving: false, bouncy: true}, // Bouncy platform!
            {x: 540, y: 230, w: 100, h:14, moving: false}
        ],
        hazards: [
            {x: 370, y: 370, w: 64, h: 20}
        ],
        coins: [
            {x: 170, y: 333, r: 8, taken: false},
            {x: 390, y: 261, r: 8, taken: false}
        ],
        finish: {x: 710, y: 165, w: 24, h: 54}
    },
    {
        // Level 2: Custom platform positions (example)
        ball: { x: 80, y: 310 },
        platforms: [
            {x: 60, y: 370, w: 100, h:14, moving: false},      // Far left, ground
            {x: 220, y: 320, w: 80, h:14, moving: true, vx: 1, minX: 200, maxX: 300}, // Moving platform
            {x: 350, y: 250, w: 150, h:14, moving: false},     // Wide platform, middle
            {x: 600, y: 180, w: 60, h:14, moving: false}       // Small, high platform
        ],
        hazards: [
            {x: 300, y: 320, w: 32, h: 17}
        ],
        coins: [
            {x: 120, y: 350, r: 8, taken: false},
            {x: 420, y: 240, r: 8, taken: false},
            {x: 610, y: 160, r: 8, taken: false}
        ],
        finish: {x: 710, y: 120, w: 24, h: 54}
    },
    // Level 3: Vertical challenge, moving, bouncy, blinking, and vertical platforms
    {
        ball: { x: 100, y: 340 },
        platforms: [
            {x: 80, y: 370, w: 120, h:14, moving: false},
            {x: 220, y: 320, w: 80, h:14, moving: true, vx: 1.2, minX: 200, maxX: 320},
            {x: 320, y: 250, w: 60, h:14, moving: false, bouncy: true},
            {x: 400, y: 180, w: 100, h:14, moving: true, vx: -1, minX: 380, maxX: 520},
            {x: 540, y: 120, w: 80, h:14, moving: false, blink: true, blinkSpeed: 1000},
            {x: 650, y: 70, w: 60, h:14, moving: false, bouncy: true},
            {x: 300, y: 200, w: 60, h:14, vertical: true, vy: 1.1, minY: 180, maxY: 260}
        ],
        hazards: [
            {x: 250, y: 320, w: 32, h: 17},
            {x: 420, y: 180, w: 32, h: 17},
            {x: 600, y: 120, w: 32, h: 17},
            {x: 320, y: 250, w: 32, h: 17}
        ],
        coins: [
            {x: 140, y: 350, r: 8, taken: false},
            {x: 340, y: 240, r: 8, taken: false},
            {x: 460, y: 170, r: 8, taken: false},
            {x: 690, y: 60, r: 8, taken: false},
            {x: 320, y: 220, r: 8, taken: false}
        ],
        finish: {x: 710, y: 40, w: 24, h: 54}
    },
    // Level 4: Disappearing platforms, zig-zag, vertical and blinking platforms
    {
        ball: { x: 60, y: 340 },
        platforms: [
            {x: 80, y: 370, w: 100, h:14, moving: false},
            {x: 200, y: 320, w: 60, h:14, moving: true, vx: 1.5, minX: 180, maxX: 260},
            {x: 300, y: 270, w: 80, h:14, moving: false, bouncy: true, blink: true, blinkSpeed: 800},
            {x: 420, y: 220, w: 60, h:14, moving: true, vx: -1.2, minX: 400, maxX: 480},
            {x: 520, y: 170, w: 100, h:14, moving: false},
            {x: 650, y: 120, w: 60, h:14, moving: false, bouncy: true},
            {x: 350, y: 200, w: 60, h:14, vertical: true, vy: 1.3, minY: 180, maxY: 270}
        ],
        hazards: [
            {x: 240, y: 320, w: 32, h: 17},
            {x: 440, y: 220, w: 32, h: 17},
            {x: 600, y: 170, w: 32, h: 17},
            {x: 350, y: 200, w: 32, h: 17}
        ],
        coins: [
            {x: 120, y: 350, r: 8, taken: false},
            {x: 320, y: 260, r: 8, taken: false},
            {x: 540, y: 160, r: 8, taken: false},
            {x: 690, y: 110, r: 8, taken: false},
            {x: 350, y: 220, r: 8, taken: false}
        ],
        finish: {x: 710, y: 90, w: 24, h: 54}
    },
    // Level 5: Advanced - vertical, blinking, and moving platforms, lots of hazards
    {
        ball: { x: 60, y: 340 },
        platforms: [
            {x: 80, y: 370, w: 100, h:14, moving: false},
            {x: 200, y: 320, w: 60, h:14, moving: true, vx: 1.7, minX: 180, maxX: 260},
            {x: 300, y: 270, w: 80, h:14, moving: false, bouncy: true, blink: true, blinkSpeed: 700},
            {x: 420, y: 220, w: 60, h:14, moving: true, vx: -1.5, minX: 400, maxX: 480},
            {x: 520, y: 170, w: 100, h:14, moving: false},
            {x: 650, y: 120, w: 60, h:14, moving: false, bouncy: true},
            {x: 350, y: 80, w: 80, h:14, moving: true, vx: 1.2, minX: 330, maxX: 430},
            {x: 400, y: 200, w: 60, h:14, vertical: true, vy: 1.5, minY: 180, maxY: 270}
        ],
        hazards: [
            {x: 240, y: 320, w: 32, h: 17},
            {x: 440, y: 220, w: 32, h: 17},
            {x: 600, y: 170, w: 32, h: 17},
            {x: 370, y: 80, w: 32, h: 17},
            {x: 400, y: 200, w: 32, h: 17}
        ],
        coins: [
            {x: 120, y: 350, r: 8, taken: false},
            {x: 320, y: 260, r: 8, taken: false},
            {x: 540, y: 160, r: 8, taken: false},
            {x: 690, y: 110, r: 8, taken: false},
            {x: 390, y: 70, r: 8, taken: false},
            {x: 400, y: 220, r: 8, taken: false}
        ],
        finish: {x: 710, y: 40, w: 24, h: 54}
    },
];

for (let c of bgClouds) {
    c.x += c.dx * c.s * 1.2; // Slightly faster for closer clouds
    if (c.x < -60) c.x = canvas.width + 60;
    if (c.x > canvas.width + 60) c.x = -60;
    drawCloud(c.x, c.y, c.s);
}

let activePowerup = null;
let powerupTimer = 0;
let starEffect = {active: false, x: 0, y: 0, t: 0};

// Add stars to each level
levels.forEach((level, idx) => {
    level.stars = [
        {x: level.platforms[0].x + 40, y: level.platforms[0].y - 40, r: 12, taken: false}
    ];
});

function drawStars() {
    for (let star of stars) {
        if (star.taken) continue;
        ctx.save();
        ctx.translate(star.x, star.y);
        ctx.rotate(Date.now()/300);
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            let angle = i * 2 * Math.PI / 5;
            let x = Math.cos(angle) * star.r;
            let y = Math.sin(angle) * star.r;
            ctx.lineTo(x, y);
            angle += Math.PI / 5;
            x = Math.cos(angle) * (star.r/2.2);
            y = Math.sin(angle) * (star.r/2.2);
            ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = '#ffe919';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
    }
}

function drawStarEffect() {
    if (!starEffect.active) return;
    ctx.save();
    ctx.globalAlpha = 0.7 - starEffect.t/30;
    ctx.beginPath();
    ctx.arc(starEffect.x, starEffect.y, 30 + starEffect.t*2, 0, Math.PI*2);
    ctx.fillStyle = '#ffe919';
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();
    starEffect.t++;
    if (starEffect.t > 30) starEffect.active = false;
}

function checkStarCollection() {
    for (let star of stars) {
        if (star.taken) continue;
        let dx = ball.x - star.x;
        let dy = ball.y - star.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < ball.radius + star.r - 2) {
            star.taken = true;
            activePowerup = 'speed';
            powerupTimer = 300; // 5 seconds at 60fps
            starEffect.active = true;
            starEffect.x = star.x;
            starEffect.y = star.y;
            starEffect.t = 0;
            playSfx(sfxStar);
        }
    }
}

function applyPowerup() {
    if (activePowerup === 'speed' && powerupTimer > 0) {
        ball.speed = 4.5;
        ball.color = '#ffe919';
        powerupTimer--;
        if (powerupTimer === 0) {
            ball.speed = 2.5;
            ball.color = '#ff5454';
            activePowerup = null;
        }
    }
}
