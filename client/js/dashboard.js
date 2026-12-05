const userGreeting = document.getElementById('user-greeting');
const logoutBtn = document.getElementById('logout-btn');
const alertBox = document.getElementById('alert-box');

const noGroupSection = document.getElementById('no-group-section');
const hasGroupSection = document.getElementById('has-group-section');

const createGroupForm = document.getElementById('create-group-form');
const joinGroupForm = document.getElementById('join-group-form');

const groupTitle = document.getElementById('group-title');
const groupInviteCode = document.getElementById('group-invite-code');
const membersList = document.getElementById('members-list');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
}

function clearAlert() {
  alertBox.textContent = '';
  alertBox.className = 'alert hidden';
}

async function loadCurrentUser() {
  const response = await fetch('/api/auth/me', {
    credentials: 'same-origin'
  });

  if (response.status === 401) {
    window.location.href = '/index.html';
    return null;
  }

  const data = await response.json();
  userGreeting.textContent = `Hola, ${data.user.name}`;
  return data.user;
}

function renderMembers(members) {
  membersList.innerHTML = '';

  members.forEach((member) => {
    const li = document.createElement('li');
    li.className = 'member-item';

    const infoSpan = document.createElement('span');
    infoSpan.textContent = `${member.name} (${member.email})`;

    const roleSpan = document.createElement('span');
    roleSpan.className = 'member-role';
    roleSpan.textContent = member.role;

    li.appendChild(infoSpan);
    li.appendChild(roleSpan);
    membersList.appendChild(li);
  });
}

async function loadMyGroup() {
  const response = await fetch('/api/groups/my-group', {
    credentials: 'same-origin'
  });

  if (response.status === 401) {
    window.location.href = '/index.html';
    return;
  }

  const data = await response.json();

  if (!data.group) {
    noGroupSection.classList.remove('hidden');
    hasGroupSection.classList.add('hidden');
    return;
  }

  noGroupSection.classList.add('hidden');
  hasGroupSection.classList.remove('hidden');

  groupTitle.textContent = data.group.name;
  groupInviteCode.textContent = data.group.invite_code;
  renderMembers(data.members || []);
}

createGroupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const name = document.getElementById('group-name').value.trim();

  try {
    const response = await fetch('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ name })
    });

    const data = await response.json();

    if (!response.ok) {
      showAlert(data.message || 'No se pudo crear el grupo.');
      return;
    }

    createGroupForm.reset();
    showAlert('Grupo creado correctamente.', 'success');
    await loadMyGroup();
  } catch (err) {
    console.error('Error creando grupo:', err);
    showAlert('Error de conexión con el servidor.');
  }
});

joinGroupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const inviteCode = document.getElementById('invite-code').value.trim().toUpperCase();

  try {
    const response = await fetch('/api/groups/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ inviteCode })
    });

    const data = await response.json();

    if (!response.ok) {
      showAlert(data.message || 'No se pudo unir al grupo.');
      return;
    }

    joinGroupForm.reset();
    showAlert('Te has unido al grupo correctamente.', 'success');
    await loadMyGroup();
  } catch (err) {
    console.error('Error uniéndose al grupo:', err);
    showAlert('Error de conexión con el servidor.');
  }
});

logoutBtn.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin'
    });
  } catch (err) {
    console.error('Error cerrando sesión:', err);
  } finally {
    window.location.href = '/index.html';
  }
});

async function initDashboard() {
  try {
    const user = await loadCurrentUser();
    if (user) {
      await loadMyGroup();
    }
  } catch (err) {
    console.error('Error inicializando dashboard:', err);
    showAlert('No se pudo cargar la información del panel.');
  }
}

initDashboard();