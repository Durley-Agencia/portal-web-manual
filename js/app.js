/* ============================================================
   BFF WhatsApp Nest · app.js
   Navegación, riel lateral, buscador, lightbox, acordeón, extras
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- Datos: glosarios ---------------- */
  var GLOSSARY_DOMAIN = [
    ["FNA", "Fondo Nacional del Ahorro. Entidad del Estado colombiano que administra cesantías, ahorro voluntario y crédito de vivienda."],
    ["AVC", "Ahorro Voluntario Contractual. Mecanismo de ahorro programado del FNA."],
    ["AFC", "Ahorro con Fines de Adquisición de Vivienda (también aplica como beneficio tributario)."],
    ["Cesantías", "Prestación social equivalente a un mes de salario por año trabajado, administrada por el FNA para empleados del sector público y afiliados voluntarios."],
    ["Crédito hipotecario", "Crédito de largo plazo para adquisición de vivienda, ofrecido por el FNA en modalidades UVR y pesos."],
    ["UVR", "Unidad de Valor Real. Unidad de cuenta que refleja el poder adquisitivo de la moneda, usada para créditos de vivienda."],
    ["PQRS", "Peticiones, Quejas, Reclamos y Sugerencias. Canal de comunicación ciudadana."],
    ["PILA", "Planilla Integrada de Liquidación de Aportes. Sistema unificado para pago de aportes de seguridad social."],
    ["Mi Casa Propia", "Programa del FNA para facilitar acceso a vivienda propia con subsidios."],
    ["Mi Casa Ya", "Programa del gobierno colombiano para subsidios de vivienda de interés social."],
    ["VIPA", "Vivienda de Interés Prioritario para Ahorradores."],
    ["Leasing habitacional", "Modalidad de financiación de vivienda mediante arriendo con opción de compra."],
    ["Tasa preferencial", "Tasa de interés reducida para créditos hipotecarios de afiliados con ahorro voluntario."],
    ["SAE", "Sociedad de Activos Especiales. Entidad que administra inmuebles incautados."],
    ["GovCo", "Portal del gobierno colombiano (gov.co). Barra superior obligatoria en sitios gubernamentales."],
    ["Rendición de cuentas", "Proceso de transparencia donde la entidad presenta resultados de gestión a la ciudadanía."],
    ["Control social", "Mecanismos de participación ciudadana para vigilar la gestión pública."]
  ];

  var GLOSSARY_TECH = [
    ["SSR", "Server-Side Rendering. Renderizado de páginas en el servidor antes de enviarlas al navegador."],
    ["ISR", "Incremental Static Regeneration. Patrón de Next.js que regenera páginas estáticas en intervalos definidos (revalidate)."],
    ["Headless CMS", "Sistema de gestión de contenido sin frontend acoplado; expone contenido vía API REST o GraphQL."],
    ["Content Type", "Tipo de contenido en Strapi. Puede ser singleType (una sola instancia, ej: página Home) o collectionType (múltiples instancias, ej: artículos de blog)."],
    ["Component (Strapi)", "Estructura de datos reutilizable en Strapi que se embebe dentro de content types. Ej: shared.button, shared.image, page-common.hero-section."],
    ["Dynamic Zone", "Campo de Strapi que permite insertar múltiples tipos de componentes de forma flexible."],
    ["Populate", "Parámetro de la API de Strapi que define qué relaciones y componentes anidados incluir en la respuesta."],
    ["Seed", "Script que crea datos iniciales en la base de datos de Strapi para desarrollo y pruebas."],
    ["Transformer", "Función que convierte la respuesta cruda de Strapi al formato tipado esperado por los componentes React del frontend."],
    ["Query (patrón)", "Función en el frontend que encapsula la llamada a la API de Strapi con su configuración de populate y cache."],
    ["Fallback (JSON)", "Archivo JSON estático en src/content/ que provee datos cuando Strapi no está disponible."],
    ["ArgoCD", "Herramienta de GitOps para despliegue continuo en Kubernetes."],
    ["CSP", "Content Security Policy. Cabecera HTTP que restringe fuentes de contenido para mitigar XSS."],
    ["Design Tokens", "Variables CSS que definen colores, tipografía y espaciado del sistema de diseño. Definidos en src/styles/globals.css."],
    ["i18n", "Internacionalización. Soporte para múltiples idiomas (español e inglés en este sistema)."],
    ["Barrel file", "Archivo index.ts que re-exporta módulos de un directorio para simplificar imports."]
  ];

  function renderAccordionInto(elId, items) {
    var wrap = document.getElementById(elId);
    if (!wrap) return;
    var html = "";
    items.forEach(function (item) {
      html += '<div class="accordion-item" data-search-item="' + item[0] + '">' +
        '<button class="accordion-trigger" aria-expanded="false">' + item[0] +
        ' <svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>' +
        '<div class="accordion-panel"><p>' + item[1] + "</p></div></div>";
    });
    wrap.innerHTML = html;
  }

  function renderGlossary() {
    renderAccordionInto("glossary-domain-accordion", GLOSSARY_DOMAIN);
    renderAccordionInto("glossary-tech-accordion", GLOSSARY_TECH);
  }

  var GLOSSARY = GLOSSARY_DOMAIN.concat(GLOSSARY_TECH);

  /* ---------------- Barra de progreso de lectura ---------------- */
  function updateProgress() {
    var bar = document.getElementById("progress-bar");
    if (!bar) return;
    var scrollTop = window.scrollY || document.documentElement.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + "%";
  }

  /* ---------------- Volver arriba ---------------- */
  function updateBackToTop() {
    var btn = document.getElementById("back-to-top");
    if (!btn) return;
    if (window.scrollY > 500) btn.classList.add("visible");
    else btn.classList.remove("visible");
  }

  /* ---------------- Riel lateral con scroll-spy ---------------- */
  var RAIL_SECTIONS = [
    { id: "inicio", label: "Presentación" },
    { id: "objetivo-alcance", label: "Objetivo y alcance" },
    { id: "definiciones", label: "Definiciones" },
    { id: "arquitectura", label: "Arquitectura" },
    { id: "modulo-home", label: "Módulo Home" },
    { id: "modulo-personas", label: "Módulo Personas" },
    { id: "modulo-empresas", label: "Módulo Empresas" },
    { id: "modulo-prensa", label: "Módulo Prensa" },
    { id: "modulo-participa", label: "Módulo Participa" },
    { id: "modulo-atencion-ciudadana", label: "Atención Ciudadana" },
    { id: "modulo-constructoras", label: "Constructoras" },
    { id: "modulo-transparencia", label: "Transparencia" },
    { id: "modulo-global", label: "Global (Layout)" },
    { id: "plugin-audit-trail", label: "Audit Trail" },
    { id: "despliegue", label: "Despliegue" },
    { id: "supuestos-restricciones", label: "Supuestos y restricciones" },
    { id: "evaluacion", label: "Evaluación" }
  ];

  function buildRail() {
    var railList = document.querySelector("#side-rail ul");
    if (!railList) return;
    var html = "";
    RAIL_SECTIONS.forEach(function (s) {
      html += '<li class="rail-item" data-target="' + s.id + '">' +
        '<a href="#' + s.id + '" aria-label="' + s.label + '"><span class="rail-label">' + s.label + "</span><span class=\"dot\"></span></a></li>";
    });
    railList.innerHTML = html;
  }

  var railItems = [];
  var railSectionEls = [];
  function initScrollSpy() {
    railItems = Array.prototype.slice.call(document.querySelectorAll(".side-rail .rail-item"));
    railSectionEls = RAIL_SECTIONS.map(function (s) { return document.getElementById(s.id); }).filter(Boolean);
  }
  function updateScrollSpy() {
    if (!railSectionEls.length) return;
    var scrollPos = window.scrollY + 140;
    var activeIndex = 0;
    for (var i = 0; i < railSectionEls.length; i++) {
      if (railSectionEls[i].offsetTop <= scrollPos) activeIndex = i;
    }
    railItems.forEach(function (item, i) {
      item.classList.toggle("active", i === activeIndex);
    });
  }

  /* ---------------- Reveal on scroll ---------------- */
  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || !els.length) {
      els.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach(function (el) { observer.observe(el); });
    // Red de seguridad: si algo no se revela en 1.2s, se muestra igual
    setTimeout(function () {
      document.querySelectorAll(".reveal:not(.in-view)").forEach(function (el) {
        el.classList.add("in-view");
      });
    }, 1200);
  }

  /* ---------------- Acordeón (delegado) ---------------- */
  function initAccordion() {
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest(".accordion-trigger");
      if (!trigger) return;
      var panel = trigger.nextElementSibling;
      var expanded = trigger.getAttribute("aria-expanded") === "true";
      trigger.setAttribute("aria-expanded", String(!expanded));
      if (expanded) {
        panel.classList.remove("open");
        panel.style.maxHeight = null;
      } else {
        panel.classList.add("open");
        panel.style.maxHeight = panel.scrollHeight + 40 + "px";
      }
    });
  }

  /* ---------------- Filtro de módulos ---------------- */
  function initFilters() {
    var bar = document.getElementById("modules-filter");
    if (!bar) return;
    bar.addEventListener("click", function (e) {
      var chip = e.target.closest(".filter-chip");
      if (!chip) return;
      bar.querySelectorAll(".filter-chip").forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      var filter = chip.getAttribute("data-filter");
      document.querySelectorAll("#other-modules-accordion .accordion-item").forEach(function (item) {
        var cat = item.getAttribute("data-cat");
        item.style.display = (filter === "all" || filter === cat) ? "" : "none";
      });
    });
  }

  /* ---------------- Lightbox ---------------- */
  function initLightbox() {
    var lightbox = document.getElementById("lightbox");
    var img = document.getElementById("lightbox-img");
    var closeBtn = document.getElementById("lightbox-close");
    if (!lightbox) return;

    function open(src, alt) {
      img.src = src;
      img.alt = alt || "";
      lightbox.classList.add("open");
      closeBtn.focus();
    }
    function close() {
      lightbox.classList.remove("open");
      img.src = "";
    }

    document.addEventListener("click", function (e) {
      var frame = e.target.closest(".diagram-frame");
      if (frame) {
        open(frame.getAttribute("data-lightbox-src"), frame.getAttribute("data-lightbox-alt"));
      }
    });
    document.addEventListener("keydown", function (e) {
      var frame = document.activeElement;
      if (e.key === "Enter" && frame && frame.classList && frame.classList.contains("diagram-frame")) {
        open(frame.getAttribute("data-lightbox-src"), frame.getAttribute("data-lightbox-alt"));
      }
      if (e.key === "Escape" && lightbox.classList.contains("open")) close();
    });
    closeBtn.addEventListener("click", close);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) close();
    });
  }

  /* ---------------- Copiar bloques de código ---------------- */
  function initCopyButtons() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".copy-btn");
      if (!btn) return;
      var pre = btn.parentElement.querySelector("pre");
      var text = pre ? pre.innerText : "";
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () {
          showToast("Código copiado");
        }).catch(function () {
          showToast("No se pudo copiar");
        });
      }
    });
  }

  /* ---------------- Toast ---------------- */
  function showToast(msg) {
    var container = document.getElementById("toast-container");
    if (!container) return;
    var toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = msg;
    container.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add("show"); });
    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.remove(); }, 250);
    }, 1800);
  }

  /* ---------------- Buscador de temas ---------------- */
  var SEARCH_INDEX = [];
  function buildSearchIndex() {
    SEARCH_INDEX = [];
    // Encabezados de sección (h2, h3, h4) con su sección padre
    document.querySelectorAll("main h2, main h3, main h4").forEach(function (h) {
      var section = h.closest(".doc-section");
      if (!section) return;
      var group = section.querySelector("h1, h2") ? section.querySelector("h1, h2").textContent.trim() : "Manual";
      var contextEl = h.nextElementSibling;
      var context = "";
      while (contextEl && contextEl.tagName !== "P" ) {
        contextEl = contextEl.nextElementSibling;
      }
      if (contextEl) context = contextEl.textContent.trim().slice(0, 110);
      SEARCH_INDEX.push({
        title: h.textContent.trim(),
        context: context,
        anchorId: section.id,
        group: "Secciones"
      });
    });
    // Glosario
    GLOSSARY.forEach(function (item) {
      SEARCH_INDEX.push({ title: item[0], context: item[1].slice(0, 110), anchorId: "definiciones", group: "Glosario" });
    });
  }

  function normalize(str) {
    return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function highlight(text, query) {
    if (!query) return text;
    var idx = normalize(text).indexOf(normalize(query));
    if (idx === -1) return text;
    return text.slice(0, idx) + "<mark>" + text.slice(idx, idx + query.length) + "</mark>" + text.slice(idx + query.length);
  }

  var searchResultsEl, searchInputEl, searchOverlayEl;
  var kbIndex = -1;

  function runSearch(query) {
    var resultsWrap = searchResultsEl;
    if (!query) {
      resultsWrap.innerHTML = '<p class="search-empty">Escribe para buscar secciones y términos del glosario.</p>';
      kbIndex = -1;
      return;
    }
    var matches = SEARCH_INDEX.filter(function (item) {
      return normalize(item.title).indexOf(normalize(query)) !== -1 || normalize(item.context).indexOf(normalize(query)) !== -1;
    }).slice(0, 30);

    if (!matches.length) {
      resultsWrap.innerHTML = '<p class="search-empty">Sin resultados para "' + query + '".</p>';
      kbIndex = -1;
      return;
    }

    var groups = {};
    matches.forEach(function (m) {
      groups[m.group] = groups[m.group] || [];
      groups[m.group].push(m);
    });

    var html = "";
    var order = ["Secciones", "Glosario"];
    order.forEach(function (g) {
      if (!groups[g]) return;
      html += '<div class="search-group-label">' + g + "</div>";
      groups[g].forEach(function (m) {
        html += '<button class="search-result" data-anchor="' + m.anchorId + '">' +
          '<span class="sr-title">' + highlight(m.title, query) + "</span>" +
          (m.context ? '<span class="sr-context">' + highlight(m.context, query) + "</span>" : "") +
          "</button>";
      });
    });
    resultsWrap.innerHTML = html;
    kbIndex = -1;
  }

  function openSearch() {
    searchOverlayEl.classList.add("open");
    setTimeout(function () { searchInputEl.focus(); }, 50);
    runSearch("");
    trapFocus(document.getElementById("search-drawer"));
  }
  function closeSearch() {
    searchOverlayEl.classList.remove("open");
    searchInputEl.value = "";
  }

  function trapFocus(container) {
    var focusable = container.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0], last = focusable[focusable.length - 1];
    function handler(e) {
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
    container.addEventListener("keydown", handler);
  }

  function initSearch() {
    searchResultsEl = document.getElementById("search-results");
    searchInputEl = document.getElementById("search-input");
    searchOverlayEl = document.getElementById("search-overlay");
    var openBtn = document.getElementById("open-search");
    var closeBtn = document.getElementById("close-search");

    openBtn.addEventListener("click", function () {
      if (document.body.classList.contains("exam-mode")) return;
      openSearch();
    });
    closeBtn.addEventListener("click", closeSearch);
    searchOverlayEl.addEventListener("click", function (e) {
      if (e.target === searchOverlayEl) closeSearch();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && !document.body.classList.contains("exam-mode")) {
        e.preventDefault();
        openSearch();
      }
      if (e.key === "Escape" && searchOverlayEl.classList.contains("open")) closeSearch();
      if (searchOverlayEl.classList.contains("open")) {
        var results = Array.prototype.slice.call(document.querySelectorAll(".search-result"));
        if (e.key === "ArrowDown" && results.length) {
          e.preventDefault();
          kbIndex = Math.min(kbIndex + 1, results.length - 1);
          results.forEach(function (r, i) { r.classList.toggle("kb-active", i === kbIndex); });
          results[kbIndex].scrollIntoView({ block: "nearest" });
        }
        if (e.key === "ArrowUp" && results.length) {
          e.preventDefault();
          kbIndex = Math.max(kbIndex - 1, 0);
          results.forEach(function (r, i) { r.classList.toggle("kb-active", i === kbIndex); });
          results[kbIndex].scrollIntoView({ block: "nearest" });
        }
        if (e.key === "Enter" && kbIndex >= 0 && results[kbIndex]) {
          results[kbIndex].click();
        }
      }
    });

    searchInputEl.addEventListener("input", function () {
      runSearch(searchInputEl.value.trim());
    });

    searchResultsEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".search-result");
      if (!btn) return;
      var anchor = btn.getAttribute("data-anchor");
      closeSearch();
      var target = document.getElementById(anchor);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ---------------- Salvaguarda para navegación directa por ancla ---------------- */
  function revealHashTarget() {
    if (!location.hash) return;
    var target = document.querySelector(location.hash);
    if (!target) return;
    target.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in-view"); });
    if (target.classList.contains("reveal")) target.classList.add("in-view");
  }

  /* ---------------- Init ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderGlossary();
    buildRail();
    initScrollSpy();
    initReveal();
    initAccordion();
    initFilters();
    initLightbox();
    initCopyButtons();
    initSearch();
    buildSearchIndex();

    document.getElementById("back-to-top").addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("scroll", function () {
      updateProgress();
      updateBackToTop();
      updateScrollSpy();
    }, { passive: true });

    updateProgress();
    updateBackToTop();
    updateScrollSpy();
    revealHashTarget();
    window.addEventListener("hashchange", revealHashTarget);
  });

  window.showToast = showToast;
})();
