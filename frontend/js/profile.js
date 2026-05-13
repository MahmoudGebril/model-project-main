document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('active');
});
document.getElementById('sidebarOverlay').addEventListener('click', () => {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('active');
});

function loadProfile() {
  const firstName = localStorage.getItem('first_name') || '';
  const lastName = localStorage.getItem('last_name') || '';
  const email = localStorage.getItem('email') || localStorage.getItem('username') || '';
  const username = localStorage.getItem('username') || email;
  const fullName = (firstName + ' ' + lastName).trim() || username.split('@')[0] || 'User';
  const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || username.substring(0, 2).toUpperCase() || 'U';

  const avatarLg = document.getElementById('profileAvatarLg');
  if (avatarLg) avatarLg.textContent = initials;

  const nameEl = document.getElementById('profileFullName');
  if (nameEl) nameEl.textContent = fullName;

  const emailDisplay = document.getElementById('profileEmailDisplay');
  if (emailDisplay) emailDisplay.textContent = email;

  const pfFn = document.getElementById('pfFirstName');
  if (pfFn) pfFn.textContent = firstName || '—';

  const pfLn = document.getElementById('pfLastName');
  if (pfLn) pfLn.textContent = lastName || '—';

  const pfEmail = document.getElementById('pfEmail');
  if (pfEmail) pfEmail.textContent = email || '—';

  const pfMember = document.getElementById('pfMemberSince');
  if (pfMember) pfMember.textContent = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

async function loadStats() {
  try {
    const attempts = await apiGetAttempts();
    if (attempts && attempts.length > 0) {
      const countEl = document.getElementById('pfQuizCount');
      if (countEl) countEl.textContent = attempts.length;

      const avg = Math.round(attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / attempts.length);
      const avgEl = document.getElementById('pfAvgScore');
      if (avgEl) avgEl.textContent = avg + '%';

      const best = Math.max(...attempts.map(a => a.percentage || 0));
      const bestEl = document.getElementById('pfBestScore');
      if (bestEl) bestEl.textContent = best + '%';
    } else {
      ['pfQuizCount', 'pfAvgScore', 'pfBestScore'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '0';
      });
    }
  } catch (e) {}
}

function doLogout() {
  apiLogout().catch(() => {}).finally(() => {
    localStorage.clear();
    window.location.href = 'login.html';
  });
}

initUserUI();
loadProfile();
loadStats();
lucide.createIcons();