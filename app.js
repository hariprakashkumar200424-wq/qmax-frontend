(function(){
  // The backend (Spring Boot) runs separately from this frontend.
  // Change this if you deploy the backend somewhere other than localhost:8080.
  const API_BASE = 'https://qmax-backend-2hyw.onrender.com';

  const TOKEN_KEY = 'qmax_token';

  let currentUser = null;
  let tasks = [];

  // ---------- element refs ----------
  const authScreen = document.getElementById('auth-screen');
  const appScreen = document.getElementById('app-screen');

  const tabBtns = document.querySelectorAll('.tab-btn');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const loginError = document.getElementById('login-error');
  const signupError = document.getElementById('signup-error');

  const whoName = document.getElementById('who-name');
  const userTag = document.getElementById('user-tag');
  const logoutBtn = document.getElementById('logout-btn');

  const taskInput = document.getElementById('task-input');
  const addTaskBtn = document.getElementById('add-task-btn');
  const taskList = document.getElementById('task-list');
  const tally = document.getElementById('tally');

  // ---------- token helpers ----------
  function getToken(){ return localStorage.getItem(TOKEN_KEY); }
  function setToken(t){ localStorage.setItem(TOKEN_KEY, t); }
  function clearToken(){ localStorage.removeItem(TOKEN_KEY); }

  async function api(path, options = {}){
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const res = await fetch(API_BASE + path, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed.');
    return data;
  }

  // ---------- tab switching ----------
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      loginForm.classList.toggle('active', tab === 'login');
      signupForm.classList.toggle('active', tab === 'signup');
      loginError.textContent = '';
      signupError.textContent = '';
    });
  });

  // ---------- auth ----------
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    signupError.textContent = '';
    const name = document.getElementById('signup-name').value.trim();
    const username = document.getElementById('signup-username').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;

    if (password !== confirm) {
      signupError.textContent = 'Passwords do not match.';
      return;
    }

    try {
      const data = await api('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name, username, password })
      });
      setToken(data.token);
      await enterApp(data.user);
    } catch (err) {
      signupError.textContent = err.message;
    }
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });
      setToken(data.token);
      await enterApp(data.user);
    } catch (err) {
      loginError.textContent = err.message;
    }
  });

  logoutBtn.addEventListener('click', () => {
    clearToken();
    currentUser = null;
    tasks = [];
    loginForm.reset();
    signupForm.reset();
    appScreen.style.display = 'none';
    authScreen.style.display = 'flex';
  });

  async function enterApp(user){
    currentUser = user;
    whoName.textContent = user.name;
    userTag.textContent = '@' + user.username;
    authScreen.style.display = 'none';
    appScreen.style.display = 'block';
    await loadTasks();
  }

  // ---------- tasks ----------
  async function loadTasks(){
    try {
      const data = await api('/api/tasks');
      tasks = data.tasks;
      renderTasks();
    } catch (err) {
      // token likely invalid/expired — send back to auth screen
      clearToken();
      appScreen.style.display = 'none';
      authScreen.style.display = 'flex';
    }
  }

  function renderTasks(){
    taskList.innerHTML = '';
    if (tasks.length === 0) {
      taskList.innerHTML = `<li class="empty-state"><span class="big">— No Active Tasks —</span>Add your first task above to get started.</li>`;
    } else {
      tasks.forEach(t => {
        const li = document.createElement('li');
        li.className = 'task' + (t.done ? ' done' : '');
        li.dataset.id = t.id;
        li.innerHTML = `
          <span class="status-badge" role="button" tabindex="0" aria-label="Toggle task status">
            <span class="chip">${t.done ? 'Complete' : 'Pending'}</span>
          </span>
          <span class="task-text">${escapeHtml(t.text)}</span>
          <button class="terminate-btn">Delete</button>
        `;
        taskList.appendChild(li);
      });
    }
    const done = tasks.filter(t => t.done).length;
    tally.innerHTML = tasks.length === 0
      ? 'No tasks logged.'
      : `<strong>${done}</strong> of <strong>${tasks.length}</strong> complete`;
  }

  function escapeHtml(str){
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  async function addTask(){
    const text = taskInput.value.trim();
    if (!text) return;
    try {
      const data = await api('/api/tasks', { method: 'POST', body: JSON.stringify({ text }) });
      tasks.push(data.task);
      taskInput.value = '';
      renderTasks();
      taskInput.focus();
    } catch (err) {
      console.error(err);
    }
  }

  addTaskBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });

  taskList.addEventListener('click', async (e) => {
    const li = e.target.closest('li.task');
    if (!li) return;
    const id = li.dataset.id;
    const task = tasks.find(t => String(t.id) === id);
    if (!task) return;

    if (e.target.closest('.status-badge')) {
      try {
        const data = await api(`/api/tasks/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ done: !task.done })
        });
        task.done = data.task.done;
        renderTasks();
      } catch (err) { console.error(err); }
    } else if (e.target.classList.contains('terminate-btn')) {
      try {
        await api(`/api/tasks/${id}`, { method: 'DELETE' });
        tasks = tasks.filter(t => String(t.id) !== id);
        renderTasks();
      } catch (err) { console.error(err); }
    }
  });

  taskList.addEventListener('keydown', (e) => {
    if (e.target.closest('.status-badge') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.target.closest('.status-badge').click();
    }
  });

  // ---------- restore session on load ----------
  (async function init(){
    const token = getToken();
    if (!token) {
      authScreen.style.display = 'flex';
      return;
    }
    try {
      const data = await api('/api/auth/me');
      await enterApp(data.user);
    } catch (err) {
      clearToken();
      authScreen.style.display = 'flex';
    }
  })();
})();
