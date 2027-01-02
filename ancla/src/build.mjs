// Ancla: genera la web estática en public/.
// Uso: node src/build.mjs   (Vercel lo ejecuta en cada despliegue)
// Lee las fichas aprobadas de la hoja (Apps Script) y las fichas escritas a mano.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAUSAS, causaPorSlug } from './causas.mjs';
import { desdeHoja, slugify } from './fichas.mjs';
import { GUIAS } from './guias.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'public');
const SITE = 'https://ancla.metodokiru.es';
const API = process.env.ANCLA_API ||
  'https://script.google.com/macros/s/AKfycbyES1MpZ6WAeQ0FIAFdQUjY7tEyLjAFjnWafOvww6WZE_x6SDMOi3L2P69Pt_BQVRKibg/exec';
export const FORM_ENTIDADES = 'https://form.jotform.com/262994875550069';
// Contacto público para privacidad. Se configura en Vercel, no en el código.
const CONTACTO = process.env.ANCLA_CONTACTO || '';
const INDEXNOW_KEY = '7c1e4b0a9d2f4e6a8b3c5d7e9f1a2b3c';
const HOY = new Date().toISOString().slice(0, 10);

const css = fs.readFileSync(path.join(RAIZ, 'src/estilos.css'), 'utf8').replace(/\n/g, '');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#17808a"/><g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="8" r="2.6"/><path d="M16 10.6V25"/><path d="M11.5 14h9"/><path d="M8 18.5c.6 4 3.9 6.5 8 6.5s7.4-2.5 8-6.5"/><path d="M6.6 20.3 8 18.5l2 1.2M25.4 20.3 24 18.5l-2 1.2"/></g></svg>';

// ---------------- Datos ----------------
async function leerHoja() {
  const copia = path.join(RAIZ, 'data/copia-hoja.json');
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    const r = await fetch(API, { signal: ctrl.signal, redirect: 'follow' });
    clearTimeout(t);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const json = await r.json();
    if (!Array.isArray(json.oportunidades)) throw new Error('respuesta sin oportunidades');
    console.log('Hoja: ' + json.oportunidades.length + ' fichas aprobadas');
    return json.oportunidades;
  } catch (e) {
    console.warn('No se pudo leer la hoja (' + e.message + '). Uso la última copia guardada.');
    return JSON.parse(fs.readFileSync(copia, 'utf8')).oportunidades;
  }
}

async function cargarFichas() {
  const manuales = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/fichas.json'), 'utf8')).fichas;
  const deHoja = (await leerHoja()).map(desdeHoja).filter(Boolean);
  // Una ficha escrita a mano manda sobre la de la hoja si comparten envío.
  const ids = new Set(manuales.map(f => f.jotform).filter(Boolean));
  const todas = [...manuales, ...deHoja.filter(f => !f.jotform || !ids.has(f.jotform))];
  const vistos = new Set();
  for (const f of todas) {
    let s = f.slug || slugify(f.nombre + ' ' + f.titulo);
    while (vistos.has(s)) s += '-2';
    vistos.add(s); f.slug = s;
  }
  // Abiertas primero.
  return todas.sort((a, b) => (a.estado === 'completa') - (b.estado === 'completa'));
}

// ---------------- Plantilla ----------------
// Los bloques entran al hacer scroll. Sin JavaScript todo se ve igual.
const REVELAR = `if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.remove('oculto');o.unobserve(e.target)}})},{rootMargin:'0px 0px -40px'});document.querySelectorAll('.seccion h2,.ficha,.causa,.paso,.cta,details').forEach(function(x){if(x.getBoundingClientRect().top>innerHeight){x.classList.add('revela','oculto');o.observe(x)}})}`;

const MENU = [['/', 'Oportunidades'], ['/test', 'Test'], ['/causas', 'Causas'], ['/guias', 'Guías'], ['/entidades', 'Para entidades']];

function pagina({ ruta, titulo, descripcion, cuerpo, jsonld = [], indexar = true, script = '' }) {
  const url = SITE + (ruta === '/' ? '/' : ruta);
  const menu = MENU.map(([h, t]) => `<a href="${h}"${(h === '/' ? ruta === '/' : ruta.startsWith(h)) ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const ld = jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
${indexar ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#17484f">
${ruta === '/' ? '<meta name="google-site-verification" content="_z6owtNnkpHBT8ZhW5IGTlzQLJs2ZdkM8Le7rDQRnvU">\n<meta name="msvalidate.01" content="3A70CBE0A2F73AFBE46EDE93B057E874">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ancla">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>${css}</style>
${ld}
</head>
<body>
<a class="salto" href="#contenido">Saltar al contenido</a>
<header class="barra"><div class="envoltura">
<a class="logo" href="/" aria-label="Ancla, inicio">${LOGO}ancla</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú"><span></span><span></span><span></span></button>
<nav class="menu" id="menu" aria-label="Principal">${menu}</nav>
</div></header>
<main id="contenido">
${cuerpo}
</main>
<footer class="pie"><div class="envoltura">
<div><a class="logo" href="/" aria-label="Ancla, inicio">${LOGO}ancla</a><p>Voluntariado para jóvenes en Madrid. Gratis, sin registro.</p></div>
<div><a href="/causas">Causas</a><a href="/guias">Guías</a><a href="/entidades">Para entidades</a><a href="/sobre">Sobre Ancla</a><a href="/privacidad">Privacidad</a></div>
</div></footer>
<script>document.querySelector('.menu-btn').addEventListener('click',function(){var m=document.getElementById('menu');var a=m.classList.toggle('abierto');this.setAttribute('aria-expanded',a)});${REVELAR}${script}</script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>`;
}

const migas = pasos => {
  const html = '<nav class="migas envoltura" aria-label="Estás en">' + pasos.map(([h, t], i) => i < pasos.length - 1 ? `<a href="${h}">${esc(t)}</a> / ` : `<span>${esc(t)}</span>`).join('') + '</nav>';
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: pasos.map(([h, t], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: SITE + h })) };
  return { html, ld };
};

function etiquetas(f) {
  const e = [];
  if (f.estado === 'completa') e.push('<span class="etq aviso">Plazas completas</span>');
  if (f.sinExperiencia) e.push('<span class="etq">Sin experiencia</span>');
  e.push(`<span class="etq">${f.edadMinima ? '+' + f.edadMinima + ' años' : 'Edad por confirmar'}</span>`);
  if (f.daCertificado) e.push('<span class="etq">Certificado de horas</span>');
  if (f.dias.includes('findesemana')) e.push('<span class="etq">Fin de semana</span>');
  if (f.puntual) e.push('<span class="etq">Puntual</span>');
  return '<div class="etiquetas">' + e.join('') + '</div>';
}

function tarjeta(f) {
  const data = [
    `data-causas="${f.causas.join(' ')}"`,
    `data-zona="${slugify(f.localidad)}"`,
    `data-sinexp="${f.sinExperiencia ? 1 : 0}"`,
    `data-finde="${f.dias.includes('findesemana') ? 1 : 0}"`,
    `data-cert="${f.daCertificado ? 1 : 0}"`,
    `data-menores="${f.edadMinima && f.edadMinima < 18 ? 1 : 0}"`,
    `data-puntual="${f.puntual ? 1 : 0}"`,
    `data-edad="${f.edadMinima || ''}"`,
    `data-dias="${f.dias.join(' ')}"`
  ].join(' ');
  return `<a class="ficha" href="/oportunidades/${f.slug}" ${data}>
<h3>${esc(f.titulo)}</h3>
<p class="entidad">${esc(f.nombre)} · ${esc(f.localidad)}</p>
${etiquetas(f)}
<p class="res">${esc(f.resumen)}</p>
<span class="ver">Ver la ficha</span>
</a>`;
}

const FILTRO_JS = `(function(){var l=document.querySelector('.lista');if(!l)return;var n=document.getElementById('cuenta'),v=document.getElementById('vacio'),sc=document.getElementById('f-causa'),sz=document.getElementById('f-zona'),ch=[].slice.call(document.querySelectorAll('.chip'));function ap(){var k=0;[].slice.call(l.querySelectorAll('.ficha')).forEach(function(x){var ok=(!sc||!sc.value||x.dataset.causas.split(' ').indexOf(sc.value)>-1)&&(!sz||!sz.value||x.dataset.zona===sz.value)&&ch.every(function(b){return b.getAttribute('aria-pressed')!=='true'||x.dataset[b.dataset.f]==='1'});x.hidden=!ok;if(ok)k++});n.textContent=k+(k===1?' oportunidad':' oportunidades');v.classList.toggle('visible',k===0)}ch.forEach(function(b){b.addEventListener('click',function(){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true');ap()})});[sc,sz].forEach(function(s){s&&s.addEventListener('change',ap)});window.anclaFiltrar=ap;ap()})();`;

function bloqueLista(fichas, { conCausa = true } = {}) {
  const zonas = [...new Map(fichas.map(f => [slugify(f.localidad), f.localidad])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const causasUsadas = CAUSAS.filter(c => fichas.some(f => f.causas.includes(c.slug)));
  return `<div class="filtros" role="group" aria-label="Filtrar">
${conCausa ? `<select id="f-causa" aria-label="Causa"><option value="">Todas las causas</option>${causasUsadas.map(c => `<option value="${c.slug}">${esc(c.corto)}</option>`).join('')}</select>` : ''}
<select id="f-zona" aria-label="Zona"><option value="">Toda Madrid</option>${zonas.map(([s, n]) => `<option value="${s}">${esc(n)}</option>`).join('')}</select>
<button class="chip" type="button" aria-pressed="false" data-f="sinexp">Sin experiencia</button>
<button class="chip" type="button" aria-pressed="false" data-f="finde">Fin de semana</button>
<button class="chip" type="button" aria-pressed="false" data-f="cert">Certificado de horas</button>
<button class="chip" type="button" aria-pressed="false" data-f="puntual">Puntual</button>
<button class="chip" type="button" aria-pressed="false" data-f="menores">Menores de 18</button>
</div>
<p class="cuenta" id="cuenta" aria-live="polite">${fichas.length} oportunidades</p>
<div class="lista">${fichas.map(tarjeta).join('\n')}</div>
<div class="vacio" id="vacio">No hay oportunidades con esos filtros todavía. Quita alguno o lee <a href="/guias/voluntariado-menores-de-18-madrid">cómo hacer voluntariado si tienes menos de 18</a>.</div>`;
}

const PREGUNTAS = [
  ['¿Cuánto cuesta?', 'Nada. Ancla es gratis y no pide registrarte. Las entidades tampoco pagan por publicar.'],
  ['¿Puedo hacer voluntariado si tengo menos de 18 años?', 'Sí. Desde los 12 años con autorización de tu familia, y entre 16 y 18 con su consentimiento. Cada entidad decide su edad mínima, que verás en cada ficha.'],
  ['¿Me dan un certificado de horas?', 'Algunas entidades sí. Lo verás marcado como «Certificado de horas» en la ficha. Sirve para el currículum y como prueba de tu experiencia.'],
  ['¿Cómo me apunto?', 'Desde cada ficha vas directo a la web o al canal de la entidad. Ancla no guarda tus datos ni hace de intermediario.'],
  ['¿Necesito experiencia?', 'Muchas oportunidades no la piden y te forman antes de empezar. Usa el filtro «Sin experiencia».']
];

// ---------------- Páginas ----------------
const CINTA = ['Sin experiencia', 'Fines de semana', 'Certificado de horas', 'Ocio inclusivo', 'Acompañar', 'Pozuelo', 'Alcobendas', 'Madrid'].map(t => `<span>${t}</span>`).join('');
function inicio(fichas) {
  const abiertas = fichas.filter(f => f.estado !== 'completa').length;
  const causas = CAUSAS.map(c => [c, fichas.filter(f => f.causas.includes(c.slug)).length]).filter(([, n]) => n);
  const cuerpo = `<section class="portada"><div class="envoltura">
<h1 class="sube">Voluntariado para jóvenes en Madrid</h1>
<p class="gira" aria-label="Ayuda cerca de casa, en fin de semana, sin experiencia o a tu ritmo"><span aria-hidden="true">Ayuda cerca de casa</span><span aria-hidden="true">Ayuda en fin de semana</span><span aria-hidden="true">Ayuda sin experiencia</span><span aria-hidden="true">Ayuda a tu ritmo</span><span aria-hidden="true">Ayuda y aprende</span><span aria-hidden="true">Ayuda cerca de casa</span></p>
<p class="sub">Encuentra dónde ayudar cerca de ti, con tu horario y aunque no tengas experiencia. Gratis y sin registrarte.</p>
<div class="botones"><a class="boton principal" href="/test">Haz el test: 3 preguntas</a><a class="boton claro" href="#oportunidades">Ver oportunidades</a></div>
<div class="datos"><div><strong>${abiertas}</strong>abiertas ahora</div><div><strong>${causas.length}</strong>causas</div><div><strong>0 €</strong>siempre</div></div>
</div></section>
<div class="cinta" aria-hidden="true"><div>${CINTA}${CINTA}</div></div>
<section class="seccion" id="oportunidades"><div class="envoltura">
<h2>Oportunidades</h2>
${bloqueLista(fichas)}
</div></section>
<section class="seccion gris"><div class="envoltura">
<h2>Elige una causa</h2>
<div class="causas">${causas.map(([c, n]) => `<a class="causa" href="/causas/${c.slug}">${esc(c.nombre)}<span>${n} ${n === 1 ? 'oportunidad' : 'oportunidades'}</span></a>`).join('')}</div>
</div></section>
<section class="seccion"><div class="envoltura">
<h2>Cómo funciona</h2>
<div class="pasos">
<div class="paso"><h3>Filtra</h3><p>Por causa, zona, fin de semana o sin experiencia.</p></div>
<div class="paso"><h3>Lee la ficha</h3><p>Horario, edad mínima, requisitos y si dan certificado de horas.</p></div>
<div class="paso"><h3>Escribe a la entidad</h3><p>Desde la ficha vas directo a su web. Sin intermediarios.</p></div>
</div>
</div></section>
<section class="seccion gris"><div class="envoltura">
<h2>Preguntas frecuentes</h2>
${PREGUNTAS.map(([p, r]) => `<details><summary>${esc(p)}</summary><p>${esc(r)}</p></details>`).join('')}
</div></section>
<section class="seccion"><div class="envoltura"><div class="cta"><div><h2>¿Sois una asociación o una ONG?</h2><p>Publicad vuestro voluntariado gratis. Son dos minutos y lo revisamos antes de publicarlo.</p></div><a class="boton" href="/entidades">Publicar voluntariado</a></div></div></section>`;
  return pagina({
    ruta: '/', titulo: 'Voluntariado para jóvenes en Madrid | Ancla',
    descripcion: 'Voluntariado para jóvenes en Madrid: sin experiencia, en fin de semana, con certificado de horas y para menores de 18. Gratis y sin registro.',
    cuerpo: cuerpo + `<script type="module">import{anadirNuevas}from'/js/nuevas.mjs';anadirNuevas(${JSON.stringify(API)},${JSON.stringify(fichas.map(f => f.jotform).filter(Boolean))})</script>`, script: FILTRO_JS,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Ancla', url: SITE + '/', inLanguage: 'es-ES', description: 'Directorio de voluntariado para jóvenes en Madrid.' },
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'Ancla', url: SITE + '/', logo: SITE + '/apple-touch-icon.png' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: PREGUNTAS.map(([p, r]) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })) },
      { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: fichas.map((f, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/oportunidades/${f.slug}`, name: f.titulo + ' · ' + f.nombre })) }
    ]
  });
}

// Test de 3 preguntas. Todo se calcula en el navegador: no se envía ni se guarda nada.
// La edad nunca se relaja; si no hay coincidencia exacta, se relaja causa y horario.
const TEST_JS = `(function(){var f=document.getElementById('test'),r=document.getElementById('resultado'),t=document.getElementById('res-titulo'),pasos=[].slice.call(f.querySelectorAll('fieldset')),num=document.getElementById('paso-num'),resp={},i=0;var cards=[].slice.call(r.querySelectorAll('.ficha'));f.hidden=false;document.getElementById('sin-js').hidden=true;function ver(){pasos.forEach(function(p,k){p.hidden=k!==i});num.textContent='Pregunta '+(i+1)+' de '+pasos.length}function edadOk(c){var e=+c.dataset.edad;return resp.edad==='18'||(e>0&&e<=+resp.edad)}function causaOk(c){return !resp.causa||c.dataset.causas.split(' ').indexOf(resp.causa)>-1}function diaOk(c){var d=c.dataset.dias.split(' ');if(!resp.dia||d.indexOf('flexible')>-1)return true;return resp.dia==='finde'?d.indexOf('findesemana')>-1:(d.indexOf('entresemana')>-1||d.indexOf('viernes')>-1)}function fin(){var pos=cards.filter(edadOk),ex=pos.filter(function(c){return causaOk(c)&&diaOk(c)}),m=ex.length?ex:(pos.length?pos:cards.filter(function(c){return !c.dataset.edad})).slice().sort(function(a,b){return (causaOk(b)*2+diaOk(b))-(causaOk(a)*2+diaOk(a))}).slice(0,3);cards.forEach(function(c){c.hidden=m.indexOf(c)<0});m.forEach(function(c){c.parentNode.appendChild(c)});t.textContent=ex.length?(ex.length===1?'Este te encaja':'Estos '+ex.length+' te encajan'):pos.length?'No hay uno exacto, pero mira estos':m.length?'Ninguno confirma tu edad: pregúntala en estos':'Todavía no tenemos ninguno para tu edad';document.getElementById('nada').hidden=m.length>0;f.hidden=true;r.hidden=false;t.focus()}f.addEventListener('click',function(e){var b=e.target.closest('button[data-v]');if(!b)return;resp[pasos[i].dataset.q]=b.dataset.v;i++;if(i<pasos.length){ver();pasos[i].querySelector('button').focus()}else fin()});document.getElementById('repetir').addEventListener('click',function(){i=0;resp={};r.hidden=true;f.hidden=false;ver()});ver()})();`;

function paginaTest(fichas) {
  const abiertas = fichas.filter(f => f.estado !== 'completa');
  const causas = CAUSAS.filter(c => abiertas.some(f => f.causas.includes(c.slug)));
  const pregunta = (q, titulo, opciones) => `<fieldset data-q="${q}" hidden><legend>${titulo}</legend><div class="opciones">${opciones.map(([v, t]) => `<button type="button" data-v="${v}">${esc(t)}</button>`).join('')}</div></fieldset>`;
  const m = migas([['/', 'Inicio'], ['/test', 'Test']]);
  const wa = 'https://wa.me/?text=' + encodeURIComponent(`He hecho este test para encontrar voluntariado en Madrid. ¿Cuál te sale? ${SITE}/test`);
  const cuerpo = `${m.html}<section class="seccion"><div class="envoltura">
<h1>¿Qué voluntariado te pega?</h1>
<p class="intro">Tres preguntas y te enseñamos dónde puedes apuntarte. Tus respuestas no se envían ni se guardan.</p>
<p id="sin-js">El test necesita JavaScript. Puedes ver <a href="/#oportunidades">todas las oportunidades</a>.</p>
<div id="test" class="test" hidden>
<p class="cuenta" id="paso-num" aria-live="polite"></p>
${pregunta('edad', '¿Cuántos años tienes?', [['15', 'Menos de 16'], ['16', '16 o 17'], ['18', '18 o más']])}
${pregunta('causa', '¿Con qué te gustaría ayudar?', [...causas.map(c => [c.slug, c.nombre]), ['', 'Me da igual']])}
${pregunta('dia', '¿Cuándo puedes?', [['finde', 'Fines de semana'], ['semana', 'Entre semana'], ['', 'Me da igual']])}
</div>
<div id="resultado" hidden>
<h2 id="res-titulo" tabindex="-1"></h2>
<p id="nada" hidden style="margin-bottom:14px">Lee <a href="/guias/voluntariado-menores-de-18-madrid">qué opciones tienes si eres menor</a>.</p>
<div class="lista">${abiertas.map(tarjeta).join('\n')}</div>
<div class="botones" style="margin-top:20px"><a class="boton principal" href="${wa}" target="_blank" rel="noopener">Retar a un amigo por WhatsApp</a><button class="boton borde" type="button" id="repetir">Repetir el test</button></div>
<p class="nota">Confirma plazas, edad y horario con la entidad antes de comprometerte.</p>
</div>
</div></section>`;
  return pagina({ ruta: '/test', titulo: 'Test: ¿qué voluntariado te pega? | Ancla', descripcion: 'Responde 3 preguntas y descubre qué voluntariado en Madrid encaja con tu edad, lo que te importa y tu horario.', cuerpo, script: TEST_JS, jsonld: [m.ld] });
}

// Compartir sin rastreadores: enlace directo a WhatsApp.
function compartir(f) {
  const texto = `Mira este voluntariado: ${f.titulo} (${f.nombre}, ${f.localidad}). ${SITE}/oportunidades/${f.slug}`;
  return `<p style="margin-bottom:18px"><a class="boton borde" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar a un amigo por WhatsApp</a></p>`;
}

// Mensaje de presentación para copiar. No se envía nada desde Ancla.
function mensaje(f) {
  if (f.estado === 'completa') return '';
  const texto = `Hola, me llamo ___ y tengo ___ años. He visto en Ancla vuestro voluntariado «${f.titulo}» y me gustaría participar. Puedo ir ___ (días y horas). ¿Aceptáis voluntarios de mi edad? ¿Cuáles son los siguientes pasos? Gracias.`;
  return `<details><summary>¿No sabes qué escribirles? Copia este mensaje</summary><p id="msg">${esc(texto)}</p><p style="margin-top:12px"><button class="boton borde" type="button" id="copiar">Copiar mensaje</button> <span id="copiado" role="status"></span></p><p class="cuenta">Rellena los huecos antes de enviarlo.</p></details>`;
}
const COPIAR_JS = `(function(){var b=document.getElementById('copiar');if(!b)return;var s=document.getElementById('copiado');b.addEventListener('click',function(){var p=document.getElementById('msg');function mano(){var r=document.createRange();r.selectNodeContents(p);var g=getSelection();g.removeAllRanges();g.addRange(r);s.textContent='Texto seleccionado: cópialo'}if(!navigator.clipboard)return mano();navigator.clipboard.writeText(p.textContent).then(function(){s.textContent='Copiado'},mano)})})();`;

function detalle(f, fichas) {
  const m = migas([['/', 'Inicio'], ['/causas/' + f.causas[0], causaPorSlug[f.causas[0]].nombre], ['/oportunidades/' + f.slug, f.titulo]]);
  const principal = f.enlaces.find(e => e.principal) || f.enlaces[0];
  const resto = f.enlaces.filter(e => e !== principal);
  const parecidas = fichas.filter(o => o !== f && o.causas.some(c => f.causas.includes(c))).slice(0, 3);
  const filas = [
    ['Dónde', f.localidad], ['Horario', f.horario], ['Experiencia', f.experiencia], ['Compromiso', f.compromiso],
    ['Requisitos', f.requisitos], ['Certificado de horas', f.certificado], ['Causas', f.causas.map(c => causaPorSlug[c].nombre).join(', ')]
  ];
  const menor = !f.edadMinima || f.edadMinima >= 18
    ? `<p class="nota">¿Tienes menos de 18? Mira <a href="/guias/voluntariado-menores-de-18-madrid">qué opciones tienes y qué autorización necesitas</a>.</p>` : '';
  const cuerpo = `${m.html}
<article class="seccion detalle"><div class="envoltura">
${etiquetas(f)}
<h1>${esc(f.titulo)}</h1>
<p class="entidad">${esc(f.nombre)} · ${esc(f.localidad)}</p>
<p class="res">${esc(f.resumen)}</p>
${compartir(f)}
${f.estado === 'completa' ? `<p class="nota">${esc(f.estadoTexto || 'Plazas completas por ahora.')}</p>` : ''}
<dl class="hechos">${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${f.entidad ? `<p><strong>Sobre la entidad.</strong> ${esc(f.entidad)}</p>` : ''}
${f.sinAcuerdo ? '<p class="nota"><strong>Ancla no tiene acuerdo ni colaboración con esta entidad.</strong> Es información pública que recopilamos para ayudarte a encontrarla: la inscripción se hace directamente con ella. Si la representas y quieres corregir o quitar la ficha, <a href="/privacidad">pídelo aquí</a> y lo hacemos.</p>' : ''}
<p class="nota">${esc(f.fuente)} Confirma plazas, horario y requisitos con la entidad antes de comprometerte.</p>
${mensaje(f)}
${menor}
${parecidas.length ? `<h2 style="margin-top:28px">Parecidas</h2><div class="lista">${parecidas.map(tarjeta).join('')}</div>` : ''}
</div></article>
${principal ? `<div class="fijo"><div class="envoltura"><a class="boton principal" href="${esc(principal.url)}" target="_blank" rel="noopener">${esc(principal.texto)}</a>${resto.map(e => `<a class="boton borde" href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.texto)}</a>`).join('')}</div></div>` : ''}`;
  const ld = [m.ld];
  // Sin acuerdo no se marca como oferta propia para Google (JobPosting).
  if (f.estado !== 'completa' && !f.sinAcuerdo) {
    const web = (f.enlaces.find(e => !e.principal) || f.enlaces[0] || {}).url;
    ld.push({
      '@context': 'https://schema.org', '@type': 'JobPosting',
      title: f.titulo, description: `<p>${esc(f.resumen)}</p><p>Horario: ${esc(f.horario)}</p><p>Requisitos: ${esc(f.requisitos)}</p>`,
      datePosted: f.actualizada || HOY, employmentType: 'VOLUNTEER', directApply: false,
      hiringOrganization: { '@type': 'Organization', name: f.nombre, ...(web ? { sameAs: web } : {}) },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: f.localidad, addressRegion: 'Comunidad de Madrid', addressCountry: 'ES' } }
    });
  }
  return pagina({
    ruta: '/oportunidades/' + f.slug,
    titulo: `${f.titulo} en ${f.localidad} · ${f.nombre} | Ancla`.slice(0, 95),
    descripcion: (`Voluntariado ${f.sinExperiencia ? 'sin experiencia ' : ''}en ${f.localidad} con ${f.nombre}. ` + f.resumen).slice(0, 158),
    cuerpo, jsonld: ld, script: COPIAR_JS
  });
}

function paginaCausa(c, fichas) {
  const suyas = fichas.filter(f => f.causas.includes(c.slug));
  const m = migas([['/', 'Inicio'], ['/causas', 'Causas'], ['/causas/' + c.slug, c.nombre]]);
  const otras = CAUSAS.filter(o => o !== c && fichas.some(f => f.causas.includes(o.slug)));
  const cuerpo = `${m.html}<section class="seccion"><div class="envoltura">
<h1>${esc(c.titulo)}</h1>
<p style="max-width:720px;margin:12px 0 22px;font-size:18px">${esc(c.intro)}</p>
${bloqueLista(suyas, { conCausa: false })}
${otras.length ? `<h2 style="margin-top:32px">Otras causas</h2><div class="causas">${otras.map(o => `<a class="causa" href="/causas/${o.slug}">${esc(o.nombre)}</a>`).join('')}</div>` : ''}
</div></section>`;
  return pagina({ ruta: '/causas/' + c.slug, titulo: c.titulo + ' | Ancla', descripcion: c.descripcion, cuerpo, script: FILTRO_JS, jsonld: [m.ld] });
}

function indiceCausas(fichas) {
  const m = migas([['/', 'Inicio'], ['/causas', 'Causas']]);
  const lista = CAUSAS.map(c => [c, fichas.filter(f => f.causas.includes(c.slug)).length]).filter(([, n]) => n);
  const cuerpo = `${m.html}<section class="seccion"><div class="envoltura"><h1>Voluntariado por causas en Madrid</h1>
<p style="margin:12px 0 22px;font-size:18px;max-width:680px">Elige lo que te mueve. Iremos sumando causas a medida que lleguen entidades nuevas.</p>
<div class="causas">${lista.map(([c, n]) => `<a class="causa" href="/causas/${c.slug}">${esc(c.nombre)}<span>${n} ${n === 1 ? 'oportunidad' : 'oportunidades'}</span></a>`).join('')}</div></div></section>`;
  return pagina({ ruta: '/causas', titulo: 'Voluntariado por causas en Madrid | Ancla', descripcion: 'Voluntariado en Madrid por causas: discapacidad, infancia, salud y más. Elige la tuya.', cuerpo, jsonld: [m.ld] });
}

// En cada guía, lista al día de las fichas abiertas que confirman lo que la guía promete.
const EN_GUIA = {
  'voluntariado-menores-de-18-madrid': f => f.edadMinima && f.edadMinima < 18,
  'voluntariado-sin-experiencia-madrid': f => f.sinExperiencia,
  'voluntariado-con-certificado-de-horas': f => f.daCertificado,
  'voluntariado-fin-de-semana-madrid': f => f.dias.includes('findesemana')
};
function dondeApuntarte(g, fichas) {
  const cumple = EN_GUIA[g.slug];
  const m = cumple ? fichas.filter(f => f.estado !== 'completa' && cumple(f)).sort((a, b) => (a.edadMinima || 99) - (b.edadMinima || 99)) : [];
  return m.length ? `<h2>Dónde apuntarte ahora</h2><ul>${m.map(f => `<li><a href="/oportunidades/${f.slug}">${esc(f.nombre)}: ${esc(f.titulo)}</a> (${f.edadMinima ? 'desde los ' + f.edadMinima + ' años' : 'edad por confirmar'})</li>`).join('')}</ul>` : '';
}

function paginaGuia(g, fichas) {
  const m = migas([['/', 'Inicio'], ['/guias', 'Guías'], ['/guias/' + g.slug, g.corto]]);
  const cuerpo = `${m.html}<article class="seccion"><div class="envoltura texto"><h1>${esc(g.h1)}</h1>${g.html}
${dondeApuntarte(g, fichas)}
<p style="margin-top:22px"><a class="boton borde" href="https://wa.me/?text=${encodeURIComponent(`${g.h1}: ${SITE}/guias/${g.slug}`)}" target="_blank" rel="noopener">Enviar esta guía por WhatsApp</a></p>
<div class="cta" style="margin-top:28px"><div><h2>Busca tu voluntariado</h2><p>Oportunidades en Madrid con horario, edad mínima y requisitos claros.</p></div><a class="boton" href="/#oportunidades">Ver oportunidades</a></div></div></article>`;
  const ld = [m.ld, { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.descripcion, inLanguage: 'es-ES', dateModified: g.fecha, datePublished: g.fecha, author: { '@type': 'Organization', name: 'Ancla' }, mainEntityOfPage: SITE + '/guias/' + g.slug }];
  return pagina({ ruta: '/guias/' + g.slug, titulo: g.titulo, descripcion: g.descripcion, cuerpo, jsonld: ld });
}

function indiceGuias() {
  const m = migas([['/', 'Inicio'], ['/guias', 'Guías']]);
  const cuerpo = `${m.html}<section class="seccion"><div class="envoltura"><h1>Guías de voluntariado</h1>
<p style="margin:12px 0 22px;font-size:18px">Lo que necesitas saber antes de empezar, en corto.</p>
<div class="lista">${GUIAS.map(g => `<a class="ficha" href="/guias/${g.slug}"><h3>${esc(g.h1)}</h3><p class="res" style="margin-top:8px">${esc(g.descripcion)}</p><span class="ver">Leer</span></a>`).join('')}</div></div></section>`;
  return pagina({ ruta: '/guias', titulo: 'Guías de voluntariado para jóvenes | Ancla', descripcion: 'Guías cortas para jóvenes: créditos en la universidad, fin de semana, menos de 18, sin experiencia y certificado de horas.', cuerpo, jsonld: [m.ld] });
}

function entidades() {
  const cuerpo = `<section class="portada"><div class="envoltura">
<h1>Publicad vuestro voluntariado en Ancla</h1>
<p class="sub">Llegad a jóvenes de Madrid que buscan dónde ayudar. Gratis, en dos minutos, y lo revisamos antes de publicarlo.</p>
<div class="botones"><a class="boton principal" href="${FORM_ENTIDADES}" target="_blank" rel="noopener">Rellenar la ficha</a></div>
</div></section>
<section class="seccion"><div class="envoltura">
<div class="pasos">
<div class="paso"><h3>Rellenáis la ficha</h3><p>Pocas preguntas, casi todas de marcar. Se hace bien desde el móvil.</p></div>
<div class="paso"><h3>La revisamos</h3><p>Comprobamos los datos y la publicamos.</p></div>
<div class="paso"><h3>Os escriben a vosotros</h3><p>Los jóvenes van directos a vuestro enlace. Ancla no hace de intermediario.</p></div>
</div>
<h2 style="margin-top:32px">Lo que se publica y lo que no</h2>
<details open><summary>Se publica</summary><ul><li>Nombre público de la entidad y su web.</li><li>La oportunidad: tareas, horario, edad mínima, requisitos y si dais certificado de horas.</li><li>El enlace de contacto para jóvenes, si lo ponéis.</li></ul></details>
<details><summary>No se publica nunca</summary><p>El correo profesional y la persona de contacto. Son solo para verificar la ficha.</p></details>
<details><summary>Menores de edad</summary><p>Ancla no recoge datos de jóvenes, tampoco de menores. Si vuestra actividad es con menores, por ley pediréis a cada voluntario el certificado negativo de delitos sexuales.</p></details>
<details><summary>Cambiar o quitar una ficha</summary><p>Volved a enviar el formulario indicando el cambio en la descripción y actualizaremos la ficha.</p></details>
</div></section>`;
  return pagina({ ruta: '/entidades', titulo: 'Publicar voluntariado gratis en Madrid | Ancla', descripcion: 'Asociaciones y ONG de Madrid: publicad vuestro voluntariado gratis en Ancla y llegad a jóvenes que buscan dónde ayudar.', cuerpo });
}

function sobre() {
  const cuerpo = `<section class="seccion"><div class="envoltura texto"><h1>Sobre Ancla</h1>
<p>Ancla es un directorio gratuito de voluntariado para jóvenes en Madrid. Nace de una idea sencilla: muchos jóvenes quieren ayudar y no saben por dónde empezar, y muchas entidades necesitan manos y no llegan a ellos.</p>
<p>Cada ficha la envía la propia entidad o se escribe con su información pública, y se revisa antes de publicarla. Ancla no cobra, no pide registrarse y no guarda datos de quien busca voluntariado.</p>
<p>Lo impulsa Sofía Muñoz, estudiante de la Universidad Complutense de Madrid.</p>
<p>Otros proyectos: <a href="https://metodokiru.es/">Método Kiru</a> y <a href="https://nucleopau.es/">Núcleo</a>.</p>
<h2>Cómo elegimos lo que sale</h2>
<ul><li>Solo voluntariado no remunerado.</li><li>Nunca publicamos el correo ni el teléfono de una entidad desde el formulario.</li><li>Mostramos la edad mínima y si piden el certificado negativo de delitos sexuales.</li></ul>
</div></section>`;
  return pagina({ ruta: '/sobre', titulo: 'Sobre Ancla | Voluntariado para jóvenes en Madrid', descripcion: 'Qué es Ancla, quién lo hace y cómo se revisan las fichas de voluntariado.', cuerpo });
}

function privacidad() {
  const contacto = CONTACTO ? `escribid a <a href="mailto:${esc(CONTACTO)}">${esc(CONTACTO)}</a>` : 'usad el formulario de entidades indicando vuestra petición';
  const cuerpo = `<section class="seccion"><div class="envoltura texto"><h1>Privacidad</h1>
<p><strong>Quien busca voluntariado.</strong> Esta web no usa cookies ni te pide datos. Cuenta las visitas con Vercel Web Analytics, sin cookies: recoge la página vista, la web de la que vienes, el país, el tipo de dispositivo y el navegador, en cifras de conjunto que no sirven para identificarte. La portada consulta la hoja de Google de Ancla para mostrar las fichas recién publicadas. Al pulsar un botón de una ficha sales a la web de la entidad, que tiene su propia política.</p>
<p><strong>Entidades.</strong> El formulario para publicar una oportunidad está en Jotform y las respuestas se guardan en una hoja de Google. El correo y la persona de contacto se usan solo para verificar la ficha; no se publican ni se ceden. Podéis pedir que se borren en cualquier momento.</p>
<p><strong>Menores.</strong> Ancla no recoge datos de menores de edad.</p>
<p><strong>Responsable.</strong> María Sofía Muñoz Torres, Pozuelo de Alarcón (Madrid). Para ejercer vuestros derechos de acceso, rectificación o supresión, o para corregir o quitar una ficha, ${contacto}.</p>
<p>Actualizado el 1 de enero de 2027.</p>
</div></section>`;
  return pagina({ ruta: '/privacidad', titulo: 'Privacidad | Ancla', descripcion: 'Cómo trata Ancla los datos: sin cookies, sin registro y sin datos de menores.', cuerpo });
}

function noEncontrada() {
  return pagina({ ruta: '/404', indexar: false, titulo: 'Página no encontrada | Ancla', descripcion: 'Esta página no existe.', cuerpo: `<section class="seccion"><div class="envoltura"><h1>Esta página no existe</h1><p style="margin:12px 0 20px">Puede que la oportunidad ya no esté publicada.</p><a class="boton principal" href="/">Ver oportunidades</a></div></section>` });
}

// ---------------- Escritura ----------------
function escribir(ruta, html) {
  const archivo = ruta === '/' ? 'index.html' : ruta.replace(/^\//, '') + '.html';
  const destino = path.join(SALIDA, archivo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, html);
}

async function main() {
  fs.rmSync(SALIDA, { recursive: true, force: true });
  fs.cpSync(path.join(RAIZ, 'static'), SALIDA, { recursive: true });
  const fichas = await cargarFichas();
  // Para que una ficha recién marcada «Publicar» salga sin volver a desplegar.
  fs.mkdirSync(path.join(SALIDA, 'js'), { recursive: true });
  for (const n of ['fichas.mjs', 'causas.mjs', 'nuevas.mjs']) fs.copyFileSync(path.join(RAIZ, 'src', n), path.join(SALIDA, 'js', n));
  const urls = [];
  const pon = (ruta, html, prioridad = '0.6') => { escribir(ruta, html); urls.push([ruta, prioridad]); };

  pon('/', inicio(fichas), '1.0');
  fichas.forEach(f => pon('/oportunidades/' + f.slug, detalle(f, fichas), f.estado === 'completa' ? '0.4' : '0.8'));
  pon('/test', paginaTest(fichas), '0.9');
  pon('/causas', indiceCausas(fichas), '0.7');
  CAUSAS.filter(c => fichas.some(f => f.causas.includes(c.slug))).forEach(c => pon('/causas/' + c.slug, paginaCausa(c, fichas), '0.8'));
  pon('/guias', indiceGuias(), '0.6');
  GUIAS.forEach(g => pon('/guias/' + g.slug, paginaGuia(g, fichas), '0.7'));
  pon('/entidades', entidades(), '0.6');
  pon('/sobre', sobre(), '0.3');
  pon('/privacidad', privacidad(), '0.2');
  escribir('/404', noEncontrada());

  fs.writeFileSync(path.join(SALIDA, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([r, p]) => `  <url><loc>${SITE}${r === '/' ? '/' : r}</loc><lastmod>${HOY}</lastmod><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(SALIDA, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  fs.writeFileSync(path.join(SALIDA, INDEXNOW_KEY + '.txt'), INDEXNOW_KEY);
  fs.writeFileSync(path.join(SALIDA, 'llms.txt'), `# Ancla\n\n> Directorio gratuito de voluntariado para jóvenes en Madrid. Cada ficha indica horario, edad mínima, requisitos y si la entidad da certificado de horas.\n\n## Oportunidades\n${fichas.map(f => `- [${f.titulo} · ${f.nombre} (${f.localidad})](${SITE}/oportunidades/${f.slug})${f.estado === 'completa' ? ' (plazas completas)' : ''}`).join('\n')}\n\n## Guías\n${GUIAS.map(g => `- [${g.h1}](${SITE}/guias/${g.slug})`).join('\n')}\n\n## Test\n- [¿Qué voluntariado te pega? Tres preguntas](${SITE}/test)\n\n## Entidades\n- [Publicar voluntariado gratis](${SITE}/entidades)\n`);
  console.log(`Ancla: ${fichas.length} fichas, ${urls.length} páginas en public/`);

  // Aviso a Bing y otros buscadores (IndexNow) solo en producción.
  if (process.env.VERCEL_ENV === 'production') {
    try {
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList: urls.map(([r]) => SITE + (r === '/' ? '/' : r)) })
      });
      console.log('IndexNow: ' + r.status);
    } catch (e) { console.warn('IndexNow no respondió: ' + e.message); }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
