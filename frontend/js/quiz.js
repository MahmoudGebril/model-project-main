document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});
document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

async function loadAndStartQuiz() {
  let storedQuiz = JSON.parse(localStorage.getItem('studymind_quiz') || 'null');

  if (!storedQuiz || !storedQuiz.questions || storedQuiz.questions.length === 0) {
    try {
      const quizzes = await apiGetQuizzes();
      if (quizzes && quizzes.length > 0) {
        storedQuiz = quizzes[0];
        localStorage.setItem('studymind_quiz', JSON.stringify(storedQuiz));
      }
    } catch (e) {
      storedQuiz = null;
    }
  }

  const questions = storedQuiz && storedQuiz.questions && storedQuiz.questions.length > 0
    ? storedQuiz.questions
    : null;
  const quizId = storedQuiz ? storedQuiz.id : null;
  const quizTitle = storedQuiz ? storedQuiz.title : '';

  if (!questions) {
    const screen = document.getElementById('quizScreen');
    if (screen) {
      screen.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 20px;text-align:center;gap:20px;">
          <p style="color:var(--text-muted);font-size:1rem;margin:0;">No quiz found. Please upload a document first.</p>
          <a href="upload.html" style="background:var(--accent);color:#07090f;padding:10px 28px;border-radius:8px;font-weight:600;text-decoration:none;font-size:0.9rem;">Go to Upload</a>
        </div>
      `;
    }
    lucide.createIcons();
    return;
  }

  let current = 0;
  let answers  = new Array(questions.length).fill(null);
  let correct  = 0;
  let wrong    = 0;
  let timerSeconds = Math.max(120, questions.length * 30);
  let timerInterval;
  let startTime = null;

  function initQuiz() {
    startTime = Date.now();
    timerSeconds = Math.max(120, questions.length * 30);

    const totalEl = document.getElementById('totalQuestions');
    if (totalEl) totalEl.textContent = questions.length;

    buildNavDots();
    renderQuestion(0);
    startTimer();
  }

  function buildNavDots() {
    const wrap = document.getElementById('navDots');
    wrap.innerHTML = '';
    questions.forEach((_, i) => {
      const dot = document.createElement('div');
      dot.className = 'nav-dot' + (i === 0 ? ' current' : '');
      dot.title = 'Question ' + (i + 1);
      dot.addEventListener('click', () => { if (answers[i] !== null) jumpTo(i); });
      wrap.appendChild(dot);
    });
  }

  function updateNavDots() {
    const dots = document.querySelectorAll('.nav-dot');
    dots.forEach((dot, i) => {
      dot.className = 'nav-dot';
      if (i === current) dot.classList.add('current');
      else if (answers[i] === -1) dot.classList.add('skipped');
      else if (answers[i] !== null) dot.classList.add('answered');
    });
  }

  function renderQuestion(idx) {
    current = idx;
    const q = questions[idx];

    document.getElementById('questionNum').textContent = 'Question ' + (idx + 1);
    document.getElementById('questionText').textContent = q.text;
    document.getElementById('qNumDisplay').textContent = idx + 1;
    document.getElementById('progressLabel').textContent = 'Question ' + (idx + 1) + ' of ' + questions.length;
    document.getElementById('progressPct').textContent = Math.round(((idx + 1) / questions.length) * 100) + '%';
    document.getElementById('progressFill').style.width = ((idx + 1) / questions.length * 100) + '%';

    document.getElementById('nextBtn').disabled = true;
    document.getElementById('explanationBox').style.display = 'none';

    const opts = document.getElementById('quizOptions');
    opts.innerHTML = '';
    const keys = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.innerHTML = '<span class="option-key">' + keys[i] + '</span><span>' + opt + '</span>';
      btn.addEventListener('click', () => selectOption(i));
      opts.appendChild(btn);
    });

    updateNavDots();
    updateScoreDisplay();
  }

  function selectOption(idx) {
    if (document.getElementById('nextBtn').disabled === false &&
        document.querySelector('.quiz-option.correct')) return;

    const q = questions[current];
    const opts = document.querySelectorAll('.quiz-option');
    const isCorrect = idx === q.correct;

    opts.forEach((opt, i) => {
      opt.classList.remove('selected', 'correct', 'wrong');
      if (i === q.correct) opt.classList.add('correct');
      if (i === idx && !isCorrect) opt.classList.add('wrong');
    });

    if (answers[current] === null) {
      answers[current] = idx;
      if (isCorrect) correct++;
      else wrong++;
    }

    document.getElementById('explanationText').textContent = q.explanation || '';
    document.getElementById('explanationBox').style.display = 'block';
    document.getElementById('nextBtn').disabled = false;
    document.getElementById('skipBtn').disabled = true;
    updateScoreDisplay();
    updateNavDots();
  }

  function updateScoreDisplay() {
    document.getElementById('correctCount').textContent = correct;
    document.getElementById('wrongCount').textContent = wrong;
  }

  function skipQuestion() {
    if (answers[current] === null) {
      answers[current] = -1;
    }
    nextQuestion();
  }

  function nextQuestion() {
    if (current < questions.length - 1) {
      renderQuestion(current + 1);
      document.getElementById('skipBtn').disabled = false;
    } else {
      endQuiz();
    }
  }

  function jumpTo(idx) {
    renderQuestion(idx);
  }

  function endQuiz() {
    clearInterval(timerInterval);
    const elapsed = startTime ? Math.floor((Date.now() - startTime) / 1000) : 0;

    document.getElementById('quizScreen').style.display = 'none';
    document.getElementById('endScreen').style.display = 'block';

    const total = questions.length;
    const pct = Math.round((correct / total) * 100);
    const grade = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';

    document.getElementById('endScorePct').textContent = pct + '%';
    document.getElementById('endGrade').textContent = 'Grade: ' + grade;
    document.getElementById('endCorrect').textContent = correct;
    document.getElementById('endWrong').textContent = wrong;
    document.getElementById('endTitle').textContent = pct >= 80 ? 'Excellent Work!' : pct >= 60 ? 'Good Effort!' : 'Keep Practicing!';

    const ring = document.getElementById('endRingFill');
    const circumference = 314;
    const offset = circumference - (pct / 100) * circumference;
    ring.style.transition = 'stroke-dashoffset 1.5s ease';
    setTimeout(() => { ring.style.strokeDashoffset = offset; }, 100);
    ring.classList.remove('high', 'medium', 'low');
    if (pct >= 80) ring.classList.add('high');
    else if (pct >= 60) ring.classList.add('medium');
    else ring.classList.add('low');

    const finalAnswers = answers.map(a => a === null ? -1 : a);
    const finalSkipped = finalAnswers.filter(a => a === -1).length;
    const finalWrong = total - correct - finalSkipped;

    document.getElementById('endSkipped').textContent = finalSkipped;

    localStorage.setItem('studymind_last_result', JSON.stringify({
      quizId: quizId,
      quizTitle: quizTitle,
      score: correct,
      total: total,
      timeTaken: elapsed,
      answers: finalAnswers,
      questions: questions,
      percentage: pct,
      wrong: finalWrong,
      skipped: finalSkipped,
    }));

    if (quizId) {
      apiSubmitAttempt(quizId, correct, total, elapsed, finalAnswers).catch(() => {});
    }
  }

  function restartQuiz() {
    current = 0; correct = 0; wrong = 0;
    answers = new Array(questions.length).fill(null);
    document.getElementById('endScreen').style.display = 'none';
    document.getElementById('quizScreen').style.display = 'block';
    document.getElementById('skipBtn').disabled = false;
    initQuiz();
  }

  function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      timerSeconds--;
      const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
      const s = String(timerSeconds % 60).padStart(2, '0');
      document.getElementById('timerDisplay').textContent = m + ':' + s;

      const timerEl = document.getElementById('timer');
      timerEl.className = 'quiz-timer';
      if (timerSeconds <= 30) timerEl.classList.add('danger');
      else if (timerSeconds <= 60) timerEl.classList.add('warning');

      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        endQuiz();
      }
    }, 1000);
  }

  window.skipQuestion = skipQuestion;
  window.nextQuestion = nextQuestion;
  window.restartQuiz = restartQuiz;

  initQuiz();
  lucide.createIcons();
}

initUserUI();
loadAndStartQuiz();
