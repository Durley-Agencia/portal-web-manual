/**
 * registro.js · Puerta de registro: pide nombre + correo corporativo antes de comenzar el examen.
 * No toca el motor del examen: intercepta (en captura) el clic del botón de inicio de cada sitio
 * y, tras registrarse, vuelve a pulsarlo. No envía ni guarda nada fuera del navegador (sessionStorage).
 */
import { validateEmail } from './eval-api.js';
import { renderRegistration, showModal, hideModal } from './eval-ui.js';

const START_BUTTONS = '#start-exam-btn, #startQuizBtn, #quizStart, #quizStartBtn, #quiz-start-btn, #btnComenzarExamen';
const KEY_USER = 'and_eval_user_v1';
let memory = false;

const registered = () => {
  try { return memory || !!sessionStorage.getItem(KEY_USER); } catch { return memory; }
};

function askRegistration(button) {
  const form = renderRegistration({
    validateEmail,
    intro: 'Antes de comenzar, regístrate con tu nombre y tu correo corporativo.',
    onSubmit: async (user) => {
      memory = true;
      try { sessionStorage.setItem(KEY_USER, JSON.stringify(user)); } catch { /* modo privado */ }
      hideModal();
      button.click();
      return { ok: true };
    },
    onCancel: hideModal
  });
  showModal({ title: 'Regístrate para comenzar', content: form, dismissible: true });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest?.(START_BUTTONS);
  if (!button || registered()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  askRegistration(button);
}, true);
