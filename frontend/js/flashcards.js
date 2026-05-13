const storedFlashcards = JSON.parse(localStorage.getItem('studymind_flashcards') || 'null');

document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});
document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

if (!storedFlashcards || storedFlashcards.length === 0) {
  const deckView = document.getElementById('deckView');
  if (deckView) {
    deckView.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px 20px;text-align:center;gap:20px;">
        <p style="color:var(--text-muted);font-size:1rem;margin:0;">No flashcards found. Please upload a document first.</p>
        <a href="upload.html" style="background:var(--accent);color:#07090f;padding:10px 28px;border-radius:8px;font-weight:600;text-decoration:none;font-size:0.9rem;">Go to Upload</a>
      </div>
    `;
  }
  lucide.createIcons();
} else {
  let currentDeck = storedFlashcards.slice();
  let currentIdx = 0;
  let isFlipped = false;
  let known = new Set();
  let unknown = new Set();

  function renderCard(idx) {
    const card = currentDeck[idx];
    document.getElementById('frontText').textContent = card.front;
    document.getElementById('backText').textContent = card.back;
    document.getElementById('cardCurrentNum').textContent = idx + 1;
    document.getElementById('cardTotalNum').textContent = currentDeck.length;

    const pct = Math.round(((idx + 1) / currentDeck.length) * 100);
    document.getElementById('deckProgress').textContent = 'Card ' + (idx + 1) + ' of ' + currentDeck.length;
    document.getElementById('deckPct').textContent = pct + '%';
    document.getElementById('deckProgressBar').style.width = pct + '%';

    if (isFlipped) {
      document.getElementById('flashcard').classList.remove('flipped');
      isFlipped = false;
    }
    document.getElementById('knowBtns').style.display = 'none';
    document.getElementById('prevBtn').disabled = idx === 0;
    updateStatusCounts();
  }

  function flipCard() {
    isFlipped = !isFlipped;
    document.getElementById('flashcard').classList.toggle('flipped', isFlipped);
    document.getElementById('knowBtns').style.display = isFlipped ? 'flex' : 'none';
  }

  function nextCard() {
    if (currentIdx < currentDeck.length - 1) {
      currentIdx++;
      renderCard(currentIdx);
    } else {
      showComplete();
    }
  }

  function prevCard() {
    if (currentIdx > 0) {
      currentIdx--;
      renderCard(currentIdx);
    }
  }

  function markCard(didKnow) {
    if (didKnow) {
      known.add(currentIdx);
      unknown.delete(currentIdx);
    } else {
      unknown.add(currentIdx);
      known.delete(currentIdx);
    }
    updateStatusCounts();
    nextCard();
  }

  function updateStatusCounts() {
    const total = currentDeck.length;
    const k = known.size;
    const u = unknown.size;
    const s = total - k - u;
    document.getElementById('knownCount').textContent = k + ' known';
    document.getElementById('unknownCount').textContent = u + ' learning';
    document.getElementById('unseenCount').textContent = s + ' unseen';
  }

  function shuffleDeck() {
    for (let i = currentDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [currentDeck[i], currentDeck[j]] = [currentDeck[j], currentDeck[i]];
    }
    currentIdx = 0;
    known.clear();
    unknown.clear();
    renderCard(0);
  }

  function showComplete() {
    document.getElementById('deckView').style.display = 'none';
    document.getElementById('deckComplete').style.display = 'flex';
    document.getElementById('totalCards').textContent = currentDeck.length;
    document.getElementById('finalKnown').textContent = known.size;
    document.getElementById('finalUnknown').textContent = unknown.size;
  }

  function restartDeck() {
    currentDeck = storedFlashcards.slice();
    currentIdx = 0;
    known.clear();
    unknown.clear();
    document.getElementById('deckComplete').style.display = 'none';
    document.getElementById('deckView').style.display = 'block';
    renderCard(0);
  }

  document.addEventListener('keydown', (e) => {
    switch (e.code) {
      case 'Space': e.preventDefault(); flipCard(); break;
      case 'ArrowRight': nextCard(); break;
      case 'ArrowLeft': prevCard(); break;
      case 'Digit1': if (isFlipped) markCard(false); break;
      case 'Digit2': if (isFlipped) markCard(true); break;
    }
  });

  window.flipCard = flipCard;
  window.nextCard = nextCard;
  window.prevCard = prevCard;
  window.markCard = markCard;
  window.shuffleDeck = shuffleDeck;
  window.restartDeck = restartDeck;

  renderCard(0);
  lucide.createIcons();
}

initUserUI();
