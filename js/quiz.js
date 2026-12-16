/* ============================================================
   Portal Web FNA · quiz.js
   Banco de preguntas + motor de evaluación
   ============================================================ */
(function () {
  "use strict";

  var BANK = [
    {
      type: "single",
      prompt: "¿Qué tecnología usa el frontend del Portal Web FNA?",
      options: [
        { id: "a", text: "Next.js 16 + React 19", correct: true },
        { id: "b", text: "Vue", correct: false },
        { id: "c", text: "Angular", correct: false },
        { id: "d", text: "Svelte", correct: false }
      ],
      explanation: "El frontend (fnaCustomerPortal) está construido con Next.js 16, React 19 y TypeScript, con renderizado SSR/ISR."
    },
    {
      type: "multi",
      prompt: "¿Cuáles son las dos aplicaciones principales del sistema?",
      options: [
        { id: "a", text: "fnaCustomerPortal", correct: true },
        { id: "b", text: "fnaCustomerPortalBackOffice", correct: true },
        { id: "c", text: "fnaMobileApp", correct: false },
        { id: "d", text: "fnaAdminPanel", correct: false }
      ],
      explanation: "El sistema está compuesto por fnaCustomerPortal (frontend Next.js) y fnaCustomerPortalBackOffice (backend Strapi)."
    },
    {
      type: "boolean",
      prompt: "La comunicación entre el frontend y el backend se realiza exclusivamente vía API REST.",
      options: [
        { id: "si", text: "Verdadero", correct: true },
        { id: "no", text: "Falso", correct: false }
      ],
      explanation: "El Portal Web FNA sigue una arquitectura Headless CMS + Frontend SSR, con comunicación exclusivamente vía API REST, sin GraphQL."
    },
    {
      type: "single",
      prompt: "¿Qué versión de Strapi usa el backend?",
      options: [
        { id: "a", text: "4.x", correct: false },
        { id: "b", text: "5.32.0", correct: true },
        { id: "c", text: "6.0", correct: false },
        { id: "d", text: "3.x", correct: false }
      ],
      explanation: "El backend CMS usa Strapi v5.32.0 con TypeScript."
    },
    {
      type: "single",
      prompt: "¿Cuántas páginas web tiene aproximadamente el portal?",
      options: [
        { id: "a", text: "~50", correct: false },
        { id: "b", text: "~90", correct: false },
        { id: "c", text: "~155", correct: true },
        { id: "d", text: "~300", correct: false }
      ],
      explanation: "El análisis del codebase evidencia un sistema de aproximadamente 155 páginas web."
    },
    {
      type: "multi",
      prompt: "¿Cuáles de los siguientes son principios de arquitectura documentados en el manual?",
      options: [
        { id: "a", text: "Separación de capas", correct: true },
        { id: "b", text: "Resiliencia con patrón fallback", correct: true },
        { id: "c", text: "Sin internacionalización", correct: false },
        { id: "d", text: "Tipo seguro con TypeScript estricto", correct: true }
      ],
      explanation: "Los principios incluyen separación de capas, resiliencia (fallback), internacionalización (si tiene, es/en) y tipo seguro con TypeScript estricto."
    },
    {
      type: "boolean",
      prompt: "Si Strapi no está disponible, el frontend usa un archivo JSON de fallback en lugar de fallar.",
      options: [
        { id: "si", text: "Verdadero", correct: true },
        { id: "no", text: "Falso", correct: false }
      ],
      explanation: "El patrón de resiliencia implementa fallback: si Strapi falla, se usan archivos JSON estáticos locales. Las funciones getXxxPageContent() nunca lanzan excepciones."
    },
    {
      type: "single",
      prompt: "¿Qué patrón siguen todas las páginas del portal para obtener su contenido?",
      options: [
        { id: "a", text: "Patrón Singleton", correct: false },
        { id: "b", text: "Patrón Observer", correct: false },
        { id: "c", text: "Patrón Factory", correct: false },
        { id: "d", text: "Patrón de tres funciones (fetch, metadata, getter con fallback)", correct: true }
      ],
      explanation: "El patrón estándar de tres funciones (fetchXxxPage, fetchXxxPageMetadata, getXxxPageContent) se aplica a todas las páginas del portal."
    },
    {
      type: "single",
      prompt: "¿Cuál es el módulo más grande del portal?",
      options: [
        { id: "a", text: "Atención Ciudadana", correct: true },
        { id: "b", text: "Personas", correct: false },
        { id: "c", text: "Empresas", correct: false },
        { id: "d", text: "Transparencia", correct: false }
      ],
      explanation: "Atención Ciudadana es el módulo más grande, con 49 páginas, 48 content types y 42 componentes React."
    },
    {
      type: "single",
      prompt: "¿Cuál es el módulo más pequeño, con 0 componentes React propios?",
      options: [
        { id: "a", text: "Prensa", correct: false },
        { id: "b", text: "Constructoras", correct: true },
        { id: "c", text: "Participa", correct: false },
        { id: "d", text: "Global", correct: false }
      ],
      explanation: "Constructoras tiene solo 2 páginas y reutiliza al 100% componentes de otros módulos (personas/vivienda, personas/ahorro, personas/programas, common)."
    },
    {
      type: "multi",
      prompt: "¿Qué gestiona el módulo Atención Ciudadana?",
      options: [
        { id: "a", text: "PQRS", correct: true },
        { id: "b", text: "Canales de atención", correct: true },
        { id: "c", text: "Educación financiera", correct: true },
        { id: "d", text: "Reporte de aportes de cesantías de empresas", correct: false }
      ],
      explanation: "Atención Ciudadana cubre PQRS, canales de atención, educación financiera, inclusión y más. El reporte de aportes de cesantías pertenece al módulo Empresas."
    },
    {
      type: "boolean",
      prompt: "El módulo Transparencia tiene el 100% de sus páginas integradas con Strapi CMS.",
      options: [
        { id: "si", text: "Verdadero", correct: false },
        { id: "no", text: "Falso", correct: true }
      ],
      explanation: "Solo 4 de las 20 páginas del módulo Transparencia tienen integración con Strapi; las 16 restantes funcionan solo con JSON estático de fallback."
    },
    {
      type: "single",
      prompt: "¿Qué porcentaje de avance tiene el módulo Transparencia según el backlog del proyecto?",
      options: [
        { id: "a", text: "25%", correct: false },
        { id: "b", text: "90%", correct: false },
        { id: "c", text: "53%", correct: true },
        { id: "d", text: "75%", correct: false }
      ],
      explanation: "El módulo Transparencia está en desarrollo activo con un progreso del 53% (17/32 items completados)."
    },
    {
      type: "single",
      prompt: "¿Que plugin personalizado de Strapi implementa trazabilidad de cambios de contenido?",
      options: [
        { id: "a", text: "SEO plugin", correct: false },
        { id: "b", text: "Deep Populate", correct: false },
        { id: "c", text: "Upload Provider", correct: false },
        { id: "d", text: "Audit Trail", correct: true }
      ],
      explanation: "El plugin Audit Trail, desarrollado internamente, proporciona trazabilidad completa de cambios con diff JSON, retención configurable y snapshots."
    },
    {
      type: "multi",
      prompt: "¿Que eventos capturan los lifecycle hooks del plugin Audit Trail?",
      options: [
        { id: "a", text: "beforeUpdate", correct: true },
        { id: "b", text: "afterCreate", correct: true },
        { id: "c", text: "afterUpdate", correct: true },
        { id: "d", text: "afterDelete", correct: true },
        { id: "e", text: "onLogin", correct: false }
      ],
      explanation: "El bootstrap del plugin suscribe strapi.db.lifecycles a beforeUpdate, afterCreate, afterUpdate y afterDelete. El login se detecta por separado en el middleware HTTP."
    },
    {
      type: "boolean",
      prompt: "El plugin Audit Trail genera el diff de cambios usando el estandar RFC 6902.",
      options: [
        { id: "si", text: "Verdadero", correct: true },
        { id: "no", text: "Falso", correct: false }
      ],
      explanation: "El metodo generateDiff() usa fast-json-patch para generar un diff conforme al estandar RFC 6902 (JSON Patch)."
    },
    {
      type: "single",
      prompt: "¿Cada cuánto se ejecuta el cron de limpieza del Audit Trail?",
      options: [
        { id: "a", text: "Diario a las 02:00 UTC", correct: true },
        { id: "b", text: "Cada hora", correct: false },
        { id: "c", text: "Semanal", correct: false },
        { id: "d", text: "Mensual", correct: false }
      ],
      explanation: "El cron de limpieza se programa con node-cron a las 0 2 * * * UTC, es decir, diariamente a las 2 AM UTC."
    },
    {
      type: "single",
      prompt: "¿Cuántos días de retención tiene por defecto el Audit Trail?",
      options: [
        { id: "a", text: "30", correct: false },
        { id: "b", text: "90", correct: true },
        { id: "c", text: "60", correct: false },
        { id: "d", text: "180", correct: false }
      ],
      explanation: "El parámetro retentionDays tiene un valor por defecto de 90 días antes de la purga automática."
    },
    {
      type: "multi",
      prompt: "¿Que sistemas externos consume el Portal Web FNA?",
      options: [
        { id: "a", text: "YouTube", correct: true },
        { id: "b", text: "Google Fonts", correct: true },
        { id: "c", text: "GOV.CO", correct: true },
        { id: "d", text: "Stripe", correct: false }
      ],
      explanation: "El portal integra YouTube (videos embebidos), Google Fonts (tipografías) y GOV.CO (barra gubernamental obligatoria). Stripe no forma parte del sistema."
    },
    {
      type: "boolean",
      prompt: "El frontend del portal usa GraphQL, además de REST, para consumir Strapi.",
      options: [
        { id: "si", text: "Verdadero", correct: false },
        { id: "no", text: "Falso", correct: true }
      ],
      explanation: "Una de las restricciones documentadas es que el sistema usa exclusivamente REST API; todas las queries usan fetchSingle/fetchCollection con populate explícito, sin GraphQL."
    },
    {
      type: "single",
      prompt: "¿Cada cuánto se regenera el contenido con ISR por defecto?",
      options: [
        { id: "a", text: "5 minutos", correct: false },
        { id: "b", text: "15 minutos", correct: false },
        { id: "c", text: "1 hora", correct: true },
        { id: "d", text: "24 horas", correct: false }
      ],
      explanation: "El valor de revalidate = 3600 (1 hora) se usa en la mayoría de los page.tsx del portal, aunque algunas colecciones como boletines usan 300s (5 min)."
    },
    {
      type: "single",
      prompt: "¿Que usuario no-root ejecuta el contenedor del backend Strapi?",
      options: [
        { id: "a", text: "node", correct: false },
        { id: "b", text: "admin", correct: false },
        { id: "c", text: "www-data", correct: false },
        { id: "d", text: "strapi", correct: true }
      ],
      explanation: "El Dockerfile del backend usa el usuario no-root strapi (UID 1001, GID 1001). El frontend, por su parte, usa el usuario nextjs."
    },
    {
      type: "multi",
      prompt: "¿Qué ambientes reconoce el pipeline CD según el sufijo del tag?",
      options: [
        { id: "a", text: "-dev", correct: true },
        { id: "b", text: "-test", correct: true },
        { id: "c", text: "-prod", correct: true },
        { id: "d", text: "-staging", correct: false }
      ],
      explanation: "Los pipelines CD (backend y frontend) reconocen los sufijos -dev, -test y -prod, cada uno con su propio ACR repository y Key Vault."
    },
    {
      type: "boolean",
      prompt: "El NODE_ENV del Dockerfile del backend está configurado como production.",
      options: [
        { id: "si", text: "Verdadero", correct: false },
        { id: "no", text: "Falso", correct: true }
      ],
      explanation: "Esta es en realidad una restricción documentada: NODE_ENV está configurado como development de forma intencional, para habilitar el panel admin de Strapi, lo cual puede afectar el rendimiento en producción."
    },
    {
      type: "single",
      prompt: "¿Qué orquestador se usa para el despliegue en Kubernetes?",
      options: [
        { id: "a", text: "ArgoCD", correct: true },
        { id: "b", text: "Docker Swarm", correct: false },
        { id: "c", text: "Nomad", correct: false },
        { id: "d", text: "Mesos", correct: false }
      ],
      explanation: "Ambas aplicaciones usan ArgoCD para despliegue en Kubernetes con sincronización automática (prune y selfHeal habilitados)."
    },
    {
      type: "single",
      prompt: "¿Qué motor de base de datos usa el sistema en producción?",
      options: [
        { id: "a", text: "MySQL", correct: false },
        { id: "b", text: "PostgreSQL", correct: true },
        { id: "c", text: "MongoDB", correct: false },
        { id: "d", text: "SQLite", correct: false }
      ],
      explanation: "En producción, testing y desarrollo se usa PostgreSQL, gestionado por Azure en los ambientes desplegados."
    },
    {
      type: "multi",
      prompt: "¿Que escaneos realiza Trivy en los pipelines CI?",
      options: [
        { id: "a", text: "Vulnerabilidades de la imagen Docker", correct: true },
        { id: "b", text: "Filesystem", correct: true },
        { id: "c", text: "IaC (infraestructura como código)", correct: true },
        { id: "d", text: "Rendimiento de red", correct: false }
      ],
      explanation: "Trivy escanea la imagen Docker, el filesystem, configuraciones de IaC y secretos. No realiza pruebas de rendimiento de red."
    },
    {
      type: "boolean",
      prompt: "Existen pruebas unitarias automatizadas para los 130+ content types del backend.",
      options: [
        { id: "si", text: "Verdadero", correct: false },
        { id: "no", text: "Falso", correct: true }
      ],
      explanation: "Es una restricción documentada: no se encontraron tests en fnaCustomerPortalBackOffice para los content types. Solo el plugin Audit Trail tiene cobertura de tests (4 archivos, ~145 casos)."
    },
    {
      type: "single",
      prompt: "¿Cuánto tiempo toma aproximadamente ejecutar el seed completo del backend?",
      options: [
        { id: "a", text: "30 segundos", correct: false },
        { id: "b", text: "30 minutos", correct: false },
        { id: "c", text: "2-5 minutos", correct: true },
        { id: "d", text: "2 horas", correct: false }
      ],
      explanation: "El script de seed ejecuta ~150+ funciones de forma secuencial, con un tiempo estimado de 2 a 5 minutos."
    },
    {
      type: "single",
      prompt: "¿Qué framework de UI permite reutilizar componentes entre módulos, como en el caso de Constructoras?",
      options: [
        { id: "a", text: "Angular Material", correct: false },
        { id: "b", text: "Vue Components", correct: false },
        { id: "c", text: "Svelte Kit", correct: false },
        { id: "d", text: "React", correct: true }
      ],
      explanation: "React, con su modelo de componentes, permite que Constructoras reutilice componentes de personas/vivienda, personas/ahorro y personas/programas sin duplicar código."
    }
  ];

  var DOMAIN_THRESHOLD = 70;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function typeLabel(type) {
    if (type === "single") return "Selección única";
    if (type === "multi") return "Selección múltiple";
    return "Sí o no";
  }

  var state = {
    questions: [],
    current: 0,
    answers: [],
    tabExits: 0,
    examActive: false
  };

  var introEl, runnerEl, resultEl, examTopbar;

  function prepareAttempt() {
    var qs = shuffle(BANK).map(function (q) {
      return {
        type: q.type,
        prompt: q.prompt,
        explanation: q.explanation,
        options: shuffle(q.options)
      };
    });
    state.questions = qs;
    state.current = 0;
    state.answers = qs.map(function () { return { locked: false, selectedIds: [], correct: false }; });
    state.tabExits = 0;
  }

  function renderQuestion() {
    var idx = state.current;
    var q = state.questions[idx];
    var ans = state.answers[idx];
    var total = state.questions.length;
    var pct = Math.round(((idx) / total) * 100);

    var optionsHtml = q.options.map(function (opt) {
      var inputType = q.type === "multi" ? "checkbox" : "radio";
      var checked = ans.selectedIds.indexOf(opt.id) !== -1 ? "checked" : "";
      var cls = "quiz-option";
      if (ans.locked) {
        cls += " locked";
        if (opt.correct) cls += " correct";
        else if (checked) cls += " incorrect";
      } else if (checked) {
        cls += " selected";
      }
      return '<li class="' + cls + '" data-opt="' + opt.id + '">' +
        '<input type="' + inputType + '" name="q-opt" id="opt-' + opt.id + '" value="' + opt.id + '" ' + checked + (ans.locked ? " disabled" : "") + " />" +
        '<label for="opt-' + opt.id + '">' + opt.text + "</label></li>";
    }).join("");

    var explainHtml = "";
    if (ans.locked) {
      explainHtml = '<div class="quiz-explain show ' + (ans.correct ? "ok" : "bad") + '">' +
        "<strong>" + (ans.correct ? "Respuesta correcta." : "Respuesta incorrecta.") + "</strong>" + q.explanation + "</div>";
    }

    var confirmBtn = (q.type === "multi" && !ans.locked)
      ? '<button class="btn btn-secondary" id="confirm-answer-btn" type="button" ' + (ans.selectedIds.length ? "" : "disabled") + ">Confirmar respuesta</button>"
      : "";

    runnerEl.innerHTML =
      '<div class="quiz-progress-wrap">' +
        '<div class="quiz-progress-text"><span>Pregunta ' + (idx + 1) + " de " + total + "</span><span>" + pct + "% completado</span></div>" +
        '<div class="quiz-progress-track"><div class="quiz-progress-fill" data-css="width:' + pct + '%"></div></div>' +
      "</div>" +
      '<div class="quiz-card">' +
        '<span class="quiz-type-badge">' + typeLabel(q.type) + "</span>" +
        '<p class="quiz-question">' + q.prompt + "</p>" +
        '<ul class="quiz-options">' + optionsHtml + "</ul>" +
        confirmBtn +
        explainHtml +
        '<div class="quiz-nav">' +
          '<button class="btn btn-secondary" id="prev-btn" type="button" ' + (idx === 0 ? "disabled" : "") + ">Anterior</button>" +
          '<button class="btn btn-primary" id="next-btn" type="button" ' + (ans.locked ? "" : "disabled") + ">" + (idx === total - 1 ? "Finalizar" : "Siguiente") + "</button>" +
        "</div>" +
      "</div>";

    bindQuestionEvents();
  }

  function lockAnswer() {
    var idx = state.current;
    var q = state.questions[idx];
    var ans = state.answers[idx];
    if (ans.locked) return;
    ans.locked = true;
    if (q.type === "multi") {
      var correctIds = q.options.filter(function (o) { return o.correct; }).map(function (o) { return o.id; });
      var selectedSorted = ans.selectedIds.slice().sort();
      var correctSorted = correctIds.slice().sort();
      ans.correct = JSON.stringify(selectedSorted) === JSON.stringify(correctSorted);
    } else {
      var chosen = q.options.find(function (o) { return o.id === ans.selectedIds[0]; });
      ans.correct = !!(chosen && chosen.correct);
    }
    renderQuestion();
  }

  function bindQuestionEvents() {
    var idx = state.current;
    var q = state.questions[idx];
    var ans = state.answers[idx];

    runnerEl.querySelectorAll(".quiz-option input").forEach(function (input) {
      input.addEventListener("change", function () {
        if (ans.locked) return;
        if (q.type === "multi") {
          var id = input.value;
          var pos = ans.selectedIds.indexOf(id);
          if (input.checked && pos === -1) ans.selectedIds.push(id);
          if (!input.checked && pos !== -1) ans.selectedIds.splice(pos, 1);
          renderQuestion();
        } else {
          ans.selectedIds = [input.value];
          lockAnswer();
        }
      });
    });

    var confirmBtn = document.getElementById("confirm-answer-btn");
    if (confirmBtn) confirmBtn.addEventListener("click", lockAnswer);

    var prevBtn = document.getElementById("prev-btn");
    if (prevBtn) prevBtn.addEventListener("click", function () {
      if (state.current > 0) { state.current--; renderQuestion(); }
    });

    var nextBtn = document.getElementById("next-btn");
    if (nextBtn) nextBtn.addEventListener("click", function () {
      if (!state.answers[state.current].locked) return;
      if (state.current < state.questions.length - 1) {
        state.current++;
        renderQuestion();
      } else {
        renderReview();
      }
    });
  }

  function renderReview() {
    var itemsHtml = state.questions.map(function (q, i) {
      var ans = state.answers[i];
      var yourAnswer = ans.selectedIds.map(function (id) {
        var opt = q.options.find(function (o) { return o.id === id; });
        return opt ? opt.text : id;
      }).join(", ");
      var correctAnswer = q.options.filter(function (o) { return o.correct; }).map(function (o) { return o.text; }).join(", ");
      return '<li class="review-item">' +
        '<span class="ri-status ' + (ans.correct ? "ok" : "bad") + '">' + (ans.correct ? "Correcta" : "Incorrecta") + "</span>" +
        '<p class="ri-q">' + (i + 1) + ". " + q.prompt + "</p>" +
        '<p class="ri-ans"><strong>Tu respuesta:</strong> ' + (yourAnswer || "Sin responder") + "</p>" +
        '<p class="ri-ans"><strong>Respuesta correcta:</strong> ' + correctAnswer + "</p>" +
        '<p class="ri-ans">' + q.explanation + "</p>" +
      "</li>";
    }).join("");

    runnerEl.innerHTML =
      '<p class="section-eyebrow">Revisión antes de finalizar</p>' +
      "<h2>Repasa tus respuestas</h2>" +
      '<ul class="review-list">' + itemsHtml + "</ul>" +
      '<div class="quiz-nav" data-css="justify-content:flex-end;">' +
        '<button class="btn btn-primary" id="see-results-btn" type="button">Ver resultados</button>' +
      "</div>";

    document.getElementById("see-results-btn").addEventListener("click", renderResult);
  }

  function levelForScore(pct) {
    if (pct >= 90) return { label: "Excelente dominio", cls: "ok" };
    if (pct >= 80) return { label: "Muy buen dominio", cls: "ok" };
    if (pct >= 70) return { label: "Buen dominio", cls: "ok" };
    if (pct >= 60) return { label: "Dominio básico", cls: "warn" };
    return { label: "Se recomienda repasar", cls: "warn" };
  }

  function ringSvg(pct) {
    var r = 70, c = 2 * Math.PI * r;
    var offset = c - (pct / 100) * c;
    var color = pct >= DOMAIN_THRESHOLD ? "var(--and-success)" : "var(--and-error)";
    return '<svg viewBox="0 0 160 160" width="160" height="160">' +
      '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="var(--and-border)" stroke-width="14"/>' +
      '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="14" ' +
      'stroke-dasharray="' + c + '" stroke-dashoffset="' + offset + '" stroke-linecap="round" ' +
      'transform="rotate(-90 80 80)"/>' +
      '<text x="80" y="88" text-anchor="middle" font-size="30" font-weight="800" fill="var(--and-blue)">' + pct + "%</text>" +
      "</svg>";
  }

  function renderResult() {
    var total = state.answers.length;
    var correct = state.answers.filter(function (a) { return a.correct; }).length;
    var incorrect = total - correct;
    var pct = Math.round((correct / total) * 100);
    var level = levelForScore(pct);
    if (window.ANDEval) window.ANDEval.report({ nota: correct, total: total, aprobado: pct >= DOMAIN_THRESHOLD, items: state.answers.map(function (a, i) { var q = state.questions[i]; var t = function (o) { return o.text; }; return [q.prompt, q.options.filter(function (o) { return a.selectedIds.indexOf(o.id) !== -1; }).map(t), q.options.filter(function (o) { return o.correct; }).map(t), a.correct]; }) }); // [AND-EVAL]

    var exitNote = state.tabExits > 0
      ? '<p class="exit-warning">Se detectaron ' + state.tabExits + " salida(s) de la pestaña durante el intento.</p>"
      : "";

    resultEl.innerHTML =
      '<div class="result-wrap">' +
        '<p class="section-eyebrow">Resultado</p>' +
        "<h2>Evaluación finalizada</h2>" +
        '<div class="result-ring-wrap">' + ringSvg(pct) + "</div>" +
        '<p class="result-level ' + level.cls + '">' + level.label + "</p>" +
        '<div class="result-stats">' +
          '<div class="metric"><strong>' + correct + "</strong><span>Correctas</span></div>" +
          '<div class="metric"><strong>' + incorrect + "</strong><span>Incorrectas</span></div>" +
          '<div class="metric"><strong>' + total + "</strong><span>Preguntas</span></div>" +
        "</div>" +
        exitNote +
        '<div class="quiz-nav" data-css="justify-content:center; gap:14px;">' +
          '<button class="btn btn-secondary" id="retry-btn" type="button">Repetir test</button>' +
          '<button class="btn btn-primary" id="exit-exam-final-btn" type="button">Volver al documento</button>' +
        "</div>" +
      "</div>";

    runnerEl.style.display = "none";
    resultEl.style.display = "block";

    document.getElementById("retry-btn").addEventListener("click", function () {
      startAttempt();
    });
    document.getElementById("exit-exam-final-btn").addEventListener("click", function () {
      exitExamMode(false);
    });
  }

  function beforeUnloadHandler(e) {
    e.preventDefault();
    e.returnValue = "";
  }
  function visibilityHandler() {
    if (document.hidden && state.examActive) state.tabExits++;
  }

  function enterExamMode() {
    document.body.classList.add("exam-mode");
    state.examActive = true;
    window.addEventListener("beforeunload", beforeUnloadHandler);
    document.addEventListener("visibilitychange", visibilityHandler);
    window.scrollTo({ top: 0 });
  }

  function exitExamMode(confirmFirst) {
    if (confirmFirst) {
      var ok = window.confirm("Si sales del examen ahora perderás tu progreso. ¿Deseas salir?");
      if (!ok) return;
    }
    document.body.classList.remove("exam-mode");
    state.examActive = false;
    window.removeEventListener("beforeunload", beforeUnloadHandler);
    document.removeEventListener("visibilitychange", visibilityHandler);
    introEl.style.display = "block";
    runnerEl.style.display = "none";
    resultEl.style.display = "none";
    document.getElementById("evaluacion").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startAttempt() {
    prepareAttempt();
    introEl.style.display = "none";
    resultEl.style.display = "none";
    runnerEl.style.display = "block";
    renderQuestion();
  }

  document.addEventListener("DOMContentLoaded", function () {
    introEl = document.getElementById("quiz-intro");
    runnerEl = document.getElementById("quiz-runner");
    resultEl = document.getElementById("quiz-result");
    examTopbar = document.querySelector(".exam-topbar");

    var totalEl = document.getElementById("quiz-total-questions");
    if (totalEl) totalEl.textContent = String(BANK.length);

    document.getElementById("start-exam-btn").addEventListener("click", function () {
      enterExamMode();
      startAttempt();
    });

    document.getElementById("exit-exam-btn").addEventListener("click", function () {
      exitExamMode(true);
    });
  });
})();
