// タイマー設定 (秒)
const WORK_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

// 状態定数
const STATE_IDLE = 'idle';
const STATE_WORK = 'work';
const STATE_BREAK = 'break';
const STATE_PAUSE = 'pause';

// DOM要素の取得
const elMinutes = document.getElementById('minutes');
const elSeconds = document.getElementById('seconds');
const elColon = document.querySelector('.colon');
const elWaterLevel = document.getElementById('waterLevel');
const elStatusIndicator = document.getElementById('statusIndicator');
const elFishes = document.querySelectorAll('.fish');
const btnStart = document.getElementById('startBtn');
const btnPause = document.getElementById('pauseBtn');
const btnReset = document.getElementById('resetBtn');
const elDots = document.querySelectorAll('.dot');

// グローバル状態
let currentState = STATE_IDLE;
let timeRemaining = WORK_TIME;
let totalDuration = WORK_TIME;
let timerInterval = null;
let currentCycle = 1;
const MAX_CYCLES = 4;

// 初期化
function init() {
    updateDisplay();
    updateWaterLevel();
    updateCycleDots();
    setUIState();
}

// 時間のフォーマット (MM:SS)
function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return {
        m: m.toString().padStart(2, '0'),
        s: s.toString().padStart(2, '0')
    };
}

// 画面の更新
function updateDisplay() {
    const timeFields = formatTime(timeRemaining);
    elMinutes.textContent = timeFields.m;
    elSeconds.textContent = timeFields.s;
    
    // タイトルの更新
    document.title = `${timeFields.m}:${timeFields.s} - Aqua Pomodoro`;
}

// 水位の更新 (パーセンテージ制御)
function updateWaterLevel() {
    const percentage = (timeRemaining / totalDuration) * 100;
    elWaterLevel.style.height = `${percentage}%`;
}

// サイクル表示の更新
function updateCycleDots() {
    elDots.forEach((dot, index) => {
        if (index < currentCycle - 1) {
            dot.classList.add('active'); // 完了したサイクル
        } else {
            dot.classList.remove('active');
        }
    });
}

// 状態に応じたUIの変更
function setUIState() {
    elColon.classList.remove('paused');
    document.body.classList.remove('dark-mode');
    
    switch (currentState) {
        case STATE_IDLE:
            elColon.classList.add('paused');
            elStatusIndicator.textContent = 'Ready to Work';
            elStatusIndicator.className = 'status-indicator';
            
            btnStart.disabled = false;
            btnPause.disabled = true;
            btnStart.innerHTML = '<span class="icon">🐟</span> エサをやる';
            btnPause.innerHTML = '<span class="icon">🌙</span> 電気を消す';
            
            elFishes.forEach(f => f.classList.remove('resting', 'working'));
            break;
            
        case STATE_PAUSE:
            elColon.classList.add('paused');
            elStatusIndicator.textContent = 'Paused';
            elStatusIndicator.className = 'status-indicator';
            
            btnStart.disabled = false;
            btnPause.disabled = true;
            btnStart.innerHTML = '<span class="icon">🐟</span> エサをやる(再開)';
            btnPause.innerHTML = '<span class="icon">🌙</span> 電気を消す';
            
            elFishes.forEach(f => {
                f.classList.add('resting');
                f.classList.remove('working');
            });
            document.body.classList.add('dark-mode');
            break;
            
        case STATE_WORK:
            elStatusIndicator.textContent = 'Working (Focus)';
            elStatusIndicator.className = 'status-indicator working';
            btnStart.disabled = true;
            btnPause.disabled = false;
            btnPause.innerHTML = '<span class="icon">🌙</span> 電気を消す(ポーズ)';
            
            elFishes.forEach(f => {
                f.classList.add('working');
                f.classList.remove('resting');
            });
            break;
            
        case STATE_BREAK:
            elStatusIndicator.textContent = 'Resting (Break)';
            elStatusIndicator.className = 'status-indicator resting';
            btnStart.disabled = false;
            btnStart.innerHTML = '<span class="icon">🐟</span> エサをやる(スキップして再開)';
            btnPause.disabled = false; 
            btnPause.innerHTML = '<span class="icon">🌙</span> 電気を消す(ポーズ)';
            
            elFishes.forEach(f => {
                f.classList.add('resting');
                f.classList.remove('working');
            });
            document.body.classList.add('dark-mode');
            break;
    }
}

// タイマー開始処理
function startTimer() {
    if (currentState === STATE_IDLE || currentState === STATE_PAUSE) {
        currentState = STATE_WORK;
    } else if (currentState === STATE_BREAK) {
        // 休憩中にエサをやるボタンを押したら、作業タイマーに強制切替
        timeRemaining = WORK_TIME;
        totalDuration = WORK_TIME;
        currentState = STATE_WORK;
    }
    
    setUIState();
    runTimer();
}

// 内部用タイマー実行
function runTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateDisplay();
        updateWaterLevel();
        if (timeRemaining <= 0) {
            handleTimerComplete();
        }
    }, 1000);
}

// タイマー完了時の処理
function handleTimerComplete() {
    clearInterval(timerInterval);
    
    if (currentState === STATE_WORK) {
        // 作業完了 -> 休憩開始
        currentState = STATE_BREAK;
        timeRemaining = BREAK_TIME;
        totalDuration = BREAK_TIME;
        
        setUIState();
        updateDisplay();
        updateWaterLevel();
        
        // 自動で休憩スタート
        runTimer();
        
        // 通知
        if (Notification.permission === 'granted') {
            new Notification('作業終了', { body: 'よく頑張りました。電気を消して休みましょう。' });
        }
    } else if (currentState === STATE_BREAK) {
        // 休憩完了 -> サイクル進行＆アイドル状態へ
        currentState = STATE_IDLE;
        timeRemaining = WORK_TIME;
        totalDuration = WORK_TIME;
        
        if (currentCycle < MAX_CYCLES) {
            currentCycle++;
        } else {
            currentCycle = 1;
        }
        
        updateCycleDots();
        setUIState();
        updateDisplay();
        updateWaterLevel();
        
        // 通知
        if (Notification.permission === 'granted') {
            new Notification('休憩終了', { body: 'エサをあげて、次の作業を始めましょう！' });
        }
    }
}

// 一時停止
function handlePause() {
    if (currentState === STATE_WORK || currentState === STATE_BREAK) {
        clearInterval(timerInterval);
        currentState = STATE_PAUSE;
        setUIState();
    }
}

// リセット
function handleReset() {
    clearInterval(timerInterval);
    currentState = STATE_IDLE;
    timeRemaining = WORK_TIME;
    totalDuration = WORK_TIME;
    currentCycle = 1;
    
    updateDisplay();
    updateWaterLevel();
    updateCycleDots();
    setUIState();
}

// 通知の許可を求める
function requestNotificationPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

// イベントリスナー
btnStart.addEventListener('click', () => {
    requestNotificationPermission();
    startTimer();
});
btnPause.addEventListener('click', handlePause);
btnReset.addEventListener('click', handleReset);

// 初期化実行
init();
