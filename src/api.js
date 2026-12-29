import { appendFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const BASE = 'https://numerovirtual.net/api/v1';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const input = (n) => (process.env[`INPUT_${n.toUpperCase()}`] || '').trim();

const escape = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
export const mask = (v) => v && console.log(`::add-mask::${escape(v)}`);
export const warn = (m) => console.log(`::warning::${escape(m)}`);

function write(file, name, value) {
  const d = `EOF_${randomUUID()}`;
  appendFileSync(file, `${name}<<${d}\n${value}\n${d}\n`);
}
export const setOutput = (n, v) => write(process.env.GITHUB_OUTPUT, n, v);
export const saveState = (n, v) => write(process.env.GITHUB_STATE, n, v);

export async function api(path, { method = 'GET', body } = {}) {
  const key = input('api-key');
  if (!key) throw new Error('api-key é obrigatório');
  // Só GET é repetido: repetir uma compra poderia cobrar duas vezes.
  const attempts = method === 'GET' ? 3 : 1;
  for (let i = 1; ; i++) {
    let res;
    try {
      res = await fetch(BASE + path, {
        method,
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (e) {
      if (i < attempts) { await sleep(5000 * i); continue; }
      throw new Error(`Erro de rede em ${method} ${path}: ${e.message}`);
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) return data;
    if (i < attempts && (res.status === 429 || res.status >= 500)) { await sleep(10_000 * i); continue; }
    throw new Error(`${method} ${path} falhou: HTTP ${res.status} ${data.error_code || ''}`.trim());
  }
}

export function orderPath(id) {
  if (!/^\d+$/.test(id)) throw new Error('order-id deve ser um número');
  return `/orders/${id}`;
}
