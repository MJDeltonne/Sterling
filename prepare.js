'use strict';

const { randomBytes, pbkdf2Sync, createCipheriv } = require('node:crypto');
const { readFileSync, writeFileSync, renameSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { createInterface } = require('node:readline/promises');
const { Writable } = require('node:stream');

function buildVault(source, password) {
  if ([...password].length < 14) throw new Error('Utilise au moins 14 caractères.');
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const iterations = 600000;
  const key = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(source), cipher.final(), cipher.getAuthTag()]);
  return {
    version: 1, iterations,
    salt: salt.toString('base64'), iv: iv.toString('base64'), data: data.toString('base64')
  };
}

async function main() {
  if (!process.stdin.isTTY) throw new Error('Lance cette commande dans un terminal interactif.');
  const source = readFileSync(join(__dirname, 'prive-local', 'dossier.html'));
  const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const input = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  let password;
  try {
    process.stdout.write('Mot de passe du dossier (saisie masquée) : ');
    password = await input.question('');
    process.stdout.write('\nConfirmation : ');
    if (password !== await input.question('')) throw new Error('Confirmation différente.');
  } finally {
    input.close();
    process.stdout.write('\n');
  }

  const packet = buildVault(source, password);
  const temporary = join(__dirname, 'site', '.vault-' + randomBytes(8).toString('hex') + '.tmp');
  try {
    writeFileSync(temporary, JSON.stringify(packet) + '\n', { flag: 'wx' });
    renameSync(temporary, join(__dirname, 'site', 'vault.json'));
  } finally {
    rmSync(temporary, { force: true });
  }
  console.log('site/vault.json a été mis à jour.');
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = { buildVault };
