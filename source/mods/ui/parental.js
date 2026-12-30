const key = 'tt.parental.v1';
let active = false;

async function derive(pin, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: new Uint8Array(salt), iterations: 100000, hash: 'SHA-256'
  }, material, 256);
  return Array.from(new Uint8Array(bits)).join('.');
}

export async function checkPin(pin, storage, create = false) {
  if (!/^[0-9]{4}$/.test(pin)) throw Error('PIN inválido');
  const saved = storage.getItem(key);
  if (saved === null) {
    if (!create) return false;
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
    storage.setItem(key, JSON.stringify({salt, hash: await derive(pin, salt), tries: 0}));
    return true;
  }
  const record = JSON.parse(saved);
  if (record.until > Date.now()) throw Error('Aguarde 30 segundos');
  const ok = await derive(pin, record.salt) === record.hash;
  record.tries = ok ? 0 : record.tries + 1;
  if (record.tries >= 5) {
    record.until = Date.now() + 30000;
    record.tries = 0;
  }
  storage.setItem(key, JSON.stringify(record));
  return ok;
}

export function requirePin(open) {
  if (active) return;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483647;background:#101626;color:white;text-align:center;padding-top:16vh;font:4vh sans-serif;line-height:1.7;white-space:pre';
  document.body.appendChild(panel);
  active = true;
  let input = '', first = '', cursor = 1, busy = false, setup;
  try { setup = localStorage.getItem(key) === null; } catch (_) { setup = false; }
  function draw(error = '') {
    const title = setup ? (first ? 'Confirme o PIN' : 'Crie um PIN de 4 dígitos') : 'Digite o PIN';
    panel.textContent = 'TizenTube  •  Configurações\n' + title + '\n' +
      '● '.repeat(input.length) + '○ '.repeat(4-input.length) + '\n\n' +
      Array.from('0123456789', (d,i) => i === cursor ? '['+d+']' : ' '+d+' ').join(' ') +
      '\n◀ ▶  Escolher     OK  Inserir     Voltar  Apagar ou sair\n' + error;
  }
  function close() {
    window.removeEventListener('keydown', handle, true);
    panel.remove();
    active = false;
  }
  async function handle(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (busy || e.repeat) return;
    const k = e.keyCode;
    if ([8,27,10009,461].includes(k)) {
      if (!input) return close();
      input = input.slice(0,-1);
    } else if (k === 37 || k === 39) cursor = (cursor + (k === 37 ? 9 : 1)) % 10;
    else if (k === 13) input += cursor;
    else if (k >= 48 && k <= 57) input += k - 48;
    else return;
    draw();
    if (input.length !== 4) return;
    const pin = input;
    input = '';
    if (setup && !first) { first = pin; return draw(); }
    if (setup && pin !== first) { first = ''; return draw('Os PINs não coincidem'); }
    busy = true;
    let ok;
    try { ok = await checkPin(pin, localStorage, setup); }
    catch (err) { return draw(err.message === 'Aguarde 30 segundos' ? err.message : 'PIN indisponível nesta TV'); }
    finally { busy = false; }
    if (!ok) return draw('PIN incorreto');
    close();
    open();
  }
  window.addEventListener('keydown', handle, true);
  draw();
}
