const username = localStorage.getItem('username');
if (!username) {
  window.location.href = 'login.html';
}

document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});

document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

function setGreeting() {
  const firstName = localStorage.getItem('first_name') || '';
  const username = localStorage.getItem('username') || '';
  const shortName = firstName || username.split('@')[0] || 'User';
  const greetingEl = document.querySelector('.page-header h1');
  if (greetingEl) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    greetingEl.textContent = greeting + ', ' + shortName;
  }
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function loadRecentScores() {
  const scoreList = document.querySelector('.score-list');
  if (!scoreList) return;

  try {
    const attempts = await apiGetAttempts();

    if (!attempts || attempts.length === 0) {
      scoreList.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem;padding:8px 0;">No quiz attempts yet. <a href="upload.html" style="color:var(--accent);">Take a quiz</a></p>';
      return;
    }

    scoreList.innerHTML = '';
    attempts.slice(0, 4).forEach((attempt, i) => {
      const pct = attempt.percentage || 0;
      const color = pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--accent)' : pct >= 40 ? 'var(--warning)' : 'var(--error)';
      const date = formatDate(attempt.taken_at);

      const item = document.createElement('div');
      item.className = 'score-item';
      item.innerHTML = `
        <div class="score-rank">${i + 1}</div>
        <div class="score-info">
          <div class="score-name">${attempt.quiz_title || 'Quiz'}</div>
          <div class="score-date">${date} · ${attempt.total} questions</div>
        </div>
        <div>
          <div class="score-value" style="color:${color};">${pct}%</div>
          <div class="score-progress-wrap">
            <div class="score-bar"><div class="score-bar-fill" style="width:${pct}%;background:${color};"></div></div>
          </div>
        </div>
      `;
      scoreList.appendChild(item);
    });
  } catch (err) {
    if (scoreList) {
      scoreList.innerHTML = '<p style="color:var(--text-muted);font-size:0.84rem;">Could not load scores.</p>';
    }
  }
}

async function loadRecentQuizzes() {
  const tbody = document.querySelector('.data-table tbody');
  if (!tbody) return;

  try {
    const quizzes = await apiGetQuizzes();
    if (!quizzes || quizzes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);font-size:0.84rem;padding:24px;">No quizzes yet. <a href="upload.html" style="color:var(--accent);">Upload a document</a> to generate one.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    quizzes.slice(0, 5).forEach(quiz => {
      const date = formatDate(quiz.created_at);
      const qCount = quiz.questions ? quiz.questions.length : 0;
      const fileName = quiz.uploaded_file_name || quiz.title;

      const row = document.createElement('tr');
      row.style.cursor = 'pointer';
      row.title = 'Click to start this quiz';
      row.innerHTML = `
        <td>
          <div class="table-file-name">
            <div class="file-icon"><i data-lucide="file"></i></div>
            <div>
              <div class="file-name-text">${quiz.title}</div>
              <div class="file-meta">${fileName}</div>
            </div>
          </div>
        </td>
        <td>—</td>
        <td>${qCount}</td>
        <td><span class="badge badge-success">Ready</span></td>
        <td style="font-size:0.82rem;">${date}</td>
      `;
      row.addEventListener('click', () => {
        localStorage.setItem('studymind_quiz', JSON.stringify(quiz));
        window.location.href = 'quiz.html';
      });
      tbody.appendChild(row);
    });

    lucide.createIcons();
  } catch (err) {
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);font-size:0.84rem;padding:24px;">Could not load quizzes.</td></tr>';
    }
  }
}

initUserUI();
setGreeting();
loadRecentScores();
loadRecentQuizzes();
lucide.createIcons();
