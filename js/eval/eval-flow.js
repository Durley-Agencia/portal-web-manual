/**
 * eval-flow.js · Orquestador: registro → fin del examen → feedback del examen → "Evalúanos" → fin.
 *
 * Se integra con quiz.js solo mediante tres hooks sobre window.ANDEval:
 *   beforeStart(cb)        al pulsar "Comenzar la evaluación": pide registro y luego llama cb
 *   onAttemptStart()       al iniciar cada intento (también "Repetir test"): crea un attemptId nuevo
 *   onExamFinished(result) al mostrar el resultado: {nota,total,porcentaje,aprobado,respuestas[]}
 */
import { EVAL_CONFIG, IS_DEV } from './eval-config.js';
import { validateEmail, newUuid, submit, flushQueue } from './eval-api.js';
import * as ui from './eval-ui.js';

const { h } = ui;
const KEY_USER = 'and_eval_user_v1';
const KEY_FLOW = 'and_eval_flow_v1';
const PENDING_STAGES = ['finished', 'exam-sent', 'fb-exam-done']; // el usuario aún debe completar el flujo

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
let running = false;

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

/* ---------------- Configs dinámicas ---------------- */
const configCache = {};
async function loadConfig(name) {
  if (!configCache[name]) {
    configCache[name] = fetch(new URL(name, import.meta.url), { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch((err) => { console.error(`[eval] No se pudo cargar ${name}:`, err); return null; });
  }
  return configCache[name];
}
const FALLBACK_AND = {
  title: 'Ahora evalúanos a nosotros',
  questions: [{ id: 'q1', type: 'scale', style: 'stars', label: '¿Cómo calificas en general esta capacitación?', required: true, min: 1, max: 5 }]
};

/** La API no guarda estado: cada envío lleva la identidad del intento. */
function identity() {
  return { manualId: EVAL_CONFIG.MANUAL_ID, attemptId: flow.attemptId, nombre: flow.payload.nombre, correo: flow.payload.correo };
}

function friendly(res) {
  if (res.network) return 'No pudimos conectarnos. Revisa tu internet e inténtalo de nuevo.';
  return res.message || 'No pudimos completar el envío. Inténtalo de nuevo.';
}

/* ---------------- Registro ---------------- */
function askRegistration({ cancellable, initial }) {
  return new Promise((resolve) => {
    const form = ui.renderRegistration({
      initial,
      validateEmail,
      intro: cancellable ? undefined : 'El servicio no aceptó el correo registrado. Corrígelo para poder enviar tu resultado.',
      onSubmit: async (values) => { user = values; writeStore(KEY_USER, user); ui.hideModal(); resolve(values); return { ok: true }; },
      onCancel: cancellable ? () => { ui.hideModal(); resolve(null); } : null
    });
    ui.showModal({
      title: cancellable ? 'Regístrate para comenzar' : 'Corrige tu correo',
      content: form, dismissible: cancellable, onDismiss: () => resolve(null)
    });
  });
}

/* ---------------- Pasos del flujo ---------------- */
async function stepSendExam() {
  for (;;) {
    ui.showModal({ title: 'Enviando tu resultado', content: ui.statusView('Estamos guardando tu resultado y enviándolo por correo…') });
    const res = await submit('submitExam', flow.payload);
    if (res.ok) { setStage('exam-sent'); return; }

    const emailProblem = res.code === 'INVALID_EMAIL' || res.code === 'DOMAIN_NOT_ALLOWED';
    const choice = await ui.errorChoice({
      title: res.network ? 'Sin conexión' : 'No pudimos enviar tu resultado',
      message: emailProblem ? res.message : friendly(res) + (res.network ? ' Tu resultado quedó guardado en este dispositivo y se reenviará al volver a abrir.' : ''),
      choices: [{ label: 'Reintentar', value: 'retry' }, ...(emailProblem ? [{ label: 'Corregir mi correo', value: 'fix' }] : [])]
    });
    if (choice === 'fix') {
      const v = await askRegistration({ cancellable: false, initial: user || {} });
      flow.payload = { ...flow.payload, nombre: v.nombre, correo: v.correo };
      writeStore(KEY_FLOW, flow);
    }
  }
}

async function stepExamFeedback() {
  const cfg = (await loadConfig('feedback-exam.config.json')) || { title: 'Evaluación del examen', questions: [] };
  const questions = cfg.questions || [];

  if (!questions.length) {
    // TODO: preguntas de feedback del examen pendientes de definir (frontend-module/feedback-exam.config.json).
    if (IS_DEV) {
      console.warn('[eval] Preguntas de feedback pendientes de definir (feedback-exam.config.json está vacío).');
      ui.toast('Preguntas de feedback pendientes de definir', { type: 'warn' });
    }
    setStage('fb-exam-done'); // sin preguntas no hay nada que enviar
    return;
  }

  await new Promise((resolve) => {
    const form = ui.renderQuestionnaire({
      config: cfg,
      submitLabel: 'Enviar evaluación del examen',
      onSubmit: async (respuestas) => {
        const res = await submit('submitExamFeedback', { ...identity(), respuestas });
        if (!res.ok) return { ok: false, message: friendly(res) };
        setStage('fb-exam-done');
        resolve();
        return { ok: true };
      }
    });
    ui.showModal({ title: cfg.title || 'Evaluación del examen', content: form });
  });
}

async function stepNotice() {
  const msg = `Tu resultado fue enviado a ${user.correo} y a Capacitaciones. ¡Ahora cuéntanos cómo lo hicimos!`;
  ui.toast(msg, { type: 'success', duration: 9000 });
  await new Promise((resolve) => {
    const cta = h('button', { type: 'button', class: 'btn btn-primary eval-cta', text: 'Ahora evalúanos a nosotros', onclick: resolve });
    ui.showModal({
      title: '¡Resultado enviado!',
      content: h('div', {}, h('p', { class: 'eval-lead', role: 'status', text: msg }), h('div', { class: 'eval-actions' }, cta)),
      focus: cta
    });
  });
}

async function stepAndFeedback() {
  const cfg = (await loadConfig('feedback-and.config.json')) || FALLBACK_AND;
  await new Promise((resolve) => {
    const form = ui.renderQuestionnaire({
      config: cfg,
      submitLabel: 'Enviar mi evaluación',
      onSubmit: async (respuestas) => {
        const res = await submit('submitAndFeedback', { ...identity(), respuestas });
        if (!res.ok) return { ok: false, message: friendly(res) };
        resolve();
        return { ok: true };
      }
    });
    ui.showModal({ title: cfg.title || 'Ahora evalúanos a nosotros', content: form });
  });
}

function finish() {
  writeStore(KEY_FLOW, null);
  flow = { ...flow, stage: 'and-done' };
  syncUnloadGuard();
  ui.hideModal();
  ui.toast('¡Gracias por evaluarnos! Tu opinión nos ayuda a mejorar.', { type: 'success' });
  const heading = document.querySelector('#quiz-result h2');
  if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus(); }
}

async function runFlow() {
  if (running) return;
  running = true;
  try {
    if (flow.stage === 'finished') await stepSendExam();
    if (flow.stage === 'exam-sent') await stepExamFeedback();
    if (flow.stage === 'fb-exam-done') { await stepNotice(); await stepAndFeedback(); }
    finish();
  } catch (err) {
    console.error('[eval] Error en el flujo:', err);
    ui.hideModal();
    ui.toast('Ocurrió un error inesperado. Recarga la página para continuar.', { type: 'error' });
  } finally {
    running = false;
  }
}

/* ---------------- Hooks públicos para quiz.js ---------------- */
async function beforeStart(startCb) {
  if (!user) {
    const v = await askRegistration({ cancellable: true, initial: {} });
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
  runFlow();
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
    runFlow();
  } else if (saved) {
    writeStore(KEY_FLOW, null); // examen sin terminar: se descarta (el progreso del examen no se conserva)
  }
})();
