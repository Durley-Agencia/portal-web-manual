/* estilos.js · La CSP del sitio (style-src 'self') bloquea atributos style="". Los estilos puntuales van en
   data-css y se aplican por CSSOM, que sí está permitido. Debe cargarse antes que los demás scripts. */
(function () {
  "use strict";
  function apply(el) {
    el.style.cssText = el.getAttribute("data-css");
  }
  function scan(node) {
    if (node.nodeType !== 1) return;
    if (node.hasAttribute("data-css")) apply(node);
    node.querySelectorAll("[data-css]").forEach(apply);
  }
  scan(document.body);
  new MutationObserver(function (records) {
    records.forEach(function (r) { r.addedNodes.forEach(scan); });
  }).observe(document.body, { childList: true, subtree: true });
})();
