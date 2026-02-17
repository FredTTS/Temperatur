(function () {
  'use strict';

  const DATA_FILE = 'temperatures.json';
  const STORAGE_KEYS = { token: 'temp_token', owner: 'temp_owner', repo: 'temp_repo' };
  const ROOM_NAMES = ['Rum 1', 'Rum 2', 'Rum 3', 'Rum 4', 'Rum 5', 'Rum 6', 'Rum 7', 'Rum 8'];

  let cachedData = null;
  let cachedSha = null;

  function getSettings() {
    return {
      token: localStorage.getItem(STORAGE_KEYS.token) || '',
      owner: localStorage.getItem(STORAGE_KEYS.owner) || '',
      repo: localStorage.getItem(STORAGE_KEYS.repo) || ''
    };
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.token, settings.token);
    localStorage.setItem(STORAGE_KEYS.owner, settings.owner);
    localStorage.setItem(STORAGE_KEYS.repo, settings.repo);
  }

  function showStatus(elId, message, type) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = message || '';
    el.className = 'status' + (type ? ' ' + type : '');
  }

  async function githubGetFile(owner, repo, path, token) {
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/vnd.github.v3+json', Authorization: 'Bearer ' + token }
    });
    if (res.status === 404) return { content: null, sha: null };
    if (!res.ok) throw new Error('Kunde inte hämta fil: ' + (await res.text()));
    const json = await res.json();
    const content = json.content ? atob(json.content.replace(/\n/g, '')) : '{}';
    return { content, sha: json.sha };
  }

  async function githubPutFile(owner, repo, path, content, sha, token) {
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}`;
    const body = {
      message: 'Uppdatera temperaturlogg',
      content: btoa(unescape(encodeURIComponent(content))),
      sha: sha || undefined
    };
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.github.v3+json',
        Authorization: 'Bearer ' + token
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Kunde inte spara fil: ' + (await res.text()));
    const json = await res.json();
    return json.content ? json.sha : null;
  }

  async function loadData() {
    const { token, owner, repo } = getSettings();
    if (!token || !owner || !repo) return null;
    try {
      const { content, sha } = await githubGetFile(owner, repo, DATA_FILE, token);
      cachedSha = sha;
      cachedData = content ? JSON.parse(content) : {};
      return cachedData;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  async function saveData(data) {
    const { token, owner, repo } = getSettings();
    if (!token || !owner || !repo) throw new Error('Spara inställningar först.');
    const content = JSON.stringify(data, null, 2);
    const newSha = await githubPutFile(owner, repo, DATA_FILE, content, cachedSha, token);
    cachedData = data;
    if (newSha) cachedSha = newSha;
  }

  function renderRoomInputs(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = ROOM_NAMES.map((name, i) => {
      const key = String(i + 1);
      return `<div class="room-row"><span>${name}</span><input type="number" step="0.1" min="-10" max="50" id="room-${key}" placeholder="°C"></div>`;
    }).join('');
  }

  function getRoomValues() {
    const out = {};
    for (let i = 1; i <= 8; i++) {
      const el = document.getElementById('room-' + i);
      const v = el && el.value.trim() !== '' ? parseFloat(el.value) : null;
      if (v !== null && !isNaN(v)) out[String(i)] = v;
    }
    return out;
  }

  function setRoomValues(values) {
    for (let i = 1; i <= 8; i++) {
      const el = document.getElementById('room-' + i);
      if (el) el.value = values[String(i)] != null ? values[String(i)] : '';
    }
  }

  function updateSavedDatesList(data) {
    const list = document.getElementById('saved-dates-list');
    const summary = document.getElementById('data-summary');
    if (!list || !summary) return;
    const dates = Object.keys(data || {}).sort();
    if (!dates.length) {
      summary.textContent = 'Inga sparade dagar än.';
      list.innerHTML = '';
      return;
    }
    summary.textContent = dates.length + ' sparad(e) dagar.';
    list.innerHTML = dates.map(d => `<li>${d}</li>`).join('');
  }

  function initSettings() {
    const s = getSettings();
    const tokenEl = document.getElementById('token');
    const ownerEl = document.getElementById('owner');
    const repoEl = document.getElementById('repo');
    if (tokenEl) tokenEl.value = s.token;
    if (ownerEl) ownerEl.value = s.owner;
    if (repoEl) repoEl.value = s.repo;

    document.getElementById('save-settings').addEventListener('click', async () => {
      const token = document.getElementById('token').value.trim();
      const owner = document.getElementById('owner').value.trim();
      const repo = document.getElementById('repo').value.trim();
      if (!token || !owner || !repo) {
        showStatus('settings-status', 'Fyll i token, användare och repo.', 'error');
        return;
      }
      saveSettings({ token, owner, repo });
      showStatus('settings-status', 'Sparat. Hämtar data...', 'success');
      cachedData = null;
      cachedSha = null;
      const data = await loadData();
      if (data !== null) {
        showStatus('settings-status', 'Inställningar sparade och data hämtad.', 'success');
        updateSavedDatesList(data);
      } else {
        showStatus('settings-status', 'Inställningar sparade. Repot eller filen finns kanske inte än – spara en temperatur så skapas filen.', 'success');
        updateSavedDatesList({});
      }
    });
  }

  function initForm() {
    const entryDate = document.getElementById('entry-date');
    if (!entryDate.value) {
      const today = new Date().toISOString().slice(0, 10);
      entryDate.value = today;
    }

    document.getElementById('submit-entry').addEventListener('click', async () => {
      const date = document.getElementById('entry-date').value.trim();
      if (!date) {
        showStatus('form-status', 'Välj datum.', 'error');
        return;
      }
      const roomValues = getRoomValues();
      if (Object.keys(roomValues).length === 0) {
        showStatus('form-status', 'Fyll i minst en temperatur.', 'error');
        return;
      }
      let data = cachedData;
      if (data === null) data = await loadData();
      if (data === null) {
        showStatus('form-status', 'Spara inställningar och kontrollera token/repo.', 'error');
        return;
      }
      data[date] = roomValues;
      try {
        await saveData(data);
        showStatus('form-status', 'Sparat för ' + date + '.', 'success');
        updateSavedDatesList(data);
        setRoomValues({});
      } catch (e) {
        showStatus('form-status', e.message || 'Kunde inte spara.', 'error');
      }
    });

    function onDateChange() {
      const date = entryDate.value.trim();
      if (!date) return;
      (async () => {
        let data = cachedData;
        if (data === null) data = await loadData();
        const existing = data && data[date];
        setRoomValues(existing || {});
        const formHint = document.getElementById('form-hint');
        if (formHint) formHint.textContent = existing ? 'Denna dag har redan sparade värden. Spara igen för att uppdatera.' : '';
      })();
    }
    entryDate.addEventListener('change', onDateChange);
    onDateChange();
  }

  function initExport() {
    document.getElementById('export-excel').addEventListener('click', async () => {
      let data = cachedData;
      if (data === null) data = await loadData();
      if (!data || Object.keys(data).length === 0) {
        showStatus('export-status', 'Ingen data att exportera.', 'error');
        return;
      }
      const dates = Object.keys(data).sort();
      const rows = [['Datum', ...ROOM_NAMES]];
      dates.forEach(d => {
        const row = [d];
        for (let i = 1; i <= 8; i++) row.push(data[d][String(i)] != null ? data[d][String(i)] : '');
        rows.push(row);
      });
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Temperaturer');
      XLSX.writeFile(wb, 'temperaturlogg.xlsx');
      showStatus('export-status', 'Filen laddades ner.', 'success');
    });
  }

  function init() {
    renderRoomInputs('rooms-container');
    initSettings();
    initForm();
    initExport();
    loadData().then(data => updateSavedDatesList(data));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
