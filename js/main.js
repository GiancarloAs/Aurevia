/* =========================================================
   AUREVIA — Lógica principal del sitio
   ========================================================= */

/* ---------- 1. Idioma (ES/EN/FR) ----------
   Los textos viven en js/i18n.js. El idioma lo define la página: la raíz es ES,
   /en/ es EN y /fr/ es FR (cada una con su URL propia para buscadores). */
function getLang(){
  const l = (document.documentElement.lang || "es").slice(0, 2);
  return AUREVIA_LANGS.includes(l) ? l : "es";
}
/* Ruta hasta la raíz del sitio ("" en las páginas ES, "../" en /en/ y /fr/) para img/, css/, js/ */
const ROOT = document.documentElement.dataset.root || "";
const asset = file => ROOT + "img/" + file;

/* Cambiar de idioma = ir a la misma página en el otro idioma: el selector son enlaces
   normales (con hreflang); aquí solo se conserva la sección (#) en la que estaba el visitante */
function setLang(lang, link){
  try { localStorage.setItem("aurevia_lang", lang); } catch (e) {}
  if (link && location.hash) link.setAttribute("href", link.getAttribute("href").split("#")[0] + location.hash);
}
function t(key){
  const lang = getLang();
  return (UI_STRINGS[lang] && UI_STRINGS[lang][key]) || UI_STRINGS.es[key] || key;
}
/** Devuelve el campo traducido de un objeto de data.js: pick({es:'', en:'', fr:''}) */
function pick(field){
  if (field == null) return "";
  const lang = getLang();
  return typeof field === "object" ? (field[lang] || field.es) : field;
}
function categoryLabel(slug){
  return CATEGORY_LABELS[slug] ? pick(CATEGORY_LABELS[slug]) : (slug || "");
}
/* "3,399 m s.n.m." -> unidad en el idioma activo */
function altitud(txt){
  return String(txt || "").replace("m s.n.m.", t("altitud_unidad"));
}

/* Alt descriptivo por imagen (js/img-seo.js), en el idioma activo */
function imgAlt(file, fallback){
  const m = (typeof AUREVIA_IMG_SEO !== "undefined") && AUREVIA_IMG_SEO[file];
  return m ? m.alt[getLang()] || m.alt.es : fallback;
}
function applyLang(){
  const lang = getLang();
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  document.querySelectorAll("[data-i18n-alt]").forEach(el => { el.setAttribute("alt", t(el.dataset.i18nAlt)); });
  document.querySelectorAll("img[data-seo-alt]").forEach(el => {
    const f = (el.getAttribute("src") || "").split("/").pop();
    el.setAttribute("alt", imgAlt(f, el.getAttribute("alt")));
  });
  document.querySelectorAll(".lang-toggle [data-lang]").forEach(el => {
    el.classList.toggle("is-active", el.dataset.lang === lang);
  });
}

/* ---------- 2. Header: menú móvil, estado activo y sombra al hacer scroll ---------- */
function initHeader(){
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".main-nav");
  if (toggle && nav){
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.innerHTML = open ? ICONS.close : ICONS.menu;
      toggle.setAttribute("aria-expanded", open);
      toggle.dataset.i18nAria = open ? "aria_cerrar_menu" : "aria_abrir_menu";
      toggle.setAttribute("aria-label", t(toggle.dataset.i18nAria));
    });
    const closeNav = () => {
      nav.classList.remove("is-open");
      toggle.innerHTML = ICONS.menu;
      toggle.setAttribute("aria-expanded", "false");
      toggle.dataset.i18nAria = "aria_abrir_menu";
      toggle.setAttribute("aria-label", t("aria_abrir_menu"));
    };
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", closeNav));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")){ closeNav(); toggle.focus(); }
    });
  }
  document.querySelectorAll("img[data-seo-alt]").forEach(el => {
    const f = (el.getAttribute("src") || "").split("/").pop();
    el.setAttribute("alt", imgAlt(f, el.getAttribute("alt")));
  });
  document.querySelectorAll(".lang-toggle [data-lang]").forEach(el => {
    el.addEventListener("click", () => setLang(el.dataset.lang, el));
  });
  if (toggle) toggle.innerHTML = ICONS.menu;

  const header = document.querySelector(".site-header");
  if (header){
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
}

/* ---------- 3. Tarjetas de destinos / experiencias ---------- */
function cardTemplate(item, kind){
  const facts = kind === "destino"
    ? `<span>${ICONS.clock}${pick(item.duracion)}</span><span>${ICONS.mountain}${altitud(item.altitud)}</span>`
    : `<span>${ICONS.clock}${pick(item.duracion)}</span><span>${ICONS.users}${pick(item.grupo)}</span>`;
  return `
  <article class="card" data-id="${item.id}" data-kind="${kind}">
    <div class="card-media">
      <img src="${asset(item.imagen)}" alt="${imgAlt(item.imagen, pick(item.nombre))}" width="1000" height="1250" loading="lazy" decoding="async">
      <span class="card-tag">${categoryLabel(item.categoria)}</span>
      ${item.requisito ? `<span class="card-req">${ICONS.bed}${pick(item.requisito.etiqueta)}</span>` : ""}
    </div>
    <div class="card-body">
      <h3>${pick(item.nombre)}</h3>
      <p>${pick(item.resumen)}</p>
      ${item.ruta ? `<p class="card-route">${pick(item.ruta)}</p>` : ""}
      <div class="card-meta">${facts}</div>
      <button type="button" class="card-open" data-open-modal="${item.id}" data-kind="${kind}">
        ${t("ver_detalle")} ${ICONS.arrowRight}
      </button>
    </div>
  </article>`;
}

function renderGrid(containerId, kind, list, limit){
  const el = document.getElementById(containerId);
  if (!el) return;
  const data = limit ? list.slice(0, limit) : list;
  el.innerHTML = data.map(item => cardTemplate(item, kind)).join("");
}

function renderAllGrids(){
  if (document.getElementById("home-destinos")){
    renderGrid("home-destinos", "destino", AUREVIA_DATA.destinos, 6);
  }
  if (document.getElementById("home-experiencias")){
    renderGrid("home-experiencias", "experiencia", AUREVIA_DATA.experiencias, 6);
  }
  if (document.getElementById("destinos-grid")){
    renderFilteredGrid("destinos-grid", "destino", AUREVIA_DATA.destinos);
  }
  if (document.getElementById("experiencias-grid")){
    renderFilteredGrid("experiencias-grid", "experiencia", AUREVIA_DATA.experiencias);
  }
  if (document.getElementById("estancias-grid")){
    renderAliadosGrid();
  }
  if (document.getElementById("allies-track")){
    renderAllies();
  }
  bindModalTriggers();
}

/* ---------- 3b. Listado con filtro por categoría (destinos.html / experiencias.html) ---------- */
const ACTIVE_FILTERS = {};

function renderFilteredGrid(containerId, kind, list){
  const el = document.getElementById(containerId);
  const filterRow = document.querySelector(`[data-filter-for="${containerId}"]`);
  if (!(containerId in ACTIVE_FILTERS)) ACTIVE_FILTERS[containerId] = "all";

  const draw = () => {
    const cat = ACTIVE_FILTERS[containerId];
    const filtered = cat === "all" ? list : list.filter(i => i.categoria === cat);
    el.innerHTML = filtered.map(item => cardTemplate(item, kind)).join("");
    bindModalTriggers();
    markReveal();
  };

  if (filterRow){
    const cats = ["all", ...new Set(list.map(i => i.categoria))];
    filterRow.innerHTML = cats.map(c =>
      `<button data-cat="${c}" class="${c === ACTIVE_FILTERS[containerId] ? "is-active" : ""}">${c === "all" ? t("todas") : categoryLabel(c)}</button>`
    ).join("");
    if (!filterRow.dataset.bound){
      filterRow.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        ACTIVE_FILTERS[containerId] = btn.dataset.cat;
        filterRow.querySelectorAll("button").forEach(b => b.classList.toggle("is-active", b === btn));
        draw();
      });
      filterRow.dataset.bound = "true";
    }
  }
  draw();
}

/* ---------- 4. Aliados estratégicos (carrusel de la home) ---------- */
function renderAllies(){
  const track = document.getElementById("allies-track");
  track.innerHTML = AUREVIA_DATA.aliados.map(a => `
    <div class="ally">
      <div class="ally-media"><img src="${asset(a.imagen)}" alt="${imgAlt(a.imagen, a.nombre)}" width="600" height="600" loading="lazy" decoding="async"></div>
      <span>${a.nombre}<br><small>${a.nivel ? categoryLabel(a.nivel) : pick(a.tipo)}</small></span>
    </div>`).join("");

  const prev = document.getElementById("allies-prev");
  const next = document.getElementById("allies-next");
  if (prev) prev.innerHTML = ICONS.chevronLeft;
  if (next) next.innerHTML = ICONS.chevronRight;
  // renderAllies() se vuelve a ejecutar en cada cambio de idioma: los listeners se enlazan una sola vez
  if (track.dataset.bound) return;
  track.dataset.bound = "true";
  prev?.addEventListener("click", () => track.scrollBy({ left: -220, behavior: "smooth" }));
  next?.addEventListener("click", () => track.scrollBy({ left: 220, behavior: "smooth" }));
}

/* ---------- 4b. Página completa de aliados (aliados.html) ---------- */
// Categorías de hotel, en el orden en que se muestran (pestañas, filtros y formulario)
const HOTEL_LEVELS = ["4-estrellas", "5-estrellas", "luxury"];
const allyFilterKey = a => a.categoria === "hotel" ? a.nivel : a.categoria;
function allyCardTemplate(a){
  const icon = a.categoria === "hotel" ? ICONS.bed : ICONS.train;
  return `
  <article class="ally-card" data-id="${a.id}">
    <div class="card-media">
      <img src="${asset(a.imagen)}" alt="${imgAlt(a.imagen, a.nombre)}" width="600" height="600" loading="lazy" decoding="async">${a.galeria && a.galeria[0] ? `
      <img class="ally-alt" src="${asset(a.galeria[0])}" alt="${imgAlt(a.galeria[0], a.nombre)}" loading="lazy" decoding="async">` : ""}
      <span class="card-tag">${a.clase ? pick(a.clase) : categoryLabel(a.nivel || a.categoria)}</span>
    </div>
    <div class="card-body">
      <span class="ally-kind">${icon}&nbsp; ${pick(a.tipo)}</span>
      <h3>${a.nombre}</h3>
      <p>${pick(a.descripcion)}</p>${a.incluye ? `
      <dl class="ally-meta">
        <div><dt>${ICONS.pin}${t("tren_salida")}</dt><dd>${pick(a.salida)}</dd></div>
        <div><dt>${ICONS.clock}${t("tren_duracion")}</dt><dd>${pick(a.duracion)}</dd></div>
      </dl>
      <span class="ally-feats-title">${t("tren_incluye")}</span>
      <ul class="ally-feats">${a.incluye.map(f => `<li>${ICONS.check}${pick(f)}</li>`).join("")}</ul>` : ""}
    </div>
  </article>`;
}

function renderAliadosGrid(){
  const hoteles = AUREVIA_DATA.aliados.filter(a => a.categoria === "hotel");
  const trenes = AUREVIA_DATA.aliados.filter(a => a.categoria === "tren");

  // Estancias: una pestaña por categoría de hotel
  const niveles = HOTEL_LEVELS.filter(n => hoteles.some(h => h.nivel === n));
  renderTabbedGrid("estancias-grid", niveles, categoryLabel, (n) => hoteles.filter(h => h.nivel === n));

  // Trenes a Machu Picchu: una pestaña por empresa, de menor a mayor exclusividad
  const empresas = TRAIN_COMPANIES.filter(c => trenes.some(tr => tr.empresa === c.id));
  renderTabbedGrid("trenes-grid", empresas.map(c => c.id),
    (id) => empresas.find(c => c.id === id).nombre,
    (id) => trenes.filter(tr => tr.empresa === id));
}

const TRAIN_COMPANIES = [
  { id: "perurail", nombre: "PeruRail" },
  { id: "incarail", nombre: "Inca Rail" }
];

/* Pestañas + rejilla de tarjetas de aliados (Estancias y Trenes) */
function renderTabbedGrid(gridId, keys, labelFn, itemsFn){
  const grid = document.getElementById(gridId);
  const tabs = document.querySelector(`[data-filter-for="${gridId}"]`);
  if (!grid) return;
  if (!keys.includes(ACTIVE_FILTERS[gridId])) ACTIVE_FILTERS[gridId] = keys[0];
  const draw = () => {
    grid.innerHTML = itemsFn(ACTIVE_FILTERS[gridId]).map(allyCardTemplate).join("");
    markReveal();
  };
  if (tabs){
    tabs.innerHTML = keys.map(k => {
      const on = k === ACTIVE_FILTERS[gridId];
      return `<button type="button" role="tab" aria-selected="${on}" data-cat="${k}" class="${on ? "is-active" : ""}">${labelFn(k)}</button>`;
    }).join("");
    if (!tabs.dataset.bound){
      tabs.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        ACTIVE_FILTERS[gridId] = btn.dataset.cat;
        tabs.querySelectorAll("button").forEach(b => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", b === btn);
        });
        draw();
      });
      tabs.dataset.bound = "true";
    }
  }
  draw();
}

/* ---------- 5. Modal de detalle (con consejos de viaje) ---------- */
function findItem(kind, id){
  const list = kind === "destino" ? AUREVIA_DATA.destinos : AUREVIA_DATA.experiencias;
  return list.find(i => i.id === id);
}

/* La ficha: titular arriba, carrusel de fotos (cada una con su descripción) y el texto debajo */
const MODAL_STATE = { kind: null, id: null, opener: null };
const REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function imgMeta(file){
  return (typeof AUREVIA_IMG_SEO !== "undefined" && AUREVIA_IMG_SEO[file]) || null;
}
/* Fotos del carrusel: la de la tarjeta + las de "galeria". Si la de la tarjeta es un
   placeholder (portadaProvisional), se muestran solo las de la galería. */
function modalPhotos(item){
  const extra = item.galeria || [];
  return (item.portadaProvisional && extra.length) ? extra : [item.imagen, ...extra];
}
function galleryTemplate(item){
  return modalPhotos(item).map((file, i) => {
    const m = imgMeta(file);
    const w = (m && m.w) || 1000, h = (m && m.h) || 1250;
    const titulo = m ? pick(m.title) : pick(item.nombre);
    const pie = m && m.caption ? pick(m.caption) : "";
    return `
    <figure class="mg-slide" style="--ar:${(w / h).toFixed(4)};--i:${i}">
      <img src="${asset(file)}" alt="${imgAlt(file, pick(item.nombre))}" width="${w}" height="${h}" decoding="async">
      <figcaption><strong>${titulo}</strong>${pie ? `<span>${pie}</span>` : ""}</figcaption>
    </figure>`;
  }).join("");
}
function galleryGo(dir){
  const track = document.querySelector("#detail-modal .mg-track");
  const slides = track ? [...track.children] : [];
  if (!slides.length) return;
  const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
  let i = slides.findIndex(s => s.offsetLeft - pad >= track.scrollLeft - 2);
  if (i < 0) i = slides.length - 1;
  const target = slides[Math.max(0, Math.min(slides.length - 1, i + dir))];
  track.scrollTo({ left: target.offsetLeft - pad, behavior: REDUCE_MOTION ? "auto" : "smooth" });
}
function updateGalleryNav(){
  const box = document.querySelector("#detail-modal .modal-gallery");
  if (!box) return;
  const track = box.querySelector(".mg-track");
  const max = track.scrollWidth - track.clientWidth;
  box.classList.toggle("is-scrollable", max > 4);
  box.querySelector(".mg-prev").disabled = track.scrollLeft <= 2;
  box.querySelector(".mg-next").disabled = track.scrollLeft >= max - 2;
}

function fillModal(keepScroll){
  const { kind, id } = MODAL_STATE;
  const item = findItem(kind, id);
  const overlay = document.getElementById("detail-modal");
  if (!item || !overlay) return;
  const q = sel => overlay.querySelector(sel);
  const facts = kind === "destino"
    ? `<li>${ICONS.clock}${pick(item.duracion)}</li><li>${ICONS.mountain}${t("altitud_label")}: ${altitud(item.altitud)}</li>`
    : `<li>${ICONS.clock}${pick(item.duracion)}</li><li>${ICONS.users}${pick(item.grupo)}</li>`;

  q(".modal-head .card-tag").textContent = categoryLabel(item.categoria);
  q(".modal-head h3").textContent = pick(item.nombre);
  // Requisito para reservar (opcional): aviso destacado bajo el titular
  const req = q(".modal-req");
  req.hidden = !item.requisito;
  if (item.requisito){
    req.querySelector("strong").textContent = t("modal_req_label");
    req.querySelector("p").textContent = pick(item.requisito.texto);
  }
  q(".modal-desc").textContent = pick(item.descripcion);
  q(".modal-facts").innerHTML = facts + (item.ruta ? `<li>${ICONS.pin}${pick(item.ruta)}</li>` : "");

  // Carrusel de fotos
  const track = q(".mg-track");
  const x = keepScroll ? track.scrollLeft : 0;
  track.innerHTML = galleryTemplate(item);
  track.classList.toggle("is-single", track.children.length === 1);
  track.scrollLeft = x;
  track.querySelectorAll("img").forEach(img => img.addEventListener("load", updateGalleryNav, { once: true }));
  q(".mg-prev").setAttribute("aria-label", t("aria_foto_anterior"));
  q(".mg-next").setAttribute("aria-label", t("aria_foto_siguiente"));
  q(".modal-close").setAttribute("aria-label", t("aria_cerrar"));

  // Servicios incluidos (opcional)
  const incWrap = q(".modal-includes");
  const inc = pick(item.incluye);
  if (Array.isArray(inc) && inc.length){
    incWrap.hidden = false;
    incWrap.setAttribute("aria-label", t("modal_includes_label"));
    incWrap.innerHTML = inc.map(x => `<li>${ICONS.check}<span>${x}</span></li>`).join("");
  } else {
    incWrap.hidden = true;
  }

  // Recorrido por etapas, o "momentos del viaje" sin días numerados (ambos opcionales)
  const routeWrap = q(".modal-route");
  const momentos = pick(item.momentos);
  const steps = (Array.isArray(momentos) && momentos.length) ? momentos : pick(item.itinerario);
  const esMomentos = steps === momentos;
  if (Array.isArray(steps) && steps.length){
    routeWrap.hidden = false;
    routeWrap.querySelector("h4").textContent = t(!esMomentos ? "modal_route_heading"
      : item.categoria === "viaje" ? "modal_moments_heading" : "modal_moments_experience_heading");
    routeWrap.querySelector("ol").innerHTML = steps.map(([etapa, texto]) => `<li><strong>${etapa}</strong><span>${texto}</span></li>`).join("");
    routeWrap.querySelector("p").textContent = t(esMomentos ? "modal_moments_note" : "modal_route_note");
  } else {
    routeWrap.hidden = true;
  }

  // Lo más destacado (opcional)
  const hlWrap = q(".modal-highlights");
  const hl = pick(item.destacados);
  if (Array.isArray(hl) && hl.length){
    hlWrap.hidden = false;
    hlWrap.querySelector("h4").textContent = t("modal_highlights_heading");
    hlWrap.querySelector("ul").innerHTML = hl.map(x => `<li>${ICONS.check}<span>${x}</span></li>`).join("");
  } else {
    hlWrap.hidden = true;
  }

  const tipsWrap = q(".modal-tips");
  const tips = pick(item.consejos);
  if (Array.isArray(tips) && tips.length){
    tipsWrap.hidden = false;
    tipsWrap.querySelector("h4").textContent = t("modal_tips_heading");
    tipsWrap.querySelector("ul").innerHTML = tips.map(tip => `<li>${ICONS.tip}<span>${tip}</span></li>`).join("");
  } else {
    tipsWrap.hidden = true;
  }

  const cta = q(".modal-side .btn");
  cta.href = `index.html?tipo=${kind}&item=${item.id}#contacto`;
  cta.textContent = t("reservar_esto");
  updateGalleryNav();
}

function openModal(kind, id){
  const item = findItem(kind, id);
  const overlay = document.getElementById("detail-modal");
  if (!item || !overlay) return;
  MODAL_STATE.kind = kind;
  MODAL_STATE.id = id;
  MODAL_STATE.opener = document.activeElement;
  fillModal(false);
  overlay.classList.add("is-open");
  overlay.querySelector(".modal").scrollTop = 0;
  document.body.style.overflow = "hidden";
  overlay.querySelector(".modal-close").focus();
  updateGalleryNav();
}

function closeModal(){
  const overlay = document.getElementById("detail-modal");
  if (!overlay || !overlay.classList.contains("is-open")) return;
  overlay.classList.remove("is-open");
  document.body.style.overflow = "";
  // devuelve el foco a la tarjeta desde la que se abrió (se vuelve a buscar por si se repintó)
  const back = document.querySelector(`[data-open-modal="${MODAL_STATE.id}"][data-kind="${MODAL_STATE.kind}"]`) || MODAL_STATE.opener;
  MODAL_STATE.id = null;
  back?.focus?.();
}

function bindModalTriggers(){
  document.querySelectorAll("[data-open-modal]").forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = "true";
    btn.addEventListener("click", () => openModal(btn.dataset.kind, btn.dataset.openModal));
  });
}

function initModal(){
  const overlay = document.getElementById("detail-modal");
  if (!overlay) return;
  const modal = overlay.querySelector(".modal");

  // El marcado de la ficha vive aquí, en un solo lugar, y no repetido en cada .html
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "detail-modal-title");
  modal.innerHTML = `
    <div class="modal-top"><button type="button" class="modal-close">${ICONS.close}</button></div>
    <header class="modal-head">
      <span class="card-tag"></span>
      <h3 id="detail-modal-title"></h3>
      <div class="modal-req" role="note" hidden>${ICONS.bed}<div><strong></strong><p></p></div></div>
    </header>
    <div class="modal-gallery">
      <div class="mg-track" tabindex="0"></div>
      <button type="button" class="mg-btn mg-prev">${ICONS.chevronLeft}</button>
      <button type="button" class="mg-btn mg-next">${ICONS.chevronRight}</button>
    </div>
    <div class="modal-body">
      <div class="modal-main">
        <p class="modal-desc"></p>
        <div class="modal-highlights" hidden><h4></h4><ul></ul></div>
        <div class="modal-route" hidden><h4></h4><ol></ol><p></p></div>
        <div class="modal-tips"><h4></h4><ul></ul></div>
      </div>
      <aside class="modal-side">
        <ul class="modal-facts"></ul>
        <ul class="modal-includes" hidden></ul>
        <a href="#" class="btn"></a>
      </aside>
    </div>`;

  const track = modal.querySelector(".mg-track");
  modal.querySelector(".mg-prev").addEventListener("click", () => galleryGo(-1));
  modal.querySelector(".mg-next").addEventListener("click", () => galleryGo(1));
  track.addEventListener("scroll", () => { clearTimeout(track._t); track._t = setTimeout(updateGalleryNav, 80); }, { passive: true });
  window.addEventListener("resize", updateGalleryNav);

  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
  modal.querySelector(".modal-close").addEventListener("click", closeModal);
  modal.querySelector(".modal-side .btn").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (!overlay.classList.contains("is-open")) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") galleryGo(-1);
    if (e.key === "ArrowRight") galleryGo(1);
    // el foco no sale de la ficha mientras está abierta
    if (e.key === "Tab"){
      const f = [...modal.querySelectorAll("button:not(:disabled), a[href], [tabindex='0']")].filter(el => el.offsetParent !== null);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    }
  });
  // si se cambia de idioma con la ficha abierta, se repinta en el nuevo idioma
  document.addEventListener("aurevia:lang-changed", () => {
    if (overlay.classList.contains("is-open")) fillModal(true);
  });
}

/* ---------- 5a. Animaciones de entrada al hacer scroll ----------
   Los elementos aparecen con un desplazamiento suave la primera vez que entran en pantalla.
   Sin JavaScript o con "reducir movimiento" activado, todo se ve normal desde el inicio. */
const REVEAL_SEL = ".trust-visual, .hero-content > *, .page-hero .container > *, .section-head, .center-head, .card, .ally-card, .ally, .split > *, .value-item, .contact-info, #contact-form, .celebration-carousel, .footer-grid > *";
let REVEAL_IO = null;
let REVEAL_INSTANT = false;

function markReveal(){
  if (!REVEAL_IO) return;
  document.querySelectorAll(REVEAL_SEL).forEach(el => {
    if (el.classList.contains("reveal")) return;
    el.classList.add("reveal");
    // contenido repintado (p. ej. al cambiar de idioma): aparece sin volver a animarse
    if (REVEAL_INSTANT){ el.classList.add("is-in", "no-anim"); return; }
    const sibs = [...el.parentElement.children].filter(c => c.matches(REVEAL_SEL));
    const n = sibs.indexOf(el);
    const paso = el.matches(".card, .ally-card") ? n % 3 : Math.min(n, 5);
    el.style.setProperty("--d", (paso * 90) + "ms");
    REVEAL_IO.observe(el);
  });
}
function initReveal(){
  if (REDUCE_MOTION || !("IntersectionObserver" in window)) return;
  REVEAL_IO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      REVEAL_IO.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  markReveal();
}

/* ---------- 5b. Cifras de "Sobre nosotros" calculadas desde data.js ---------- */
function initCounts(){
  document.querySelectorAll("[data-count]").forEach(el => {
    const list = AUREVIA_DATA[el.dataset.count];
    if (Array.isArray(list)) el.textContent = list.length;
  });
}

/* ---------- 6. Formulario de contacto dinámico (con obligatoriedad real) ---------- */
function initContactForm(){
  const form = document.getElementById("contact-form");
  if (!form) return;

  const tipoSelect = form.querySelector("#tipo-viaje");
  const itemSelect = form.querySelector("#item-select");
  const destinoFields = form.querySelectorAll('[data-dynamic^="destino"]');
  const experienciaFields = form.querySelectorAll('[data-dynamic^="experiencia"]');

  function fillItemOptions(kind){
    const list = kind === "destino" ? AUREVIA_DATA.destinos : AUREVIA_DATA.experiencias;
    itemSelect.innerHTML = list.map(i => `<option value="${i.id}">${pick(i.nombre)}</option>`).join("");
  }

  // Solo los campos del bloque visible (destino o experiencia) son obligatorios;
  // los del bloque oculto se liberan para que el navegador no bloquee el envío.
  function toggleDynamicFields(kind){
    destinoFields.forEach(f => {
      f.classList.toggle("is-visible", kind === "destino");
      const input = f.querySelector("input, select");
      if (input) input.required = (kind === "destino");
    });
    experienciaFields.forEach(f => {
      f.classList.toggle("is-visible", kind === "experiencia");
      const input = f.querySelector("input, select");
      if (input) input.required = (kind === "experiencia");
    });
  }

  tipoSelect.addEventListener("change", () => {
    fillItemOptions(tipoSelect.value);
    toggleDynamicFields(tipoSelect.value);
  });

  // "Hotel preferido" muestra solo los hoteles aliados de la categoría elegida
  const catHotel = form.querySelector("#categoria-hotel");
  const hotelSelect = form.querySelector("#hotel-preferido");
  function fillHotelOptions(){
    if (!hotelSelect) return;
    const prev = hotelSelect.value;
    const hoteles = AUREVIA_DATA.aliados.filter(a => a.categoria === "hotel" && a.nivel === catHotel.value);
    hotelSelect.innerHTML = `<option value="">${t("opt_sin_preferencia")}</option>` +
      hoteles.map(h => `<option value="${h.id}">${h.nombre}</option>`).join("");
    if (hoteles.some(h => h.id === prev)) hotelSelect.value = prev;
  }
  catHotel?.addEventListener("change", fillHotelOptions);
  document.addEventListener("aurevia:lang-changed", fillHotelOptions);
  fillHotelOptions();

  // Preselección desde la URL (ej. viene de una tarjeta de destinos.html)
  const params = new URLSearchParams(location.search);
  const urlKind = params.get("tipo");
  const urlItem = params.get("item");
  fillItemOptions(tipoSelect.value);
  toggleDynamicFields(tipoSelect.value);
  if (urlKind && (urlKind === "destino" || urlKind === "experiencia")){
    tipoSelect.value = urlKind;
    fillItemOptions(urlKind);
    toggleDynamicFields(urlKind);
    if (urlItem) itemSelect.value = urlItem;
    setTimeout(() => document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" }), 300);
  }

  /* Cada solicitud va a dos sitios a la vez:
     1) Base de datos (Supabase, tabla "solicitudes"): es lo que se ve en el panel /gestion/.
        La clave de abajo es la pública: solo permite INSERTAR, nunca leer.
     2) Correo a concierge@aurevia-luxury.com vía FormSubmit. La primera vez, FormSubmit manda
        un correo de activación a esa casilla; hay que pulsar "Activate Form" una sola vez. */
  const SUPABASE_URL = "https://ddxuhxuwsnygwidutuhs.supabase.co";
  const SUPABASE_KEY = "sb_publishable_za5B5swJm-gmYjGoCIqHqg_HyKFJUUU";
  const FORM_ENDPOINT = "https://formsubmit.co/ajax/concierge@aurevia-luxury.com";

  const txt = (v, max) => { const s = String(v == null ? "" : v).trim().slice(0, max); return s || null; };
  const num = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 1 && n <= 500 ? n : null; };
  function nombreEnEspanol(data){
    const lista = data.get("tipo-viaje") === "destino" ? AUREVIA_DATA.destinos : AUREVIA_DATA.experiencias;
    const item = lista.find(i => i.id === data.get("item-select"));
    return item ? (item.nombre.es || item.nombre) : "";
  }
  function hotelNombre(id){
    const h = id ? AUREVIA_DATA.aliados.find(a => a.id === id) : null;
    return h ? h.nombre : "";
  }
  async function guardarEnBaseDeDatos(data, itemText){
    const esDestino = data.get("tipo-viaje") === "destino";
    const fila = {
      idioma: getLang(),
      nombre: txt(data.get("nombre"), 80), apellido: txt(data.get("apellido"), 80),
      pais: txt(data.get("pais"), 80), pasaporte: txt(data.get("pasaporte"), 40),
      telefono: txt(data.get("telefono"), 40), correo: txt(data.get("correo"), 160),
      tipo: esDestino ? "destino" : "experiencia",
      // el nombre se guarda siempre en español, para que el panel y el Excel no mezclen idiomas
      item_id: txt(data.get("item-select"), 80), item_nombre: txt(nombreEnEspanol(data), 160),
      // solo se guardan los campos del bloque visible (destino o experiencia)
      num_personas: esDestino ? num(data.get("num-personas")) : null,
      // categoría y guía van como código fijo (4-estrellas, luxury, es, en…), igual en ambos idiomas
      categoria_hotel: esDestino ? txt(data.get("categoria-hotel"), 20) : null,
      hotel_preferido: esDestino ? txt(hotelNombre(data.get("hotel-preferido")), 120) : null,
      guia: esDestino ? txt(data.get("guia"), 5) : null,
      num_invitados: esDestino ? null : num(data.get("num-invitados")),
      fecha_tentativa: esDestino ? null : (data.get("fecha-tentativa") || null),
      mensaje: txt(data.get("mensaje"), 2000)
    };
    const res = await fetch(SUPABASE_URL + "/rest/v1/solicitudes", {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_KEY, "Prefer": "return=minimal" },
      body: JSON.stringify(fila)
    });
    if (!res.ok) throw new Error("BD " + res.status);
  }
  const submitBtn = form.querySelector('button[type="submit"]');
  const successEl = document.getElementById("form-success");
  const showMsg = (key, ok) => {
    successEl.textContent = t(key);
    successEl.classList.add("is-visible");
    successEl.classList.toggle("is-error", !ok);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()){ form.reportValidity(); return; }
    if (form.elements["_honey"] && form.elements["_honey"].value) return; // anti-spam
    const data = new FormData(form);
    const itemText = itemSelect.options[itemSelect.selectedIndex]?.text || "";
    const payload = {
      _subject: "Nueva solicitud de viaje — AUREVIA (" + itemText + ")",
      _template: "table", _captcha: "false",
      _replyto: data.get("correo"),
      Idioma_del_sitio: getLang(),
      Interes: data.get("tipo-viaje") + " — " + itemText
    };
    data.forEach((v, k) => { if (!k.startsWith("_") && v !== "") payload[k] = v; });
    // en el correo, la categoría, el hotel y el guía van con su nombre legible, no con el código
    ["categoria-hotel", "hotel-preferido", "guia"].forEach(k => {
      const sel = form.elements[k];
      if (payload[k] && sel && sel.selectedOptions[0]) payload[k] = sel.selectedOptions[0].text;
    });
    const label = submitBtn.textContent;
    submitBtn.disabled = true; submitBtn.textContent = t("form_enviando");
    try {
      // Se intenta guardar y enviar el correo a la vez; basta con que uno de los dos
      // funcione para no perder la solicitud. Solo si fallan ambos se avisa al viajero.
      const [bd, correo] = await Promise.allSettled([
        guardarEnBaseDeDatos(data, itemText),
        fetch(FORM_ENDPOINT, {
          method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload)
        }).then(res => { if (!res.ok) throw new Error("HTTP " + res.status); })
      ]);
      if (bd.status === "rejected" && correo.status === "rejected") throw new Error("sin envío");
      form.reset();
      fillItemOptions(tipoSelect.value);
      toggleDynamicFields(tipoSelect.value);
      showMsg("form_exito", true);
    } catch (err) {
      showMsg("form_error", false);
    } finally {
      submitBtn.disabled = false; submitBtn.textContent = label;
    }
  });

  document.addEventListener("aurevia:lang-changed", () => fillItemOptions(tipoSelect.value));
}

/* ---------- 7. Año dinámico en footer ---------- */
function initFooterYear(){
  document.querySelectorAll("[data-year]").forEach(el => { el.textContent = new Date().getFullYear(); });
}

/* ---------- 8. Inyección del logo SVG en todos los .logo-mark ---------- */
function initLogoMarks(){
  document.querySelectorAll(".logo-mark").forEach(el => {
    el.innerHTML = `
    <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 2H58V58H2V2Z" stroke="currentColor" stroke-width="2.4"/>
      <path d="M2 34L20 14L34 30L44 18L58 34" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M2 44L24 20L58 44" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
    </svg>`;
  });
}

/* ---------- 9. Botón flotante de WhatsApp ---------- */
function initWhatsappFloat(){
  document.querySelectorAll(".whatsapp-float").forEach(el => {
    if (!el.querySelector("svg")) el.insertAdjacentHTML("afterbegin", ICONS.whatsapp);
  });
  document.querySelectorAll(".ic-whatsapp").forEach(el => { el.innerHTML = ICONS.whatsapp; });
}


/* ---------- Carrusel de celebraciones (swipe en móvil, flechas, puntos, autoplay) ---------- */
function initCelebrationCarousel(){
  const root = document.querySelector(".celebration-carousel");
  if (!root) return;
  const track = root.querySelector(".cc-track");
  const slides = [...track.children];
  const prev = root.querySelector(".cc-prev"), next = root.querySelector(".cc-next");
  const dotsBox = root.querySelector(".cc-dots");
  prev.innerHTML = ICONS.chevronLeft; next.innerHTML = ICONS.chevronRight;
  const dots = slides.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", (i + 1) + " / " + slides.length);
    b.addEventListener("click", () => go(i));
    dotsBox.appendChild(b); return b;
  });
  let idx = 0;
  const go = i => {
    idx = (i + slides.length) % slides.length;
    track.scrollTo({ left: idx * track.clientWidth, behavior: "smooth" });
  };
  const sync = () => {
    idx = Math.round(track.scrollLeft / track.clientWidth);
    dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
  };
  track.addEventListener("scroll", () => { clearTimeout(sync._t); sync._t = setTimeout(sync, 60); }, { passive: true });
  prev.addEventListener("click", () => go(idx - 1));
  next.addEventListener("click", () => go(idx + 1));
  window.addEventListener("resize", () => track.scrollTo({ left: idx * track.clientWidth, behavior: "auto" }));
  root.addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(idx - 1); if (e.key === "ArrowRight") go(idx + 1); });
  // Autoplay: se detiene al tocar/pasar el mouse y respeta "reducir movimiento"
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer = null;
  const start = () => { if (!reduce && !timer) timer = setInterval(() => go(idx + 1), 5000); };
  const stop = () => { clearInterval(timer); timer = null; };
  ["mouseenter","touchstart","focusin"].forEach(e => root.addEventListener(e, stop, { passive: true }));
  ["mouseleave","focusout"].forEach(e => root.addEventListener(e, start));
  root.addEventListener("touchend", () => setTimeout(start, 6000), { passive: true });
  sync(); start();
}

/* ---------- Iconos de los bloques de confianza ---------- */
function initDataIcons(){
  document.querySelectorAll("[data-icon]").forEach(el => {
    if (!el.firstChild && ICONS[el.dataset.icon]) el.innerHTML = ICONS[el.dataset.icon];
  });
}

/* ---------- Init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  applyLang();
  initHeader();
  initLogoMarks();
  renderAllGrids();
  initModal();
  initCounts();
  initContactForm();
  initFooterYear();
  initWhatsappFloat();
  initDataIcons();
  initCelebrationCarousel();
  initReveal();
});
document.addEventListener("aurevia:lang-changed", () => {
  REVEAL_INSTANT = true;
  renderAllGrids();
  markReveal();
  REVEAL_INSTANT = false;
});
