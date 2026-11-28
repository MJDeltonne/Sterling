'use strict';

const $ = id => document.getElementById(id);
const enc = new TextEncoder();
const dec = new TextDecoder();
const storageKey = 'sterling-encrypted-notes-v1:' + location.pathname;
const noteIterations = 600000;
let notesMaterial = null;
let unlocked = false;
let dirty = false;
let busy = false;

const from64 = value => Uint8Array.from(atob(value), char => char.charCodeAt(0));
function to64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(''));
}

function material(password) {
  return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
}
function derive(passwordMaterial, salt, iterations) {
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    passwordMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}
async function decrypt(packet, key) {
  const bytes = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: from64(packet.iv) }, key, from64(packet.data)
  );
  return dec.decode(bytes);
}

async function readNotes(packet) {
  if (![1, 2].includes(packet.version)) throw new Error('version');
  const salt = from64(packet.salt);
  if (salt.length !== 16) throw new Error('salt');
  return decrypt(packet, await derive(notesMaterial, salt, noteIterations));
}

async function encryptNotes(text) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(notesMaterial, salt, noteIterations);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
  return { version: 2, salt: to64(salt), iv: to64(iv), data: to64(data) };
}

function message(text) { $('noteStatus').textContent = text; }
function setNotesAvailable(available) {
  $('notes').disabled = !available;
  $('save').disabled = !available;
}
function clearPasswords() {
  $('password').value = '';
  $('notesPassword').value = '';
}

$('open').onclick = () => {
  if (unlocked) {
    $('private').scrollIntoView();
    return;
  }
  $('gate').hidden = false;
  $('gate').scrollIntoView();
  $('password').focus();
};
$('cancel').onclick = () => {
  if (busy) return;
  $('gate').hidden = true;
  clearPasswords();
  $('loginStatus').textContent = '';
};

$('unlock').onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  $('submit').disabled = true;
  $('loginStatus').textContent = 'Ouverture du dossier…';

  try {
    if (!window.isSecureContext || !globalThis.crypto?.subtle) throw new Error('https');
    const dossierPassword = $('password').value;
    const notebookPassword = $('notesPassword').value || dossierPassword;
    clearPasswords();

    const response = await fetch('vault.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('network');
    const vault = await response.json();
    const dossierKey = await derive(await material(dossierPassword), from64(vault.salt), vault.iterations);
    let html;
    try { html = await decrypt(vault, dossierKey); }
    catch { throw new Error('password'); }

    notesMaterial = await material(notebookPassword);
    $('notes').value = '';
    setNotesAvailable(true);
    dirty = false;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const packet = JSON.parse(saved);
        $('notes').value = await readNotes(packet);
        if (packet.version === 1) {
          localStorage.setItem(storageKey, JSON.stringify(await encryptNotes($('notes').value)));
        }
      }
      message('Carnet prêt. Les notes restent dans ce navigateur.');
    } catch {
      setNotesAvailable(false);
      message('Carnet indisponible. Exporte la sauvegarde existante, puis rouvre le dossier avec le mot de passe du carnet d’origine.');
    }

    $('dossier').innerHTML = html;
    unlocked = true;
    $('loginStatus').textContent = '';
    $('gate').hidden = true;
    $('public').hidden = true;
    $('private').hidden = false;
    $('open').textContent = 'Dossier ouvert';
    window.scrollTo(0, 0);
  } catch (error) {
    notesMaterial = null;
    clearPasswords();
    $('loginStatus').textContent = error.message === 'password'
      ? 'Mot de passe incorrect ou dossier altéré.'
      : error.message === 'https'
        ? 'Ouvre le site en HTTPS ou sur localhost.'
        : 'Le dossier ne peut pas être chargé. Vérifie la présence de vault.json.';
  } finally {
    busy = false;
    $('submit').disabled = false;
  }
};

$('notes').oninput = () => {
  dirty = true;
  message('Modifications non enregistrées.');
};

async function save() {
  if (!unlocked || $('notes').disabled || busy) return false;
  busy = true;
  try {
    const text = $('notes').value;
    localStorage.setItem(storageKey, JSON.stringify(await encryptNotes(text)));
    dirty = $('notes').value !== text;
    message(dirty ? 'D’autres modifications restent à enregistrer.' : 'Notes enregistrées et chiffrées.');
    return !dirty;
  } catch {
    message('Enregistrement impossible. Exporte une sauvegarde chiffrée.');
    return false;
  } finally {
    busy = false;
  }
}

$('save').onclick = save;
function download(json) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sterling-notes-' + new Date().toISOString().slice(0, 10) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('export').onclick = async () => {
  if (!unlocked || busy) return;
  busy = true;
  try {
    if ($('notes').disabled) {
      const raw = localStorage.getItem(storageKey);
      if (raw) download(raw);
      else {
        message('Aucune sauvegarde existante.');
        return;
      }
    } else {
      download(JSON.stringify(await encryptNotes($('notes').value), null, 2));
    }
    message('Sauvegarde chiffrée exportée. Conserve le mot de passe du carnet.');
  } catch {
    message('Export impossible. Réessaie avant de fermer.');
  } finally {
    busy = false;
  }
};

$('import').onchange = async event => {
  const input = event.target;
  const file = input.files[0];
  input.value = '';
  if (!file || !unlocked || busy) return;
  busy = true;
  try {
    const packet = JSON.parse(await file.text());
    const text = await readNotes(packet);
    if (!confirm('Remplacer les notes de cet appareil par cette sauvegarde ?')) return;
    const current = packet.version === 1 ? await encryptNotes(text) : packet;
    localStorage.setItem(storageKey, JSON.stringify(current));
    $('notes').value = text;
    setNotesAvailable(true);
    dirty = false;
    message('Sauvegarde importée et enregistrée.');
  } catch {
    message('Import impossible. Vérifie le fichier et le mot de passe du carnet. Les notes existantes sont conservées.');
  } finally {
    busy = false;
  }
};

function lock() {
  unlocked = false;
  notesMaterial = null;
  $('dossier').replaceChildren();
  $('notes').value = '';
  setNotesAvailable(true);
  dirty = false;
  $('private').hidden = true;
  $('public').hidden = false;
  $('open').textContent = 'Espace personnel';
  window.scrollTo(0, 0);
}

$('lock').onclick = async () => {
  if (busy) return;
  if (!dirty || await save()) lock();
};
$('discard').onclick = () => {
  if (!busy && (!dirty || confirm('Abandonner les modifications non enregistrées ?'))) lock();
};
window.addEventListener('beforeunload', event => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});
