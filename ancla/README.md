# Ancla

Voluntariado para jóvenes en Madrid. Web estática generada con `node src/build.mjs` (sin dependencias).

- Proyecto de Vercel propio con carpeta raíz `ancla`. Dominio: ancla.metodokiru.es.
- Fichas a mano: `data/fichas.json`. Fichas del formulario de entidades: hoja de Google, casilla «Publicar».
  La hoja se lee en cada despliegue; las aprobadas después salen en la portada al momento.
  Su página propia (la que indexa Google) aparece en el siguiente despliegue.
- Contacto de privacidad: variable de entorno `ANCLA_CONTACTO` en Vercel.
