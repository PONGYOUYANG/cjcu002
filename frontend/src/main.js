import './styles.css';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { auth } from './firebase.js';
import { api } from './api.js';

const authSection = document.querySelector('#authSection');
const recordSection = document.querySelector('#recordSection');
const logoutBtn = document.querySelector('#logoutBtn');
const loginBtn = document.querySelector('#loginBtn');
const registerBtn = document.querySelector('#registerBtn');
const emailInput = document.querySelector('#emailInput');
const passwordInput = document.querySelector('#passwordInput');
const messageBox = document.querySelector('#messageBox');
const currentUserText = document.querySelector('#currentUserText');
const recordsList = document.querySelector('#recordsList');
const refreshBtn = document.querySelector('#refreshBtn');
const recordForm = document.querySelector('#recordForm');
const resetFormBtn = document.querySelector('#resetFormBtn');
const saveRecordBtn = document.querySelector('#saveRecordBtn');

const fields = {
  id: document.querySelector('#recordIdInput'),
  title: document.querySelector('#titleInput'),
  category: document.querySelector('#categoryInput'),
  date: document.querySelector('#dateInput'),
  duration: document.querySelector('#durationInput'),
  tags: document.querySelector('#tagsInput'),
  content: document.querySelector('#contentInput')
};

function showMessage(text, type = 'info') {
  messageBox.textContent = text;
  messageBox.dataset.type = type;
  messageBox.classList.remove('hidden');
  window.setTimeout(() => messageBox.classList.add('hidden'), 3500);
}

function setLoading(isLoading) {
  loginBtn.disabled = isLoading;
  registerBtn.disabled = isLoading;
  saveRecordBtn.disabled = isLoading;
  refreshBtn.disabled = isLoading;
}

function resetRecordForm() {
  fields.id.value = '';
  fields.title.value = '';
  fields.category.value = '';
  fields.date.value = new Date().toISOString().slice(0, 10);
  fields.duration.value = '';
  fields.tags.value = '';
  fields.content.value = '';
  saveRecordBtn.textContent = '儲存紀錄';
}

function getRecordPayload() {
  return {
    title: fields.title.value,
    category: fields.category.value,
    date: fields.date.value,
    durationMinutes: Number(fields.duration.value || 0),
    tags: fields.tags.value,
    content: fields.content.value
  };
}

function formatTimestamp(timestamp) {
  if (!timestamp) return '';

  if (typeof timestamp.toDate === 'function') {
    return timestamp.toDate().toLocaleString('zh-TW');
  }

  if (typeof timestamp._seconds === 'number') {
    return new Date(timestamp._seconds * 1000).toLocaleString('zh-TW');
  }

  if (typeof timestamp.seconds === 'number') {
    return new Date(timestamp.seconds * 1000).toLocaleString('zh-TW');
  }

  return '';
}

function renderRecords(records) {
  if (!records.length) {
    recordsList.innerHTML = '<p class="empty">目前還沒有紀錄。先新增一筆今天學到的東西。</p>';
    return;
  }

  recordsList.innerHTML = records
    .map((record) => {
      const tags = Array.isArray(record.tags) && record.tags.length
        ? `<div class="tags">${record.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>`
        : '';

      return `
        <article class="record-item" data-id="${record.id}">
          <div class="record-main">
            <div class="record-title-row">
              <h3>${escapeHtml(record.title || '未命名紀錄')}</h3>
              <span>${escapeHtml(record.date || '')}</span>
            </div>
            <p class="muted">${escapeHtml(record.category || 'general')} · ${Number(record.durationMinutes || 0)} 分鐘</p>
            <p>${escapeHtml(record.content || '')}</p>
            ${tags}
            <p class="timestamp">建立時間：${escapeHtml(formatTimestamp(record.createdAt))}</p>
          </div>
          <div class="record-actions">
            <button class="secondary edit-btn" data-id="${record.id}">編輯</button>
            <button class="danger delete-btn" data-id="${record.id}">刪除</button>
          </div>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.edit-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const record = records.find((item) => item.id === button.dataset.id);
      if (!record) return;

      fields.id.value = record.id;
      fields.title.value = record.title || '';
      fields.category.value = record.category || '';
      fields.date.value = record.date || new Date().toISOString().slice(0, 10);
      fields.duration.value = record.durationMinutes || '';
      fields.tags.value = Array.isArray(record.tags) ? record.tags.join(', ') : '';
      fields.content.value = record.content || '';
      saveRecordBtn.textContent = '更新紀錄';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  document.querySelectorAll('.delete-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!confirm('確定要刪除這筆紀錄嗎？')) return;

      try {
        setLoading(true);
        await api.deleteRecord(button.dataset.id);
        showMessage('已刪除紀錄', 'success');
        await loadRecords();
      } catch (error) {
        showMessage(error.message, 'error');
      } finally {
        setLoading(false);
      }
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function loadRecords() {
  const { records } = await api.getRecords();
  renderRecords(records);
}

loginBtn.addEventListener('click', async () => {
  try {
    setLoading(true);
    await signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value);
    showMessage('登入成功', 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
});

registerBtn.addEventListener('click', async () => {
  try {
    setLoading(true);
    await createUserWithEmailAndPassword(auth, emailInput.value, passwordInput.value);
    showMessage('註冊成功', 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
});

logoutBtn.addEventListener('click', async () => {
  await signOut(auth);
  showMessage('已登出', 'success');
});

refreshBtn.addEventListener('click', async () => {
  try {
    setLoading(true);
    await loadRecords();
    showMessage('已重新整理', 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
});

recordForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    setLoading(true);
    const payload = getRecordPayload();

    if (fields.id.value) {
      await api.updateRecord(fields.id.value, payload);
      showMessage('紀錄已更新', 'success');
    } else {
      await api.createRecord(payload);
      showMessage('紀錄已新增', 'success');
    }

    resetRecordForm();
    await loadRecords();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
});

resetFormBtn.addEventListener('click', resetRecordForm);

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    authSection.classList.remove('hidden');
    recordSection.classList.add('hidden');
    logoutBtn.classList.add('hidden');
    currentUserText.textContent = '';
    recordsList.innerHTML = '';
    return;
  }

  authSection.classList.add('hidden');
  recordSection.classList.remove('hidden');
  logoutBtn.classList.remove('hidden');
  currentUserText.textContent = user.email || user.uid;
  resetRecordForm();

  try {
    setLoading(true);
    await loadRecords();
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    setLoading(false);
  }
});
