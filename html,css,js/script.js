// ==========================================
// 1. 공통 로직: 탭 전환
// ==========================================
const tabs = ['html', 'css', 'js'];
function switchTab(activeTab) {
  tabs.forEach(tab => {
    document.getElementById(`section-${tab}`).classList.add('hidden');
    const btn = document.getElementById(`tab-${tab}`);
    btn.classList.remove('bg-blue-600', 'text-white', 'bg-amber-600', 'bg-purple-600');
    btn.classList.add('text-slate-400', 'hover:bg-slate-700');
  });

  document.getElementById(`section-${activeTab}`).classList.remove('hidden');
  const activeBtn = document.getElementById(`tab-${activeTab}`);
  activeBtn.classList.remove('text-slate-400', 'hover:bg-slate-700');
  
  if(activeTab === 'html') activeBtn.classList.add('bg-blue-600', 'text-white');
  if(activeTab === 'css') activeBtn.classList.add('bg-amber-600', 'text-white');
  if(activeTab === 'js') activeBtn.classList.add('bg-purple-600', 'text-white');
}

// ==========================================
// 2. HTML 탭 로직
// ==========================================
const htmlSnippets = {
  text: `<!-- 1. 텍스트와 제목 -->\n<h1>가장 큰 제목 (h1)</h1>\n<h2>두 번째로 큰 제목 (h2)</h2>\n\n<p>웹 페이지의 일반적인 문단은 p 태그를 사용합니다.</p>\n<p>원하는 글자를 <strong>굵게 강조</strong>하거나, <br> 줄바꿈(br)을 할 수도 있습니다.</p>`,
  structure: `<!-- 2. 구역(div) 나누기와 목록 -->\n<div style="background-color: #f0f8ff; padding: 15px; border-radius: 8px;">\n  <h3>장바구니 목록 (순서 없음)</h3>\n  <ul>\n    <li>🍎 사과</li>\n    <li>🍌 바나나</li>\n    <li>🍇 포도</li>\n  </ul>\n</div>\n\n<div style="background-color: #fff0f5; padding: 15px; margin-top: 15px; border-radius: 8px;">\n  <h3>오늘 할 일 (순서 있음)</h3>\n  <ol>\n    <li>HTML 뼈대 만들기</li>\n    <li>CSS로 예쁘게 꾸미기</li>\n    <li>JS로 움직임 주기</li>\n  </ol>\n</div>`,
  media: `<!-- 3. 링크(a)와 이미지(img) -->\n<h3>클릭하면 이동하는 링크</h3>\n<a href="https://google.com" target="_blank" style="color: blue; text-decoration: underline;">\n  구글 새 창으로 열기\n</a>\n\n<h3 style="margin-top: 20px;">이미지 넣기</h3>\n<img src="https://picsum.photos/300/150" alt="랜덤 이미지" style="border-radius: 8px; border: 2px solid #ccc;">\n<p style="font-size: 12px; color: gray;">※ 새로고침(코드 수정)할 때마다 다른 이미지 나옴</p>`,
  form: `<!-- 4. 사용자 입력 폼(Form) -->\n<div style="background-color: #f9f9f8; padding: 20px; border-radius: 8px; border: 1px solid #ddd;">\n  <h3 style="margin-top: 0;">회원 가입</h3>\n  \n  <label>아이디: </label>\n  <input type="text" placeholder="아이디 입력" style="padding: 5px; margin-bottom: 10px;"><br>\n  \n  <label>비밀번호: </label>\n  <input type="password" placeholder="비밀번호 입력" style="padding: 5px; margin-bottom: 15px;"><br>\n  \n  <label>\n    <input type="checkbox"> 약관에 동의합니다.\n  </label><br><br>\n  \n  <button style="background: #2563eb; color: white; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer;">\n    가입하기\n  </button>\n</div>`
};

function updateHtmlPreview() {
  const htmlCode = document.getElementById('html-code');
  const htmlPreview = document.getElementById('html-preview');
  if(htmlCode && htmlPreview) {
    htmlPreview.innerHTML = htmlCode.value;
  }
}

function loadHtmlConcept(concept) {
  document.querySelectorAll('.html-concept-btn').forEach(btn => {
    btn.className = "html-concept-btn px-4 py-2 rounded-lg font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700";
  });
  const activeBtn = document.getElementById(`btn-html-${concept}`);
  if(activeBtn) {
    activeBtn.className = "html-concept-btn px-4 py-2 rounded-lg font-bold bg-blue-600 text-white border border-blue-500";
  }
  
  const htmlCode = document.getElementById('html-code');
  if(htmlCode) {
    htmlCode.value = htmlSnippets[concept];
    updateHtmlPreview();
  }
}

// ==========================================
// 3. CSS 탭 로직 
// ==========================================
function updateBoxModel() {
  const sliderM = document.getElementById('slider-margin');
  const sliderB = document.getElementById('slider-border');
  const sliderP = document.getElementById('slider-padding');
  
  if(!sliderM || !sliderB || !sliderP) return;

  const m = sliderM.value;
  const b = sliderB.value;
  const p = sliderP.value;
  
  document.getElementById('lbl-margin').innerText = `${m}px`;
  document.getElementById('lbl-border').innerText = `${b}px`;
  document.getElementById('lbl-padding').innerText = `${p}px`;
  
  document.getElementById('box-m').style.padding = `${m}px`;
  document.getElementById('box-b').style.borderWidth = `${b}px`;
  document.getElementById('box-p').style.padding = `${p}px`;
}

function updateFlex() {
  const direction = document.getElementById('sel-direction').value;
  const justify = document.getElementById('sel-justify').value;
  const align = document.getElementById('sel-align').value;
  
  const playground = document.getElementById('flex-playground');
  if(playground) {
    playground.style.flexDirection = direction;
    playground.style.justifyContent = justify;
    playground.style.alignItems = align;
  }
}

// ==========================================
// 4.JS탭 로직: 변수 & 조건문
// ==========================================
let userName = "홍길동";
let userAge = 20;

function updateJsVisual() {
  const inputName = document.getElementById('js-input-name');
  if(!inputName) return;
  
  userName = inputName.value || "이름없음";
  document.getElementById('mem-name').innerText = `"${userName}"`;
  document.getElementById('mem-age').innerText = userAge;
  document.getElementById('js-output').innerText = `${userName}님은 ${userAge}살입니다!`;
}

function changeAge(delta) {
  userAge += delta;
  updateJsVisual();
}

function updateIfElse() {
  const scoreInput = document.getElementById('slider-score');
  if(!scoreInput) return;

  const score = parseInt(scoreInput.value);
  document.getElementById('lbl-score').innerText = `${score}점`;
  document.getElementById('ifelse-sub-score').innerText = score;

  const resultBox = document.getElementById('ifelse-result-box');
  const emoji = document.getElementById('ifelse-emoji');
  const text = document.getElementById('ifelse-text');
  const codeTrue = document.getElementById('code-true');
  const codeFalse = document.getElementById('code-false');

  if (score >= 80) {
    resultBox.className = "w-full p-10 rounded-2xl border-4 text-center transition-colors duration-300 bg-emerald-950/30 border-emerald-500";
    emoji.innerText = "🎉";
    text.innerText = "합격입니다!";
    codeTrue.classList.remove("opacity-50");
    codeFalse.classList.add("opacity-50");
  } else {
    resultBox.className = "w-full p-10 rounded-2xl border-4 text-center transition-colors duration-300 bg-rose-950/30 border-rose-500";
    emoji.innerText = "😢";
    text.innerText = "불합격...";
    codeTrue.classList.add("opacity-50");
    codeFalse.classList.remove("opacity-50");
  }
}

// ==========================================
// 5. JS 탭 로직: 마우스 호버 (3개로 분리)
// ==========================================

// 1) 색상 변경 효과
function effectColor(isHover) {
  const box = document.getElementById('hover-color');
  if(isHover) {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-blue-600 text-white border-2 border-blue-400 rounded-xl p-4 text-center font-bold shadow-[0_0_20px_rgba(37,99,235,0.5)] flex flex-col items-center justify-center aspect-square";
  } else {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-slate-800 text-slate-400 border-2 border-slate-600 rounded-xl p-4 text-center font-bold shadow-lg flex flex-col items-center justify-center aspect-square";
  }
}

// 2) 위로 떠오르기 효과
function effectRise(isHover) {
  const box = document.getElementById('hover-rise');
  if(isHover) {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-slate-800 text-slate-100 border-2 border-slate-400 rounded-xl p-4 text-center font-bold shadow-2xl -translate-y-4 flex flex-col items-center justify-center aspect-square";
  } else {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-slate-800 text-slate-400 border-2 border-slate-600 rounded-xl p-4 text-center font-bold shadow-lg translate-y-0 flex flex-col items-center justify-center aspect-square";
  }
}

// 3) 크기 커지기 효과
function effectScale(isHover) {
  const box = document.getElementById('hover-scale');
  if(isHover) {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-slate-800 text-slate-100 border-2 border-slate-400 rounded-xl p-4 text-center font-bold shadow-xl scale-110 flex flex-col items-center justify-center aspect-square";
  } else {
    box.className = "w-full cursor-pointer transition-all duration-300 bg-slate-800 text-slate-400 border-2 border-slate-600 rounded-xl p-4 text-center font-bold shadow-lg scale-100 flex flex-col items-center justify-center aspect-square";
  }
}

// ==========================================
// 6. 페이지 초기화
// ==========================================
if(document.getElementById('html-code')) {
  loadHtmlConcept('text'); 
  updateBoxModel();
  updateIfElse();          
}