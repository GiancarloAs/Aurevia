#!/usr/bin/env node
/* =========================================================
   AUREVIA — Generador de idiomas y SEO
   ---------------------------------------------------------
   Uso (desde la raíz del sitio):   node tools/build.js

   Las páginas de la raíz (index.html, destinos.html…) son el original en español.
   Este script:
     1. Escribe en cada página la cabecera SEO (title, description, canonical,
        hreflang ES/EN/FR, Open Graph, Twitter y datos estructurados JSON-LD).
     2. Genera las versiones /en/ y /fr/ con todos los textos traducidos
        (js/i18n.js, js/data.js y js/img-seo.js).
     3. Deja ya escritas en el HTML las tarjetas de destinos, experiencias y aliados,
        para que los buscadores lean el contenido sin ejecutar JavaScript.
     4. Regenera sitemap.xml (con hreflang e imágenes) y robots.txt.

   Hay que ejecutarlo después de cambiar data.js, i18n.js, las imágenes o una página.
   No necesita instalar nada: solo Node.js.
   ========================================================= */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT_DIR = path.resolve(__dirname, "..");
const SITE = "https://www.aurevia-luxury.com";
const LANGS = ["es", "en", "fr"];
const OG_LOCALE = { es: "es_PE", en: "en_US", fr: "fr_FR" };
const read = f => fs.readFileSync(path.join(ROOT_DIR, f), "utf8");
const huella = f => require("crypto").createHash("md5").update(fs.readFileSync(path.join(ROOT_DIR, f))).digest("hex").slice(0, 8);

/* ---------- Metadatos de cada página ---------- */
const PAGES = [
  {
    file: "index.html", og: "hero-portada-01.jpg", type: "WebPage",
    title: {
      es: "AUREVIA — Viajes de lujo a medida en Cusco y Machu Picchu",
      en: "AUREVIA — Bespoke luxury travel in Cusco and Machu Picchu",
      fr: "AUREVIA — Voyages de luxe sur mesure au Pérou"
    },
    description: {
      es: "Concierge de viajes de lujo en Perú: itinerarios privados por Cusco, el Valle Sagrado y Machu Picchu, con guías especializados, hoteles y trenes seleccionados.",
      en: "Luxury travel concierge in Peru: private itineraries through Cusco, the Sacred Valley and Machu Picchu, with specialist guides and hand-picked hotels and trains.",
      fr: "Concierge de voyages de luxe au Pérou : itinéraires privés à Cusco, dans la Vallée Sacrée et au Machu Picchu, avec guides spécialisés, hôtels et trains sélectionnés."
    }
  },
  {
    file: "destinos.html", og: "destino-machu-picchu-01.jpg", type: "CollectionPage", crumb: "nav_destinos",
    title: {
      es: "Destinos en Cusco y Machu Picchu — AUREVIA",
      en: "Destinations in Cusco and Machu Picchu — AUREVIA",
      fr: "Destinations à Cusco et au Machu Picchu — AUREVIA"
    },
    description: {
      es: "Cusco, Valle Sagrado, Machu Picchu, Montaña de 7 Colores, Laguna Humantay, 7 Lagunas y Camino Inka con guía privado y transporte dedicado.",
      en: "Cusco, the Sacred Valley, Machu Picchu, Rainbow Mountain, Humantay Lake, Seven Lakes and the Inca Trail with a private guide and dedicated transport.",
      fr: "Cusco, la Vallée Sacrée, le Machu Picchu, la Montagne aux Sept Couleurs, le lac Humantay, les Sept Lacs et le Chemin de l'Inca avec guide privé et transport dédié."
    }
  },
  {
    file: "experiencias.html", og: "experiencia-boda-andina-01.jpg", type: "CollectionPage", crumb: "nav_experiencias",
    title: {
      es: "Experiencias de lujo en los Andes — AUREVIA",
      en: "Luxury experiences in the Andes — AUREVIA",
      fr: "Expériences de luxe dans les Andes — AUREVIA"
    },
    description: {
      es: "Boda andina, pedida de mano, luna de miel, Cusco a la Mesa, Cusco en familia y desayuno frente al Huaynapicchu: experiencias privadas diseñadas a medida.",
      en: "Andean wedding, marriage proposal, honeymoon, Cusco at the Table, Cusco with the family and breakfast facing Huaynapicchu: private experiences designed around you.",
      fr: "Mariage andin, demande en mariage, lune de miel, Cusco à table, Cusco en famille et petit-déjeuner face au Huaynapicchu : des expériences privées sur mesure."
    }
  },
  {
    file: "aliados.html", og: "aliado-tren-01.jpg", type: "CollectionPage", crumb: "nav_aliados",
    title: {
      es: "Hoteles y trenes a Machu Picchu — Aliados AUREVIA",
      en: "Hotels and trains to Machu Picchu — AUREVIA partners",
      fr: "Hôtels et trains pour le Machu Picchu — Partenaires AUREVIA"
    },
    description: {
      es: "Hoteles 4 estrellas, 5 estrellas y Luxury en Cusco, Valle Sagrado y Machu Picchu, y trenes PeruRail, Belmond e Inca Rail evaluados por AUREVIA.",
      en: "4-star, 5-star and luxury hotels in Cusco, the Sacred Valley and Machu Picchu, plus PeruRail, Belmond and Inca Rail trains vetted by AUREVIA.",
      fr: "Hôtels 4 étoiles, 5 étoiles et de luxe à Cusco, dans la Vallée Sacrée et au Machu Picchu, et trains PeruRail, Belmond et Inca Rail sélectionnés par AUREVIA."
    }
  },
  {
    file: "sobre-nosotros.html", og: "destino-cusco-ciudad-01.jpg", type: "AboutPage", crumb: "nav_nosotros",
    title: {
      es: "Sobre nosotros — AUREVIA Luxury Travel Concierge",
      en: "About us — AUREVIA Luxury Travel Concierge",
      fr: "À propos — AUREVIA Luxury Travel Concierge"
    },
    description: {
      es: "AUREVIA nace en Cusco: un concierge de viajes que diseña cada itinerario desde cero, con un solo punto de contacto antes, durante y después del viaje.",
      en: "AUREVIA was born in Cusco: a travel concierge that designs every itinerary from scratch, with a single point of contact before, during and after the trip.",
      fr: "AUREVIA est née à Cusco : un concierge de voyage qui conçoit chaque itinéraire de zéro, avec un interlocuteur unique avant, pendant et après le voyage."
    }
  }
];

/* ---------- Carga del código del sitio (mismos datos y plantillas que en el navegador) ---------- */
function loadSite(lang){
  const root = lang === "es" ? "" : "../";
  const noop = () => {};
  const ctx = {
    console,
    document: { documentElement: { lang, dataset: { root } }, addEventListener: noop, querySelectorAll: () => [], querySelector: () => null },
    window: { matchMedia: () => ({ matches: false }), addEventListener: noop },
    localStorage: { getItem: () => null, setItem: noop },
    CustomEvent: function(){}, IntersectionObserver: function(){}
  };
  vm.createContext(ctx);
  for (const f of ["js/icons.js", "js/i18n.js", "js/data.js", "js/img-seo.js", "js/main.js"]){
    // const/let de nivel superior pasan a var para poder leerlos desde aquí
    vm.runInContext(read(f).replace(/^(const|let) /gm, "var "), ctx, { filename: f });
  }
  return ctx;
}
const SITES = Object.fromEntries(LANGS.map(l => [l, loadSite(l)]));
const S = SITES.es;
const DATA = S.AUREVIA_DATA, SEO = S.AUREVIA_IMG_SEO, UI = S.UI_STRINGS;
const t = (lang, k) => UI[lang][k] || UI.es[k];
const pickL = (f, lang) => f == null ? "" : (typeof f === "object" ? (f[lang] || f.es) : f);

/* ---------- Utilidades ---------- */
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pageUrl = (file, lang) => SITE + "/" + (lang === "es" ? "" : lang + "/") + (file === "index.html" ? "" : file);
const imgUrl = f => SITE + "/img/" + f;
const imgAltL = (f, lang) => SEO[f] ? (SEO[f].alt[lang] || SEO[f].alt.es) : "";

/* ---------- Datos estructurados (schema.org) ---------- */
function orgNode(lang){
  return {
    "@type": "TravelAgency", "@id": SITE + "/#organizacion",
    name: "AUREVIA Luxury Travel Concierge", alternateName: "AUREVIA",
    url: SITE + "/", logo: SITE + "/img/logo-aurevia.png", image: imgUrl("hero-portada-01.jpg"),
    description: PAGES[0].description[lang],
    email: "concierge@aurevia-luxury.com", telephone: "+51978276600",
    address: { "@type": "PostalAddress", addressLocality: "Cusco", addressRegion: "Cusco", addressCountry: "PE" },
    areaServed: [
      { "@type": "Place", name: "Cusco" }, { "@type": "Place", name: pickL({ es: "Valle Sagrado", en: "Sacred Valley", fr: "Vallée Sacrée" }, lang) },
      { "@type": "Place", name: "Machu Picchu" }
    ],
    sameAs: ["https://www.instagram.com/aurevia_luxurytravel/"],
    knowsLanguage: ["es", "en", "fr"],
    contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", email: "concierge@aurevia-luxury.com",
      telephone: "+51978276600", availableLanguage: ["Spanish", "English", "French"] }]
  };
}
function itemsFor(page, lang){
  const url = pageUrl(page.file, lang);
  const photos = it => [it.imagen, ...(it.galeria || [])].filter((f, i, a) => a.indexOf(f) === i && !(it.portadaProvisional && f === it.imagen)).map(imgUrl);
  if (page.file === "destinos.html") return DATA.destinos.map(d => ({
    "@type": "TouristDestination", "@id": url + "#" + d.id, name: pickL(d.nombre, lang),
    description: pickL(d.descripcion, lang), image: photos(d),
    containedInPlace: { "@type": "AdministrativeArea", name: "Cusco, Perú" },
    touristType: pickL(S.CATEGORY_LABELS[d.categoria], lang)
  }));
  if (page.file === "experiencias.html") return DATA.experiencias.map(e => ({
    "@type": "TouristTrip", "@id": url + "#" + e.id, name: pickL(e.nombre, lang),
    description: pickL(e.descripcion, lang), image: photos(e),
    provider: { "@id": SITE + "/#organizacion" },
    ...(e.ruta ? { itinerary: { "@type": "ItemList", itemListElement: pickL(e.ruta, lang).split(" · ").map((n, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Place", name: n } })) } } : {})
  }));
  if (page.file === "aliados.html") return DATA.aliados.map(a => a.categoria === "hotel" ? {
    "@type": "Hotel", "@id": url + "#" + a.id, name: a.nombre, description: pickL(a.descripcion, lang), image: [a.imagen, ...(a.galeria || [])].map(imgUrl),
    address: { "@type": "PostalAddress", addressLocality: pickL((DATA.destinos.find(d => d.id === a.ciudad) || {}).nombre, lang) || "Cusco", addressCountry: "PE" },
    ...(a.nivel === "4-estrellas" ? { starRating: { "@type": "Rating", ratingValue: "4" } } : a.nivel === "5-estrellas" ? { starRating: { "@type": "Rating", ratingValue: "5" } } : {})
  } : {
    "@type": "TrainTrip", "@id": url + "#" + a.id, name: a.nombre, description: pickL(a.descripcion, lang), image: imgUrl(a.imagen),
    provider: { "@type": "Organization", name: a.empresa === "incarail" ? "Inca Rail" : (a.id.startsWith("belmond") ? "Belmond" : "PeruRail") },
    departureStation: { "@type": "TrainStation", name: pickL(a.salida, lang) },
    arrivalStation: { "@type": "TrainStation", name: "Machu Picchu Pueblo (Aguas Calientes)" }
  });
  return null;
}
function jsonLd(page, lang){
  const url = pageUrl(page.file, lang);
  const graph = [
    orgNode(lang),
    { "@type": "WebSite", "@id": SITE + "/#sitio", url: SITE + "/", name: "AUREVIA", inLanguage: ["es", "en", "fr"], publisher: { "@id": SITE + "/#organizacion" } }
  ];
  const webpage = {
    "@type": page.type, "@id": url + "#pagina", url, name: page.title[lang], description: page.description[lang],
    inLanguage: lang, isPartOf: { "@id": SITE + "/#sitio" }, about: { "@id": SITE + "/#organizacion" },
    primaryImageOfPage: { "@type": "ImageObject", url: imgUrl(page.og), caption: imgAltL(page.og, lang) }
  };
  if (page.crumb){
    webpage.breadcrumb = { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: t(lang, "nav_inicio"), item: pageUrl("index.html", lang) },
      { "@type": "ListItem", position: 2, name: t(lang, page.crumb), item: url }
    ] };
  }
  const items = itemsFor(page, lang);
  if (items){
    graph.push(...items);
    webpage.mainEntity = { "@type": "ItemList", numberOfItems: items.length,
      itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, item: { "@id": it["@id"] } })) };
  }
  graph.push(webpage);
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 1).replace(/<\//g, "<\\/");
}

/* ---------- Cabecera SEO ---------- */
function seoHead(page, lang){
  const url = pageUrl(page.file, lang);
  const r = lang === "es" ? "" : "../";
  const og = SEO[page.og] || { w: 1200, h: 630 };
  const alts = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${pageUrl(page.file, l)}">`).join("\n");
  return `<!-- SEO:inicio (generado por tools/build.js) -->
<title>${esc(page.title[lang])}</title>
<meta name="description" content="${esc(page.description[lang])}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
${alts}
<link rel="alternate" hreflang="x-default" href="${pageUrl(page.file, "es")}">
<meta name="theme-color" content="#4C5A6F">
<meta name="author" content="AUREVIA Luxury Travel Concierge">
<meta name="geo.region" content="PE-CUS">
<meta name="geo.placename" content="Cusco">
<meta property="og:type" content="website">
<meta property="og:site_name" content="AUREVIA Luxury Travel Concierge">
<meta property="og:title" content="${esc(page.title[lang])}">
<meta property="og:description" content="${esc(page.description[lang])}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${imgUrl(page.og)}">
<meta property="og:image:width" content="${og.w}">
<meta property="og:image:height" content="${og.h}">
<meta property="og:image:alt" content="${esc(imgAltL(page.og, lang))}">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
${LANGS.filter(l => l !== lang).map(l => `<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`).join("\n")}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title[lang])}">
<meta name="twitter:description" content="${esc(page.description[lang])}">
<meta name="twitter:image" content="${imgUrl(page.og)}">
<meta name="twitter:image:alt" content="${esc(imgAltL(page.og, lang))}">
<link rel="icon" href="${r}favicon.ico" sizes="any">
<link rel="icon" href="${r}favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
${page.file === "index.html" ? `<link rel="preload" as="image" href="${r}img/hero-portada-01.jpg" fetchpriority="high">\n` : ""}<script type="application/ld+json">
${jsonLd(page, lang)}
</script>
<!-- SEO:fin -->`;
}

/* ---------- Contenido ya renderizado (mismas plantillas que main.js) ---------- */
function prerender(id, lang){
  const c = SITES[lang];
  const D = c.AUREVIA_DATA;
  switch (id){
    case "home-destinos": return D.destinos.slice(0, 6).map(i => c.cardTemplate(i, "destino")).join("");
    case "home-experiencias": return D.experiencias.slice(0, 6).map(i => c.cardTemplate(i, "experiencia")).join("");
    case "destinos-grid": return D.destinos.map(i => c.cardTemplate(i, "destino")).join("");
    case "experiencias-grid": return D.experiencias.map(i => c.cardTemplate(i, "experiencia")).join("");
    case "estancias-grid": {
      const h = D.aliados.filter(a => a.categoria === "hotel");
      const first = c.HOTEL_LEVELS.find(n => h.some(x => x.nivel === n));
      return h.filter(x => x.nivel === first).map(c.allyCardTemplate).join("");
    }
    case "trenes-grid": {
      const tr = D.aliados.filter(a => a.categoria === "tren");
      const first = c.TRAIN_COMPANIES.find(co => tr.some(x => x.empresa === co.id));
      return tr.filter(x => x.empresa === first.id).map(c.allyCardTemplate).join("");
    }
    case "allies-track": return D.aliados.map(a => `
    <div class="ally">
      <div class="ally-media"><img src="${c.asset(a.imagen)}" alt="${esc(c.imgAlt(a.imagen, a.nombre))}" width="600" height="600" loading="lazy" decoding="async"></div>
      <span>${a.nombre}<br><small>${a.nivel ? c.categoryLabel(a.nivel) : c.pick(a.tipo)}</small></span>
    </div>`).join("");
  }
  return "";
}

/* ---------- Construcción de cada página ---------- */
function build(page, lang){
  let h = read(page.file);
  const r = lang === "es" ? "" : "../";
  h = h.replace(/<!-- SEO:inicio[\s\S]*?<!-- SEO:fin -->/, () => seoHead(page, lang));
  h = h.replace(/<html[^>]*>/, `<html lang="${lang}"${r ? ` data-root="${r}"` : ""}>`);
  // textos de la interfaz
  h = h.replace(/(<(\w+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, txt, close) => open + esc(t(lang, key)).replace(/&quot;/g, '"') + close);
  h = h.replace(/(<[^>]*\sdata-i18n-aria="([^"]+)"[^>]*>)/g, (m, tagTxt, key) => tagTxt.replace(/aria-label="[^"]*"/, `aria-label="${esc(t(lang, key))}"`));
  h = h.replace(/(<img\b[^>]*\sdata-i18n-alt="([^"]+)"[^>]*>)/g, (m, tagTxt, key) => tagTxt.replace(/\salt="[^"]*"/, ` alt="${esc(t(lang, key))}"`));
  h = h.replace(/<img\b[^>]*\sdata-seo-alt\b[^>]*>/g, tagTxt => {
    const f = (tagTxt.match(/src="([^"]+)"/) || [])[1].split("/").pop();
    return SEO[f] ? tagTxt.replace(/\salt="[^"]*"/, ` alt="${esc(SEO[f].alt[lang] || SEO[f].alt.es)}"`) : tagTxt;
  });
  // tarjetas ya escritas en el HTML
  h = h.replace(/(<div class="[^"]*" id="([\w-]+)">)<!--pre-->[\s\S]*?<!--\/pre-->/g, (m, open, id) => open + "<!--pre-->" + prerender(id, lang) + "<!--/pre-->");
  // cifras de "Sobre nosotros"
  h = h.replace(/(<b data-count="(\w+)">)\d*(<\/b>)/g, (m, a, k, b) => a + DATA[k].length + b);
  // selector de idioma: enlaces a la misma página en cada idioma
  h = h.replace(/<a href="[^"]*" data-lang="(\w+)"([^>]*)>/g, (m, l, rest) => {
    const target = (l === "es" ? "" : l + "/") + page.file;
    const href = r + target;
    const active = l === lang ? ' class="is-active" aria-current="true"' : "";
    return `<a href="${href}" data-lang="${l}"${rest.replace(/ class="[^"]*"| aria-current="[^"]*"/g, "")}${active}>`;
  });
  // mensaje de WhatsApp en el idioma de la página
  h = h.replace(/(https:\/\/wa\.me\/51978276600\?text=)[^"]*/g, (m, a) => a + encodeURIComponent(t(lang, "whatsapp_msg")));
  // versión en css/js (?v=huella del archivo) para que los navegadores tomen siempre la última publicada
  h = h.replace(/((?:src|href)=")((?:css|js)\/[\w.-]+\.(?:css|js))(?:\?v=\w+)?"/g, (m, a, f) => `${a}${f}?v=${huella(f)}"`);
  // rutas a recursos compartidos desde /en/ y /fr/
  if (r) h = h.replace(/(\s(?:src|href)=")(css|js|img)\//g, `$1${r}$2/`);
  return h;
}

/* ---------- Ejecución ---------- */
for (const l of ["en", "fr"]) fs.mkdirSync(path.join(ROOT_DIR, l), { recursive: true });
for (const page of PAGES){
  for (const lang of LANGS){
    const out = path.join(ROOT_DIR, lang === "es" ? "" : lang, page.file);
    fs.writeFileSync(out, build(page, lang));
  }
}

/* ---------- sitemap.xml (hreflang + imágenes de cada página) ---------- */
function pageImages(page){
  const all = it => [it.imagen, ...(it.galeria || [])];
  let files = [page.og];
  const html = read(page.file);
  for (const m of html.matchAll(/img\/([\w.-]+\.jpg)/g)) files.push(m[1]);
  if (page.file === "index.html") files.push(...DATA.destinos.slice(0, 6).map(i => i.imagen), ...DATA.experiencias.slice(0, 6).map(i => i.imagen), ...DATA.aliados.map(a => a.imagen));
  if (page.file === "destinos.html") DATA.destinos.forEach(d => files.push(...all(d)));
  if (page.file === "experiencias.html") DATA.experiencias.forEach(e => files.push(...all(e)));
  if (page.file === "aliados.html") DATA.aliados.forEach(a => files.push(...all(a)));
  return [...new Set(files)].filter(f => fs.existsSync(path.join(ROOT_DIR, "img", f)));
}
const today = new Date().toISOString().slice(0, 10);
let sm = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
`;
for (const page of PAGES){
  const imgs = pageImages(page);
  for (const lang of LANGS){
    sm += `  <url>\n    <loc>${pageUrl(page.file, lang)}</loc>\n    <lastmod>${today}</lastmod>\n`;
    for (const l of LANGS) sm += `    <xhtml:link rel="alternate" hreflang="${l}" href="${pageUrl(page.file, l)}"/>\n`;
    sm += `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(page.file, "es")}"/>\n`;
    for (const f of imgs) sm += `    <image:image><image:loc>${imgUrl(f)}</image:loc></image:image>\n`;
    sm += `  </url>\n`;
  }
}
sm += `</urlset>\n`;
fs.writeFileSync(path.join(ROOT_DIR, "sitemap.xml"), sm);
fs.writeFileSync(path.join(ROOT_DIR, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /tools/\nDisallow: /originales/\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`OK: ${PAGES.length} páginas × ${LANGS.length} idiomas, sitemap.xml y robots.txt generados.`);
