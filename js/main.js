// ===== CONFIGURACIÓN: cambia estos dos datos por los reales de Macuira =====
const WHATSAPP = '573102190885';      // número con indicativo de país, sin + ni espacios (ej. 573001234567)
const EMAIL = 'agenciamacuira@gmail.com';   // correo que recibe las solicitudes
// ==========================================================================

// ===== IDIOMA (ES / EN) =====
// Cada texto en inglés vive en el HTML, junto al texto en español, en el atributo data-en="...".
// (data-en-html para textos con etiquetas, data-en-alt / data-en-aria-label / data-en-content para atributos).
// Aquí solo están los textos que arma el JavaScript: el mensaje de WhatsApp, el de correo y los avisos del formulario.
const MSG = {
  es: {
    wa: 'Hola Macuira, quiero contarles sobre mi marca.',
    subject: 'Quiero trabajar con Macuira',
    hello: (n, m) => `Hola Macuira, soy ${n}${m ? ' de ' + m : ''}.`,
    need: 'Mi marca necesita: ', stage: 'Etapa del proyecto: ', timeline: 'Plazo: ', more: 'Más contexto: ',
    pack: (p) => `Me interesa el paquete ${p}.`,
    err: 'Completa las preguntas marcadas para poder enviarlas.',
    errContact: 'Para responderte por correo, déjanos tu correo o celular.',
    sending: 'Enviando…',
    ok: '¡Listo! Recibimos tu solicitud. Te escribiremos pronto.',
    fail: 'No pudimos enviar el correo en este momento. Intenta de nuevo o escríbenos por WhatsApp.',
    failFile: 'El correo no se puede enviar abriendo el archivo directo. Abre la web con Live Server (o publícala) y vuelve a probar.',
    failActivate: 'El servicio de correo falta por activar: Macuira debe confirmar el correo de activación que llegó a agenciamacuira@gmail.com (revisa spam).',
    picked: (p) => `Paquete elegido: ${p}`,
    contactLine: 'Contacto: '
  },
  en: {
    wa: "Hi Macuira, I'd like to tell you about my brand.",
    subject: 'I want to work with Macuira',
    hello: (n, m) => `Hi Macuira, I'm ${n}${m ? ' from ' + m : ''}.`,
    need: 'My brand needs: ', stage: 'Project stage: ', timeline: 'Timeline: ', more: 'More context: ',
    pack: (p) => `I'm interested in the ${p} package.`,
    err: 'Please complete the highlighted questions so you can send them.',
    errContact: 'To reply by email we need your email or phone.',
    sending: 'Sending…',
    ok: 'Done! We received your request. We will write to you soon.',
    fail: "We couldn't send the email right now. Please try again or message us on WhatsApp.",
    failFile: 'Email cannot be sent when opening the file directly. Open the site with Live Server (or publish it) and try again.',
    failActivate: 'The email service still needs activation: Macuira must confirm the activation email sent to agenciamacuira@gmail.com (check spam).',
    picked: (p) => `Selected package: ${p}`,
    contactLine: 'Contact: '
  }
};
// Idioma inicial: 1) el que la persona eligió antes con el selector, 2) si no, el del navegador (inglés -> EN), 3) si no, español.
// Esto es lo que decide en qué idioma aparece la pantalla de bienvenida, porque el selector queda tapado mientras dura.
let lang = ((navigator.language || '').toLowerCase().startsWith('en')) ? 'en' : 'es';
try {
  const saved = localStorage.getItem('macuira-lang');
  if (saved === 'en' || saved === 'es') lang = saved;
} catch (e) {}

// Galería horizontal de "Colombia tropical": arrastrar con el mouse en escritorio
const strip = document.querySelector('.strip');
if (strip) {
  let down = false, startX = 0, startLeft = 0;
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; startX = e.clientX; startLeft = strip.scrollLeft;
    strip.style.cursor = 'grabbing';
  });
  window.addEventListener('pointerup', () => { down = false; strip.style.cursor = ''; });
  window.addEventListener('pointermove', (e) => {
    if (down) strip.scrollLeft = startLeft - (e.clientX - startX);
  });
}

// Formulario: arma un mensaje con las respuestas y lo envía por WhatsApp o correo
const form = document.getElementById('brief');
const note = document.getElementById('form-note');
const waText = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const waLink = document.getElementById('wa-link');
const mailLink = document.getElementById('mail-link');
const hireLink = document.getElementById('hire-wa');   // botón "Hablemos" del menú -> WhatsApp
function setLinks() {
  const m = MSG[lang];
  if (waLink) waLink.href = waText(m.wa);
  if (hireLink) { hireLink.href = waText(m.wa); hireLink.target = '_blank'; hireLink.rel = 'noopener'; }
  if (mailLink) mailLink.href = `mailto:${EMAIL}?subject=${encodeURIComponent(m.subject)}`;
}

function buildMessage() {
  const d = Object.fromEntries(new FormData(form).entries());
  const m = MSG[lang];
  return [
    m.hello(d.nombre, d.marca),
    `${m.need}${d.necesidad}`,
    `${m.stage}${d.etapa}`,
    `${m.timeline}${d.plazo}`,
    d.contacto ? `${m.contactLine}${d.contacto}` : '',
    d.mensaje ? `${m.more}${d.mensaje}` : ''
  ].filter(Boolean).join('\n');
}
function valid(needContact) {
  let ok = true;
  form.querySelectorAll('[required]').forEach((el) => {
    const bad = !el.value.trim();
    el.classList.toggle('invalid', bad);
    if (bad) ok = false;
  });
  const c = form.querySelector('[name=contacto]');
  let contactOk = true;
  if (needContact && c) {
    contactOk = !!c.value.trim();
    c.classList.toggle('invalid', !contactOk);
  } else if (c) c.classList.remove('invalid');
  note.textContent = !ok ? MSG[lang].err : (!contactOk ? MSG[lang].errContact : '');
  note.classList.remove('ok');
  note.classList.toggle('err', !ok || !contactOk);
  if (!ok || !contactOk) { const bad = form.querySelector('.invalid'); if (bad) bad.focus(); }
  return ok && contactOk;
}
// Envío por correo: se manda directo a la agencia (sin abrir el programa de correo de la persona).
// Usa FormSubmit (formsubmit.co), un servicio gratuito para sitios estáticos. Si no se puede enviar, abre el correo con el mensaje listo.
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${EMAIL}`;
async function sendMail() {
  const mailBtn = document.getElementById('send-mail');
  const d = Object.fromEntries(new FormData(form).entries());
  if (d._honey) return;   // trampa anti-spam
  const label = mailBtn.textContent;
  mailBtn.disabled = true; mailBtn.textContent = MSG[lang].sending;
  note.classList.remove('err', 'ok'); note.textContent = '';
  const fallback = (why) => {
    console.error('Envío por correo falló:', why);
    const txt = /activat/i.test(String(why)) ? MSG[lang].failActivate : (location.protocol === 'file:' ? MSG[lang].failFile : MSG[lang].fail);
    note.textContent = txt; note.classList.add('err');
  };
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: `${MSG.es.subject} — ${d.nombre || ''}`,
        _template: 'table', _captcha: 'false',
        Nombre: d.nombre, Marca: d.marca || '', Contacto: d.contacto,
        'Qué necesita la marca': d.necesidad, 'Etapa del proyecto': d.etapa, Plazo: d.plazo,
        Paquete: pickedPack || '', 'Más contexto': d.mensaje || '',
        message: buildMessage()
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && String(data.success) !== 'false') {
      note.textContent = MSG[lang].ok; note.classList.add('ok');
      form.reset(); pickedPack = ''; showPicked();
      form.querySelectorAll('.invalid').forEach((x) => x.classList.remove('invalid'));
    } else fallback(data.message || res.status);
  } catch (err) { fallback(err); }
  mailBtn.disabled = false; mailBtn.textContent = label;
}
if (form) {
  const clearBad = (e) => { if (e.target.classList) e.target.classList.remove('invalid'); if (!form.querySelector('.invalid') && note.classList.contains('err')) { note.textContent = ''; note.classList.remove('err'); } };
  form.addEventListener('input', clearBad);
  form.addEventListener('change', clearBad);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (valid(false)) window.open(waText(buildMessage()), '_blank', 'noopener');
  });
  document.getElementById('send-mail').addEventListener('click', () => { if (valid(true)) sendMail(); });
}

// Pantalla de entrada: logo + vectores que se expanden, luego fade out (clic para saltarla)
const intro = document.getElementById('intro');
function endIntro() {
  if (!intro || intro.dataset.done) return;
  intro.dataset.done = '1';
  intro.classList.add('out');
  document.body.classList.remove('intro-lock');
  document.body.classList.add('ready');
  setTimeout(() => intro.remove(), 800);
}
if (intro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  setTimeout(endIntro, 2200); // 2,2 s de animación + 0,8 s de fade = 3 s
  intro.addEventListener('click', endIntro);
} else {
  if (intro) intro.remove();
  document.body.classList.remove('intro-lock');
  document.body.classList.add('ready');
}

// Paquetes: "Quiero este paquete" lleva al formulario, deja el paquete elegido y pone el cursor en la primera pregunta
let pickedPack = '';
const picked = document.getElementById('picked');
function showPicked() {
  if (!picked) return;
  picked.hidden = !pickedPack;
  picked.textContent = pickedPack ? MSG[lang].picked(pickedPack) : '';
}
document.querySelectorAll('[data-paquete]').forEach((b) => b.addEventListener('click', (e) => {
  e.preventDefault();
  const t = document.querySelector('#brief [name=mensaje]');
  const auto = (p) => MSG.es.pack(p) === t.value || MSG.en.pack(p) === t.value;
  if (t && (!t.value || (pickedPack && auto(pickedPack)))) t.value = MSG[lang].pack(b.dataset.paquete);
  pickedPack = b.dataset.paquete;
  showPicked();
  const target = document.getElementById('contacto');
  if (target) target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  const first = document.querySelector('#brief select');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 600);
  history.replaceState(null, '', '#contacto');
}));

// ===== Cambio de idioma =====
const origText = new WeakMap();
function firstTextNode(el) {
  return [...el.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
}
function applyLang(l, persist = true) {
  const prev = lang;
  lang = l;
  document.documentElement.lang = l;
  document.querySelectorAll('[data-en]').forEach((el) => {
    const node = el.children.length ? firstTextNode(el) : el.firstChild;
    if (!node) return;
    if (!origText.has(el)) origText.set(el, node.nodeValue);
    const es = origText.get(el);
    node.nodeValue = l === 'en' ? es.replace(es.trim(), () => el.dataset.en) : es;
  });
  document.querySelectorAll('[data-en-html]').forEach((el) => {
    if (!origText.has(el)) origText.set(el, el.innerHTML);
    el.innerHTML = l === 'en' ? el.dataset.enHtml : origText.get(el);
  });
  ['alt', 'aria-label', 'content', 'placeholder'].forEach((a) => {
    document.querySelectorAll(`[data-en-${a}]`).forEach((el) => {
      if (!el.hasAttribute(`data-es-${a}`)) el.setAttribute(`data-es-${a}`, el.getAttribute(a));
      el.setAttribute(a, el.getAttribute(`data-${l === 'en' ? 'en' : 'es'}-${a}`));
    });
  });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  setLinks();
  showPicked();
  if (note) { note.textContent = ''; note.classList.remove('err'); }
  // si el mensaje del formulario es el automático del paquete, lo pasamos al nuevo idioma
  const t = document.querySelector('#brief [name=mensaje]');
  if (t && pickedPack && t.value === MSG[prev].pack(pickedPack)) t.value = MSG[l].pack(pickedPack);
  if (persist) { try { localStorage.setItem('macuira-lang', l); } catch (e) {} }
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang)));
applyLang(lang, false);   // al cargar no se guarda: solo se guarda cuando la persona usa el selector



// ===== PROYECTOS: pestañas, videos y ampliar imágenes =====
(function () {
  const tabs = [...document.querySelectorAll('.pj-tab')];
  const panels = [...document.querySelectorAll('.pj-panel')];
  if (!tabs.length) return;

  function showTab(id, focus) {
    tabs.forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach((p) => { p.hidden = p.id !== 'pj-' + id; });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showTab(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!k) return;
      e.preventDefault();
      showTab(tabs[(i + k + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  // Videos: se reproducen en silencio mientras se ven y se pausan al salir (la persona puede activar el sonido)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vids = [...document.querySelectorAll('.pj-video video')];
  if ('IntersectionObserver' in window && !reduce) {
    const vio = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !v.closest('[hidden]')) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      else v.pause();
    }), { threshold: 0.5 });
    vids.forEach((v) => vio.observe(v));
  }

  // Animaciones: se ve una sola a la vez y empieza Bómbara.
  // La animación del logo de Macuira trae música: al elegirla se activa el sonido (el navegador lo permite porque la persona hizo clic).
  const moBtns = [...document.querySelectorAll('.mo-btn')];
  const moFigs = [...document.querySelectorAll('.pj-video')];
  moBtns.forEach((b) => b.addEventListener('click', () => {
    moBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    moFigs.forEach((f) => {
      const on = f.dataset.v === b.dataset.video;
      const v = f.querySelector('video');
      f.hidden = !on;
      if (!on) { v.pause(); return; }
      v.currentTime = 0;
      v.muted = f.dataset.v !== 'macuira';
      const p = v.play();
      if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); });
    });
  }));

  // Manual de imagen: pasar páginas (sin ampliar)
  document.querySelectorAll('.man-view').forEach((view) => {
    const track = view.querySelector('.man-track');
    const pages = [...track.children];
    const prev = view.querySelector('.prev');
    const next = view.querySelector('.next');
    const count = view.querySelector('.man-count');
    const stepW = () => ((pages[1] ? pages[1].offsetLeft - pages[0].offsetLeft : 0) || track.clientWidth || 1);
    const current = () => Math.min(pages.length - 1, Math.max(0, Math.round(track.scrollLeft / stepW())));
    function paint() {
      const i = current();
      count.textContent = `${i + 1} / ${pages.length}`;
      prev.disabled = i === 0;
      next.disabled = i === pages.length - 1;
    }
    function go(i) {
      i = Math.min(pages.length - 1, Math.max(0, i));
      track.scrollTo({ left: i * stepW(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); });
    prev.addEventListener('click', () => go(current() - 1));
    next.addEventListener('click', () => go(current() + 1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
    window.addEventListener('resize', () => go(current()));
    paint();
  });

  // Ampliar imágenes
  const lb = document.getElementById('pj-lb');
  const lbImg = lb.querySelector('img');
  const lbCap = lb.querySelector('figcaption');
  let list = [], idx = 0, opener = null;
  function paint() {
    const it = list[idx];
    const im = it.querySelector('img');
    lbImg.src = it.dataset.full;
    lbImg.alt = im.alt;
    lbCap.textContent = im.alt;
    lb.classList.toggle('single', list.length < 2);
  }
  function openLb(item) {
    list = [...item.closest('.pj-panel').querySelectorAll(`.pj-item[data-group="${item.dataset.group}"]`)];
    idx = list.indexOf(item);
    opener = item;
    paint();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.pj-close').focus();
  }
  function closeLb() {
    lb.hidden = true;
    lbImg.src = '';
    document.body.style.overflow = '';
    if (opener) opener.focus();
  }
  function step(d) { if (list.length > 1) { idx = (idx + d + list.length) % list.length; paint(); } }
  document.querySelectorAll('.pj-item').forEach((b) => b.addEventListener('click', () => openLb(b)));
  lb.querySelector('.pj-close').addEventListener('click', closeLb);
  lb.querySelector('.prev').addEventListener('click', () => step(-1));
  lb.querySelector('.next').addEventListener('click', () => step(1));
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });
})();
