document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});
document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

let currentDifficulty = 'Mixed';
let currentQType = 'Mixed';
let selectedFile = null;

// ─── Difficulty selector ──────────────────────────────────────────── //
function setDiff(level) {
  currentDifficulty = level;
  ['Easy', 'Medium', 'Hard', 'Mixed'].forEach(l => {
    const btn = document.getElementById('diff' + l);
    if (!btn) return;
    btn.className = l === level ? 'btn btn-primary btn-sm diff-btn' : 'btn btn-secondary btn-sm diff-btn';
  });
}

// ─── Question-type selector ───────────────────────────────────────── //
function setQType(type) {
  currentQType = type;
  document.querySelectorAll('.qtype-option').forEach(el => {
    const val = el.querySelector('input[type=radio]').value;
    el.classList.toggle('selected', val === type);
  });
}

// Initialise first item as selected
document.querySelectorAll('.qtype-option').forEach(el => {
  const input = el.querySelector('input[type=radio]');
  if (input.checked) el.classList.add('selected');
});

// ─── Upload zone ──────────────────────────────────────────────────── //
const zone      = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const fileList  = document.getElementById('fileList');

zone.addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  fileInput.click();
});
zone.addEventListener('dragover',  (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
zone.addEventListener('dragleave', ()  => zone.classList.remove('drag-over'));
zone.addEventListener('drop',      (e) => {
  e.preventDefault();
  zone.classList.remove('drag-over');
  handleFiles(e.dataTransfer.files);
});
fileInput.addEventListener('change', () => handleFiles(fileInput.files));

function handleFiles(files) {
  if (!files.length) return;
  selectedFile = files[0];

  // Client-side size check
  if (selectedFile.size > 20 * 1024 * 1024) {
    showError('File too large. Maximum size is 20 MB.');
    selectedFile = null;
    return;
  }

  fileList.style.display = 'flex';
  fileList.innerHTML = '';

  const item = document.createElement('div');
  item.className = 'file-preview-item';
  const ext = selectedFile.name.split('.').pop().toUpperCase();
  item.innerHTML = `
    <div class="file-preview-icon"><i data-lucide="file-text"></i></div>
    <div class="file-preview-info">
      <div class="file-preview-name">${selectedFile.name}</div>
      <div class="file-preview-size">${(selectedFile.size / 1024 / 1024).toFixed(2)} MB · ${ext}</div>
    </div>
    <button class="file-preview-remove" onclick="clearFile()"><i data-lucide="x"></i></button>
  `;
  fileList.appendChild(item);
  lucide.createIcons();
}

function clearFile() {
  selectedFile = null;
  fileList.innerHTML = '';
  fileList.style.display = 'none';
  fileInput.value = '';
}

// ─── Generation steps ─────────────────────────────────────────────── //
function markStepDone(stepId) {
  const el = document.getElementById(stepId);
  if (!el) return;
  el.classList.remove('active');
  el.classList.add('done');
  el.querySelector('.gen-step-icon').innerHTML = '<i data-lucide="check"></i>';
  lucide.createIcons();
}

function setStepActive(stepId, pct) {
  const el = document.getElementById(stepId);
  if (el) el.classList.add('active');
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressPct').textContent = pct + '%';
}

function resetSteps() {
  ['step1','step2','step3','step4','step5'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('active', 'done');
    const icon = el.querySelector('.gen-step-icon');
    if (icon) icon.innerHTML = id.replace('step','');
  });
  document.getElementById('progressBar').style.width = '0%';
  document.getElementById('progressPct').textContent = '0%';
}

// ─── Main generation flow ─────────────────────────────────────────── //
async function startGeneration() {
  hideError();
  if (!selectedFile) {
    showError('Please select a file first.');
    return;
  }

  const questionCount = parseInt(document.getElementById('questionCount').value) || 10;
  const focusTopic    = (document.getElementById('focusTopic').value || '').trim();

  document.getElementById('generateSection').style.display = 'none';
  document.getElementById('generatingPanel').style.display = 'block';
  resetSteps();

  try {
    // Step 1 — Upload file
    setStepActive('step1', 10);
    const formData = new FormData();
    formData.append('file', selectedFile);
    const fileData = await apiUploadFile(formData);
    markStepDone('step1');

    // Step 2 — Text extracted (done server-side during upload)
    setStepActive('step2', 30);
    await delay(300);
    markStepDone('step2');

    // Step 3 — Claude generates the quiz (this takes time)
    setStepActive('step3', 50);
    const result = await apiGenerateContent(
      fileData.id,
      questionCount,
      currentDifficulty,
      currentQType,
      focusTopic
    );
    markStepDone('step3');

    // Step 4 — Processing
    setStepActive('step4', 80);
    await delay(200);
    markStepDone('step4');

    // Step 5 — Saving to localStorage
    setStepActive('step5', 95);
    localStorage.setItem('studymind_quiz', JSON.stringify(result.quiz));
    localStorage.setItem('studymind_flashcards', JSON.stringify(result.flashcards || []));
    localStorage.setItem('studymind_summary', result.summary || '');
    await delay(300);
    markStepDone('step5');

    // Show success
    document.getElementById('progressBar').style.width = '100%';
    document.getElementById('progressPct').textContent = '100%';
    await delay(400);

    document.getElementById('generatingPanel').style.display = 'none';
    document.getElementById('successPanel').style.display = 'block';

    const qCount = result.quiz && result.quiz.questions ? result.quiz.questions.length : questionCount;
    const detailsEl = document.getElementById('successDetails');
    if (detailsEl) {
      detailsEl.textContent = `${qCount} questions · ${currentDifficulty} · ${currentQType}`;
    }
    lucide.createIcons();

  } catch (err) {
    document.getElementById('generatingPanel').style.display = 'none';
    document.getElementById('generateSection').style.display = 'block';
    resetSteps();
    showError(err.message || 'Unknown error. Check that the backend is running and ANTHROPIC_API_KEY is set.');
  }
}

function resetUploadForm() {
  clearFile();
  document.getElementById('successPanel').style.display = 'none';
  document.getElementById('generateSection').style.display = 'block';
  hideError();
}

// ─── Error helpers ────────────────────────────────────────────────── //
function showError(msg) {
  let box = document.getElementById('genErrorBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'genErrorBox';
    box.style.cssText = 'margin-top:16px;padding:14px 16px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.35);border-radius:10px;color:#f87171;font-size:0.85rem;line-height:1.5;';
    const section = document.getElementById('generateSection');
    if (section) section.appendChild(box);
  }
  box.innerHTML = '<strong>Error:</strong> ' + msg;
  box.style.display = 'block';
}

function hideError() {
  const box = document.getElementById('genErrorBox');
  if (box) box.style.display = 'none';
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

initUserUI();
lucide.createIcons();
