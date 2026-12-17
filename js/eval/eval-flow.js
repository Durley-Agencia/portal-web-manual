/**
 * eval-flow.js · registro → fin del examen → «Evalúanos» (otra pestaña) → listo.
 * El examen NO se envía al terminar: viaja a la página de evaluación, que manda examen y evaluación juntos.
 *
 * Se integra con los motores de examen mediante window.ANDEval:
 *   beforeStart(cb)        pide registro y luego llama cb
 *   onAttemptStart()       al iniciar cada intento (también "Repetir test"): crea un attemptId nuevo
 *   onExamFinished(result) al mostrar el resultado: {nota,total,porcentaje,aprobado,respuestas[]}
 *   report(...)            lo mismo en una sola llamada, para los sitios con registro.js
 */
import { EVAL_CONFIG, IS_DEV } from './eval-config.js';
import { validateEmail, newUuid, flushQueue } from './eval-api.js';
import * as ui from './eval-ui.js';

const { h } = ui;
const KEY_USER = 'and_eval_user_v1';
const KEY_FLOW = 'and_eval_flow_v1';
const PENDING_STAGES = ['finished']; // falta la evaluación: el resultado aún no se ha enviado

/* ---------------- Almacenamiento (sessionStorage con respaldo en memoria) ---------------- */
const mem = {};
function readStore(key) {
  try { const raw = sessionStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return mem[key] ?? null; }
}
function writeStore(key, value) {
  mem[key] = value;
  try { value == null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ }
}

/* ---------------- Estado ---------------- */
let user = readStore(KEY_USER);  // { nombre, correo } — fijo una vez iniciado el examen
let flow = null;                 // { attemptId, stage, payload, mailPending }

function setStage(stage, extra = {}) {
  flow = { ...flow, ...extra, stage };
  writeStore(KEY_FLOW, flow);
  syncUnloadGuard();
}

function beforeUnload(e) { e.preventDefault(); e.returnValue = ''; }
let guarded = false;
function syncUnloadGuard() {
  const need = !!flow && PENDING_STAGES.includes(flow.stage);
  if (need && !guarded) window.addEventListener('beforeunload', beforeUnload);
  if (!need && guarded) window.removeEventListener('beforeunload', beforeUnload);
  guarded = need;
}

/** Identidad del intento; la página de evaluación la devuelve al servidor junto con el resultado. */
function identity() {
  return { manualId: EVAL_CONFIG.MANUAL_ID, attemptId: flow.attemptId, nombre: flow.payload.nombre, correo: flow.payload.correo };
}

/* ---------------- Registro ---------------- */
function askRegistration() {
  return new Promise((resolve) => {
    const form = ui.renderRegistration({
      initial: {},
      validateEmail,
      onSubmit: async (values) => { user = values; writeStore(KEY_USER, user); ui.hideModal(); resolve(values); return { ok: true }; },
      onCancel: () => { ui.hideModal(); resolve(null); }
    });
    ui.showModal({ title: 'Regístrate para comenzar', content: form, dismissible: true, onDismiss: () => resolve(null) });
  });
}

/* ---------------- Evaluación obligatoria ---------------- */
function feedbackBase() {
  return EVAL_CONFIG.FEEDBACK_URL || new URL('/evaluanos/', EVAL_CONFIG.API_URL || location.href).href;
}

/* Los datos van en el fragmento (#), que no llega al servidor ni a sus registros. */
function feedbackUrl() {
  const p = flow.payload;
  const json = JSON.stringify({ m: p.manualId, a: p.attemptId, n: p.nombre, c: p.correo,
    x: { nota: p.nota, total: p.total, porcentaje: p.porcentaje, aprobado: p.aprobado, respuestas: p.respuestas } });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return `${feedbackBase()}#d=${btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}

/* Ventana que no se puede cerrar. rel="opener" permite que la página de evaluación avise cuando ya envió. */
function requireFeedback() {
  const cta = h('a', { class: 'btn btn-primary eval-cta', href: feedbackUrl(), target: '_blank', rel: 'opener', text: 'Ahora evalúanos a nosotros' });
  ui.showModal({
    title: 'Falta un paso para finalizar',
    content: h('div', {},
      h('p', { class: 'eval-lead', role: 'status', text: 'Tu resultado todavía no se ha enviado. Completa la evaluación y pulsa «Finalizar»: se enviarán los dos juntos.' }),
      h('p', { class: 'eval-hint', text: 'Se abre en una pestaña nueva. No cierres esta hasta terminar.' }),
      h('div', { class: 'eval-actions' }, cta)),
    focus: cta
  });
}

window.addEventListener('message', (event) => {
  if (event.origin !== new URL(feedbackBase()).origin) return;
  if (event.data?.type !== 'and-eval-done' || flow?.stage !== 'finished' || event.data.attemptId !== flow.attemptId) return;
  setStage('done');
  writeStore(KEY_FLOW, null);
  ui.hideModal();
  ui.toast('¡Listo! Tu resultado y tu evaluación fueron enviados.', { type: 'success', duration: 9000 });
});

/* ---------------- Hooks públicos para quiz.js ---------------- */
async function beforeStart(startCb) {
  if (!user) {
    const v = await askRegistration();
    if (!v) return;            // canceló: el examen no inicia
  }
  startCb();
}

function onAttemptStart() {
  flow = { attemptId: newUuid(), stage: 'started' };
  writeStore(KEY_FLOW, flow);
  syncUnloadGuard();
}

function onExamFinished(result) {
  if (!EVAL_CONFIG.SUBMIT_ENABLED) return; // modo solo-registro: no se envía nada
  if (!flow || flow.stage !== 'started' || !user) return; // evita doble disparo
  const payload = {
    manualId: EVAL_CONFIG.MANUAL_ID,
    attemptId: flow.attemptId,
    nombre: user.nombre,
    correo: user.correo,
    nota: result.nota,
    total: result.total,
    porcentaje: result.porcentaje,
    aprobado: result.aprobado,
    respuestas: result.respuestas,
    fechaHora: new Date().toISOString()
  };
  setStage('finished', { payload });
  requireFeedback();
}

/* Sitios con registro.js: entregan el resultado ya calculado en una sola llamada. items = [pregunta, respuesta, correcta, ¿acertó?] */
function plain(value) {
  const text = [].concat(value ?? []).join(', ');
  return text.replace(/<\/?(?:code|strong|em|b|i|br|span|sub|sup|kbd|p)\b[^>]*>/gi, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').slice(0, 600);
}

function report({ nota, total, aprobado, items = [] }) {
  user = user || readStore(KEY_USER); // registro.js lo guardó después de cargar este módulo
  onAttemptStart();
  onExamFinished({
    nota, total, aprobado, porcentaje: Math.round((nota / total) * 100),
    respuestas: items.map(([pregunta, respuesta, correcta, ok]) => ({ pregunta: plain(pregunta), respuesta: plain(respuesta), correctaTexto: plain(correcta), correcta: !!ok }))
  });
}

window.ANDEval = { beforeStart, onAttemptStart, onExamFinished, report };

/* ---------------- Arranque ---------------- */
(function init() {
  if (!EVAL_CONFIG.ALLOWED_EMAIL_DOMAINS.length) {
    console.warn('[eval] ALLOWED_EMAIL_DOMAINS está vacío (eval-config.js): solo se valida formato + correos gratuitos.');
  }
  if (!EVAL_CONFIG.SUBMIT_ENABLED) {
    console.info('[eval] SUBMIT_ENABLED=false: solo registro de correo; resultado y feedbacks no se envían.');
    return;
  }
  if (!EVAL_CONFIG.API_URL) {
    console.warn('[eval] API_URL está vacío (eval-config.js): ' + (IS_DEV ? 'modo simulado, no se envía nada.' : 'los envíos fallarán.'));
  }
  flushQueue();
  window.addEventListener('online', flushQueue);

  // Recarga a mitad del flujo (después de terminar el examen): se retoma en el paso pendiente.
  const saved = readStore(KEY_FLOW);
  if (saved && PENDING_STAGES.includes(saved.stage) && saved.payload && user) {
    flow = saved;
    syncUnloadGuard();
    requireFeedback();
  } else if (saved) {
    writeStore(KEY_FLOW, null); // examen sin terminar: se descarta (el progreso del examen no se conserva)
  }
})();
