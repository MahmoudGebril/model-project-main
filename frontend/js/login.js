const form = document.getElementById('loginForm');
const errorMsg = document.getElementById('errorMsg');
const submitBtn = document.getElementById('submitBtn');
const btnText = document.getElementById('btnText');
const btnSpinner = document.getElementById('btnSpinner');
const togglePass = document.getElementById('togglePass');
const passwordInput = document.getElementById('password');

togglePass.addEventListener('click', () => {
  const isPass = passwordInput.type === 'password';
  passwordInput.type = isPass ? 'text' : 'password';
  togglePass.innerHTML = isPass ? '<i data-lucide="eye-off"></i>' : '<i data-lucide="eye"></i>';
  lucide.createIcons();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    errorMsg.style.display = 'block';
    errorMsg.textContent = 'Please fill in all fields.';
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errorMsg.style.display = 'block';
    errorMsg.textContent = 'Please enter a valid email address.';
    return;
  }

  errorMsg.style.display = 'none';
  btnText.textContent = 'Logging in...';
  if (btnSpinner) btnSpinner.style.display = 'inline-block';
  submitBtn.disabled = true;

  try {
    const data = await apiLogin(email, password);
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('userId', String(data.user_id));
    localStorage.setItem('username', data.username || email);
    localStorage.setItem('email', data.email || email);
    localStorage.setItem('first_name', data.first_name || '');
    localStorage.setItem('last_name', data.last_name || '');
    window.location.href = 'dashboard.html';
  } catch (err) {
    errorMsg.style.display = 'block';
    errorMsg.textContent = err.message || 'Login failed. Please try again.';
    btnText.textContent = 'Log In';
    if (btnSpinner) btnSpinner.style.display = 'none';
    submitBtn.disabled = false;
  }
});

lucide.createIcons();
