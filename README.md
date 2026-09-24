# Manual Técnico Portal Web FNA · Agencia Nacional Digital

Sitio web generado a partir del "Manual Técnico Aplicación Portal Web" (116 páginas), con la identidad visual de la Agencia Nacional Digital (AND). Reutiliza el mismo kit de marca de los tres manuales anteriores.

## Contenido

Documenta la arquitectura, los 9 módulos funcionales (Home, Personas, Empresas, Prensa, Participa, Atención Ciudadana, Constructoras, Transparencia, Global/Layout), el plugin de auditoría Audit Trail, las integraciones, la configuración, el despliegue (Docker, pipelines CI/CD backend y frontend, Kubernetes/ArgoCD) y los supuestos/restricciones del Portal Web público del FNA (Next.js 16 + Strapi 5.32).

## Diagramas incluidos

13 diagramas técnicos reales extraídos del PDF original (C4/Mermaid): arquitectura lógica, componentes del frontend, componentes del backend Strapi, y un diagrama de secuencia por cada uno de los 9 módulos + el plugin de auditoría.

## Ajuste de alcance

La tabla de 50 rutas del módulo Atención Ciudadana (sección 11.3 del documento original) se resumió por submódulo con ejemplos representativos, siguiendo el mismo criterio usado en el manual técnico BFF WhatsApp para su catálogo de más de 50 endpoints.

## Estructura del proyecto

```
index.html          Documento principal (una sola página)
favicon.ico          Icono multi-resolución (16/32/48)
vercel.json          Configuración de despliegue
assets/
  images/            Logo AND, favicons, portada OG
  images/diagramas/  13 diagramas técnicos del manual
  fonts/             Nunito Sans (woff2)
css/
  tokens-and.css     Variables de la identidad visual AND v4
  styles.css         Estilos del sitio y del test de conocimientos
js/
  app.js             Navegación, riel lateral, buscador, lightbox, acordeón
  quiz.js            Banco de preguntas y motor de la evaluación final
```

## Desarrollo local

```
python3 -m http.server 8080
```

## Despliegue en Vercel

```
vercel deploy --prod --yes --scope agencia-nacional-digital
```

## Nota de circulación

Documento de uso interno (arquitectura, variables de entorno, seguridad). Se publica con `meta robots: noindex, nofollow` y debería mantenerse en repositorio privado salvo decisión explícita en contrario.
