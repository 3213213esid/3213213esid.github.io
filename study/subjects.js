/* subjects.js */

// ==================== [1. 국어 (Korean) 기능] ====================
let wpmStartTime = null;
let wpmInterval = null;
let wpmSeconds = 0;

function toggleWpmTimer() {
  const btn = document.getElementById('wpmBtn');
  const charInput = document.getElementById('wpmCharCount');
  const resultDisplay = document.getElementById('wpmResult');
  const charCount = parseInt(charInput.value);

  if (!charCount || charCount <= 0) {
    alert('올바른 글자 수를 입력해주세요.');
    return;
  }

  if (wpmStartTime === null) {
    // 타이머 시작
    wpmStartTime = Date.now();
    wpmSeconds = 0;
    btn.textContent = '읽기 완료 (측정)';
    btn.style.background = '#ea580c'; // 강조색
    resultDisplay.textContent = '지문을 읽는 중입니다...';
    
    wpmInterval = setInterval(() => {
      wpmSeconds++;
      resultDisplay.textContent = `읽는 중... (${wpmSeconds}초 경과)`;
    }, 1000);
  } else {
    // 타이머 종료 및 계산
    clearInterval(wpmInterval);
    const elapsedTime = (Date.now() - wpmStartTime) / 1000; // 초 단위
    wpmStartTime = null;
    btn.textContent = '읽기 시작';
    btn.style.background = 'var(--accent-color)';

    const wpm = Math.round((charCount / elapsedTime) * 60);
    const recommendedMinutes = Math.round((charCount / 300) * 10) / 10; // 분당 300자 정독 기준

    resultDisplay.innerHTML = `측정 완료! WPM: <strong style="color:var(--color-korean); font-size:16px;">${wpm}</strong>자/분 | 경과 시간: ${Math.round(elapsedTime)}초<br><span style="font-size:11px; color:var(--text-secondary);">추천 문제 풀이 시간: 약 ${recommendedMinutes}분 (정독 300WPM 기준)</span>`;

    // 오늘 날짜 데이터에 WPM 이력 누적
    const todayStr = getTodayDateString();
    if (!appState.history[todayStr]) {
      initTodayData(todayStr);
    }
    appState.history[todayStr].korean.wpmHistory.push(wpm);
    saveState();
  }
}

function renderKoreanVocab() {
  const vocabList = document.getElementById('koreanVocabList');
  vocabList.innerHTML = '';
  
  const todayStr = getTodayDateString();
  const list = appState.history[todayStr]?.korean?.vocabList || [];

  if (list.length === 0) {
    vocabList.innerHTML = '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:10px;">등록된 어휘가 없습니다.</div>';
    return;
  }

  list.forEach((item, index) => {
    const itemEl = document.createElement('div');
    itemEl.className = 'vocab-item';
    
    itemEl.innerHTML = `
      <span class="vocab-word text-korean">${escapeHtml(item.word)}</span>
      <span class="vocab-meaning hidden-text" onclick="toggleVocabMeaning(this)">${escapeHtml(item.meaning)}</span>
      <button onclick="deleteKoreanVocab(${index})" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:11px; padding:2px;"><i class="fa-solid fa-xmark"></i></button>
    `;
    vocabList.appendChild(itemEl);
  });
}

function toggleVocabMeaning(element) {
  element.classList.toggle('hidden-text');
}

function addKoreanVocab() {
  const wordInput = document.getElementById('koreanWordInput');
  const meaningInput = document.getElementById('koreanMeaningInput');
  const word = wordInput.value.trim();
  const meaning = meaningInput.value.trim();

  if (!word || !meaning) {
    alert('어휘와 뜻을 모두 입력하세요.');
    return;
  }

  const todayStr = getTodayDateString();
  if (!appState.history[todayStr]) {
    initTodayData(todayStr);
  }
  if (!appState.history[todayStr].korean.vocabList) {
    appState.history[todayStr].korean.vocabList = [];
  }

  appState.history[todayStr].korean.vocabList.push({ word, meaning });
  wordInput.value = '';
  meaningInput.value = '';
  saveState();
  renderKoreanVocab();
}

function deleteKoreanVocab(index) {
  const todayStr = getTodayDateString();
  appState.history[todayStr].korean.vocabList.splice(index, 1);
  saveState();
  renderKoreanVocab();
}


// ==================== [2. 영어 (English) 기능] ====================
let currentFlashcardIndex = 0;

function renderEnglishFlashcard() {
  const todayStr = getTodayDateString();
  const wordList = appState.history[todayStr]?.english?.wordList || [];
  const wordDisplay = document.getElementById('cardWordDisplay');
  const meaningDisplay = document.getElementById('cardMeaningDisplay');
  const indexDisplay = document.getElementById('flashcardIndexDisplay');
  const card = document.getElementById('englishFlashcard');

  // 카드를 정방향(앞면)으로 리셋
  card.classList.remove('flipped');

  if (wordList.length === 0) {
    wordDisplay.textContent = '등록된 단어가 없습니다';
    meaningDisplay.textContent = '우측 하단에 단어를 등록하세요';
    indexDisplay.textContent = '0 / 0';
    currentFlashcardIndex = 0;
    return;
  }

  // 인덱스 범위 초과 방지
  if (currentFlashcardIndex >= wordList.length) {
    currentFlashcardIndex = wordList.length - 1;
  } else if (currentFlashcardIndex < 0) {
    currentFlashcardIndex = 0;
  }

  const currentWordObj = wordList[currentFlashcardIndex];
  wordDisplay.textContent = currentWordObj.word;
  meaningDisplay.textContent = currentWordObj.meaning;
  indexDisplay.textContent = `${currentFlashcardIndex + 1} / ${wordList.length}`;
}

function flipFlashcard() {
  const card = document.getElementById('englishFlashcard');
  card.classList.toggle('flipped');
}

function nextFlashcard() {
  const todayStr = getTodayDateString();
  const wordList = appState.history[todayStr]?.english?.wordList || [];
  if (wordList.length <= 1) return;
  
  currentFlashcardIndex = (currentFlashcardIndex + 1) % wordList.length;
  renderEnglishFlashcard();
}

function prevFlashcard() {
  const todayStr = getTodayDateString();
  const wordList = appState.history[todayStr]?.english?.wordList || [];
  if (wordList.length <= 1) return;

  currentFlashcardIndex = (currentFlashcardIndex - 1 + wordList.length) % wordList.length;
  renderEnglishFlashcard();
}

function addEnglishWord() {
  const wordInput = document.getElementById('englishWordInput');
  const meaningInput = document.getElementById('englishMeaningInput');
  const word = wordInput.value.trim();
  const meaning = meaningInput.value.trim();

  if (!word || !meaning) {
    alert('영단어와 의미를 모두 입력하세요.');
    return;
  }

  const todayStr = getTodayDateString();
  if (!appState.history[todayStr]) {
    initTodayData(todayStr);
  }

  appState.history[todayStr].english.wordList.push({
    id: Date.now(),
    word: word,
    meaning: meaning,
    done: false
  });

  wordInput.value = '';
  meaningInput.value = '';
  saveState();
  currentFlashcardIndex = appState.history[todayStr].english.wordList.length - 1;
  renderEnglishFlashcard();
}

function playWordTTS(event) {
  event.stopPropagation(); // 카드 뒤집히지 않게 이벤트 버블링 차단
  const todayStr = getTodayDateString();
  const wordList = appState.history[todayStr]?.english?.wordList || [];
  if (wordList.length === 0) return;

  const currentWord = wordList[currentFlashcardIndex].word;
  if ('speechSynthesis' in window) {
    // 진행중인 합성어 일시 중단 및 초기화
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(currentWord);
    utterance.lang = 'en-US';
    utterance.rate = 0.9; // 약간 느리게 정확한 발음 제공
    window.speechSynthesis.speak(utterance);
  } else {
    alert('이 브라우저는 TTS 발음 기능을 지원하지 않습니다.');
  }
}

function searchDictionary() {
  const todayStr = getTodayDateString();
  const wordList = appState.history[todayStr]?.english?.wordList || [];
  let query = '';

  if (wordList.length > 0 && wordList[currentFlashcardIndex]) {
    query = wordList[currentFlashcardIndex].word;
  }
  
  const searchWord = prompt('검색할 영단어를 입력하세요:', query);
  if (searchWord && searchWord.trim()) {
    const naverDictUrl = `https://en.dict.naver.com/#/search?query=${encodeURIComponent(searchWord.trim())}`;
    window.open(naverDictUrl, 'english_dict_popup', 'width=1024,height=768,scrollbars=yes');
  }
}


// ==================== [3. 수학 (Math) 기능] ====================
// 필수 공식 데이터베이스
const MATH_FORMULAS = [
  { title: "근의 공식 (Quadratic Formula)", formula: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", textFormula: "x = (-b ± √(b² - 4ac)) / 2a", desc: "이차방정식 ax² + bx + c = 0 의 해" },
  { title: "점과 직선 사이의 거리", formula: "d = \\frac{|ax_1 + by_1 + c|}{\\sqrt{a^2 + b^2}}", textFormula: "d = |ax₁ + by₁ + c| / √(a² + b²)", desc: "좌표평면 위 점 (x₁, y₁)과 직선 ax + by + c = 0 사이의 거리" },
  { title: "삼각함수 기본 공식", formula: "\\sin^2\\theta + \\cos^2\\theta = 1", textFormula: "sin²θ + cos²θ = 1", desc: "삼각비의 가장 기본이 되는 피타고라스 정리 형태" },
  { title: "근과 계수의 관계 (2차)", formula: "\\alpha + \\beta = -\\frac{b}{a},\\ \\alpha\\beta = \\frac{c}{a}", textFormula: "α + β = -b/a ,  αβ = c/a", desc: "이차방정식 ax² + bx + c = 0의 두 근 α, β와 계수의 관계" },
  { title: "로그의 성질 (밑 변환)", formula: "\\log_a b = \\frac{\\log_c b}{\\log_c a}", textFormula: "log_a(b) = log_c(b) / log_c(a)", desc: "로그 연산에서 밑을 임의의 수 c로 변환하는 공식" },
  { title: "등차수열의 일반항 & 합", formula: "a_n = a_1 + (n-1)d,\\ S_n = \\frac{n(a_1 + a_n)}{2}", textFormula: "a_n = a₁ + (n-1)d , S_n = n(a₁ + a_n) / 2", desc: "첫째항이 a₁, 공차가 d인 등차수열의 일반항과 첫째항부터 n항까지의 합" }
];

function initMathFormulaModal() {
  const grid = document.getElementById('formulaGrid');
  grid.innerHTML = '';

  MATH_FORMULAS.forEach(item => {
    const card = document.createElement('div');
    card.className = 'formula-card';
    card.innerHTML = `
      <div class="formula-title">${escapeHtml(item.title)}</div>
      <div class="formula-body">${escapeHtml(item.textFormula)}</div>
      <div class="formula-desc">${escapeHtml(item.desc)}</div>
    `;
    grid.appendChild(card);
  });
}

function renderMathChecklist() {
  const checklistEl = document.getElementById('mathChecklist');
  checklistEl.innerHTML = '';
  
  const todayStr = getTodayDateString();
  const list = appState.history[todayStr]?.math?.checklist || [];

  if (list.length === 0) {
    checklistEl.innerHTML = '<div style="font-size:12px; color:var(--text-muted); text-align:center; padding:10px;">등록된 오답 체크리스트가 없습니다.</div>';
    return;
  }

  list.forEach((item, index) => {
    const itemEl = document.createElement('div');
    itemEl.className = `checklist-item ${item.checked ? 'checked' : ''}`;
    
    itemEl.innerHTML = `
      <input type="checkbox" id="mathCheck_${index}" ${item.checked ? 'checked' : ''} onchange="toggleMathCheck(${index})">
      <span style="flex:1;" onclick="toggleMathCheckLabel(${index})">${escapeHtml(item.text)}</span>
      <button onclick="deleteMathChecklistItem(${index})" style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:11px; padding:2px;"><i class="fa-solid fa-trash-can"></i></button>
    `;
    checklistEl.appendChild(itemEl);
  });
}

function toggleMathCheck(index) {
  const todayStr = getTodayDateString();
  const list = appState.history[todayStr].math.checklist;
  list[index].checked = !list[index].checked;
  saveState();
  renderMathChecklist();
}

function toggleMathCheckLabel(index) {
  const checkbox = document.getElementById(`mathCheck_${index}`);
  if (checkbox) {
    checkbox.checked = !checkbox.checked;
    toggleMathCheck(index);
  }
}

function addMathChecklistItem() {
  const input = document.getElementById('mathMistakeInput');
  const text = input.value.trim();

  if (!text) {
    alert('실수 유형을 입력하세요.');
    return;
  }

  const todayStr = getTodayDateString();
  if (!appState.history[todayStr]) {
    initTodayData(todayStr);
  }

  appState.history[todayStr].math.checklist.push({
    id: Date.now(),
    text: text,
    checked: false
  });

  input.value = '';
  saveState();
  renderMathChecklist();
}

function deleteMathChecklistItem(index) {
  const todayStr = getTodayDateString();
  appState.history[todayStr].math.checklist.splice(index, 1);
  saveState();
  renderMathChecklist();
}


// ==================== [4. 사회 (Social Studies) 기능] ====================
let currentQuizIndex = -1;

function renderSocialQuiz() {
  const todayStr = getTodayDateString();
  const quizzes = appState.history[todayStr]?.social?.quizzes || [];
  const qDisplay = document.getElementById('quizQuestionDisplay');
  const answerInput = document.getElementById('quizAnswerInput');
  const feedback = document.getElementById('quizFeedback');

  answerInput.value = '';
  feedback.textContent = '';
  feedback.className = '';

  if (quizzes.length === 0) {
    qDisplay.innerHTML = '등록된 퀴즈가 없습니다.<br><span style="font-size:11px; color:var(--text-muted);">아래 입력창에 [괄호]를 활용해 개념 퀴즈를 생성하세요.</span>';
    currentQuizIndex = -1;
    updateSocialProgress();
    return;
  }

  // 인덱스 조정
  if (currentQuizIndex < 0 || currentQuizIndex >= quizzes.length) {
    currentQuizIndex = 0;
  }

  const quiz = quizzes[currentQuizIndex];
  
  // 정답을 ____ 로 마스킹 처리하여 출제
  // 예: "민주주의 3대 요소는 [국민주권], 국민자치, 입헌주의다." -> "민주주의 3대 요소는 ____, 국민자치, 입헌주의다."
  const maskedText = quiz.question.replace(/\[(.*?)\]/g, '________');
  qDisplay.textContent = `Q. ${maskedText}`;

  updateSocialProgress();
}

function addSocialQuiz() {
  const input = document.getElementById('socialQuestionInput');
  const rawText = input.value.trim();

  // 대괄호 [정답] 패턴 검증
  const answerPattern = /\[(.*?)\]/;
  if (!rawText || !answerPattern.test(rawText)) {
    alert('개념 문장 안에 [대괄호]를 묶어 정답 키워드를 명시해주세요.\n예: [민주주의]는 국민이 주인이 되는 제도다.');
    return;
  }

  // 대괄호 안에 들어간 정답 추출
  const matches = rawText.match(answerPattern);
  const answer = matches[1].trim();

  const todayStr = getTodayDateString();
  if (!appState.history[todayStr]) {
    initTodayData(todayStr);
  }

  appState.history[todayStr].social.quizzes.push({
    id: Date.now(),
    question: rawText,
    answer: answer,
    done: false
  });

  input.value = '';
  saveState();
  currentQuizIndex = appState.history[todayStr].social.quizzes.length - 1;
  renderSocialQuiz();
}

function checkQuizAnswer() {
  const todayStr = getTodayDateString();
  const quizzes = appState.history[todayStr]?.social?.quizzes || [];
  if (quizzes.length === 0 || currentQuizIndex < 0) return;

  const answerInput = document.getElementById('quizAnswerInput');
  const feedback = document.getElementById('quizFeedback');
  const userAns = answerInput.value.trim().toLowerCase();
  const correctAns = quizzes[currentQuizIndex].answer.trim().toLowerCase();

  if (!userAns) {
    alert('답변을 입력해주세요.');
    return;
  }

  if (userAns === correctAns) {
    feedback.innerHTML = '<span style="color:#10b981;"><i class="fa-solid fa-circle-check"></i> 정답입니다! 잘하셨어요!</span>';
    
    // 완료 상태로 변경
    if (!quizzes[currentQuizIndex].done) {
      quizzes[currentQuizIndex].done = true;
      saveState();
      updateSocialProgress();
    }
  } else {
    feedback.innerHTML = `<span style="color:#ef4444;"><i class="fa-solid fa-circle-xmark"></i> 오답입니다. (정답: <strong>${quizzes[currentQuizIndex].answer}</strong>)</span>`;
  }
}

function loadNextQuiz() {
  const todayStr = getTodayDateString();
  const quizzes = appState.history[todayStr]?.social?.quizzes || [];
  if (quizzes.length <= 1) return;

  // 무작위 또는 순차적으로 다른 퀴즈 로드
  let nextIdx = currentQuizIndex;
  while (nextIdx === currentQuizIndex) {
    nextIdx = Math.floor(Math.random() * quizzes.length);
  }
  currentQuizIndex = nextIdx;
  renderSocialQuiz();
}

function deleteCurrentQuiz() {
  const todayStr = getTodayDateString();
  const quizzes = appState.history[todayStr]?.social?.quizzes || [];
  if (quizzes.length === 0 || currentQuizIndex < 0) return;

  if (confirm('현재 퀴즈를 삭제하시겠습니까?')) {
    quizzes.splice(currentQuizIndex, 1);
    saveState();
    currentQuizIndex = quizzes.length - 1;
    renderSocialQuiz();
  }
}

function updateSocialProgress() {
  const todayStr = getTodayDateString();
  const quizzes = appState.history[todayStr]?.social?.quizzes || [];
  const percentDisplay = document.getElementById('socialProgressPercent');
  const progressFill = document.getElementById('socialProgressFill');

  if (quizzes.length === 0) {
    percentDisplay.textContent = '0%';
    progressFill.style.width = '0%';
    return;
  }

  const doneCount = quizzes.filter(q => q.done).length;
  const percentage = Math.round((doneCount / quizzes.length) * 100);

  percentDisplay.textContent = `${percentage}% (${doneCount}/${quizzes.length})`;
  progressFill.style.width = `${percentage}%`;
}


// ==================== [공통 유틸리티] ====================
function escapeHtml(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
