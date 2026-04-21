// UI Elements
const titleScreen = document.getElementById('title-screen');
const settingsScreen1 = document.getElementById('settings-screen-1');
const settingsScreen2 = document.getElementById('settings-screen-2');
const loadingScreen = document.getElementById('loading-screen');
const resultScreen = document.getElementById('result-screen');
const resultTitle = document.getElementById('result-title');
const resultMessage = document.getElementById('result-message');
const finalScore = document.getElementById('final-score');

const btnModeA = document.getElementById('btn-mode-a');
const btnModeB = document.getElementById('btn-mode-b');
const btnModeC = document.getElementById('btn-mode-c');
const btnModeP = document.getElementById('btn-mode-p');
const btnSettings = document.getElementById('btn-settings');
const btnQuitPractice = document.getElementById('btn-quit-practice');
const btnBackFromS1 = document.getElementById('btn-back-from-s1');
const btnNextToS2 = document.getElementById('btn-next-to-s2');
const btnBackToS1 = document.getElementById('btn-back-to-s1');
const btnRestart = document.getElementById('restart-btn');
const btnNextTurn = document.getElementById('btn-next-turn');

const timerDisplay = document.getElementById('timer-display');
const timerValue = document.getElementById('timer-value');
const scoreDisplay = document.getElementById('score-display');
const scoreValue = document.getElementById('score-value');
const playerTurnDisplay = document.getElementById('player-turn-display');
const currentPlayerName = document.getElementById('current-player-name');
const playerIconDisplay = document.getElementById('player-icon-display');
const collectedLettersContainer = document.getElementById('collected-letters');

const playerQueueContainer = document.getElementById('player-queue-container');
const playerQueueList = document.getElementById('player-queue-list');
const nextPlayerSection = document.getElementById('next-player-section');
const finalResultsSection = document.getElementById('final-results-section');
const nextPlayerName = document.getElementById('next-player-name');
const rankingContainer = document.getElementById('ranking-container');

const fullscreenBtn = document.getElementById('fullscreen-btn');
const btnBackToTitle = document.getElementById('btn-back-to-title');
const controlsDiv = document.getElementById('controls');
const leftZone = document.getElementById('left-zone');
const rightZone = document.getElementById('right-zone');

// Canvas & Video Setup
const video = document.getElementById('video');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// --- Game State & Settings ---
let detector;
let animationId;
let isPlaying = false;
let currentMode = 'A'; // 'A' or 'B'
let score = 0;
let obstacles = [];
let lastObstacleSpawnTime = 0;
let timeRemaining = 30; // Mode A
let collectedLetters = []; // Mode B

// Multi-player State
let players = [];
let currentPlayerIndex = 0;
// Example players format: [{ name: "Player1", img: ImageObj|null, invert: false, score: 0 }, ...]

// Settings
let targetLetters = ['と', 'よ', 'か', 'わ', '★'];
let obstacleImg = null;

// BGM Audio objects
let bgmA = new Audio('audio/bgm1.mp3');
bgmA.loop = true;
bgmA.volume = 0.5;

let bgmB = new Audio('audio/bgm2.mp3');
bgmB.loop = true;
bgmB.volume = 0.5;

let currentBgmAudio = null;

// Base Difficulty Parameters
let baseSpawnMs = 1200;
let currentSpawnMs = 1200;
let baseSpeed = 5;
let baseSize = 50; // New variable for difficulty size scaling

// Player object
let player = {
    x: window.innerWidth / 2,
    y: window.innerHeight - 150,
    size: 120,
    speed: 12,
};

// Smooth UI Resizing
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    video.width = canvas.width;
    video.height = canvas.height;
    player.y = canvas.height - 150;
    player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- Audio Feedback ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'start') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(440, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start(); osc.stop(audioCtx.currentTime + 0.3);
    } else if (type === 'over') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, audioCtx.currentTime); osc.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.start(); osc.stop(audioCtx.currentTime + 0.5);
    } else if (type === 'clear') {
        osc.type = 'square'; osc.frequency.setValueAtTime(523, audioCtx.currentTime); osc.frequency.setValueAtTime(659, audioCtx.currentTime + 0.1); osc.frequency.setValueAtTime(783, audioCtx.currentTime + 0.2); osc.frequency.setValueAtTime(1046, audioCtx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime); gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
        osc.start(); osc.stop(audioCtx.currentTime + 0.6);
    } else if (type === 'move') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start(); osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'get') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(880, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.start(); osc.stop(audioCtx.currentTime + 0.2);
    }
}

function playBGM() {
    stopBGM();

    // The user must have interacted with the document to play audio. 
    // We already resume AudioContext in other places, but HTMLAudioElement play() 
    // requires a promise catch for AutoPlay policies.
    if (bgmA.volume > 0 || bgmB.volume > 0) {
        if (currentMode === 'A') {
            currentBgmAudio = bgmA;
        } else {
            currentBgmAudio = bgmB;
        }

        if (currentBgmAudio) {
            currentBgmAudio.currentTime = 0; // restart
            currentBgmAudio.play().catch(e => {
                console.warn("BGM autoplay prevented:", e);
            });
        }
    }
}

function stopBGM() {
    if (currentBgmAudio) {
        currentBgmAudio.pause();
        currentBgmAudio.currentTime = 0;
        currentBgmAudio = null;
    }
}

// --- Screen Management & Settings ---

function showScreen(screenEl) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    if (screenEl.classList) {
        screenEl.classList.add('active');
    }
}

// Generate Player Setting Forms
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[tag] || tag));
}

function generatePlayerForms() {
    const count = parseInt(document.getElementById('player-count-select').value);
    const container = document.getElementById('players-container');
    container.innerHTML = ''; // Clear existing

    for (let i = 1; i <= count; i++) {
        // LocalStorage loading
        let defaultName = `プレイヤー ${i}`;
        let defaultDiff = 3;
        let defaultCtrl = 'invert';
        let defaultImgBase64 = null; // No longer loaded from storage to save space

        try {
            const saved = localStorage.getItem('workoutgame-players');
            if (saved) {
                const loaded = JSON.parse(saved);
                if (loaded && loaded[i - 1]) {
                    defaultName = loaded[i - 1].name || defaultName;
                    defaultDiff = loaded[i - 1].difficulty || defaultDiff;
                    defaultCtrl = loaded[i - 1].invert ? 'invert' : 'normal';
                }
            }
        } catch (e) {
            console.warn('Failed to load player data from local storage:', e);
        }

        const div = document.createElement('div');
        div.style.marginBottom = '15px';
        div.style.paddingBottom = '10px';
        div.style.borderBottom = '1px dashed #aaa';

        let imgHtml = `<div style="font-size: 0.8rem; color: #888; margin-left: 85px;">主人公の画像として使用</div>`;

        div.innerHTML = `
            <h3 style="margin-bottom: 5px; color:#2196F3;">プレイヤー ${i}</h3>
            <div style="display: flex; flex-direction: column; gap: 8px;">
                <div>
                    <label style="display:inline-block; width:80px;">名前:</label>
                    <input type="text" id="p-name-${i}" value="${escapeHTML(defaultName)}" placeholder="プレイヤー ${i}" style="padding: 5px;">
                </div>
                <div>
                    <label style="display:inline-block; width:80px;">アイコン:</label>
                    <input type="file" id="p-img-${i}" accept="image/*" style="font-size: 0.9rem;">
                    ${imgHtml}
                </div>
                <div>
                    <label style="display:inline-block; width:80px;">難易度:</label>
                    <input type="range" id="p-diff-${i}" min="1" max="5" value="${defaultDiff}" style="vertical-align: middle;">
                    <span id="p-diff-lbl-${i}" style="font-size:0.9rem; display:inline-block; min-width:40px;"></span>
                </div>
                <div>
                    <label style="display:inline-block; width:80px;">操作:</label>
                    <label><input type="radio" name="p-ctrl-${i}" value="normal" ${defaultCtrl === 'normal' ? 'checked' : ''}> そのまま</label>
                    <label style="margin-left: 10px;"><input type="radio" name="p-ctrl-${i}" value="invert" ${defaultCtrl === 'invert' ? 'checked' : ''}> はんたい</label>
                </div>
            </div>
        `;
        container.appendChild(div);

        // Setup image upload handling to store the base64 or Obj URL
        document.getElementById(`p-img-${i}`).addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (evt) => {
                    document.getElementById(`p-img-${i}`).dataset.imgUrl = evt.target.result;
                };
                reader.readAsDataURL(file);
            }
        });

        // Setup difficulty label update
        const labels = ['超簡単', '簡単', '普通', '難しい', '激ムズ'];
        document.getElementById(`p-diff-${i}`).addEventListener('input', (e) => {
            document.getElementById(`p-diff-lbl-${i}`).innerText = labels[parseInt(e.target.value) - 1];
        });
    } // close for loop
}

document.getElementById('player-count-select').addEventListener('change', generatePlayerForms);

btnSettings.addEventListener('click', () => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    // Preload correct form count
    try {
        const saved = localStorage.getItem('workoutgame-players');
        if (saved) {
            const loaded = JSON.parse(saved);
            if (loaded && loaded.length > 0) {
                document.getElementById('player-count-select').value = loaded.length.toString();
            }
        }
    } catch (e) {
        console.warn('Failed to preload player count:', e);
    }

    generatePlayerForms(); // Initialize forms the first time
    initializeApp(); // Loads AI, then goes to settings-screen-1
});

btnBackFromS1.addEventListener('click', () => showScreen(titleScreen));

btnNextToS2.addEventListener('click', () => {
    // Collect player details from the form
    players = [];
    const count = parseInt(document.getElementById('player-count-select').value);
    for (let i = 1; i <= count; i++) {
        let name = document.getElementById(`p-name-${i}`).value.trim();
        if (!name) name = `プレイヤー ${i}`;

        let difficulty = parseInt(document.getElementById(`p-diff-${i}`).value);
        let invert = document.querySelector(`input[name="p-ctrl-${i}"]:checked`).value === 'invert';

        // Image logic.
        let imgUrl = document.getElementById(`p-img-${i}`).dataset.imgUrl;

        players.push({
            name: name,
            img: imgUrl ? imgUrl : null,
            difficulty: difficulty,
            invert: invert, // boolean flag for inverted control
            score: 0,
            timeResult: 0
        });
    }

    // Create a lean copy of players to save without image data
    const playersToSave = players.map(p => ({
        name: p.name,
        difficulty: p.difficulty,
        invert: p.invert
    }));

    // Save lean players to localStorage to avoid image privacy issues & quota errors
    try {
        localStorage.setItem('workoutgame-players', JSON.stringify(playersToSave));
    } catch (e) {
        console.warn('LocalStorage save failed.', e);
    }

    showScreen(settingsScreen2);
});

btnBackToS1.addEventListener('click', () => showScreen(settingsScreen1));

btnModeA.addEventListener('click', () => { currentMode = 'A'; startGameWrapper(); });
btnModeB.addEventListener('click', () => { currentMode = 'B'; startGameWrapper(); });
btnModeC.addEventListener('click', () => { currentMode = 'C'; startGameWrapper(); });
btnModeP.addEventListener('click', () => { currentMode = 'P'; startGameWrapper(); });
btnQuitPractice.addEventListener('click', () => {
    if (currentMode === 'P') {
        gameClear(); // Or handle as practice end
    }
});

btnRestart.addEventListener('click', () => {
    controlsDiv.style.display = 'none';
    showScreen(titleScreen);
});

btnNextTurn.addEventListener('click', () => {
    currentPlayerIndex++;
    startGame();
});

btnBackToTitle.addEventListener('click', () => {
    // If they quit during a game, simply reset and show title
    isPlaying = false; // Stop loops
    cancelAnimationFrame(animationId);
    stopBGM();
    stopCamera(); // Turn off camera indicator
    if (typeof hideGameUI === 'function') hideGameUI();
    showScreen(titleScreen);
});

// Settings Event Listeners
document.getElementById('target-letters-input').addEventListener('input', (e) => {
    targetLetters = e.target.value.split(',').map(s => s.trim()).filter(s => s.length > 0);
});

// Audio Uploads
function handleAudioUpload(inputEl, audioObj) {
    if (inputEl.files && inputEl.files[0]) {
        const fileURL = URL.createObjectURL(inputEl.files[0]);
        audioObj.src = fileURL;
    }
}
document.getElementById('bgma-input').addEventListener('change', (e) => {
    handleAudioUpload(e.target, bgmA);
});
document.getElementById('bgmb-input').addEventListener('change', (e) => {
    handleAudioUpload(e.target, bgmB);
});
document.getElementById('clear-bgma').addEventListener('click', () => {
    bgmA.src = 'audio/bgm1.mp3';
    document.getElementById('bgma-input').value = "";
});
document.getElementById('clear-bgmb').addEventListener('click', () => {
    bgmB.src = 'audio/bgm2.mp3';
    document.getElementById('bgmb-input').value = "";
});

// Image Uploads
function handleImageUpload(inputEl, callback) {
    if (inputEl.files && inputEl.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => callback(img);
            img.src = e.target.result;
        };
        reader.readAsDataURL(inputEl.files[0]);
    }
}
document.getElementById('obstacle-img-input').addEventListener('change', (e) => {
    handleImageUpload(e.target, img => { obstacleImg = img; });
});
document.getElementById('clear-obstacle-img').addEventListener('click', () => { obstacleImg = null; document.getElementById('obstacle-img-input').value = ""; });

fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        // Try the document element, or if unsupported, just maximize window conceptually
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log(`Error attempting to enable fullscreen: ${err.message}`);
            });
        }
        fullscreenBtn.textContent = '🗗'; // Windowed icon
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
        fullscreenBtn.textContent = '🔲'; // Fullscreen icon
    }
});

// --- Initialization ---

async function setupCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("お使いのブラウザはカメラに対応していません。");
        return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
        video: {
            width: { ideal: 640 },
            height: { ideal: 480 }
        }
    });
    // Explicitly add an ID to stream for stopping later
    video.srcObject = stream;

    return new Promise((resolve) => {
        video.onloadedmetadata = () => {
            resolve(video);
        };
    });
}

// Stop the camera stream when quitting to title
function stopCamera() {
    if (video.srcObject) {
        const stream = video.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach(track => track.stop());
        video.srcObject = null;
    }
}
async function loadAIModel() {
    const model = poseDetection.SupportedModels.MoveNet;
    detector = await poseDetection.createDetector(model, {
        modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING
    });
    console.log("MoveNet loaded via CDN");
}

async function initializeApp() {
    showScreen(loadingScreen);

    try {
        if (!detector) {
            await Promise.all([setupCamera(), loadAIModel()]);
        }
        // In case camera was stopped from previous play
        if (!video.srcObject) {
            await setupCamera();
        }
        showScreen(settingsScreen1);
    } catch (error) {
        console.error("Initialization error:", error);
        loadingScreen.innerHTML = "<h2>エラーが発生しました</h2><p>カメラの許可を確認してください。</p>";
        const btn = document.createElement('button');
        btn.textContent = 'もどる';
        btn.addEventListener('click', () => showScreen(titleScreen));
        loadingScreen.appendChild(btn);
    }
}

function startGameWrapper() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    currentPlayerIndex = 0; // Reset to the first player

    // Clear old scores just in case
    players.forEach(p => {
        p.score = 0;
        p.timeResult = 0;
    });

    startGame();
}

// --- Game Logic ---

function startGame() {
    showScreen({ classList: { add: () => [], remove: () => [] } }); // Hide all screens visually during game
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));

    isPlaying = true;
    score = 0;
    obstacles = [];
    player.x = canvas.width / 2;
    lastTime = 0;
    lastObstacleSpawnTime = performance.now();

    // Apply Settings Difficulty using the CURRENT player's difficulty setting
    const currentPlayer = players[currentPlayerIndex];
    let cDiff = currentPlayer.difficulty;

    // In Game C, "Difficult" (5) makes hearts smaller and slower appearing (harder to gain score).
    // "Easy" (1) makes hearts bigger and faster appearing (easier to gain score).
    if (currentMode === 'C') {
        cDiff = 6 - cDiff; // Inverse mapping mapping (5->1, 4->2, 3->3, 2->4, 1->5)
    }

    baseSpawnMs = 2000 - (cDiff * 300); // Diff 3 = 1100ms. In C: Diff 5 becomes cDiff 1 = 1700ms 
    baseSpeed = 3 + (cDiff * 1.5); // Diff 3 = 7.5. In C: Diff 5 becomes 4.5  (Slow hearts might be harder to run to / less spawned)
    baseSize = 30 + (cDiff * 10); // Diff 1=40, Diff 3=60, Diff 5=80. In C: Diff 5 becomes size 40
    currentSpawnMs = baseSpawnMs;

    // UI Setup
    timerDisplay.style.display = 'none';
    scoreDisplay.style.display = 'none';
    playerTurnDisplay.style.display = 'block';

    currentPlayerName.textContent = currentPlayer.name;

    if (currentPlayer.img) {
        playerIconDisplay.src = currentPlayer.img;
        playerIconDisplay.style.display = 'block';
    } else {
        playerIconDisplay.style.display = 'none';
        playerIconDisplay.src = "";
    }

    // Setup the Player Queue Sidebar
    if (players.length > 1) {
        playerQueueContainer.style.display = 'block';
        playerQueueList.innerHTML = '';
        for (let idx = currentPlayerIndex + 1; idx < players.length; idx++) {
            const upP = players[idx];
            let qIconHtml = upP.img
                ? `<img src="${upP.img}" style="width:30px; height:30px; border-radius:50%; object-fit:cover; border:1px solid #fff;">`
                : `<div style="width:30px; height:30px; border-radius:50%; background:#2196F3; display:flex; align-items:center; justify-content:center; color:#fff; font-size:12px; font-weight:bold;">${idx + 1}</div>`;

            const qItem = document.createElement('div');
            qItem.style.display = 'flex';
            qItem.style.alignItems = 'center';
            qItem.style.gap = '8px';
            qItem.style.background = 'rgba(255,255,255,0.1)';
            qItem.style.padding = '5px 10px';
            qItem.style.borderRadius = '20px';

            qItem.innerHTML = `
                ${qIconHtml}
                <span style="color:#fff; font-size:0.9rem;">${escapeHTML(upP.name)}</span>
            `;
            playerQueueList.appendChild(qItem);
        }
        if (playerQueueList.childElementCount === 0) {
            playerQueueContainer.style.display = 'none'; // hide if no one left
        }
    } else {
        playerQueueContainer.style.display = 'none';
    }

    collectedLettersContainer.style.display = 'none';
    controlsDiv.style.display = 'flex'; // Show controls during game

    btnQuitPractice.style.display = 'none';

    if (currentMode === 'A') {
        timeRemaining = 30; // 30 seconds
        timerDisplay.style.display = 'block';
        timerValue.innerText = timeRemaining.toFixed(1);
        scoreDisplay.style.display = 'block';
        scoreValue.innerText = score;
    } else if (currentMode === 'B') {
        // Mode B Leters
        collectedLetters = [];
        collectedLettersContainer.style.display = 'flex';
        collectedLettersContainer.innerHTML = '';
        targetLetters.forEach(lt => {
            const div = document.createElement('div');
            div.className = 'letter-slot';
            div.innerText = lt;
            div.id = `slot-${lt}`;
            collectedLettersContainer.appendChild(div);
        });
    } else if (currentMode === 'C') {
        // Game C: Hearts catcher
        timeRemaining = 30;
        timerDisplay.style.display = 'block';
        timerValue.innerText = timeRemaining.toFixed(1);
        scoreDisplay.style.display = 'block';
        scoreValue.innerText = score;
    } else if (currentMode === 'P') {
        // Practice Mode
        scoreDisplay.style.display = 'none'; // No score in practice
        btnQuitPractice.style.display = 'inline-block';
    }

    playSound('start');
    playBGM();

    estimatePosesLoop();
    animationId = requestAnimationFrame(gameLoop);
}

function spawnObstacle() {
    const x = Math.random() * (canvas.width - 60);
    let obj = {
        x: x,
        y: -80,
        size: baseSize + Math.random() * 20, // Size scales with difficulty
        speed: baseSpeed + Math.random() * 2 + (currentMode === 'A' ? (30 - timeRemaining) * 0.2 : 0) // Accelerate in mode A
    };

    if (currentMode === 'B') {
        // 30% chance to spawn a needed target letter, 70% chance to spawn a normal obstacle
        let neededLetters = targetLetters.filter(l => !collectedLetters.includes(l));

        if (neededLetters.length > 0 && Math.random() < 0.3) {
            let letter = neededLetters[Math.floor(Math.random() * neededLetters.length)];
            obj.letter = letter;
            obj.isTarget = true;
            obj.color = '#00BCD4'; // Cyan for target
            obj.size = 60; // Fixed size for letter blocks
        } else {
            // Normal red (or custom) obstacle
            obj.isTarget = false;
        }
    } else if (currentMode === 'C') {
        // Game C: Always spawn hearts to catch
        obj.isTarget = true;
        obj.letter = '❤️';
        obj.color = '#E91E63';
        obj.size = (50 + Math.random() * 20) * 1.5; // Request: Make heart 1.5x bigger
    } else {
        // Game A & P: everything is a normal obstacle
        obj.isTarget = false;
    }

    obstacles.push(obj);
}

function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let o = obstacles[i];
        o.y += o.speed;

        if (currentMode === 'A') {
            // In survival mode, increase score for surviving
            o.size += 0.05; // Obstacles slowly grow in mode A as they fall
        }

        if (o.y > canvas.height + 50) {
            obstacles.splice(i, 1);
            if (currentMode === 'A') {
                score++;
                scoreValue.innerText = score;
            }
        }
    }
}

function createFlyingLetterAnim(letter, startX, startY) {
    const el = document.createElement('div');
    el.className = 'flying-letter';
    el.innerText = letter;
    el.style.left = startX + 'px';
    el.style.top = startY + 'px';
    document.getElementById('ui-overlay').appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1000);
}

function createSparkleAnim(startX, startY) {
    // Add multiple sparkles
    for (let i = 0; i < 5; i++) {
        const el = document.createElement('div');
        el.innerText = '✨';
        el.style.position = 'absolute';
        el.style.left = startX + 'px';
        el.style.top = startY + 'px';
        el.style.fontSize = (Math.random() * 30 + 20) + 'px';
        el.style.pointerEvents = 'none';
        el.style.transition = 'all 0.5s ease-out';
        el.style.opacity = '1';
        el.style.zIndex = '9999';

        document.getElementById('ui-overlay').appendChild(el);

        // Slight delay to trigger animation
        setTimeout(() => {
            el.style.transform = `translate(${(Math.random() - 0.5) * 150}px, ${(Math.random() - 0.5) * 150}px) scale(0)`;
            el.style.opacity = '0';
        }, 10);

        setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 500);
    }
}

function detectCollision(o) {
    // Simple AABB collision with slight forgiveness margin (10px)
    const margin = 10;
    return (
        player.x + margin < o.x + o.size &&
        player.x + player.size - margin > o.x &&
        player.y + margin < o.y + o.size &&
        player.y + player.size - margin > o.y
    );
}

// --- Asynchronous AI Loop (Decoupled from Render Loop) ---
async function estimatePosesLoop() {
    if (!isPlaying) return;

    try {
        const poses = await detector.estimatePoses(video);

        if (poses.length > 0) {
            const kp = poses[0].keypoints;

            const leftWrist = kp.find(p => p.name === "left_wrist");
            const rightWrist = kp.find(p => p.name === "right_wrist");
            const leftShoulder = kp.find(p => p.name === "left_shoulder");
            const rightShoulder = kp.find(p => p.name === "right_shoulder");

            // Minimum confidence threshold to prevent erratic jumps
            const minConfidence = 0.3;

            let movedLeft = false;
            let movedRight = false;

            // In MoveNet: Left side of image is user's right hand (mirrored)
            // BUT we mirror the video CSS, so left_wrist actually corresponds to the user's RIGHT hand visually
            // To make it intuitive: "Raise left visual arm -> go left"

            // Calculate a dynamic threshold. Shoulders Y minus a margin to require clear arm raise
            const raiseMargin = 20;
            const currentInvertStatus = players[currentPlayerIndex].invert;

            if (leftWrist?.score > minConfidence && leftShoulder?.score > minConfidence) {
                if (leftWrist.y < leftShoulder.y - raiseMargin) {
                    // Default: Left visual arm (user right hand) -> go left. If inverted -> go right
                    if (!currentInvertStatus) {
                        player.x += player.speed;
                        movedRight = true;
                    } else {
                        player.x -= player.speed;
                        movedLeft = true;
                    }
                }
            }

            if (rightWrist?.score > minConfidence && rightShoulder?.score > minConfidence) {
                if (rightWrist.y < rightShoulder.y - raiseMargin) {
                    // Default: Right visual arm (user left hand) -> go right. If inverted -> go left
                    if (!currentInvertStatus) {
                        player.x -= player.speed;
                        movedLeft = true;
                    } else {
                        player.x += player.speed;
                        movedRight = true;
                    }
                }
            }

            // Visual feedback on the sides of the screen
            if (movedLeft) {
                leftZone.style.opacity = '1';
                if (player.x > 0) playSound('move');
            } else {
                leftZone.style.opacity = '0';
            }

            if (movedRight) {
                rightZone.style.opacity = '1';
                if (player.x < canvas.width - player.size) playSound('move');
            } else {
                rightZone.style.opacity = '0';
            }

        }
    } catch (e) {
        console.error("Pose detection error:", e);
    }

    // Constrain player to screen
    player.x = Math.max(0, Math.min(canvas.width - player.size, player.x));

    // Call immediately again if playing
    if (isPlaying) {
        // Use setTimeout(..., 0) to yield to the main thread briefly
        setTimeout(estimatePosesLoop, 0);
    }
}

// --- Render Loop (Fixed to Monitor Refresh Rate) ---
let lastTime = 0;
function gameLoop(timestamp) {
    if (!isPlaying) return;
    if (lastTime === 0) lastTime = timestamp;
    const deltaTime = timestamp - lastTime || 0;
    lastTime = timestamp;

    // Handle Modes A & C Timer
    if (currentMode === 'A' || currentMode === 'C') {
        timeRemaining -= deltaTime / 1000;
        timerValue.innerText = Math.max(0, timeRemaining).toFixed(1);

        if (timeRemaining <= 0) {
            gameClear();
            return;
        }
    }

    // Handle spawning
    if (timestamp - lastObstacleSpawnTime > currentSpawnMs) {
        spawnObstacle();
        lastObstacleSpawnTime = timestamp;
        if (currentMode === 'A' && currentSpawnMs > 400) {
            currentSpawnMs -= 20; // Accelerate spawn rate in mode A
        }
    }

    updateObstacles();

    // Draw Game
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Player
    ctx.save();
    const cPlayerObj = players[currentPlayerIndex]; // Get current player object

    // Draw Default Player (Circle with gradient)
    if (cPlayerObj.img) {
        // Circle cropped image draw for the avatar
        let gameAvatarImg = new Image();
        gameAvatarImg.src = cPlayerObj.img;

        ctx.shadowColor = '#000';
        ctx.shadowBlur = 15;
        ctx.save();
        ctx.beginPath();
        ctx.arc(player.x + player.size / 2, player.y + player.size / 2, player.size / 2, 0, Math.PI * 2);
        ctx.clip(); // Mask rendering to circle
        // Because Image loading could be async and frame skips might happen, this is safe since the URL is a blob.
        if (gameAvatarImg.complete) {
            ctx.drawImage(gameAvatarImg, player.x, player.y, player.size, player.size);
        }
        ctx.restore();

        // Draw Outline ring to make it pop
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(player.x + player.size / 2, player.y + player.size / 2, player.size / 2, 0, Math.PI * 2);
        ctx.stroke();

    } else {
        const lg = ctx.createLinearGradient(player.x, player.y, player.x, player.y + player.size);
        lg.addColorStop(0, '#00E676');
        lg.addColorStop(1, '#00C853');
        ctx.fillStyle = lg;
        ctx.shadowColor = '#00E676';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(player.x + player.size / 2, player.y + player.size / 2, player.size / 2, 0, Math.PI * 2);
        ctx.fill();
        // Player face (simple eyes)
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(player.x + player.size * 0.33, player.y + player.size * 0.33, player.size * 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(player.x + player.size * 0.66, player.y + player.size * 0.33, player.size * 0.08, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Draw Obstacles
    ctx.save();
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let o = obstacles[i];

        if ((currentMode === 'B' || currentMode === 'C') && o.isTarget) {
            if (currentMode === 'C') {
                // Draw direct heart scaled
                ctx.fillStyle = o.color;
                ctx.shadowColor = o.color;
                ctx.shadowBlur = 15;
                ctx.font = `bold ${o.size}px 'Kosugi Maru'`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(o.letter, o.x + o.size / 2, o.y + o.size / 2);
            } else {
                // Draw Letter Block
                const obg = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.size);
                obg.addColorStop(0, o.color); obg.addColorStop(1, '#1976D2');
                ctx.fillStyle = obg;
                ctx.shadowColor = o.color;
                ctx.shadowBlur = 10;
                ctx.beginPath(); ctx.roundRect(o.x, o.y, o.size, o.size, 10); ctx.fill();

                ctx.fillStyle = "#fff";
                ctx.font = "bold 30px 'Kosugi Maru'";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(o.letter, o.x + o.size / 2, o.y + o.size / 2);
            }

            // Collision in Mode B/C = Collect
            if (detectCollision(o)) {
                obstacles.splice(i, 1);
                playSound('get');
                if (currentMode === 'B') {
                    if (!collectedLetters.includes(o.letter)) {
                        collectedLetters.push(o.letter);
                        createFlyingLetterAnim(o.letter, o.x, o.y);
                        document.getElementById(`slot-${o.letter}`).classList.add('filled');
                        if (collectedLetters.length === targetLetters.length) {
                            gameClear();
                            ctx.restore();
                            return;
                        }
                    }
                } else if (currentMode === 'C') {
                    // Collect Heart
                    score++;
                    scoreValue.innerText = score;
                    createSparkleAnim(o.x + o.size / 2, o.y + o.size / 2);
                }
            }

        } else {
            // Draw Normal Obstacle (Game A, P, or non-target in Game B)
            if (obstacleImg) {
                ctx.shadowBlur = 5; ctx.shadowColor = '#000';
                ctx.drawImage(obstacleImg, o.x, o.y, o.size, o.size);
            } else {
                const obg = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.size);
                obg.addColorStop(0, '#FF5252'); obg.addColorStop(1, '#D50000');
                ctx.fillStyle = obg;
                ctx.shadowColor = '#FF1744'; ctx.shadowBlur = 10;
                ctx.beginPath(); ctx.roundRect(o.x, o.y, o.size, o.size, o.size / 4); ctx.fill();
            }

            // Normal Obstacle Collision = Game Over (A, B) or Ignore (P)
            if (detectCollision(o)) {
                if (currentMode === 'P') {
                    // Practice: Play fail sound, ignore collision result and remove obstacle
                    playSound('over');
                    obstacles.splice(i, 1); // remove to not spam sound
                } else {
                    gameOver();
                    ctx.restore();
                    return; // Stop rendering
                }
            }
        }
    }
    ctx.restore();

    animationId = requestAnimationFrame(gameLoop);
}

// --- Game Completion / Turn Management ---

function hideGameUI() {
    controlsDiv.style.display = 'none';
    leftZone.style.opacity = '0';
    rightZone.style.opacity = '0';
    timerDisplay.style.display = 'none';
    scoreDisplay.style.display = 'none';
    playerTurnDisplay.style.display = 'none';
    playerIconDisplay.style.display = 'none';
    if (typeof playerQueueContainer !== 'undefined') playerQueueContainer.style.display = 'none';
    collectedLettersContainer.style.display = 'none';
    btnQuitPractice.style.display = 'none';
    ctx.clearRect(0, 0, canvas.width, canvas.height); // clear last frame
}

function gameClear() {
    isPlaying = false;
    cancelAnimationFrame(animationId);
    stopBGM();
    playSound('clear');

    hideGameUI();
    resultTitle.innerText = "ゲームクリア！ 🎉";

    let currentP = players[currentPlayerIndex];
    if (currentMode === 'A') {
        currentP.score = score;
        currentP.timeResult = 30; // 30 seconds survived
        resultMessage.innerHTML = `見事に30秒逃げ切った！✨<br>よけた数: <span id="final-score">${score}</span>`;
    } else if (currentMode === 'B') {
        currentP.score = targetLetters.length; // Max score collected
        currentP.timeResult = 0;
        resultMessage.innerHTML = 'すべての文字をあつめたよ！🎊';
    } else if (currentMode === 'C') {
        currentP.score = score; // Hearts catch score
        currentP.timeResult = 30;
        resultMessage.innerHTML = `いっぱいハートをあつめたよ！🎊<br>ハートの数: <span id="final-score">${score}</span>個`;
    } else if (currentMode === 'P') {
        currentP.score = 0;
        currentP.timeResult = 0;
        resultMessage.innerHTML = 'れんしゅう おつかれさま！🤸';
    }

    handleTurnEnd();
}

function gameOver() {
    isPlaying = false;
    cancelAnimationFrame(animationId);
    stopBGM();
    playSound('over');

    hideGameUI();
    resultTitle.innerText = "ゲームオーバー 💦";

    let currentP = players[currentPlayerIndex];
    if (currentMode === 'A') {
        currentP.score = score;
        currentP.timeResult = 30 - timeRemaining;
        resultMessage.innerHTML = `あとちょっと！<br>よけた時間: <span id="final-score">${(currentP.timeResult).toFixed(1)}</span>s<br>よけた数: ${score}`;
    } else {
        currentP.score = collectedLetters.length;
        currentP.timeResult = 0;
        resultMessage.innerHTML = `ゲームオーバー！<br>あつめた文字: ${collectedLetters.length} / ${targetLetters.length}`;
    }

    handleTurnEnd();
}

function handleTurnEnd() {
    // Determine if more players need to play
    if (currentPlayerIndex < players.length - 1) {
        nextPlayerSection.style.display = 'block';
        finalResultsSection.style.display = 'none';
        btnRestart.style.display = 'none'; // Hide restart while in rotation
        nextPlayerName.textContent = players[currentPlayerIndex + 1].name;
    } else {
        // Everyone has played! Show ranking/summary
        nextPlayerSection.style.display = 'none';
        finalResultsSection.style.display = 'block';
        btnRestart.style.display = 'none'; // Keep hidden until animation completes

        // Sort players for Ranking
        let sortedPlayers = [...players];
        if (currentMode === 'A') {
            // Sort by survival time DESC, then by score DESC
            sortedPlayers.sort((a, b) => {
                if (b.timeResult !== a.timeResult) return b.timeResult - a.timeResult;
                return b.score - a.score;
            });
        } else {
            // Sort by score DESC for B, C, P
            sortedPlayers.sort((a, b) => b.score - a.score);
        }

        rankingContainer.innerHTML = '';

        // Staggered animation reveal from last place to 1st place
        let revealDelay = 1000;

        for (let i = sortedPlayers.length - 1; i >= 0; i--) {
            setTimeout(() => {
                const p = sortedPlayers[i];
                const rank = i + 1;

                let resStr = '';
                if (currentMode === 'A') {
                    resStr = `${p.timeResult >= 30 ? 'クリア✨' : ''} ${p.timeResult.toFixed(1)}s, ${p.score}個`;
                } else if (currentMode === 'B') {
                    resStr = `${p.score === targetLetters.length ? 'クリア✨' : ''} ${p.score}個`;
                } else if (currentMode === 'C') {
                    resStr = `ハート ${p.score}個`;
                } else if (currentMode === 'P') {
                    resStr = `れんしゅう完了`;
                }

                const el = document.createElement('div');
                el.style.width = "100%";
                el.style.maxWidth = "400px";
                el.style.background = rank === 1 ? "linear-gradient(90deg, #FFD700, #FBC02D)" : "rgba(255,255,255,0.1)";
                el.style.color = rank === 1 ? "#000" : "#fff";
                el.style.padding = "10px 20px";
                el.style.margin = "10px 0";
                el.style.borderRadius = "30px";
                el.style.display = "flex";
                el.style.alignItems = "center";
                el.style.justifyContent = "space-between";
                el.style.boxShadow = "0 8px 16px rgba(0,0,0,0.5)";
                el.style.opacity = "0";
                el.style.transform = "translateY(50px) scale(0.8)";
                el.style.transition = "all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)";

                let iconHtml = p.img
                    ? `<img src="${p.img}" style="width:50px; height:50px; border-radius:50%; object-fit:cover; border:2px solid ${rank === 1 ? '#000' : '#fff'};">`
                    : `<div style="width:50px; height:50px; border-radius:50%; background:#2196F3; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:1.5rem; border:2px solid ${rank === 1 ? '#000' : '#fff'};">${rank}</div>`;

                el.innerHTML = `
                    <div style="display:flex; align-items:center; gap:15px;">
                        <span style="font-size: ${rank === 1 ? '2rem' : '1.5rem'}; font-weight:bold;">${rank}位</span>
                        ${iconHtml}
                        <span style="font-size: 1.2rem; font-weight:bold;">${escapeHTML(p.name)}</span>
                    </div>
                    <div style="font-size: 1rem; font-weight:bold;">
                        ${resStr}
                    </div>
                `;

                // Add at the top (since we are iterating from last to first)
                rankingContainer.prepend(el);

                // Add sound effect
                playSound(rank === 1 ? 'clear' : 'get');

                // Trigger CSS Animation
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        el.style.opacity = "1";
                        el.style.transform = `translateY(0) scale(${rank === 1 ? '1.1' : '1.0'})`;
                        if (rank === 1) el.style.margin = "20px 0";
                    });
                });

                // Show restart button after all reveals
                if (i === 0) {
                    setTimeout(() => {
                        btnRestart.style.display = 'inline-block';
                        btnRestart.style.opacity = "0";
                        btnRestart.style.transition = "opacity 1s ease";
                        requestAnimationFrame(() => btnRestart.style.opacity = "1");
                    }, 1000);
                }

            }, revealDelay);

            revealDelay += 1200; // Next reveal 1.2 seconds later
        }
    }

    showScreen(resultScreen);
}
