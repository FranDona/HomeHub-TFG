const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const alertBox = document.getElementById('alert-box');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
}

function clearAlert() {
  alertBox.textContent = '';
  alertBox.className = 'alert hidden';
}

// Alternar pestañas entre Login y Registro
tabLogin.addEventListener('click', () => {
  clearAlert();
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
});

tabRegister.addEventListener('click', () => {
  clearAlert();
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
});

// Si ya tiene sesión activa, redirigir al dashboard
async function checkExistingSession() {
  try {
    const response = await fetch('/api/auth/me', {
      credentials: 'same-origin'
    });
    if (response.ok) {
      window.location.href = '/dashboard.html';
    }
  } catch (err) {
    console.error('Error comprobando sesión:', err);
  }
}

// Envío del formulario de Login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showAlert(data.message || 'No se pudo iniciar sesión.');
      return;
    }

    window.location.href = '/dashboard.html';
  } catch (err) {
    console.error('Error en login:', err);
    showAlert('Error de conexión con el servidor.');
  }
});

// Envío del formulario de Registro
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showAlert(data.message || 'No se pudo completar el registro.');
      return;
    }

    window.location.href = '/dashboard.html';
  } catch (err) {
    console.error('Error en registro:', err);
    showAlert('Error de conexión con el servidor.');
  }
});

checkExistingSession();