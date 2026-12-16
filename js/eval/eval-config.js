/**
 * eval-config.js · Única parte que cambia entre manuales: MANUAL_ID.
 * Manuales válidos: bff-whatsapp-manual | ciudadano-manual | panel-admin-manual
 */
export const EVAL_CONFIG = {
  // URL de la API de correo (server/ → proyecto de Vercel "evaluacion-and-api").
  // Vacía + localhost = modo simulado (no se envía nada). Vacía en producción = el envío falla con un aviso.
  API_URL: 'https://evaluacion-and-api.vercel.app/api/eval',

  // Interruptor del backend. false = SOLO registro de correo corporativo antes del examen:
  // no se envía nada, ni resultado, ni feedbacks, ni "Evalúanos".
  // TODO: poner en true cuando la API de correo esté desplegada y con SMTP configurado (ver README).
  SUBMIT_ENABLED: false,

  // Solo para pruebas en vista previa: direcciones exactas permitidas fuera del dominio. Dejar vacío en producción.
  TEST_EMAILS: [],

  MANUAL_ID: 'ciudadano-manual',

  // Dominio corporativo. Coincidencia exacta (la API lo valida igual, en server/lib/config.js).
  ALLOWED_EMAIL_DOMAINS: ['fna.gov.co']
};

// Siempre rechazados (espejo de Config.gs; la validación del servidor es la que manda).
export const FREE_EMAIL_DOMAINS = [
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.es', 'outlook.com', 'outlook.es',
  'live.com', 'msn.com', 'yahoo.com', 'yahoo.es', 'icloud.com', 'me.com'
];

export const IS_DEV =
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || /[?&]evaldev=1(&|$)/.test(location.search);
