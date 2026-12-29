// Añade en la portada las fichas aprobadas después del último despliegue.
// Todo el texto entra con textContent: viene de un formulario abierto.
import { desdeHoja, slugify } from './fichas.mjs';

export async function anadirNuevas(api, yaPublicadas) {
  try {
    const datos = await (await fetch(api)).json();
    const lista = document.querySelector('.lista');
    const el = (tag, cls, texto) => { const n = document.createElement(tag); if (cls) n.className = cls; if (texto) n.textContent = texto; return n; };
    for (const fila of datos.oportunidades || []) {
      if (!fila.id || yaPublicadas.includes(fila.id)) continue;
      const f = desdeHoja(fila);
      if (!f) continue;
      const enlace = f.enlaces[0];
      const card = el(enlace ? 'a' : 'div', 'ficha');
      if (enlace) { card.href = enlace.url; card.target = '_blank'; card.rel = 'noopener'; }
      Object.assign(card.dataset, {
        causas: f.causas.join(' '), zona: slugify(f.localidad),
        sinexp: f.sinExperiencia ? '1' : '0', finde: f.dias.includes('findesemana') ? '1' : '0',
        cert: f.daCertificado ? '1' : '0', menores: f.edadMinima && f.edadMinima < 18 ? '1' : '0', puntual: f.puntual ? '1' : '0'
      });
      const etiquetas = el('div', 'etiquetas');
      [f.sinExperiencia && 'Sin experiencia', f.edadMinima ? '+' + f.edadMinima + ' años' : 'Edad por confirmar', f.daCertificado && 'Certificado de horas']
        .filter(Boolean).forEach(t => etiquetas.append(el('span', 'etq', t)));
      card.append(el('h3', '', f.titulo), el('p', 'entidad', f.nombre + ' · ' + f.localidad), etiquetas, el('p', 'res', f.resumen));
      if (enlace) card.append(el('span', 'ver', enlace.texto));
      lista.append(card);
    }
    window.anclaFiltrar?.();
  } catch { /* sin conexión con la hoja: quedan las fichas ya publicadas */ }
}
