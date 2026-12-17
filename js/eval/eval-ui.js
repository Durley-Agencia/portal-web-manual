/**
 * eval-ui.js · Modales bloqueantes accesibles, toasts, formularios dinámicos.
 * Todo se construye con DOM (textContent); nunca innerHTML ni atributos style (la CSP del sitio los bloquea).
 */

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat()) {
    if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

/* ---------------- Modal ---------------- */

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';
let host = null;

function onKeydown(e) {
  if (!host) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (host.dismissible) { const cb = host.onDismiss; hideModal(); cb?.(); }
    return;
  }
  if (e.key === 'Tab') {
    const items = [...host.modal.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
    if (!items.length) { e.preventDefault(); host.title?.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !host.modal.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !host.modal.contains(document.activeElement))) {
      e.preventDefault(); first.focus();
    }
  }
}

function createHost() {
  const modal = h('div', { class: 'eval-modal', role: 'dialog', 'aria-modal': 'true' });
  // Sin manejador de clic en el fondo: un modal obligatorio no se cierra tocando fuera.
  const overlay = h('div', { class: 'eval-overlay' }, modal);
  document.body.append(overlay);
  const inerted = [...document.body.children].filter((el) => el !== overlay && !el.classList.contains('eval-toast-region') && !el.inert);
  inerted.forEach((el) => { el.inert = true; });
  document.addEventListener('keydown', onKeydown, true);
  host = { overlay, modal, inerted, prevFocus: document.activeElement, dismissible: false, onDismiss: null, title: null };
}

/**
 * Muestra (o reemplaza el contenido de) el modal. Por defecto es BLOQUEANTE: sin Esc ni clic fuera.
 * @param {{title:string, content:Node, dismissible?:boolean, onDismiss?:()=>void, focus?:HTMLElement}} opts
 */
export function showModal({ title, content, dismissible = false, onDismiss = null, focus = null }) {
  if (!host) createHost();
  host.dismissible = dismissible;
  host.onDismiss = onDismiss;
  const titleEl = h('h2', { class: 'eval-title', id: 'eval-modal-title', tabindex: '-1', text: title });
  host.title = titleEl;
  host.modal.replaceChildren(titleEl, content);
  host.modal.setAttribute('aria-labelledby', 'eval-modal-title');
  host.overlay.scrollTop = 0;
  (focus || content.querySelector?.(FOCUSABLE) || titleEl).focus();
}

export function hideModal() {
  if (!host) return;
  document.removeEventListener('keydown', onKeydown, true);
  host.inerted.forEach((el) => { el.inert = false; });
  host.overlay.remove();
  const prev = host.prevFocus;
  host = null;
  if (prev && document.contains(prev)) prev.focus?.();
}

export const isModalOpen = () => host !== null;

/* ---------------- Toasts (aria-live) ---------------- */

let region = null;
function getRegion() {
  if (!region || !document.contains(region)) {
    region = h('div', { class: 'eval-toast-region', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'false' });
    document.body.append(region);
  }
  return region;
}

export function toast(message, { type = 'info', duration = 7000 } = {}) {
  const t = h('div', { class: `eval-toast eval-toast--${type}`, text: message });
  getRegion().append(t);
  requestAnimationFrame(() => t.classList.add('is-visible'));
  setTimeout(() => {
    t.classList.remove('is-visible');
    setTimeout(() => t.remove(), 300);
  }, duration);
}

/* ---------------- Vistas simples ---------------- */

export function statusView(message) {
  return h('div', { class: 'eval-status', role: 'status' },
    h('div', { class: 'eval-spinner', 'aria-hidden': 'true' }),
    h('p', { text: message }));
}

/** Vista de error con botones. Devuelve una promesa con el `value` del botón presionado. */
export function errorChoice({ title, message, choices }) {
  return new Promise((resolve) => {
    const buttons = choices.map((c, i) => h('button', {
      type: 'button', class: `btn ${i === 0 ? 'btn-primary' : 'btn-secondary'}`, text: c.label, onclick: () => resolve(c.value)
    }));
    showModal({
      title,
      content: h('div', {}, h('p', { class: 'eval-error-box', role: 'alert', text: message }), h('div', { class: 'eval-actions' }, buttons)),
      focus: buttons[0]
    });
  });
}

/* ---------------- Formularios ---------------- */

function fieldError(id) { return h('p', { class: 'eval-field-error', id, role: 'alert', hidden: true }); }
function showErr(el, msg) { el.textContent = msg; el.hidden = false; }
function clearErr(el) { el.textContent = ''; el.hidden = true; }

function submitHandler(form, submitBtn, formError, labels, validate, onSubmit) {
  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;               // doble clic / Enter repetido
    clearErr(formError);
    const values = validate();
    if (!values) return;
    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = labels.busy;
    let failed = false;
    try {
      const r = await onSubmit(values);
      if (r && r.ok === false) { failed = true; showErr(formError, r.message || 'No pudimos enviar. Inténtalo de nuevo.'); }
    } catch {
      failed = true;
      showErr(formError, 'No pudimos enviar. Inténtalo de nuevo.');
    } finally {
      busy = false;
      if (form.isConnected) {
        submitBtn.disabled = false;
        submitBtn.textContent = failed ? labels.retry : labels.submit;
        if (failed) formError.scrollIntoView({ block: 'nearest' });
      }
    }
  });
}

/**
 * Registro: nombre + correo.
 * @param {{initial?:{nombre?:string,correo?:string}, validateEmail:Function, onSubmit:Function, onCancel?:Function, intro?:string}} o
 */
export function renderRegistration({ initial = {}, validateEmail, onSubmit, onCancel, intro }) {
  const nameInput = h('input', { type: 'text', id: 'eval-nombre', name: 'nombre', autocomplete: 'name', required: true, maxlength: 120, 'aria-describedby': 'eval-nombre-err', value: initial.nombre || '' });
  const mailInput = h('input', { type: 'email', id: 'eval-correo', name: 'correo', autocomplete: 'email', inputmode: 'email', required: true, maxlength: 254, spellcheck: 'false', autocapitalize: 'off', 'aria-describedby': 'eval-correo-hint eval-correo-err', value: initial.correo || '' });
  const nameErr = fieldError('eval-nombre-err');
  const mailErr = fieldError('eval-correo-err');
  const formError = h('p', { class: 'eval-error-box', role: 'alert', hidden: true });
  const submitBtn = h('button', { type: 'submit', class: 'btn btn-primary', text: 'Registrarme y comenzar' });
  const cancelBtn = onCancel ? h('button', { type: 'button', class: 'btn btn-secondary', text: 'Cancelar', onclick: onCancel }) : null;

  const form = h('form', { class: 'eval-form', novalidate: true },
    h('p', { class: 'eval-lead', text: intro || 'Antes de comenzar, regístrate con tu nombre y tu correo corporativo. Allí enviaremos tu resultado.' }),
    h('div', { class: 'eval-field' }, h('label', { for: 'eval-nombre', text: 'Nombre completo' }), nameInput, nameErr),
    h('div', { class: 'eval-field' },
      h('label', { for: 'eval-correo', text: 'Correo corporativo' }), mailInput,
      h('p', { class: 'eval-hint', id: 'eval-correo-hint', text: 'No se podrá cambiar una vez iniciado el examen.' }), mailErr),
    formError,
    h('div', { class: 'eval-actions' }, submitBtn, cancelBtn));

  submitHandler(form, submitBtn, formError, { busy: 'Registrando…', retry: 'Reintentar', submit: 'Registrarme y comenzar' }, () => {
    clearErr(nameErr); clearErr(mailErr);
    mailInput.removeAttribute('aria-invalid'); nameInput.removeAttribute('aria-invalid');
    const nombre = nameInput.value.replace(/\s+/g, ' ').trim();
    const mail = validateEmail(mailInput.value);
    let bad = null;
    if (nombre.length < 3) { showErr(nameErr, 'Escribe tu nombre completo.'); nameInput.setAttribute('aria-invalid', 'true'); bad = nameInput; }
    if (!mail.ok) { showErr(mailErr, mail.message); mailInput.setAttribute('aria-invalid', 'true'); bad = bad || mailInput; }
    if (bad) { bad.focus(); return null; }
    return { nombre, correo: mail.email };
  }, onSubmit);
  return form;
}

/**
 * Formulario dinámico desde un JSON de preguntas.
 * Tipos: scale (con style:"stars" opcional) | text | choice | multi. Valida `required`.
 * @returns {HTMLFormElement}
 */
export function renderQuestionnaire({ config, submitLabel, onSubmit }) {
  const getters = [];
  let uid = 0;

  const blocks = config.questions.map((q) => {
    const legendId = `evq-${q.id}-legend`;
    const errId = `evq-${q.id}-err`;
    const err = fieldError(errId);
    const required = q.required !== false;
    const legend = h('legend', { id: legendId, class: 'eval-legend' }, q.label,
      required ? h('span', { class: 'eval-req', 'aria-hidden': 'true', text: ' *' }) : h('span', { class: 'eval-opt', text: ' (opcional)' }));
    let control, read, markBad;

    if (q.type === 'scale') {
      const min = Number.isFinite(q.min) ? q.min : 1, max = Number.isFinite(q.max) ? q.max : 5;
      const stars = q.style === 'stars';
      const labels = [];
      const inputs = [];
      for (let v = min; v <= max; v++) {
        const id = `evq-${q.id}-${v}-${uid++}`;
        const input = h('input', { type: 'radio', name: `evq-${q.id}`, id, value: v, class: 'eval-scale-input' });
        const lab = h('label', { for: id, class: stars ? 'eval-star' : 'eval-pill' },
          h('span', { class: 'eval-sr', text: `${v} de ${max}` }),
          h('span', { 'aria-hidden': 'true', text: stars ? '★' : String(v) }));
        inputs.push(input); labels.push(lab);
      }
      const paint = () => {
        const sel = inputs.findIndex((i) => i.checked);
        labels.forEach((l, i) => l.classList.toggle('is-on', stars ? i <= sel : i === sel));
      };
      inputs.forEach((i) => i.addEventListener('change', paint));
      control = h('div', { class: `eval-scale ${stars ? 'is-stars' : ''}` },
        inputs.flatMap((input, i) => [input, labels[i]]));
      if (q.minLabel || q.maxLabel) {
        control = h('div', {}, control, h('div', { class: 'eval-scale-ends', 'aria-hidden': 'true' }, h('span', { text: q.minLabel || '' }), h('span', { text: q.maxLabel || '' })));
      }
      read = () => { const c = inputs.find((i) => i.checked); return c ? Number(c.value) : null; };
      markBad = (bad) => inputs[0].setAttribute('aria-invalid', bad ? 'true' : 'false');
    } else if (q.type === 'text') {
      const ta = h('textarea', { id: `evq-${q.id}-ta`, rows: q.rows || 4, maxlength: 1000, placeholder: q.placeholder || '', 'aria-labelledby': legendId, 'aria-describedby': errId });
      control = ta;
      read = () => ta.value.trim() || null;
      markBad = (bad) => ta.setAttribute('aria-invalid', bad ? 'true' : 'false');
    } else if (q.type === 'choice' || q.type === 'multi') {
      const multi = q.type === 'multi';
      const inputs = (q.options || []).map((opt) => {
        const id = `evq-${q.id}-${uid++}`;
        return { opt, id, input: h('input', { type: multi ? 'checkbox' : 'radio', name: `evq-${q.id}`, id, value: opt }) };
      });
      control = h('div', { class: 'eval-options' },
        inputs.map(({ opt, id, input }) => h('div', { class: 'eval-option' }, input, h('label', { for: id, text: opt }))));
      read = () => {
        const vals = inputs.filter((i) => i.input.checked).map((i) => i.opt);
        if (!vals.length) return null;
        return multi ? vals : vals[0];
      };
      markBad = (bad) => inputs[0]?.input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    } else {
      control = h('p', { class: 'eval-hint', text: `Tipo de pregunta no soportado: ${q.type}` });
      read = () => null; markBad = () => {};
    }

    getters.push({ q, required, read, err, markBad, focusEl: () => control.querySelector('input,textarea') || control });
    const field = h('fieldset', { class: 'eval-q', 'aria-describedby': errId }, legend, control, err);
    const clear = () => { if (read() !== null) { clearErr(err); markBad(false); } };
    field.addEventListener('change', clear);
    field.addEventListener('input', clear);
    if (!q.section) return field;
    return h('div', {}, h('h3', { class: 'eval-section', text: q.section }), q.sectionNote ? h('p', { class: 'eval-hint', text: q.sectionNote }) : null, field);
  });

  const formError = h('p', { class: 'eval-error-box', role: 'alert', hidden: true });
  const submitBtn = h('button', { type: 'submit', class: 'btn btn-primary', text: submitLabel });
  const form = h('form', { class: 'eval-form', novalidate: true },
    config.intro ? h('p', { class: 'eval-lead', text: config.intro }) : null,
    h('p', { class: 'eval-hint', text: 'Los campos con * son obligatorios.' }),
    blocks, formError,
    h('div', { class: 'eval-actions' }, submitBtn));

  submitHandler(form, submitBtn, formError, { busy: 'Enviando…', retry: 'Reintentar envío', submit: submitLabel }, () => {
    let firstBad = null;
    const answers = [];
    for (const g of getters) {
      const val = g.read();
      const missing = g.required && (val == null);
      g.markBad(missing);
      if (missing) { showErr(g.err, 'Esta pregunta es obligatoria.'); firstBad = firstBad || g; } else clearErr(g.err);
      if (val != null) answers.push({ questionId: g.q.id, valor: val });
    }
    if (firstBad) { firstBad.focusEl().focus(); return null; }
    return answers;
  }, onSubmit);
  return form;
}
