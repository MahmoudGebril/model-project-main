const BASE_URL = 'http://127.0.0.1:8000/api';

async function fetchAPI(endpoint, method = 'GET', body = null) {
  const token = localStorage.getItem('auth_token');
  const headers = {};
  if (!(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = 'Token ' + token;
  }
  const options = { method, headers };
  if (body) {
    options.body = body instanceof FormData ? body : JSON.stringify(body);
  }
  const res = await fetch(BASE_URL + endpoint, options);
  const data = await res.json();
  if (res.status === 401) {
    localStorage.clear();
    window.location.href = 'login.html';
    return;
  }
  if (!res.ok) throw new Error(data.detail || data.error || JSON.stringify(data));
  return data;
}

function apiRegister(firstName, lastName, email, password) {
  return fetchAPI('/auth/register/', 'POST', {
    username: email,
    email: email,
    first_name: firstName,
    last_name: lastName,
    password: password,
  });
}

function apiLogin(email, password) {
  return fetchAPI('/auth/login/', 'POST', { email: email, password: password });
}

function apiLogout() {
  return fetchAPI('/auth/logout/', 'POST');
}

function apiUploadFile(formData) {
  return fetchAPI('/files/', 'POST', formData);
}

/**
 * Generate a quiz from an uploaded file.
 * @param {number} fileId
 * @param {number} questionCount
 * @param {string} difficulty   Easy | Medium | Hard | Mixed
 * @param {string} questionTypes  MCQ Only | True/False | Short Answer | Mixed
 * @param {string} focusTopic   optional subtopic string
 */
function apiGenerateContent(fileId, questionCount, difficulty, questionTypes, focusTopic) {
  return fetchAPI('/generate/' + fileId + '/', 'POST', {
    question_count: questionCount,
    difficulty: difficulty,
    question_types: questionTypes || 'Mixed',
    focus_topic: focusTopic || '',
  });
}

function apiGetQuizzes() {
  return fetchAPI('/quizzes/');
}

function apiGetQuiz(quizId) {
  return fetchAPI('/quizzes/' + quizId + '/');
}

function apiSubmitAttempt(quizId, score, total, timeTaken, answers) {
  return fetchAPI('/quizzes/' + quizId + '/attempt/', 'POST', {
    score: score,
    total: total,
    time_taken: timeTaken,
    answers: answers,
  });
}

function apiGetAttempts() {
  return fetchAPI('/attempts/');
}

function apiGetFiles() {
  return fetchAPI('/files/');
}

function apiDeleteFile(id) {
  return fetchAPI('/files/' + id + '/', 'DELETE');
}

function initUserUI() {
  const firstName = localStorage.getItem('first_name') || '';
  const lastName = localStorage.getItem('last_name') || '';
  const email = localStorage.getItem('email') || localStorage.getItem('username') || '';
  const username = localStorage.getItem('username') || email;
  const fullName = (firstName + ' ' + lastName).trim() || username.split('@')[0] || 'User';
  const shortName = firstName || username.split('@')[0] || 'User';
  const initials = ((firstName[0] || '') + (lastName[0] || '')).toUpperCase() || username.substring(0, 2).toUpperCase() || 'U';

  document.querySelectorAll('.topbar-username').forEach(el => { el.textContent = shortName; });
  document.querySelectorAll('.sidebar-username, .user-name').forEach(el => { el.textContent = fullName; });
  document.querySelectorAll('.topbar-avatar, .sidebar-avatar, .user-avatar').forEach(el => { el.textContent = initials; });
  document.querySelectorAll('.sidebar-email').forEach(el => { el.textContent = email; });
}
