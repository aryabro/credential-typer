const listView = document.getElementById('listView');
const formView = document.getElementById('formView');
const emptyState = document.getElementById('emptyState');
const credentialsList = document.getElementById('credentialsList');
const addNewBtn = document.getElementById('addNewBtn');
const cancelBtn = document.getElementById('cancelBtn');
const credentialForm = document.getElementById('credentialForm');
const formTitle = document.getElementById('formTitle');
const statusMessage = document.getElementById('statusMessage');

const nameInput = document.getElementById('nameInput');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const editIdInput = document.getElementById('editId');
const togglePasswordBtn = document.getElementById('togglePassword');

let credentials = [];

document.addEventListener('DOMContentLoaded', init);

async function init() {
    await loadCredentials();
    renderCredentials();
    setupEventListeners();
}

async function loadCredentials() {
    try {
        const result = await chrome.storage.local.get(['credentials']);
        credentials = result.credentials || [];
    } catch (error) {
        console.error('Failed to load credentials:', error);
        credentials = [];
    }
}

async function saveCredentials() {
    try {
        await chrome.storage.local.set({ credentials });
        return true;
    } catch (error) {
        console.error('Failed to save credentials:', error);
        return false;
    }
}

function renderCredentials() {
    if (credentials.length === 0) {
        credentialsList.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    credentialsList.innerHTML = credentials.map(cred => createCredentialCard(cred)).join('');
    attachCardListeners();
}

function createCredentialCard(cred) {
    const maskedPassword = '•'.repeat(Math.min(cred.password.length, 12));

    return `
        <div class="credential-card" data-id="${cred.id}">
            <div class="credential-header">
                <span class="credential-name">${escapeHtml(cred.name)}</span>
                <div class="credential-actions">
                    <button class="btn-icon btn-edit" title="Edit" data-id="${cred.id}">Edit</button>
                    <button class="btn-icon btn-delete" title="Delete" data-id="${cred.id}">Delete</button>
                </div>
            </div>
            <div class="credential-username">${escapeHtml(cred.username)}</div>
            <div class="credential-password">${maskedPassword}</div>
            <div class="credential-fill">
                <button class="btn btn-sm btn-fill btn-fill-cred" data-id="${cred.id}">
                    Fill Credentials
                </button>
            </div>
        </div>
    `;
}

function attachCardListeners() {
    document.querySelectorAll('.btn-fill-cred').forEach(btn => {
        btn.addEventListener('click', () => fillCredentials(btn.dataset.id));
    });

    document.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => editCredential(btn.dataset.id));
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => deleteCredential(btn.dataset.id));
    });
}

function setupEventListeners() {
    addNewBtn.addEventListener('click', showAddForm);
    cancelBtn.addEventListener('click', hideForm);
    credentialForm.addEventListener('submit', handleFormSubmit);
    togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
}

function showAddForm() {
    formTitle.textContent = 'Add Credentials';
    credentialForm.reset();
    editIdInput.value = '';
    passwordInput.type = 'password';
    togglePasswordBtn.textContent = 'Show';

    listView.classList.add('hidden');
    formView.classList.remove('hidden');
    nameInput.focus();
}

function showEditForm(cred) {
    formTitle.textContent = 'Edit Credentials';
    nameInput.value = cred.name;
    usernameInput.value = cred.username;
    passwordInput.value = cred.password;
    editIdInput.value = cred.id;
    passwordInput.type = 'password';
    togglePasswordBtn.textContent = 'Show';

    listView.classList.add('hidden');
    formView.classList.remove('hidden');
    nameInput.focus();
}

function hideForm() {
    formView.classList.add('hidden');
    listView.classList.remove('hidden');
    credentialForm.reset();
    renderCredentials();
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const name = nameInput.value.trim();
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const editId = editIdInput.value;

    if (!name || !username || !password) {
        showStatus('Please fill in all fields', 'error');
        return;
    }

    if (editId) {
        const index = credentials.findIndex(c => c.id === editId);
        if (index !== -1) {
            credentials[index] = { ...credentials[index], name, username, password };
        }
    } else {
        credentials.push({
            id: generateId(),
            name,
            username,
            password
        });
    }

    const saved = await saveCredentials();
    if (saved) {
        showStatus(editId ? 'Credentials updated!' : 'Credentials saved!', 'success');
        hideForm();
    } else {
        showStatus('Failed to save credentials', 'error');
    }
}

function togglePasswordVisibility() {
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        togglePasswordBtn.textContent = 'Hide';
    } else {
        passwordInput.type = 'password';
        togglePasswordBtn.textContent = 'Show';
    }
}

function editCredential(id) {
    const cred = credentials.find(c => c.id === id);
    if (cred) {
        showEditForm(cred);
    }
}

async function deleteCredential(id) {
    if (!confirm('Are you sure you want to delete this credential?')) {
        return;
    }

    credentials = credentials.filter(c => c.id !== id);
    const saved = await saveCredentials();

    if (saved) {
        showStatus('Credentials deleted', 'success');
        renderCredentials();
    } else {
        showStatus('Failed to delete credentials', 'error');
    }
}

async function fillCredentials(id) {
    const cred = credentials.find(c => c.id === id);
    if (!cred) {
        showStatus('Credential not found', 'error');
        return;
    }

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab || !tab.id) {
            showStatus('No active tab found', 'error');
            return;
        }

        const response = await chrome.tabs.sendMessage(tab.id, {
            action: 'fillCredentials',
            username: cred.username,
            password: cred.password
        });

        if (response && response.success) {
            showStatus('Credentials filled!', 'success');
            setTimeout(() => window.close(), 800);
        } else {
            showStatus(response?.message || 'Could not find form fields', 'error');
        }
    } catch (error) {
        console.error('Fill error:', error);
        showStatus('Failed to fill. Refresh the page and try again.', 'error');
    }
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.classList.remove('hidden');

    setTimeout(() => {
        statusMessage.classList.add('hidden');
    }, 2500);
}
