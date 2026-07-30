/* app.js */

// ==================== [글로벌 상태 관리] ====================
let appState = {
  settings: {
    dDayTitle: "수능",
    dDayDate: "2026-11-19",
    targetMinutes: 360,
    darkMode: true,
    whiteNoise: "none"
  },
  streak: {
    currentStreak: 0,
    lastActiveDate: ""
  },
  history: {}
};

// 각 과목 타이머 인스턴스 정보
const timers = {
  korean:  { mode: 'stopwatch', elapsed: 0, interval: null, running: false, pomodoroState: 'focus', remaining: 1500 },
  english: { mode: 'stopwatch', elapsed: 0, interval: null, running: false, pomodoroState: 'focus', remaining: 1500 },
  math:    { mode: 'stopwatch', elapsed: 0, interval: null, running: false, pomodoroState: 'focus', remaining: 1500 },
  social:  { mode: 'stopwatch', elapsed: 0, interval: null, running: false, pomodoroState: 'focus', remaining: 1500 }
};

let chartInstance = null;

// ==================== [Audio Context 및 백색소음 합성기] ====================
let audioCtx = null;
let noiseSourceNode = null;
let noiseGainNode = null;
let noiseFilterNode = null;
let noiseInterval = null; // 카페/도서관 소음 변조용

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// 핑크 노이즈 버퍼 생성 (빗소리에 유리)
function createPinkNoiseBuffer() {
  const bufferSize = 2 * audioCtx.sampleRate;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    output[i] *= 0.11; // 볼륨 스케일 조절
    b6 = white * 0.115926;
  }
  return noiseBuffer;
}

// 화이트 노이즈 버퍼 생성 (도서관, 카페 필터용 기본 소스)
function createWhiteNoiseBuffer() {
  const bufferSize = 2 * audioCtx.sampleRate;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// 뽀모도로 타이머 비프음 알람 생성
function playBeepSound() {
  initAudioContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.type = 'sine';
  osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 톤
  gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.6);
}

function stopNoise() {
  if (noiseInterval) {
    clearInterval(noiseInterval);
    noiseInterval = null;
  }
  if (noiseSourceNode) {
    try {
      noiseSourceNode.stop();
    } catch(e) {}
    noiseSourceNode.disconnect();
    noiseSourceNode = null;
  }
  const playBtn = document.getElementById('noisePlayBtn');
  playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
  playBtn.classList.remove('active');
}

function toggleNoise() {
  initAudioContext();
  const noiseSelect = document.getElementById('noiseSelect');
  const selectedType = noiseSelect.value;
  const playBtn = document.getElementById('noisePlayBtn');

  // 이미 켜져 있는 노이즈가 있다면 중지
  if (noiseSourceNode) {
    stopNoise();
    appState.settings.whiteNoise = "none";
    saveState();
    return;
  }

  if (selectedType === 'none') {
    return;
  }

  // 노이즈 노드들 구성
  noiseGainNode = audioCtx.createGain();
  const vol = parseFloat(document.getElementById('noiseVolume').value);
  noiseGainNode.gain.setValueAtTime(vol * 0.15, audioCtx.currentTime); // 과도하게 크지 않도록 스케일링

  noiseFilterNode = audioCtx.createBiquadFilter();

  let buffer;
  if (selectedType === 'rain') {
    buffer = createPinkNoiseBuffer();
    noiseFilterNode.type = 'lowpass';
    noiseFilterNode.frequency.setValueAtTime(800, audioCtx.currentTime); // 빗소리는 저역 통과 필터링
  } else if (selectedType === 'cafe') {
    buffer = createWhiteNoiseBuffer();
    noiseFilterNode.type = 'bandpass';
    noiseFilterNode.frequency.setValueAtTime(500, audioCtx.currentTime);
    noiseFilterNode.Q.setValueAtTime(0.8, audioCtx.currentTime);
    
    // 카페 안의 변조되는 작은 웅성거림 시뮬레이션
    noiseInterval = setInterval(() => {
      if (noiseFilterNode) {
        // 주파수를 미세하게 요동치게 만듦
        const randomFreq = 400 + Math.random() * 200;
        noiseFilterNode.frequency.exponentialRampToValueAtTime(randomFreq, audioCtx.currentTime + 1.5);
      }
    }, 2000);
  } else if (selectedType === 'library') {
    buffer = createPinkNoiseBuffer();
    noiseFilterNode.type = 'lowpass';
    noiseFilterNode.frequency.setValueAtTime(400, audioCtx.currentTime); // 아주 은은한 도서관 저소음
    
    // 책장 넘기는 소리나 연필 사각거리는 느낌 가끔 추가
    noiseInterval = setInterval(() => {
      if (audioCtx && Math.random() < 0.3) {
        const osc = audioCtx.createOscillator();
        const scGain = audioCtx.createGain();
        osc.connect(scGain);
        scGain.connect(audioCtx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2000 + Math.random() * 3000, audioCtx.currentTime);
        scGain.gain.setValueAtTime(0.005, audioCtx.currentTime);
        scGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      }
    }, 4000);
  }

  noiseSourceNode = audioCtx.createBufferSource();
  noiseSourceNode.buffer = buffer;
  noiseSourceNode.loop = true;

  // 연결: source -> filter -> gain -> destination
  noiseSourceNode.connect(noiseFilterNode);
  noiseFilterNode.connect(noiseGainNode);
  noiseGainNode.connect(audioCtx.destination);

  noiseSourceNode.start(0);
  
  playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
  playBtn.classList.add('active');
  
  appState.settings.whiteNoise = selectedType;
  saveState();
}

// 볼륨 업데이트
document.getElementById('noiseVolume').addEventListener('input', (e) => {
  const vol = parseFloat(e.target.value);
  if (noiseGainNode && audioCtx) {
    noiseGainNode.gain.setValueAtTime(vol * 0.15, audioCtx.currentTime);
  }
});

// 백색소음 선택 드롭다운 체인지 연동
document.getElementById('noiseSelect').addEventListener('change', () => {
  if (noiseSourceNode) {
    stopNoise();
    toggleNoise();
  }
});


// ==================== [어플리케이션 초기 로드 & LocalStorage 연동] ====================
window.onload = function() {
  loadStateFromLocalStorage();
  applyDarkModeTheme();
  updateDDayDisplay();
  
  // 과목별 세부 데이터 렌더링
  renderKoreanVocab();
  renderEnglishFlashcard();
  initMathFormulaModal();
  renderMathChecklist();
  renderSocialQuiz();
  
  // 차트 및 잔디 트래커 로드
  renderTodayRatioChart();
  renderStreakGrass();

  // 실시간 합산 총 시간 업데이트
  updateTotalTimeDisplay();
  
  // 자동 백그라운드 저장 스케줄
  setInterval(() => {
    saveState();
  }, 10000); // 10초마다 자동 백업
};

function getTodayDateString() {
  const offset = new Date().getTimezoneOffset() * 60000;
  const today = new Date(Date.now() - offset);
  return today.toISOString().split('T')[0];
}

function initTodayData(dateStr) {
  if (!appState.history[dateStr]) {
    appState.history[dateStr] = {
      korean: { timeSpent: 0, wpmHistory: [], vocabList: [] },
      english: { timeSpent: 0, wordList: [] },
      math: { timeSpent: 0, checklist: [] },
      social: { timeSpent: 0, quizzes: [] }
    };
  }
}

function loadStateFromLocalStorage() {
  const localData = localStorage.getItem('studyHelperState');
  if (localData) {
    try {
      const parsed = JSON.parse(localData);
      // 데이터 마이그레이션 및 기본값 보완
      appState = {
        settings: { ...appState.settings, ...parsed.settings },
        streak: { ...appState.streak, ...parsed.streak },
        history: parsed.history || {}
      };
    } catch (e) {
      console.error("LocalStorage parsing error: ", e);
    }
  }

  // 오늘 날짜에 대한 스키마 구조 강제 주입
  const todayStr = getTodayDateString();
  initTodayData(todayStr);

  // 로드된 설정값 폼 반영
  document.getElementById('dDayTitleInput').value = appState.settings.dDayTitle;
  document.getElementById('dDayDateInput').value = appState.settings.dDayDate;
  document.getElementById('targetMinutesInput').value = appState.settings.targetMinutes;
  document.getElementById('noiseSelect').value = appState.settings.whiteNoise;
  
  // 타이머는 로컬스토리지에 저장된 오늘 기록된 시간으로 백업 로드
  const todayData = appState.history[todayStr];
  timers.korean.elapsed = todayData.korean.timeSpent || 0;
  timers.english.elapsed = todayData.english.timeSpent || 0;
  timers.math.elapsed = todayData.math.timeSpent || 0;
  timers.social.elapsed = todayData.social.timeSpent || 0;

  // 타이머 텍스트 렌더링
  Object.keys(timers).forEach(sub => {
    updateTimerText(sub);
  });
}

function saveState() {
  const todayStr = getTodayDateString();
  
  // 타이머 누적 누락 방지하기 위해 실시간 공부량 갱신해 저장
  if (!appState.history[todayStr]) {
    initTodayData(todayStr);
  }
  
  appState.history[todayStr].korean.timeSpent = timers.korean.elapsed;
  appState.history[todayStr].english.timeSpent = timers.english.elapsed;
  appState.history[todayStr].math.timeSpent = timers.math.elapsed;
  appState.history[todayStr].social.timeSpent = timers.social.elapsed;

  // 연속 학습Streak 체크 로직
  calculateStreak();

  localStorage.setItem('studyHelperState', JSON.stringify(appState));
}

// 스트릭(Streak) 계산 함수
function calculateStreak() {
  const todayStr = getTodayDateString();
  const historyKeys = Object.keys(appState.history).sort();
  
  if (historyKeys.length === 0) {
    appState.streak.currentStreak = 0;
    appState.streak.lastActiveDate = "";
    return;
  }

  let streakCount = 0;
  let targetAchievedDays = [];

  // 하루 총 목표 시간 달성한 날짜들 추려내기 (목표달성 = 설정 목표 분)
  const targetSec = appState.settings.targetMinutes * 60;
  
  historyKeys.forEach(date => {
    const dayData = appState.history[date];
    const totalSec = (dayData.korean?.timeSpent || 0) + 
                     (dayData.english?.timeSpent || 0) + 
                     (dayData.math?.timeSpent || 0) + 
                     (dayData.social?.timeSpent || 0);
    if (totalSec >= targetSec) {
      targetAchievedDays.push(date);
    }
  });

  // 오늘 날짜가 달성됐는지 혹은 어제날짜부터 연속적인지 역산
  const todayDate = new Date(todayStr);
  let tempDate = new Date(todayDate);
  
  // 오늘의 학습량이 이미 달성되었는지 검증
  const todayTotalSec = timers.korean.elapsed + timers.english.elapsed + timers.math.elapsed + timers.social.elapsed;
  let isTodayDone = todayTotalSec >= targetSec;

  // 만약 오늘 목표를 채우지 못했다면 어제 날짜 기준으로 스트릭 연속성 계산
  if (!isTodayDone) {
    tempDate.setDate(tempDate.getDate() - 1);
  }

  const checkDateStr = (dateObj) => {
    const offset = dateObj.getTimezoneOffset() * 60000;
    return new Date(dateObj.getTime() - offset).toISOString().split('T')[0];
  };

  while (true) {
    const formatted = checkDateStr(tempDate);
    if (targetAchievedDays.includes(formatted)) {
      streakCount++;
      tempDate.setDate(tempDate.getDate() - 1);
    } else {
      break;
    }
  }

  // 오늘 목표가 달성되었다면 오늘의 스트릭 수 1 증가
  if (isTodayDone) {
    streakCount++;
    appState.streak.lastActiveDate = todayStr;
  }

  appState.streak.currentStreak = streakCount;
  document.getElementById('streakDisplay').textContent = streakCount;
}


// ==================== [D-Day 관리] ====================
function updateDDayDisplay() {
  const ddayTitle = appState.settings.dDayTitle || "D-Day 설정";
  const ddayDate = appState.settings.dDayDate;
  const displayEl = document.getElementById('dDayDisplay');

  if (!ddayDate) {
    displayEl.textContent = "🎯 D-Day 설정 필요";
    return;
  }

  const today = new Date();
  today.setHours(0,0,0,0);
  const target = new Date(ddayDate);
  target.setHours(0,0,0,0);

  const diffTime = target - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let suffix = "";
  if (diffDays === 0) suffix = "D-Day";
  else if (diffDays > 0) suffix = `D-${diffDays}`;
  else suffix = `D+${Math.abs(diffDays)}`;

  displayEl.innerHTML = `🎯 <strong>${escapeHtml(ddayTitle)}</strong> (${suffix})`;
}

function saveDDay() {
  const title = document.getElementById('dDayTitleInput').value.trim();
  const date = document.getElementById('dDayDateInput').value;

  if (!title || !date) {
    alert('이벤트 타이틀과 날짜를 입력해주세요.');
    return;
  }

  appState.settings.dDayTitle = title;
  appState.settings.dDayDate = date;

  saveState();
  updateDDayDisplay();
  closeModal('ddayModal');
}


// ==================== [타이머 시스템 코어] ====================
function setTimerMode(subject, mode) {
  const t = timers[subject];
  if (t.running) {
    alert('실행 중인 타이머를 일시정지 후 모드를 변경해주세요.');
    return;
  }

  t.mode = mode;
  
  // UI 탭 액티브 표시 교체
  const card = document.getElementById(`card${subject.charAt(0).toUpperCase() + subject.slice(1)}`);
  const btns = card.querySelectorAll('.timer-mode-btn');
  btns.forEach(btn => {
    btn.classList.remove('active');
    if (btn.textContent === (mode === 'stopwatch' ? '스톱워치' : '뽀모도로')) {
      btn.classList.add('active');
    }
  });

  updateTimerText(subject);
}

function updateTimerText(subject) {
  const t = timers[subject];
  const display = document.getElementById(`${subject}Timer`);
  
  let targetSeconds = 0;
  if (t.mode === 'stopwatch') {
    targetSeconds = t.elapsed;
  } else {
    // 뽀모도로 모드
    targetSeconds = t.remaining;
  }

  const hours = Math.floor(targetSeconds / 3600);
  const minutes = Math.floor((targetSeconds % 3600) / 60);
  const seconds = targetSeconds % 60;

  display.textContent = `${padZero(hours)}:${padZero(minutes)}:${padZero(seconds)}`;
  
  // 뽀모도로 모드인 경우 텍스트 밑줄/테두리 색상으로 집중/휴식 상태 표시
  const pModeBtn = document.getElementById(`${subject}PlayBtn`);
  if (t.mode === 'pomodoro') {
    pModeBtn.innerHTML = t.running 
      ? `<i class="fa-solid fa-pause"></i> ${t.pomodoroState === 'focus' ? '집중 중...' : '휴식 중...'}`
      : `<i class="fa-solid fa-play"></i> 뽀모 시작`;
  } else {
    pModeBtn.innerHTML = t.running 
      ? `<i class="fa-solid fa-pause"></i> 일시정지` 
      : `<i class="fa-solid fa-play"></i> 시작`;
  }
}

function toggleTimer(subject) {
  const t = timers[subject];
  const btn = document.getElementById(`${subject}PlayBtn`);

  if (t.running) {
    // 일시정지
    clearInterval(t.interval);
    t.running = false;
    btn.classList.remove('running');
    saveState();
    updateTotalTimeDisplay();
    updateTodayRatioChart();
  } else {
    // 이미 타 과목 타이머가 켜져 있으면 경고 메시지 정도 제공 (집중 분산을 막기 위함)
    let anyRunning = false;
    Object.keys(timers).forEach(sub => {
      if (timers[sub].running && sub !== subject) {
        anyRunning = true;
      }
    });

    if (anyRunning) {
      if (!confirm('이미 공부 중인 다른 과목이 있습니다. 이 과목의 공부도 병행해 시작하시겠습니까?')) {
        return;
      }
    }

    t.running = true;
    btn.classList.add('running');
    
    t.interval = setInterval(() => {
      if (t.mode === 'stopwatch') {
        t.elapsed++;
      } else {
        // 뽀모도로 모드
        if (t.remaining > 0) {
          t.remaining--;
          // 뽀모도로 집중 상태에서만 공부 시간에 실시간 누적 반영
          if (t.pomodoroState === 'focus') {
            t.elapsed++;
          }
        } else {
          // 뽀모도로 타이머 시간 종료
          playBeepSound();
          if (t.pomodoroState === 'focus') {
            // 집중 끝 -> 휴식 시작 (5분 = 300초)
            t.pomodoroState = 'break';
            t.remaining = 300;
            alert(`${subject.toUpperCase()} 집중 시간이 끝났습니다! 5분간 휴식하세요.`);
          } else {
            // 휴식 끝 -> 다시 집중 시작 (25분 = 1500초)
            t.pomodoroState = 'focus';
            t.remaining = 1500;
            alert(`${subject.toUpperCase()} 휴식이 끝났습니다! 집중을 시작하세요.`);
          }
          saveState();
        }
      }
      
      updateTimerText(subject);
      updateTotalTimeDisplay();
      
      // 30초마다 차트/스트릭 자동 갱신 (자주 갱신하면 렉 유발)
      if (t.elapsed % 30 === 0) {
        updateTodayRatioChart();
      }
    }, 1000);
  }

  updateTimerText(subject);
}

function resetTimer(subject) {
  const t = timers[subject];
  if (t.running) {
    clearInterval(t.interval);
    t.running = false;
    const btn = document.getElementById(`${subject}PlayBtn`);
    btn.classList.remove('running');
  }

  if (confirm('공부 타이머를 리셋하시겠습니까? (누적 기록은 오늘 일별 히스토리 기준 그대로 유지되며, 이번 타이머만 0에서 재시작됩니다.)\n완전히 리셋하려면 [오늘 기록 리셋]을 사용해주세요.')) {
    t.elapsed = 0;
    t.remaining = 1500;
    t.pomodoroState = 'focus';
    updateTimerText(subject);
    saveState();
    updateTotalTimeDisplay();
    updateTodayRatioChart();
  } else {
    // 사용자가 취소한 경우 상태 원복
    updateTimerText(subject);
  }
}

function updateTotalTimeDisplay() {
  const totalSeconds = timers.korean.elapsed + timers.english.elapsed + timers.math.elapsed + timers.social.elapsed;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  document.getElementById('totalTimeDisplay').textContent = `${padZero(hours)}:${padZero(minutes)}:${padZero(seconds)}`;
  
  // 실시간으로 28일 잔디의 '오늘' 셀의 색상 및 툴팁 업데이트
  renderStreakGrass();
}

function padZero(num) {
  return num < 10 ? '0' + num : num;
}


// ==================== [통계 시각화 (Chart.js & 잔디)] ====================
function renderTodayRatioChart() {
  const ctx = document.getElementById('todayRatioChart').getContext('2d');
  
  const labels = ['국어', '영어', '수학', '사회'];
  const dataValues = [
    Math.round(timers.korean.elapsed / 60),
    Math.round(timers.english.elapsed / 60),
    Math.round(timers.math.elapsed / 60),
    Math.round(timers.social.elapsed / 60)
  ];

  const totalMinutes = dataValues.reduce((a, b) => a + b, 0);

  if (chartInstance) {
    chartInstance.data.datasets[0].data = dataValues;
    chartInstance.update();
    return;
  }

  // 차트 테마 설정
  const isLight = document.documentElement.classList.contains('light-theme');
  const textColor = isLight ? '#0f172a' : '#f8fafc';

  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: dataValues,
        backgroundColor: [
          '#00b894', // Korean Mint
          '#0984e3', // English Blue
          '#e84393', // Math Pink
          '#e17055'  // Social Orange
        ],
        borderWidth: 2,
        borderColor: isLight ? '#ffffff' : '#0b0f19'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: textColor,
            font: { family: 'Outfit', size: 12 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const val = context.raw || 0;
              const pct = totalMinutes > 0 ? Math.round((val / totalMinutes) * 100) : 0;
              return ` ${label}: ${val}분 (${pct}%)`;
            }
          }
        }
      },
      cutout: '60%'
    }
  });
}

function updateTodayRatioChart() {
  if (chartInstance) {
    const dataValues = [
      Math.round(timers.korean.elapsed / 60),
      Math.round(timers.english.elapsed / 60),
      Math.round(timers.math.elapsed / 60),
      Math.round(timers.social.elapsed / 60)
    ];
    chartInstance.data.datasets[0].data = dataValues;
    
    // 다크모드/라이트모드 텍스트 컬러 보정
    const isLight = document.documentElement.classList.contains('light-theme');
    chartInstance.options.plugins.legend.labels.color = isLight ? '#0f172a' : '#f8fafc';
    chartInstance.data.datasets[0].borderColor = isLight ? '#ffffff' : '#0b0f19';
    
    chartInstance.update();
  } else {
    renderTodayRatioChart();
  }
}

// 28일 Streak 잔디 트래커 그리기
function renderStreakGrass() {
  const container = document.getElementById('grassTracker');
  container.innerHTML = '';

  const targetMinutes = appState.settings.targetMinutes || 360;
  const targetSeconds = targetMinutes * 60;
  const todayStr = getTodayDateString();

  // 최근 28일 날짜 배열 만들기 (오늘이 가장 우측 하단 또는 마지막에 가도록)
  const dateList = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const offset = d.getTimezoneOffset() * 60000;
    const dStr = new Date(d.getTime() - offset).toISOString().split('T')[0];
    dateList.push(dStr);
  }

  dateList.forEach(date => {
    let dayTotalSec = 0;
    
    // 데이터베이스 조회
    if (date === todayStr) {
      // 오늘 시간은 실시간 타이머 변수 기준
      dayTotalSec = timers.korean.elapsed + timers.english.elapsed + timers.math.elapsed + timers.social.elapsed;
    } else if (appState.history[date]) {
      const dayData = appState.history[date];
      dayTotalSec = (dayData.korean?.timeSpent || 0) + 
                    (dayData.english?.timeSpent || 0) + 
                    (dayData.math?.timeSpent || 0) + 
                    (dayData.social?.timeSpent || 0);
    }

    // 잔디 레벨 분류 (목표대비 %)
    let level = 0;
    if (dayTotalSec > 0) {
      const percent = (dayTotalSec / targetSeconds) * 100;
      if (percent < 25) level = 1;
      else if (percent < 50) level = 2;
      else if (percent < 100) level = 3;
      else level = 4; // 목표 100% 이상 달성
    }

    const cell = document.createElement('div');
    cell.className = `grass-day level-${level} ${date === todayStr ? 'today' : ''}`;
    
    // 월/일 텍스트 표시
    const m = date.split('-')[1];
    const d = date.split('-')[2];
    cell.innerHTML = `
      <span style="font-size:8px; opacity:0.6;">${m}/${d}</span>
      <span class="tooltip">${date}<br>학습 시간: ${Math.round(dayTotalSec / 60)}분 / ${targetMinutes}분</span>
    `;

    container.appendChild(cell);
  });
}


// ==================== [글로벌 환경 설정 & 세팅 모달] ====================
function saveSettings() {
  const mins = parseInt(document.getElementById('targetMinutesInput').value);
  if (!mins || mins < 10 || mins > 1440) {
    alert('하루 공부 목표 시간은 10분에서 1440분(24시간) 사이로 입력해주세요.');
    return;
  }

  appState.settings.targetMinutes = mins;
  saveState();
  renderStreakGrass(); // 목표 공부시간이 바뀌었으므로 잔디 농도 재계산
  closeModal('settingsModal');
}

function toggleThemeMode() {
  document.documentElement.classList.toggle('light-theme');
  appState.settings.darkMode = !document.documentElement.classList.contains('light-theme');
  saveState();
  updateTodayRatioChart(); // 차트 보더라인 색상 갱신
}

function applyDarkModeTheme() {
  if (appState.settings.darkMode) {
    document.documentElement.classList.remove('light-theme');
  } else {
    document.documentElement.classList.add('light-theme');
  }
}

// 오늘 하루 공부량 리셋
function resetTodayData() {
  if (confirm('⚠️ 정말 오늘 하루 공부 누적 기록을 완전히 초기화하시겠습니까?\n이 작업은 되돌릴 수 없으며, 과목별로 공부한 시간이 모두 0으로 덮어씌워집니다.')) {
    const todayStr = getTodayDateString();
    
    // 타이머 객체 초기화
    Object.keys(timers).forEach(sub => {
      const t = timers[sub];
      if (t.running) {
        clearInterval(t.interval);
        t.running = false;
        const btn = document.getElementById(`${sub}PlayBtn`);
        btn.classList.remove('running');
      }
      t.elapsed = 0;
      t.remaining = 1500;
      t.pomodoroState = 'focus';
      updateTimerText(sub);
    });

    // 오늘 스토리지 초기화
    appState.history[todayStr] = {
      korean: { timeSpent: 0, wpmHistory: [], vocabList: [] },
      english: { timeSpent: 0, wordList: [] },
      math: { timeSpent: 0, checklist: [] },
      social: { timeSpent: 0, quizzes: [] }
    };

    saveState();
    updateTotalTimeDisplay();
    updateTodayRatioChart();
    
    // 과목별 도구 갱신
    renderKoreanVocab();
    renderEnglishFlashcard();
    renderMathChecklist();
    renderSocialQuiz();
    
    alert('오늘의 공부 시간이 초기화되었습니다.');
  }
}


// ==================== [데이터 백업 & 복원] ====================
function exportData() {
  const dataStr = JSON.stringify(appState, null, 2);
  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
  
  // 다운로드용 파일 생성 링크
  const exportFileDefaultName = `study_helper_backup_${getTodayDateString()}.json`;
  const linkElement = document.createElement('a');
  linkElement.setAttribute('href', dataUri);
  linkElement.setAttribute('download', exportFileDefaultName);
  linkElement.click();
}

function importData() {
  const jsonArea = document.getElementById('importJsonInput');
  const jsonStr = jsonArea.value.trim();

  if (!jsonStr) {
    alert('가져올 JSON 백업 텍스트를 입력해주세요.');
    return;
  }

  try {
    const parsed = JSON.parse(jsonStr);
    
    // 유효성 최소 검증
    if (!parsed.settings || !parsed.history) {
      alert('백업 데이터의 규격이 올바르지 않습니다. (settings와 history 필드가 필수입니다.)');
      return;
    }

    if (confirm('백업 데이터를 불러오겠습니까? 기존에 존재하던 모든 로컬 데이터가 이 파일로 덮어씌워집니다.')) {
      appState = parsed;
      localStorage.setItem('studyHelperState', JSON.stringify(appState));
      
      alert('데이터가 성공적으로 복원되었습니다. 페이지를 새로고침합니다.');
      location.reload();
    }
  } catch (e) {
    alert('JSON 데이터 구문 분석에 실패했습니다. 유효한 백업 내용인지 확인해주세요.\n오류내용: ' + e.message);
  }
}


// ==================== [모달 제어 유틸리티] ====================
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    
    // 수학 공식 팝업 모달일 경우 초기화 렌더링
    if (modalId === 'formulaModal') {
      initMathFormulaModal();
    }
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
  }
}

// 모달 바깥쪽 클릭 시 닫기
window.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
  }
});
