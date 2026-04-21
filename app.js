const SECTION_QUIZZES = {
  "s1_1": ["q1_1"],
  "s1_2": ["q1_2"],
  "s1_3": ["q1_3"],
  "s1_4": ["q1_4"],
  "s1_5": ["q1_5"],
  "s2_1": ["q2_1"],
  "s2_2": ["q2_2"],
  "s2_3": ["q2_3"],
  "s2_4": ["q2_4"],
  "s2_5": ["q2_5"],
  "s3_1": ["q3_1"],
  "s3_2": ["q3_2"],
  "s3_3": ["q3_3"],
  "s3_4": ["q3_4"],
  "s3_5": ["q3_5"],
  "s4_1": ["q4_1"],
  "s4_2": ["q4_2"],
  "s4_3": ["q4_3"],
  "s4_4": ["q4_4"],
  "s4_5": ["q4_5"],
};

const CORRECT_ANSWERS = {
  "q1_1": "b",
  "q1_2": "c",
  "q1_3": "a",
  "q1_4": "c",
  "q1_5": "b",
  "q2_1": "b",
  "q2_2": "b",
  "q2_3": "b",
  "q2_4": "a",
  "q2_5": "b",
  "q3_1": "c",
  "q3_2": "b",
  "q3_3": "b",
  "q3_4": "b",
  "q3_5": "c",
  "q4_1": "c",
  "q4_2": "b",
  "q4_3": "c",
  "q4_4": "b",
  "q4_5": "b",
};


const SECTIONS = Object.keys(SECTION_QUIZZES);
let state = {
  completed: [],
  answered: {},
  wrongGuesses: {},
  score: 100,
  wrongCount: 0,
  hasWarned: false,
  hasDangerWarned: false,
  current: 0,
  certName: localStorage.getItem('mconj-cert-name') || "Juan Martín"
};
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
  }
}
function playChime() {
  initAudio(); if(!audioCtx) return;
  const notes = [523.25, 659.25, 783.99]; 
  const now = audioCtx.currentTime;
  notes.forEach((freq, i) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + i*0.1);
    gain.gain.setValueAtTime(0, now + i*0.1);
    gain.gain.linearRampToValueAtTime(0.12, now + i*0.1 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i*0.1 + 0.5);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now + i*0.1); osc.stop(now + i*0.1 + 0.5);
  });
}
function loadState() {
  const saved = localStorage.getItem('mconj-state');
  if(saved) state = JSON.parse(saved);
  else saveState();
}
function saveState() { localStorage.setItem('mconj-state', JSON.stringify(state)); }
function playWarningAlert() {
  initAudio(); if(!audioCtx) return;
  const now = audioCtx.currentTime;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.1; gain.connect(audioCtx.destination);
  for(let i=0; i<3; i++) {
    const osc = audioCtx.createOscillator(); osc.type = 'square';
    osc.frequency.setValueAtTime(400, now + i*1);
    osc.frequency.linearRampToValueAtTime(300, now + i*1 + 0.5);
    osc.connect(gain); osc.start(now + i*1); osc.stop(now + i*1 + 0.5);
  }
}
function playDangerAlert() {
  initAudio(); if(!audioCtx) return;
  const now = audioCtx.currentTime;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.15; gain.connect(audioCtx.destination);
  const osc1 = audioCtx.createOscillator(); osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(150, now);
  const osc2 = audioCtx.createOscillator(); osc2.type = 'sawtooth';
  osc2.frequency.setValueAtTime(155, now);
  osc1.connect(gain); osc2.connect(gain);
  osc1.start(now); osc1.stop(now + 3);
  osc2.start(now); osc2.stop(now + 3);
  gain.gain.setValueAtTime(0.15, now + 2.5);
  gain.gain.linearRampToValueAtTime(0.001, now + 3);
}
function updatePowerBar() {
  const container = document.getElementById('health-blocks-container');
  const heart = document.querySelector('.heart-icon');
  if(!container || !heart) return;
  if(container.children.length === 0) {
    for(let i=0; i<20; i++) { const b = document.createElement('div'); b.className = 'h-block'; container.appendChild(b); }
  }
  const s = state.score !== undefined ? state.score : 100;
  const activeBlocks = Math.ceil(s / 5);
  heart.className = 'heart-icon';
  if(s <= 50 && s > 25) heart.classList.add('warning');
  if(s <= 25) heart.classList.add('danger');
  Array.from(container.children).forEach((block, index) => {
    block.className = 'h-block';
    if(index >= activeBlocks) block.classList.add('lost');
    else if(s <= 50 && s > 25) block.classList.add('warning');
    else if(s <= 25) block.classList.add('danger');
  });
  if(s <= 50 && s > 25 && !state.hasWarned) {
    state.hasWarned = true; saveState();
    playWarningAlert();
  } else if (s <= 25 && !state.hasDangerWarned) {
    state.hasDangerWarned = true; saveState();
    playDangerAlert();
  }
  
  if (s <= 15) {
    setTimeout(showGameOver, 500);
  }
}

function showGameOver() {
  const modal = document.getElementById('gameOverModal');
  const bar = document.getElementById('gameover-health-bar');
  const origBar = document.getElementById('health-blocks-container');
  if(bar && origBar) bar.innerHTML = origBar.innerHTML;
  if(modal) modal.classList.add('show');
}
function resetGame() {
  localStorage.removeItem('mconj-state');
  window.location.reload();
}

function checkQuiz(quizId, element, letter) {
  if(state.answered[quizId]) return;
  const parent = element.parentElement; const feedback = parent.nextElementSibling;
  
  if (CORRECT_ANSWERS[quizId] === letter) {
    element.classList.add('correct');
    Array.from(parent.children).forEach(child => child.classList.add('disabled'));
    feedback.textContent = element.getAttribute('data-fb'); feedback.className = 'quiz-feedback correct';
    playChime(); spawnConfetti(); showCelebrationText();
    state.answered[quizId] = true; saveState(); checkSectionComplete();
  } else {
    element.classList.add('wrong');
    feedback.textContent = element.getAttribute('data-fb'); feedback.className = 'quiz-feedback wrong';
    
    if(!state.wrongGuesses) state.wrongGuesses = {};
    if(!state.wrongGuesses[quizId + letter]) {
      state.wrongGuesses[quizId + letter] = true;
      state.wrongCount = (state.wrongCount || 0) + 1;
      state.score = Math.max(0, (state.score !== undefined ? state.score : 100) - 5);
      saveState(); updatePowerBar();
    }
    
    setTimeout(() => { element.classList.remove('wrong'); feedback.style.display = 'none'; feedback.className = 'quiz-feedback'; }, 2500);
  }
}
function checkSectionComplete() {
  const currentSectionId = SECTIONS[state.current];
  const quizzes = SECTION_QUIZZES[currentSectionId];
  const allAnswered = quizzes.every(q => state.answered[q]);
  if(allAnswered && !state.completed.includes(currentSectionId)) {
    state.completed.push(currentSectionId); saveState();
    const nextBtnContainer = document.getElementById(`next-container-${currentSectionId}`);
    if(nextBtnContainer) { const btn = nextBtnContainer.querySelector('.next-btn'); if(btn) btn.classList.add('visible'); }
    updateUI();
  }
}
function goToSection(index) {
  if(index > state.current && !state.completed.includes(SECTIONS[state.current])) return;
  state.current = index; saveState();
  document.querySelectorAll('.section').forEach((sec, i) => { sec.classList.remove('active'); if(i === index) sec.classList.add('active'); });
  window.scrollTo({ top: 0, behavior: 'smooth' }); updateUI();
}
function updateUI() {
  updatePowerBar();
  const total = SECTIONS.length; const comp = state.completed.length;
  const progressText = document.querySelector('.progress-text');
  if(progressText) progressText.textContent = `${comp}/${total} secciones completadas`;
  const dotsContainer = document.querySelector('.progress-dots');
  if(dotsContainer && dotsContainer.children.length === 0) {
    for(let i=0; i<total; i++) { const dot = document.createElement('div'); dot.className = 'p-dot'; dotsContainer.appendChild(dot); }
  }
  if(dotsContainer) {
    Array.from(dotsContainer.children).forEach((dot, i) => {
        dot.className = 'p-dot';
        if(state.completed.includes(SECTIONS[i])) dot.classList.add('done');
        if(i === state.current) dot.classList.add('current');
    });
  }
  const sidebarItems = document.querySelectorAll('.sidebar-item');
  sidebarItems.forEach((item, i) => {
      item.className = 'sidebar-item'; const secId = SECTIONS[i]; const icon = item.querySelector('.status-icon');
      if(i === state.current) item.classList.add('active');
      else if(state.completed.includes(secId)) { item.classList.add('completed'); icon.textContent = '✅'; }
      else if(i > state.current && (i>0 && !state.completed.includes(SECTIONS[i-1]))) { item.classList.add('locked'); icon.textContent = '🔒'; }
      else { icon.textContent = ''; }
  });
  Object.keys(state.answered).forEach(qId => {
      const qBox = document.getElementById(qId);
      if(qBox) {
          const letter = CORRECT_ANSWERS[qId]; const opts = qBox.querySelectorAll('.quiz-option'); let correctElem = null;
          opts.forEach(opt => { opt.classList.add('disabled'); if(opt.querySelector('.opt-letter').textContent.toLowerCase() === letter) correctElem = opt; });
          if(correctElem) {
              correctElem.classList.add('correct'); correctElem.classList.remove('disabled');
              const fd = qBox.querySelector('.quiz-feedback'); fd.textContent = correctElem.getAttribute('data-fb');
              fd.className = 'quiz-feedback correct'; fd.style.display = 'block';
          }
      }
  });
  state.completed.forEach(secId => {
      const btnContainer = document.getElementById(`next-container-${secId}`);
      if(btnContainer) { const btn = btnContainer.querySelector('.next-btn'); if(btn) btn.classList.add('visible'); }
  });
}
function toggleSidebar() { document.querySelector('.sidebar').classList.toggle('open'); }
function spawnConfetti() {
  for(let i=0; i<30; i++) {
    const p = document.createElement('div'); p.className = 'confetti-particle';
    p.style.left = Math.random() * 100 + 'vw'; p.style.top = (10 + Math.random() * 40) + 'vh';
    p.style.width = p.style.height = (4 + Math.random() * 8) + 'px';
    const colors = ['#f06292', '#b388ff', '#26c6da', '#ffd54f'];
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    p.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    p.style.animationDelay = (Math.random() * 0.5) + 's'; p.style.animationDuration = (1 + Math.random()) + 's';
    document.body.appendChild(p); setTimeout(() => p.remove(), 2000);
  }
}
function showCelebrationText() {
  const t = document.createElement('div'); t.className = 'celeb-text'; t.textContent = '¡Impecable!';
  document.body.appendChild(t); setTimeout(() => t.remove(), 1200);
}
function showCertificate() {
  checkSectionComplete(); const modal = document.getElementById('certModal');
  const d = new Date(); document.getElementById('cert-date').textContent = `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  document.querySelector('.cert-name').textContent = state.certName;
  const cScore = document.getElementById('cert-score'); const cMist = document.getElementById('cert-mistakes');
  if(cScore) cScore.textContent = state.score !== undefined ? state.score : 100;
  if(cMist) cMist.textContent = state.wrongCount !== undefined ? state.wrongCount : 0;
  const bar = document.getElementById('cert-health-bar');
  const origBar = document.getElementById('health-blocks-container');
  if(bar && origBar) bar.innerHTML = origBar.innerHTML;
  const retryBtn = document.getElementById('cert-retry-btn');
  const currentScore = state.score !== undefined ? state.score : 100;
  if(retryBtn) retryBtn.style.display = currentScore < 80 ? 'inline-block' : 'none';
  modal.classList.add('show');
  setTimeout(spawnConfetti, 100); setTimeout(spawnConfetti, 400); setTimeout(spawnConfetti, 700); playChime();
}
window.addEventListener('click', (e) => { if(e.target.classList.contains('modal-overlay')) e.target.classList.remove('show'); });
window.onload = () => {
    loadState();
    const currentSectionId = SECTIONS[state.current];
    if(SECTION_QUIZZES[currentSectionId] && SECTION_QUIZZES[currentSectionId].length === 0) checkSectionComplete();
    updateUI(); document.querySelectorAll('.section').forEach((sec, i) => { if(i === state.current) sec.classList.add('active'); });
};
    