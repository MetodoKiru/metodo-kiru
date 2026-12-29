# Ancla

Voluntariado para jóvenes en Madrid. Web estática generada con `node src/build.mjs` (sin dependencias).

- Proyecto de Vercel propio con carpeta raíz `ancla`. Dominio: ancla.metodokiru.es.
- Fichas a mano: `data/fichas.json`. Fichas del formulario de entidades: hoja de Google, casilla «Publicar».
  La hoja se lee en cada despliegue y en el navegador no se llama a nada externo.
- Para que una ficha recién aprobada salga hay que volver a desplegar (Deploy Hook desde la hoja).
- Contacto de privacidad: variable de entorno `ANCLA_CONTACTO` en Vercel.
