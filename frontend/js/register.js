const togglePass = document.getElementById('togglePass');
const toggleConfirm = document.getElementById('toggleConfirm');
const passInput = document.getElementById('password');
const confirmInput = document.getElementById('confirmPassword');

togglePass.addEventListener('click', () => {
  const isPass = passInput.type === 'password';
  passInput.type = isPass ? 'text' : 'password';
  togglePass.innerHTML = isPass ? '<i data-lucide="eye-off"></i>' : '<i data-lucide="eye"></i>';
  lucide.createIcons();
});

toggleConfirm.addEventListener('click', () => {
  const isPass = confirmInput.type === 'password';
  confirmInput.type = isPass ? 'text' : 'password';
  toggleConfirm.innerHTML = isPass ? '<i data-lucide="eye-off"></i>' : '<i data-lucide="eye"></i>';
  lucide.createIcons();
});

passInput.addEventListener('input', () => {
  const val = passInput.value;
  const wrap = document.getElementById('strengthWrap');
  const segs = [
    document.getElementById('seg1'), document.getElementById('seg2'),
    document.getElementById('seg3'), document.getElementById('seg4'),
  ];
  const label = document.getElementById('strengthLabel');

  if (!val) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'block';

  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  const levels = ['', 'weak', 'fair', 'good', 'strong'];
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  segs.forEach((seg, i) => {
    seg.className = 'strength-seg' + (i < score ? ' active ' + levels[score] : '');
  });
  label.textContent = labels[score] + ' password';
  label.style.color = ['', 'var(--error)', 'var(--warning)', 'var(--accent)', 'var(--success)'][score];
});

const form = document.getElementById('registerForm');
const submitBtn = document.getElementById('submitBtn');
const btnText = document.getElementById('btnText');
const btnSpinner = document.getElementById('btnSpinner');

function showErr(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.style.display = 'block';
}
function hideErr(id) {
  document.getElementById(id).style.display = 'none';
}

function showGlobalError(msg) {
  let el = document.getElementById('registerGlobalError');
  if (!el) {
    el = document.createElement('div');
    el.id = 'registerGlobalError';
    el.style.cssText = 'background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:#f87171;font-size:0.82rem;padding:10px 14px;border-radius:8px;margin-bottom:16px;';
    form.insertBefore(el, form.firstChild);
  }
  el.textContent = msg;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  let valid = true;

  const firstName = document.getElementById('firstName').value.trim();
  const lastName  = document.getElementById('lastName').value.trim();
  const email     = document.getElementById('email').value.trim();
  const pass      = passInput.value;
  const confirm   = confirmInput.value;
  const terms     = document.getElementById('terms').checked;

  if (!firstName) { showErr('firstNameErr', 'First name is required'); valid = false; }
  else hideErr('firstNameErr');

  if (!lastName) { showErr('lastNameErr', 'Last name is required'); valid = false; }
  else hideErr('lastNameErr');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showErr('emailErr', 'Enter a valid email address'); valid = false;
  } else hideErr('emailErr');

  if (pass.length < 8) { showErr('passErr', 'Password must be at least 8 characters'); valid = false; }
  else hideErr('passErr');

  if (pass !== confirm) { showErr('confirmErr', 'Passwords do not match'); valid = false; }
  else hideErr('confirmErr');

  if (!terms) { alert('Please accept the Terms of Service to continue.'); valid = false; }

  if (!valid) return;

  btnText.textContent = 'Creating account...';
  btnSpinner.style.display = 'block';
  submitBtn.disabled = true;

  try {
    const data = await apiRegister(firstName, lastName, email, pass);
    localStorage.setItem('first_name', data.first_name || firstName);
    localStorage.setItem('last_name', data.last_name || lastName);
    localStorage.setItem('username', data.username || email);
    localStorage.setItem('email', data.email || email);
    localStorage.setItem('auth_token', data.token || '');
    window.location.href = 'login.html';
  } catch (err) {
    let msg = err.message || 'Registration failed. Please try again.';
    if (err.data && err.data.username) {
      msg = 'This email is already registered. Please log in.';
    }
    showGlobalError(msg);
    btnText.textContent = 'Create Account';
    btnSpinner.style.display = 'none';
    submitBtn.disabled = false;
  }
});

lucide.createIcons();
