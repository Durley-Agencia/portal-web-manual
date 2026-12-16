/**
 * eval-api.js · Validación de correo (espejo del servidor), fetch con reintentos y cola local.
 */
import { EVAL_CONFIG, FREE_EMAIL_DOMAINS, IS_DEV } from './eval-config.js';

const QUEUE_KEY = 'and_eval_queue_v1';
const QUEUE_MAX = 20;
const QUEUE_TTL_MS = 7 * 24 * 3600 * 1000;
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_DELAYS_MS = [700, 1600];

const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,})$/;
export const CORPORATE_EMAIL_MESSAGE = 'Debes usar tu correo corporativo';

export function normalizeEmail(raw) {
  return String(raw ?? '').trim().toLowerCase();
}

/** @returns {{ok:true,email:string}|{ok:false,code:string,message:string}} */
export function validateEmail(raw, allowedDomains = EVAL_CONFIG.ALLOWED_EMAIL_DOMAINS) {
  const email = normalizeEmail(raw);
  const m = email.length <= 254 && !email.includes('..') ? EMAIL_RE.exec(email) : null;
  if (!m) return { ok: false, code: 'INVALID_EMAIL', message: 'Escribe un correo válido.' };
  if ((EVAL_CONFIG.TEST_EMAILS || []).includes(email)) return { ok: true, email };
  const domain = m[1];
  if (FREE_EMAIL_DOMAINS.includes(domain)) {
    return { ok: false, code: 'DOMAIN_NOT_ALLOWED', message: CORPORATE_EMAIL_MESSAGE };
  }
  if (allowedDomains.length) {
    // Coincidencia EXACTA: "evil-dominio.com" no pasa por "dominio.com".
    if (!allowedDomains.some((d) => String(d).trim().toLowerCase() === domain)) {
      return { ok: false, code: 'DOMAIN_NOT_ALLOWED', message: CORPORATE_EMAIL_MESSAGE };
    }
  }
  return { ok: true, email };
}

export function newUuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const networkFail = (message) => ({ ok: false, network: true, code: 'NETWORK', message });

/** Un intento de POST. Devuelve la respuesta JSON del servidor o {network:true}. */
async function postOnce(action, payload) {
  if (!EVAL_CONFIG.API_URL) {
    if (!IS_DEV) return { ok: false, code: 'SERVER_ERROR', message: 'El servicio de evaluación no está configurado.' };
    return mockPost(action, payload);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(EVAL_CONFIG.API_URL, {
      method: 'POST',
      // text/plain evita el preflight CORS.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
      credentials: 'omit',
      signal: ctrl.signal
    });
    if (res.status >= 500) return networkFail('El servicio no está disponible.');
    let data;
    try { data = await res.json(); } catch { return networkFail('El servicio no respondió correctamente.'); }
    if (!data || typeof data.ok !== 'boolean') return networkFail('Respuesta inesperada del servicio.');
    return data;
  } catch {
    return networkFail('No hay conexión con el servicio.');
  } finally {
    clearTimeout(timer);
  }
}

/** Simulación local (solo desarrollo, sin API_URL). localStorage.eval_dev_mock = offline | quota */
async function mockPost(action, payload) {
  console.warn(`[eval] MODO SIMULADO: ${action} no se envió a ningún servidor.`, payload);
  await sleep(500);
  const mode = localStorage.getItem('eval_dev_mock');
  if (mode === 'offline') return networkFail('Simulación sin conexión.');
  if (mode === 'quota' && action !== 'submitExamFeedback') {
    return { ok: false, code: 'QUOTA', saved: true, message: 'Simulación de cuota de correo agotada.' };
  }
  return { ok: true, mock: true };
}

/** POST con reintentos automáticos solo ante fallas de red / 5xx. */
export async function send(action, payload) {
  let res;
  for (let i = 0; i <= RETRY_DELAYS_MS.length; i++) {
    res = await postOnce(action, payload);
    if (!res.network) return res;
    if (i < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[i]);
  }
  return res;
}

/* ---------------- Cola local (localStorage) ---------------- */

function readQueue() {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    return Array.isArray(q) ? q.filter((i) => Date.now() - i.ts < QUEUE_TTL_MS) : [];
  } catch { return []; }
}
function writeQueue(q) {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-QUEUE_MAX))); } catch { /* sin almacenamiento */ }
}
const itemKey = (action, payload) => `${action}:${payload.attemptId}`;

function enqueue(action, payload) {
  const key = itemKey(action, payload);
  const q = readQueue().filter((i) => i.key !== key);
  q.push({ key, action, payload, ts: Date.now() });
  writeQueue(q);
}
function dequeue(action, payload) {
  const key = itemKey(action, payload);
  writeQueue(readQueue().filter((i) => i.key !== key));
}

/**
 * Envía y mantiene la cola: si falla por red queda guardado para reintentar al volver a abrir.
 * El servidor es idempotente por attemptId, así que reenviar es seguro.
 */
export async function submit(action, payload) {
  const res = await send(action, payload);
  if (res.network) enqueue(action, payload);
  else dequeue(action, payload);
  return res;
}

let flushing = false;
/** Reintenta la cola en orden; se detiene ante la primera falla de red. */
export async function flushQueue() {
  if (flushing) return;
  flushing = true;
  try {
    for (const item of readQueue()) {
      const res = await send(item.action, item.payload);
      if (res.network) break;
      if (res.code === 'RATE_LIMIT') break;
      dequeue(item.action, item.payload); // éxito o error definitivo (no tiene sentido reintentar)
    }
  } finally {
    flushing = false;
  }
}
