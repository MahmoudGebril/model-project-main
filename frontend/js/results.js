const lastResult = JSON.parse(localStorage.getItem('studymind_last_result') || 'null');

let reviewData = [];
let currentFilter = 'all';

function buildReviewData(result) {
  if (!result || !result.questions) return [];
  return result.questions.map((q, i) => {
    const ansIdx = result.answers[i];
    const status = ansIdx === -1 ? 'skipped' : ansIdx === q.correct ? 'correct' : 'wrong';
    const userAns = ansIdx === -1 ? 'Skipped' : (q.options[ansIdx] || 'Unknown');
    const correctAns = q.options[q.correct] || '';
    return {
      q: q.text,
      userAns: userAns,
      correctAns: correctAns,
      status: status,
      explanation: q.explanation || '',
    };
  });
}

function formatTime(seconds) {
  if (!seconds) return '0s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? m + 'm ' + s + 's' : s + 's';
}

function populateScoreCard(result) {
  if (!result) return;

  const pct = result.percentage || 0;
  const grade = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';
  const ringColor = pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--warning)' : 'var(--error)';

  const ring = document.getElementById('scoreRing');
  if (ring) {
    const circumference = 408;
    const offset = circumference - (pct / 100) * circumference;
    ring.setAttribute('stroke', ringColor);
    setTimeout(() => { ring.style.strokeDashoffset = offset; }, 300);
  }

  const pctEl = document.getElementById('scorePct');
  if (pctEl) setTimeout(() => { pctEl.textContent = pct + '%'; }, 300);

  const gradeEl = document.getElementById('scoreGrade');
  if (gradeEl) {
    gradeEl.className = 'score-grade-big grade-' + grade.toLowerCase();
    gradeEl.textContent = grade;
  }

  const titleEl = document.getElementById('scoreTitle');
  if (titleEl) {
    titleEl.textContent = pct >= 80 ? 'Excellent Work!' : pct >= 60 ? 'Good Effort!' : 'Keep Practicing!';
  }

  const correctEl = document.getElementById('resultCorrect');
  if (correctEl) correctEl.textContent = result.score || 0;
  const wrongEl = document.getElementById('resultWrong');
  if (wrongEl) wrongEl.textContent = result.wrong || 0;
  const skippedEl = document.getElementById('resultSkipped');
  if (skippedEl) skippedEl.textContent = result.skipped || 0;

  const descEl = document.getElementById('resultDescription');
  if (descEl) {
    descEl.textContent = 'You answered ' + (result.score || 0) + ' out of ' + (result.total || 0) + ' questions correctly.';
  }

  const timeEl = document.getElementById('resultTime');
  if (timeEl) timeEl.innerHTML = '<i data-lucide="clock"></i> Time: ' + formatTime(result.timeTaken);

  const avgEl = document.getElementById('resultAvgTime');
  if (avgEl) {
    const avg = result.total ? (result.timeTaken / result.total).toFixed(1) : 0;
    avgEl.innerHTML = '<i data-lucide="bar-chart-2"></i> Avg per Q: ' + avg + 's';
  }

  const filterTabs = document.querySelectorAll('.filter-tab');
  if (filterTabs.length >= 3) {
    filterTabs[0].textContent = 'All (' + (result.total || 0) + ')';
    filterTabs[0].onclick = function() { filterReview('all', this); };
    filterTabs[1].textContent = 'Correct (' + (result.score || 0) + ')';
    filterTabs[1].onclick = function() { filterReview('correct', this); };
    filterTabs[2].textContent = 'Wrong (' + (result.wrong || 0) + ')';
    filterTabs[2].onclick = function() { filterReview('wrong', this); };
  }

  lucide.createIcons();
}

function showNoResults() {
  const scoreSection = document.querySelector('.results-score-card') || document.querySelector('.score-card');
  const reviewSection = document.getElementById('reviewList');

  if (scoreSection) {
    scoreSection.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;text-align:center;gap:20px;">
        <p style="color:var(--text-muted);font-size:1rem;margin:0;">No results found. Please take a quiz first.</p>
        <a href="upload.html" style="background:var(--accent);color:#07090f;padding:10px 28px;border-radius:8px;font-weight:600;text-decoration:none;font-size:0.9rem;">Go to Upload</a>
      </div>
    `;
  }

  if (reviewSection) {
    reviewSection.innerHTML = '';
  }
}

function renderReview(filter) {
  currentFilter = filter;
  const list = document.getElementById('reviewList');
  list.innerHTML = '';

  const filtered = filter === 'all' ? reviewData : reviewData.filter(r => r.status === filter);

  filtered.forEach((r) => {
    const item = document.createElement('div');
    item.className = 'review-item ' + r.status;
    const icon = r.status === 'correct'
      ? '<i data-lucide="check-circle"></i>'
      : r.status === 'skipped'
      ? '<i data-lucide="minus-circle"></i>'
      : '<i data-lucide="x-circle"></i>';

    const globalIdx = reviewData.indexOf(r);
    item.innerHTML = `
      <div class="review-item-header" onclick="toggleReview(this)">
        <div class="review-icon">${icon}</div>
        <div class="review-question">Q${globalIdx + 1}. ${r.q}</div>
        <span class="review-expand"><i data-lucide="chevron-down"></i></span>
      </div>
      <div class="review-item-body">
        <div class="review-answer-row">
          <span class="review-ans-label">Your answer:</span>
          <span class="review-ans-value ${r.status === 'correct' ? 'right' : 'wrong'}">${r.userAns}</span>
        </div>
        ${r.status !== 'correct' ? `
        <div class="review-answer-row">
          <span class="review-ans-label">Correct answer:</span>
          <span class="review-ans-value right">${r.correctAns}</span>
        </div>` : ''}
        <div class="review-explanation">${r.explanation}</div>
      </div>
    `;
    list.appendChild(item);
    lucide.createIcons();
  });

  if (filtered.length === 0) {
    list.innerHTML = '<p style="color:var(--text-muted);font-size:0.88rem;padding:16px 0;">No questions in this category.</p>';
  }
}

function toggleReview(header) {
  header.closest('.review-item').classList.toggle('open');
}

function filterReview(filter, btn) {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderReview(filter);
}

document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});
document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

if (lastResult) {
  reviewData = buildReviewData(lastResult);
  populateScoreCard(lastResult);
  renderReview('all');
} else {
  showNoResults();
}

initUserUI();
lucide.createIcons();
