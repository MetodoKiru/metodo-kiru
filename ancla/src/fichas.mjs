// Convierte las filas de la hoja (formulario de entidades) en fichas de Ancla.
// Solo usa los datos públicos que entrega el Apps Script: nunca correo ni teléfono.
import { CAUSAS } from './causas.mjs';

export const norm = t => String(t || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const items = t => String(t || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean);
export const slugify = t => norm(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);

const frase = t => {
  t = String(t || '').trim().replace(/^[.\s]+/, '');
  if (!t) return '';
  if (t === t.toUpperCase() && /[A-ZÁÉÍÓÚ]{4}/.test(t)) t = t.charAt(0) + t.slice(1).toLowerCase();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?)]$/.test(t) ? t : t + '.';
};

export function urlSegura(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(u)) return ''; // un correo no se publica como enlace
  if (!/^https?:\/\//i.test(u) && /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) u = 'https://' + u;
  try { const url = new URL(u); return /^https?:$/.test(url.protocol) ? url.href : ''; } catch { return ''; }
}

const hora = t => {
  const m = String(t || '').match(/(\d{1,2})[:.](\d{2})\s*([ap])?\.?\s*m?/i);
  if (!m) return '';
  let h = +m[1];
  if (m[3]) { const pm = m[3].toLowerCase() === 'p'; if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
  return String(h).padStart(2, '0') + ':' + m[2];
};
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const NOMBRE_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

function horario(o) {
  const idx = items(o.dias).map(d => DIAS.indexOf(norm(d))).filter(i => i >= 0).sort((a, b) => a - b);
  let dias = '';
  if (idx.length === 7) dias = 'De lunes a domingo';
  else if (idx.length > 2 && idx.every((v, i) => i === 0 || v === idx[i - 1] + 1)) dias = 'De ' + NOMBRE_DIA[idx[0]] + ' a ' + NOMBRE_DIA[idx.at(-1)];
  else if (idx.length) dias = idx.map(i => NOMBRE_DIA[i]).join(', ').replace(/^./, c => c.toUpperCase());
  const ini = hora(o.inicio), fin = hora(o.fin);
  const franjas = items(o.franjas).map(f => f.toLowerCase()).join(', ');
  const partes = [dias, ini && fin ? 'de ' + ini + ' a ' + fin : '', franjas ? 'franja: ' + franjas : ''].filter(Boolean);
  return partes.length ? partes.join(', ') + '.' : 'Por confirmar con la entidad.';
}

function causasDe(texto) {
  const t = ' ' + norm(texto) + ' ';
  const out = CAUSAS.filter(c => c.claves.some(k => t.includes(k.length <= 3 ? ' ' + k + ' ' : k))).map(c => c.slug);
  return out.length ? out : ['inclusion-social'];
}

export function desdeHoja(o) {
  const nombre = (o.nombre || o.nombreLegal || '').trim();
  if (!nombre) return null;
  const dias = items(o.dias).map(norm);
  const tags = new Set();
  if (dias.some(d => DIAS.slice(0, 5).includes(d))) tags.add('entresemana');
  if (dias.includes('viernes')) tags.add('viernes');
  if (dias.some(d => d === 'sabado' || d === 'domingo')) tags.add('findesemana');
  if (!dias.length || items(o.franjas).some(f => norm(f) === 'flexible')) tags.add('flexible');
  const edad = parseInt(o.edadMinima, 10);
  const sinExperiencia = norm(o.experiencia).startsWith('no');
  const docs = items(o.documentacion).filter(d => !norm(d).startsWith('ninguna'));
  const contacto = urlSegura(o.contacto), web = urlSegura(o.web);
  const enlaces = [];
  if (contacto) enlaces.push({ texto: 'Apuntarme', url: contacto, principal: true });
  if (web) enlaces.push({ texto: 'Conocer la entidad', url: web });
  const titulo = (o.titulo || '').trim() || 'Voluntariado';
  const requisitos = [
    edad ? `Tener ${edad} años o más.` : '',
    frase(o.requisitos),
    norm(o.certificadoDelitos).startsWith('si') ? 'Piden el certificado negativo de delitos sexuales' + (o.certificadosDetalle ? ' (' + o.certificadosDetalle.trim() + ').' : '.') : '',
    frase(o.proceso)
  ].filter(Boolean);
  const fecha = String(o.fecha || '').match(/\d{4}-\d{2}-\d{2}/);
  return {
    slug: slugify(nombre + ' ' + titulo + ' ' + (o.localidad || '')),
    jotform: o.id || '',
    nombre,
    titulo,
    localidad: (o.localidad || 'Madrid').trim(),
    causas: causasDe([o.colectivos, o.actividad, o.titulo, o.tareas, o.mision].join(' ')),
    resumen: frase(o.tareas) || frase(o.mision),
    entidad: frase(o.mision),
    horario: horario(o),
    dias: [...tags],
    experiencia: [sinExperiencia ? 'No hace falta.' : (o.experiencia ? frase(o.experiencia) : 'Consulta con la entidad.'),
      norm(o.formacion).startsWith('si') ? 'La entidad te forma antes de empezar' + (o.formacionDetalle ? ': ' + frase(o.formacionDetalle).replace(/^./, c => c.toLowerCase()) : '.') : ''].filter(Boolean).join(' '),
    sinExperiencia,
    compromiso: [o.frecuencia ? frase(o.frecuencia) : '', frase(o.compromiso), o.plazas ? o.plazas + ' plazas.' : ''].filter(Boolean).join(' ') || 'Por confirmar con la entidad.',
    puntual: norm(o.frecuencia).includes('puntual'),
    edadMinima: edad || null,
    requisitos: requisitos.join(' ') || 'Confirma los requisitos con la entidad.',
    certificado: docs.length ? 'Sí: ' + docs.join(', ').toLowerCase() + '.' + (o.condicionesDocumentacion ? ' ' + frase(o.condicionesDocumentacion) : '') : 'Por confirmar con la entidad.',
    daCertificado: docs.length > 0,
    enlaces,
    estado: 'abierta',
    fuente: 'Ficha enviada por la propia entidad.',
    actualizada: fecha ? fecha[0] : ''
  };
}
