/* Descarga de graficos en PNG y PDF para documentos academicos (normas APA), uno por uno y tal como estan
   en pantalla en ese momento. Lo usan el Observatorio y los graficos interactivos del sitio.

   La imagen sale limpia: fondo blanco, colores para papel y leyenda dentro del grafico. En APA el numero, el
   titulo y la nota de una figura se escriben en el documento, asi que no van en la imagen: el titulo se propone
   como nombre del archivo y el boton "Copiar cita APA" entrega titulo, nota y referencia listos para pegar.
   No usa librerias ni envia datos a ningun servidor.

   De donde sale cada grafico:
     Observatorio   app.js deja en el elemento la propiedad "grafico" (ver herramientas/parche-observatorio.py)
                      { tipo: "echarts", ver: instancia, crear: echarts.init }  o  { tipo: "mapa", ver: mapa }
     Graficos       vivos.js y valoracion.js dejan en el lienzo la funcion "ampliar(escala, preparar)"    */
(function () {
  "use strict";
  var ANCHO_MINIMO = 2400, MARGEN = 12, LETRA = "Arial, Helvetica, sans-serif";
  var AUTORA = "Dorcas Saray Caicedo Mosquera", SITIO = "https://dorcas-mosquera.github.io/";
  var FUENTES = {
    terridata_nacional: "TerriData, Departamento Nacional de Planeación (DNP)",
    dnp_oec: "Operaciones efectivas de caja, Departamento Nacional de Planeación (DNP)",
    men_educacion_depto: "Ministerio de Educación Nacional",
    derivado: "cálculos propios del Observatorio a partir de fuentes oficiales",
    dane_pobreza_departamental: "Pobreza monetaria departamental, DANE",
    cede_caracteristicas: "Panel municipal del CEDE, Universidad de los Andes",
    dane_va_municipal: "Valor agregado municipal, DANE",
    dane_pib_departamental: "PIB departamental, DANE",
    anh_crudo: "Agencia Nacional de Hidrocarburos (ANH)",
    anh_gas: "Agencia Nacional de Hidrocarburos (ANH)",
    fiscalia_feminicidio: "Fiscalía General de la Nación"
  };
  var FUENTE_GENERAL = "DANE, DNP (TerriData y OEC), CEDE, ANH, Fiscalía y MEN, según el indicador. El detalle está en Catálogo y métodos.";
  var app = document.getElementById("root");

  /* ---------- Utilidades ---------- */
  function crear(etiqueta, clase, contenido) { var e = document.createElement(etiqueta); if (clase) e.className = clase; if (contenido) e.textContent = contenido; return e; }
  function limpio(t) { return (t || "").replace(/\s+/g, " ").trim(); }
  function normal(t) { return limpio(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  // Nombre sugerido al guardar: el titulo de la figura, sin los signos que Windows no admite.
  function archivo(t) { return limpio(t.replace(/[\\/:*?"<>|\u00bf]/g, " ")).slice(0, 120).trim(); }
  function visible(e) { return e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden"; }
  function lienzo(w, h) {
    var c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h);
    if (!c.getContext("2d")) throw new Error("lienzo"); return c;
  }

  // Los rotulos del Observatorio vienen sin tildes; en un documento academico deben llevarlas.
  var TILDES = {};
  ("regalías energía región regiones- índice índices déficit régimen básica básicas básico básicos pública públicas público públicos eléctrica eléctrico económica económicas económico económicos " +
    "matemáticas crítica crítico demografía tecnología fiscalía método métodos metodología línea líneas víctima víctimas hectárea hectáreas tamaño día días según municipio- petróleo aún límite límites estándar logarítmico cápita teórico empírico estadística económicamente nación demográfica demográfico " +
    "sintético sintéticos número números código códigos análisis máximo mínimo rápido histórica histórico período geográfica geográfico Orinoquía Amazonía Caquetá Córdoba Bolívar Boyacá Atlántico Chocó Nariño Quindío Guainía Vaupés Bogotá")
    .split(" ").forEach(function (p) { if (!/-$/.test(p)) TILDES[normal(p)] = p.toLowerCase(); });
  function tildes(t) {
    return String(t).replace(/[a-zA-Z]+/g, function (p, i, todo) {
      if (/[\u00c0-\u024f]/.test((todo[i - 1] || "") + (todo[i + p.length] || ""))) return p;   // parte de una palabra ya acentuada
      var b = p.toLowerCase(), n = /[cs]ion$/.test(b) ? b.replace(/ion$/, "i\u00f3n") : b === "anio" ? "a\u00f1o" : b === "anios" ? "a\u00f1os" : TILDES[b];
      if (!n) return p;
      return p === p.toUpperCase() && p.length > 1 ? n.toUpperCase() : /^[A-Z]/.test(p) ? n.charAt(0).toUpperCase() + n.slice(1) : n;
    });
  }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ---------- Colores para papel ----------
     Las pantallas son oscuras. Aqui cada color tiene su equivalente legible sobre blanco. */
  var TINTA = "#1f2a30", GRIS = "#4f5b62", REJILLA = "#dde3e6";

  function leer(c) {
    var m = /^#([0-9a-f]{3,8})$/i.exec(c), n;
    if (m) { n = m[1].length < 6 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map(function (i) { return parseInt(n.substr(i, 2), 16); }).concat(1); }
    m = /^rgba?\(([^)]+)\)$/i.exec(c); if (!m) return null;
    n = m[1].split(/[\s,/]+/).map(Number); return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1];
  }
  function lejos(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function poner(c, alfa) { return "rgba(" + c.slice(0, 3).map(Math.round).join(",") + "," + alfa + ")"; }

  // Rellenos y lineas de los graficos interactivos: [color en pantalla, color en papel].
  var CORAL = [[255, 138, 122], [224, 122, 95]], TURQUESA = [[0, 194, 199], [42, 165, 181]], AQUA = [[151, 235, 219], [163, 217, 204]], AZUL_HONDO = [[151, 235, 219], [11, 114, 133]];
  var NEUTRO = [[38, 84, 108], [230, 235, 238]], BLANCO = [[255, 255, 255], [255, 255, 255]], MENTA = [[218, 248, 227], [217, 178, 82]], CIELO = [[74, 168, 205], [110, 143, 190]], BASE = [[13, 74, 99], [232, 238, 240]];
  var FIJOS = [CORAL, TURQUESA, MENTA, CIELO, [[0, 134, 173], [74, 111, 165]], [[60, 112, 134], [185, 196, 202]], NEUTRO, [[0, 37, 58], [255, 255, 255]], [[15, 69, 96], [223, 229, 232]], [[18, 63, 87], [230, 235, 238]],
    [[255, 255, 255], [31, 42, 48]], [[227, 241, 238], [31, 42, 48]], [[166, 196, 203], [90, 103, 110]], [[255, 211, 203], [143, 50, 22]]];
  // Escalas y mezclas: un color intermedio en pantalla pasa al mismo punto de la escala en papel.
  var ESCALAS = [[BASE, TURQUESA], [TURQUESA, CORAL], [NEUTRO, CORAL], [NEUTRO, TURQUESA], [CORAL, BLANCO], [TURQUESA, BLANCO], [AQUA, BLANCO], [CIELO, BLANCO], [MENTA, BLANCO]];

  function relleno(color, hondo) {
    var c = leer(color); if (!c) return color;
    if (/,\s*\.\d+\)$/.test(color) && lejos(c, AQUA[0]) < 2) return poner([90, 103, 110], Math.min(1, c[3] + 0.1));   // rejillas y ejes
    // En un mapa los valores van de claro a oscuro, sin cambiar de tono, para que se lean tambien en blanco y negro.
    function papel(x) { return hondo === "mapa" && x === CORAL ? [11, 54, 84] : x[1]; }
    var fijo = [hondo ? AZUL_HONDO : AQUA].concat(FIJOS).filter(function (f) { return lejos(c, f[0]) < 3; })[0];
    if (fijo) return poner(papel(fijo), c[3]);
    var mejor = null, cerca = 8;
    ESCALAS.forEach(function (e) {
      var a = e[0][0], b = e[1][0], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1] + (c[2] - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
      t = Math.max(0, Math.min(1, t));
      var q = lejos(c, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]);
      if (q < cerca) { cerca = q; mejor = papel(e[0]).map(function (x, i) { return x + (papel(e[1])[i] - x) * t; }); }
    });
    return mejor ? poner(mejor, c[3]) : color;
  }
  function letra(color) {
    var c = leer(color); if (!c) return TINTA;
    if (lejos(c, CORAL[0]) < 3) return poner([168, 63, 36], c[3]);
    if (lejos(c, TURQUESA[0]) < 3 || lejos(c, AQUA[0]) < 3) return poner([11, 114, 133], c[3]);
    if (lejos(c, [166, 196, 203]) < 3) return poner([79, 91, 98], c[3]);
    return poner([31, 42, 48], c[3]);
  }
  // Lapiz que traduce los colores mientras el grafico se dibuja; los anios gigantes bajan a un tamanio de documento.
  function lapizDePapel(g, hondo) {
    var crudo = "#000";
    return new Proxy(g, {
      get: function (o, k) {
        if (k === "fillStyle") return crudo;
        if (k === "fillText") return function (t, x, y) { t = t.replace("La línea blanca", "La línea negra").replace(/^Promedio nacional: (.+)$/, hondo === "mapa" ? "Nacimientos por cada mil niñas de 10 a 14 años (promedio nacional: $1)" : "$&"); var antes = o.fillStyle; o.fillStyle = letra(crudo); o.fillText(t, x, y); o.fillStyle = antes; };
        return typeof o[k] === "function" ? o[k].bind(o) : o[k];
      },
      set: function (o, k, v) {
        if (k === "fillStyle") { crudo = v; o.fillStyle = relleno(v, hondo); }
        else if (k === "strokeStyle") o.strokeStyle = relleno(v, hondo);
        else if (k === "font") o.font = v.replace(/([\d.]+)px (?:Spectral.*)$/, function (_, n) { return Math.min(24, n) + "px " + '"Public Sans", ' + LETRA; });
        else o[k] = v;
        return true;
      }
    });
  }

  /* ---------- Graficos del Observatorio ---------- */

  var SERIES = { "#00c2c7": "#17899a", "#ff8a7a": "#d1603d", "#97ebdb": "#1f3a5f", "#0086ad": "#8a9ba8", "#daf8e3": "#c9a227", "#005582": "#5b3a6b", "#00304a": "#ffffff" };
  // Recorre la configuracion de ECharts: los textos pasan a tinta, los ejes a gris y las series a su color de papel.
  function aPapel(o, dentro) {
    Object.keys(o).forEach(function (k) {
      var v = o[k], ruta = /^(textStyle|axisLabel|nameTextStyle|label|subtextStyle)$/.test(k) ? "texto" : /^(axisLine|axisTick)$/.test(k) ? "eje" : k === "splitLine" ? "rejilla" : dentro;
      if (typeof v === "string" && /color$/i.test(k)) o[k] = dentro === "texto" ? TINTA : dentro === "eje" ? GRIS : dentro === "rejilla" ? REJILLA : SERIES[v.toLowerCase()] || v;
      else if (typeof v === "string" && k !== "name" && Array.isArray(o)) o[k] = SERIES[v.toLowerCase()] || v;
      else if (v && typeof v === "object") aPapel(v, ruta);
      if (k === "fontSize" && v === 12) o[k] = 13;
    });
  }

  // Se dibuja una copia fuera de pantalla: misma seleccion de anios y series, leyenda completa y sin barra de zoom.
  function ampliarEcharts(e, escala, unidad, nombres) {
    var g = e.grafico, op = g.ver.getOption(), torta = ((op.series || [])[0] || {}).type === "pie", w = torta ? 520 : Math.max(640, e.clientWidth), h = torta ? 280 : e.clientHeight;
    var ley = (op.legend || [])[0], extra = 0, abajo = 0, ctx = document.createElement("canvas").getContext("2d"), G = (op.grid || [])[0] || {}, ex = (op.xAxis || [])[0], ey = (op.yAxis || [])[0];
    // La pantalla recorta con puntos suspensivos los nombres largos; en la figura van completos.
    function rotulo(t) {
      var m = /^(.*?)\s*(\.\.\.|\u2026)$/.exec(t), de = m && nombres.filter(function (n) { return normal(n).indexOf(normal(m[1])) === 0; });
      return tildes(de && de.length ? de[0] : t);
    }
    unidad = mayuscula(tildes(unidad || ""));
    (op.xAxis || []).concat(op.yAxis || []).forEach(function (a) { if (a.name) a.name = mayuscula(tildes(a.name)); if (a.data) a.data = a.data.map(function (d) { return typeof d === "string" ? mayuscula(rotulo(d)) : d; }); });
    var elegidas = (ley || {}).selected || {}; Object.keys(elegidas).forEach(function (n) { elegidas[rotulo(n)] = elegidas[n]; });
    (op.series || []).forEach(function (s) { if (s.name) s.name = rotulo(s.name); });
    if (ley && ley.data) ley.data = ley.data.map(function (d) { return typeof d === "string" ? rotulo(d) : Object.assign({}, d, { name: rotulo(d.name) }); });
    delete op.tooltip; op.animation = false; op.aria = { enabled: false }; op.backgroundColor = "#ffffff";
    aPapel(op);
    op.textStyle = Object.assign({}, op.textStyle, { fontFamily: LETRA, color: TINTA });
    (op.series || []).forEach(function (s) {
      if (/placebo/i.test(s.name || "")) { s.lineStyle = Object.assign({}, s.lineStyle, { color: "#b9c4ca" }); s.itemStyle = Object.assign({}, s.itemStyle, { color: "#b9c4ca" }); }
      if (s.type === "scatter") s.itemStyle = Object.assign({}, s.itemStyle, { color: "#17899a", opacity: 0.5 });
    });
    if (torta) {
      var datos = op.series[0].data, total = datos.reduce(function (a, d) { return a + d.value; }, 0);
      op.series[0].center = ["27%", "50%"];
      (op.title || []).forEach(function (t) { t.left = "27%"; t.textAlign = "center"; });
      op.legend = [{ show: true, type: "plain", orient: "vertical", left: "56%", top: "middle", itemGap: 14, textStyle: { color: TINTA, fontSize: 13, fontFamily: LETRA },
        formatter: function (n) { var d = datos.filter(function (x) { return x.name === n; })[0]; return n + ": " + (100 * d.value / total).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %"; } }];
    } else {
      if (ley && ley.show !== false) {
        ley.type = "plain"; ley.formatter = null; ley.textStyle = { color: TINTA, fontSize: 13, fontFamily: LETRA }; ctx.font = "13px " + LETRA;
        var activos = ley.selected || {}, nombres = (ley.data && ley.data.length ? ley.data : op.series || []).map(function (d) { return typeof d === "string" ? d : d.name; }).filter(function (n, i, a) { return n && activos[n] !== false && a.indexOf(n) === i; });
        ley.data = nombres;
        var filas = 1, x = 0;
        nombres.forEach(function (n) { var a = ctx.measureText(n).width + 48; if (x && x + a > w - 20) { filas++; x = 0; } x += a; });
        if (typeof ley.bottom === "number") abajo += (filas - 1) * 24; else extra = (filas - 1) * 24;
      }
      // Sin titulo ni nota en la imagen, la unidad tiene que estar en el eje.
      if (unidad && ey && ey.type === "value" && !ey.name) { ey.name = unidad; ey.nameLocation = "end"; ey.nameTextStyle = { color: TINTA, fontSize: 13 }; }
      if (unidad && ey && ey.type === "category" && ex && !ex.name) { ex.name = unidad; ex.nameLocation = "middle"; ex.nameGap = 30; ex.nameTextStyle = { color: TINTA, fontSize: 13 }; abajo += 24; }
      if (ey && ey.name && ey.nameLocation === "end") { extra += 24; ey.nameTextStyle = Object.assign({}, ey.nameTextStyle, { align: "left" }); }
      if (ey && ey.name && ey.nameLocation === "middle") { ey.nameGap = Math.min(ey.nameGap, 52); if (typeof G.left === "number") G.left += 22; }
      if (ey && ey.type === "category" && ey.axisLabel) Object.assign(ey.axisLabel, { width: 215, overflow: "break" });
      // Decimales con coma y miles con punto, tambien en los ejes que venian sin formato.
      [ex, ey].forEach(function (a) { if (a && a.type === "value" && a.axisLabel && !a.axisLabel.formatter) a.axisLabel.formatter = function (n) { return Number(n.toPrecision(10)).toLocaleString("es-CO", { maximumFractionDigits: 4 }); }; });
      (op.dataZoom || []).forEach(function (z) { if (z.type === "slider" && z.show !== false) { z.show = false; abajo -= 26; } });
      if (typeof G.top === "number") G.top += extra;
      if (typeof G.bottom === "number") G.bottom = Math.max(4, G.bottom + abajo);
      h += extra + abajo;
    }
    var caja = crear("div"); caja.style.cssText = "position:fixed;left:-99999px;top:0;width:" + w + "px;height:" + h + "px";
    document.body.append(caja);
    var copia = g.crear(caja, undefined, { renderer: "canvas", width: w, height: h, devicePixelRatio: 1 });
    try { copia.setOption(op, true); return { c: copia.renderToCanvas({ pixelRatio: escala, backgroundColor: "#ffffff" }), w: w, h: h }; }
    finally { copia.dispose(); caja.remove(); }
  }

  // Mapa: de valores bajos (claro) a altos (oscuro), como se usa en papel. Los agrupamientos LISA usan los colores habituales.
  var RAMPA = { "#0b4766": "#e4f0ee", "#005582": "#b7dcd8", "#0086ad": "#7fc0c6", "#00c2c7": "#4097ae", "#97ebdb": "#1c678c", "#daf8e3": "#0b3654" };
  var LISA = { "#0b4766": "#eef1f2", "#daf8e3": "#c0392b", "#0086ad": "#2e6da4", "#ff8a7a": "#f0a58f", "#00c2c7": "#9ccbe0" };
  var OTROS = { "#5b6670": "#c4cacd", "#00243a": "#ffffff", "#ffffff": "#66757d", "#ff8a7a": "#d1603d" };
  function colorMapa(c, lisa) { var h = leer(c), k = h ? "#" + h.slice(0, 3).map(function (n) { return n.toString(16).padStart(2, "0"); }).join("") : c; return (lisa ? LISA : RAMPA)[k] || OTROS[k] || c; }
  function ampliarMapa(e, escala, lisa) {
    var m = e.grafico.ver, w = e.clientWidth, h = e.clientHeight, estilo = JSON.parse(JSON.stringify(m.getStyle()).replace(/"(#[0-9a-f]{6})"/gi, function (_, c) { return '"' + colorMapa(c, lisa) + '"'; }));
    estilo.layers = estilo.layers.filter(function (l) { return l.id !== "sindato" && l.id !== "hover"; });
    var caja = crear("div"); caja.style.cssText = "position:fixed;left:-99999px;top:0;width:" + w + "px;height:" + h + "px";
    document.body.append(caja);
    return new Promise(function (si, no) {
      var copia = new m.constructor({ container: caja, style: estilo, center: m.getCenter(), zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch(), minZoom: 0, interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: escala, maxCanvasSize: [8192, 8192] });
      function fin() { clearTimeout(reloj); copia.remove(); caja.remove(); }
      var reloj = setTimeout(function () { fin(); no(new Error("mapa")); }, 20000);
      copia.once("idle", function () {
        try { var c = lienzo(w * escala, h * escala); copia.redraw(); c.getContext("2d").drawImage(copia.getCanvas(), 0, 0, c.width, c.height); fin(); si({ c: c, w: w, h: h }); } catch (x) { fin(); no(x); }
      });
    });
  }

  /* ---------- Tarjetas de barras hechas con texto (coberturas, temas, donantes) ---------- */

  var FUERA = "select, input, textarea, label, table, details, script, header, .descarga, .sr-only, [aria-haspopup]";
  function iconos(bloque) {
    return Promise.all([].map.call(bloque.querySelectorAll("svg"), function (s) {
      var copia = s.cloneNode(true), r = s.getBoundingClientRect(), i = new Image();
      if (!r.width) return null;
      copia.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copia.setAttribute("width", r.width * 4); copia.setAttribute("height", r.height * 4);
      copia.style.color = GRIS;
      i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copia));
      return i.decode().then(function () { s.imagenDescarga = i; }, function () {});
    }));
  }
  function caja(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function opaco(color) { return color && color !== "transparent" && !/(, 0\)|\/ 0\))$/.test(color); }

  function pintarTexto(g, nodo, base, estilo) {
    var t = nodo.data, trozos = t.match(/\S+/g); if (!trozos) return;
    var rango = document.createRange(), lineas = [], hasta = 0;
    trozos.forEach(function (p) {
      var i = t.indexOf(p, hasta); hasta = i + p.length; rango.setStart(nodo, i); rango.setEnd(nodo, hasta);
      var r = rango.getClientRects()[0]; if (!r || !r.width) return;
      var u = lineas[lineas.length - 1];
      if (u && Math.abs(u.y - r.top) < 3) u.t += " " + p; else lineas.push({ t: p, x: r.left, y: r.top });
    });
    g.font = estilo.fontStyle + " " + estilo.fontWeight + " " + estilo.fontSize + " " + estilo.fontFamily;
    if ("letterSpacing" in g) g.letterSpacing = estilo.letterSpacing === "normal" ? "0px" : estilo.letterSpacing;
    g.fillStyle = TINTA; g.textAlign = "left"; g.textBaseline = "alphabetic";
    lineas.forEach(function (l) {
      var s = tildes(l.t); if (estilo.textTransform === "uppercase") s = s.toUpperCase();
      g.fillText(s, l.x - base.left, l.y - base.top + g.measureText(s).fontBoundingBoxAscent);
    });
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  }
  function pintarBloque(g, e, base) {
    if (e.matches(FUERA)) return;
    var s = getComputedStyle(e), r = e.getBoundingClientRect(), x = r.left - base.left, y = r.top - base.top, fondo = null;
    if (s.display === "none" || s.visibility === "hidden" || (s.display !== "contents" && !r.width)) return;
    if (e.imagenDescarga) { g.drawImage(e.imagenDescarga, x, y, r.width, r.height); return; }
    if (e.matches(".barra-llena")) fondo = "#17899a";
    else if (e.matches(".barra-pista, .rounded-full")) fondo = "#e6ebee";
    else if (e.matches(".barra-ref")) fondo = TINTA;
    g.save();
    if (fondo && opaco(s.backgroundColor)) { g.fillStyle = fondo; caja(g, x, y, r.width, r.height, /%$/.test(s.borderTopLeftRadius) ? r.width : parseFloat(s.borderTopLeftRadius) || 0); g.fill(); }
    if (s.overflowX === "hidden" && s.textOverflow === "ellipsis") { g.beginPath(); g.rect(x, y - 2, r.width, r.height + 4); g.clip(); }
    e.childNodes.forEach(function (n) {
      if (n.nodeType === 3) pintarTexto(g, n, base, s);
      else if (n.nodeType === 1) pintarBloque(g, n, base);
    });
    g.restore();
  }
  function ampliarTarjeta(t) {
    var bloques = [].filter.call(t.children, function (b) { return !b.matches(FUERA) && visible(b) && (b.querySelector(".barra-pista") || /marca vertical/.test(b.textContent)); });
    var cajas = bloques.map(function (b) { return b.getBoundingClientRect(); }), w = Math.max.apply(null, cajas.map(function (r) { return r.width; })), h = cajas.reduce(function (a, r) { return a + r.height + 10; }, 0), escala = Math.max(3, Math.min(8, ANCHO_MINIMO / w));
    return iconos(t).then(function () {
      var c = lienzo(w * escala, h * escala), g = c.getContext("2d"), y = 0;
      g.scale(escala, escala);
      bloques.forEach(function (b, i) { g.save(); g.translate(0, y); pintarBloque(g, b, cajas[i]); g.restore(); y += cajas[i].height + 10; });
      return { c: c, w: w, h: h };
    });
  }

  /* ---------- Composicion ---------- */

  // Mapa de pixeles ocupados, a tamanio de pantalla. Devuelve una funcion que cuenta los ocupados en un rectangulo.
  function ocupacion(im, limite) {
    var w = Math.ceil(im.w), h = Math.ceil(im.h), c = lienzo(w, h), g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = "high"; g.drawImage(im.c, 0, 0, im.w, im.h);
    var d = g.getImageData(0, 0, w, h).data, S = new Uint32Array((w + 1) * (h + 1)), x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (var y = 0; y < h; y++) for (var x = 0, fila = 0; x < w; x++) {
      var i = (y * w + x) * 4, lleno = d[i] + d[i + 1] + d[i + 2] < (limite || 756) ? 1 : 0;
      if (lleno) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      fila += lleno; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + fila;
    }
    return { x0: x0, y0: y0, x1: x1 + 1, y1: y1 + 1, w: w, h: h, cuenta: function (x, y, a, b) { return S[(y + b) * (w + 1) + x + a] - S[y * (w + 1) + x + a] - S[(y + b) * (w + 1) + x] + S[y * (w + 1) + x]; } };
  }

  /* Pone la leyenda en un hueco vacio del grafico, el que menos lo agrande; si no hay, la pone debajo.
     Despues recorta los bordes en blanco. */
  function componer(im, leyenda, escala, nota) {
    var o = ocupacion(im), libre = leyenda && leyenda.sobreRejilla ? ocupacion(im, 610) : o, m = document.createElement("canvas").getContext("2d"), L = null;
    if (o.x1 <= o.x0) throw new Error("grafico vacio");
    var marco = { x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1 };
    if (leyenda && (leyenda.items.length || leyenda.titulo)) {
      m.font = "bold 12px " + LETRA; var ancho = leyenda.titulo ? m.measureText(leyenda.titulo).width : 0;
      m.font = "12px " + LETRA; leyenda.items.forEach(function (i) { ancho = Math.max(ancho, m.measureText(i.t).width + 26); });
      L = { w: Math.ceil(ancho + 18), h: Math.ceil(leyenda.items.length * 18 + (leyenda.titulo ? 18 : 0) + 12) };
      // Se busca tambien un poco por fuera del dibujo: a veces basta con agrandar apenas la figura.
      var mejor = Infinity, aire = 8, A = L.w + aire * 2, B = L.h + aire * 2;
      for (var y = -B; y <= o.h; y += 6) for (var x = -A; x <= o.w; x += 6) {
        var cx = Math.max(0, x), cy = Math.max(0, y), ca = Math.min(o.w, x + A) - cx, cb = Math.min(o.h, y + B) - cy;
        if (ca > 0 && cb > 0 && libre.cuenta(cx, cy, ca, cb)) continue;
        var X = x + aire, Y = y + aire, area = (Math.max(marco.x1, X + L.w) - Math.min(marco.x0, X)) * (Math.max(marco.y1, Y + L.h) - Math.min(marco.y0, Y));
        area += Math.max(0, Math.min(X - marco.x0, marco.x1 - X - L.w)) * 0.5 + Math.max(0, marco.y1 - Y - L.h) * 0.6;   // a igual tamanio, cerca de una esquina y abajo
        if (area < mejor) { mejor = area; L.x = X; L.y = Y; }
      }
      marco = { x0: Math.min(marco.x0, L.x), y0: Math.min(marco.y0, L.y), x1: Math.max(marco.x1, L.x + L.w), y1: Math.max(marco.y1, L.y + L.h) };
    }
    var W = marco.x1 - marco.x0 + MARGEN * 2, H = marco.y1 - marco.y0 + MARGEN * 2 + (nota ? 24 : 0);
    m.font = "11.5px " + LETRA; if (nota) W = Math.max(W, m.measureText(nota).width + MARGEN * 2);
    var c = lienzo(W * escala, H * escala), g = c.getContext("2d");
    g.scale(escala, escala); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(MARGEN - marco.x0, MARGEN - marco.y0);
    g.drawImage(im.c, 0, 0, im.w, im.h);
    if (L) {
      g.fillStyle = "#ffffff"; g.strokeStyle = "#9aa6ac"; g.lineWidth = 0.75; g.fillRect(L.x, L.y, L.w, L.h); g.strokeRect(L.x, L.y, L.w, L.h);
      var yy = L.y + 18; g.fillStyle = TINTA; g.textAlign = "left"; g.textBaseline = "alphabetic";
      if (leyenda.titulo) { g.font = "bold 12px " + LETRA; g.fillText(leyenda.titulo, L.x + 9, yy); yy += 18; }
      g.font = "12px " + LETRA;
      leyenda.items.forEach(function (i) {
        g.fillStyle = i.color; g.strokeStyle = "#66757d"; g.lineWidth = 0.5; g.fillRect(L.x + 9, yy - 9.5, 18, 11); g.strokeRect(L.x + 9, yy - 9.5, 18, 11);
        g.fillStyle = TINTA; g.fillText(i.t, L.x + 34, yy); yy += 18;
      });
    }
    g.restore();
    if (nota) { g.fillStyle = GRIS; g.font = "11.5px " + LETRA; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(nota, MARGEN, H - MARGEN); }
    return c;
  }

  /* ---------- PDF: una pagina del tamanio de la figura, lista para insertar ---------- */

  function comprimir(bytes) {
    return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function hacerPdf(c, titulo) {
    var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, rgb, i, j, datos, filtro;
    if (window.CompressionStream) {
      rgb = new Uint8Array(c.width * c.height * 3);
      for (i = 0, j = 0; i < d.length; i += 4) { rgb[j++] = d[i]; rgb[j++] = d[i + 1]; rgb[j++] = d[i + 2]; }
      filtro = "/FlateDecode"; datos = comprimir(rgb);
    } else {   // Navegadores antiguos: JPEG de alta calidad
      filtro = "/DCTDecode"; datos = Promise.resolve(Uint8Array.from(atob(c.toDataURL("image/jpeg", 0.95).split(",")[1]), function (x) { return x.charCodeAt(0); }));
    }
    return datos.then(function (imagen) {
      // 16,5 cm de ancho: el espacio entre margenes de una hoja carta con 2,54 cm por lado.
      var w = 468, h = w * c.height / c.width; if (h > 648) { w = w * 648 / h; h = 648; }
      function utf16(t) { var s = "FEFF"; for (var q = 0; q < t.length; q++) s += t.charCodeAt(q).toString(16).padStart(4, "0"); return "<" + s + ">"; }
      var hoja = "/Figure << /MCID 0 >> BDC q " + w.toFixed(2) + " 0 0 " + h.toFixed(2) + " 0 0 cm /Im Do Q EMC";
      var trozos = [], largo = 0, indices = [];
      function pon(b) { if (typeof b === "string") b = Uint8Array.from(b, function (q) { return q.charCodeAt(0) & 255; }); trozos.push(b); largo += b.length; }
      function objeto(texto, flujo) { indices.push(largo); pon(indices.length + " 0 obj\n" + texto); if (flujo) { pon("\nstream\n"); pon(flujo); pon("\nendstream"); } pon("\nendobj\n"); }
      pon("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
      objeto("<< /Type /Catalog /Pages 2 0 R /Lang (es-CO) /MarkInfo << /Marked true >> /StructTreeRoot 7 0 R /ViewerPreferences << /DisplayDocTitle true >> >>");
      objeto("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
      objeto("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + w.toFixed(2) + " " + h.toFixed(2) + "] /Contents 4 0 R /StructParents 0 /Resources << /XObject << /Im 5 0 R >> >> >>");
      objeto("<< /Length " + hoja.length + " >>", hoja);
      objeto("<< /Type /XObject /Subtype /Image /Width " + c.width + " /Height " + c.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter " + filtro + " /Length " + imagen.length + " >>", imagen);
      objeto("<< /Title " + utf16(titulo) + " /Author " + utf16(AUTORA) + " >>");
      objeto("<< /Type /StructTreeRoot /K 8 0 R /ParentTree << /Nums [0 [8 0 R]] >> >>");
      objeto("<< /Type /StructElem /S /Figure /P 7 0 R /Pg 3 0 R /K 0 /Alt " + utf16(titulo) + " >>");   // texto alternativo
      var inicio = largo, n = indices.length + 1;
      pon("xref\n0 " + n + "\n0000000000 65535 f \n" + indices.map(function (q) { return String(q).padStart(10, "0") + " 00000 n \n"; }).join("") + "trailer\n<< /Size " + n + " /Root 1 0 R /Info 6 0 R >>\nstartxref\n" + inicio + "\n%%EOF");
      return new Blob(trozos, { type: "application/pdf" });
    });
  }

  /* ---------- Lo que la persona eligio ---------- */

  // Controles del Observatorio que describen la vista: listas, buscadores de indicador o territorio y botones marcados.
  function elecciones(tarjeta) {
    var raiz = document.querySelector("main") || app, lista = [], vistos = {};
    function pon(n, v) { n = limpio(n).replace(/[:.]$/, ""); v = limpio(v); if (!n || !v || vistos[n + v]) return; vistos[n + v] = 1; lista.push({ n: n, v: v }); }
    var portada = document.getElementById("hero-t"); if (portada) pon("Territorio", portada.textContent);
    raiz.querySelectorAll("select, button[aria-haspopup=listbox], [aria-pressed=true]").forEach(function (c) {
      var t = c.closest(".tarjeta, .col-tema"), ajena = t && t !== tarjeta && t.querySelector(".descarga");
      if (ajena || !visible(c) || c.closest(".descarga, header.cabecera, nav, .hero")) return;
      if (c.matches("[aria-pressed]")) { if (t === tarjeta) pon("Vista", c.textContent); return; }
      var et = c.labels && c.labels[0], nombre = c.getAttribute("aria-label");
      if (et) { var q = et.cloneNode(true); q.querySelectorAll("select, button").forEach(function (z) { z.remove(); }); nombre = q.textContent; }
      if (/al subir|agregar|sentido|plantilla/i.test(nombre || "")) return;
      if (c.tagName === "SELECT") { if (c.selectedOptions[0]) pon(nombre, c.selectedOptions[0].textContent); return; }
      var fichas = c.closest(".flex-col"), quitar = fichas ? fichas.querySelectorAll("button[aria-label^='Quitar ']") : [];
      if (quitar.length) pon(nombre, [].map.call(quitar, function (b) { return b.getAttribute("aria-label").slice(7); }).join(", "));
      else if (!/^(agregar|elegir|seleccionar|maximo|buscar|ningun)/i.test(normal(c.textContent))) pon(nombre, c.textContent);
    });
    return lista;
  }

  var catalogo = null;
  function indicadores() {   // codigo del indicador -> { nombre, fuente, unidad }
    if (!catalogo) catalogo = fetch("data/indicadores.csv").then(function (r) { if (!r.ok) throw new Error("csv"); return r.text(); }).then(function (t) {
      var mapa = {}; t.split(/\r?\n/).slice(1).forEach(function (l) { var c = l.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g); if (c && c.length > 4) mapa[c[0].slice(0, -1)] = { n: c[1].slice(0, -1).replace(/^"|"$/g, ""), f: c[4].slice(0, -1), u: c[2].slice(0, -1).replace(/^"|"$/g, "") }; });
      return mapa;
    }).catch(function () { catalogo = null; return {}; });
    return catalogo;
  }
  // Codigos de la vista: primero los del propio grafico; si no trae, los de los buscadores y listas de la pantalla.
  function codigos(tarjeta, figura) {
    var propios = (figura && figura.getAttribute("data-ids")) || tarjeta.getAttribute("data-ids");
    if (propios) return propios.split(",");
    var lista = [];
    (document.querySelector("main") || app).querySelectorAll("button[data-ids], select").forEach(function (c) {
      var t = c.closest(".tarjeta, .col-tema");
      if (!visible(c) || c.closest("header.cabecera, .hero") || (t && t !== tarjeta && t.querySelector(".descarga"))) return;
      lista = lista.concat((c.getAttribute("data-ids") || c.value || "").split(","));
    });
    return lista;
  }

  /* Cada ficha: { titulo, imagen(): promesa del lienzo, cita(): promesa del texto en APA } */

  function fichaObservatorio(tarjeta, figura) {
    var h = tarjeta.querySelector("h3, h4"), propio = limpio(h && h.textContent), etiqueta = limpio(figura && figura.getAttribute("data-etiqueta")), eleg = elecciones(tarjeta);
    var varias = tarjeta.querySelectorAll("[data-etiqueta]").length > 1;
    // El titulo de la tarjeta a veces no nombra el indicador ("Mayores 15 en 2025"): ahi sirve mas la descripcion del grafico.
    var titulo = etiqueta && (varias || !propio || /^(serie|ranking|barras|conjunto|comparacion) /i.test(normal(etiqueta))) ? etiqueta : propio;
    titulo = titulo.replace(/^conjunto /i, "");
    function falta(t) { return t && normal(titulo).indexOf(normal(t)) < 0; }
    if (/^conjunto/i.test(etiqueta) && titulo !== propio) { var en = propio.match(/ en (.+)$/); if (en && falta(en[1])) titulo += " en " + en[1]; }
    var lugar = eleg.filter(function (x) { return /^(departamento|territorio)$/i.test(x.n) && !/^todo/i.test(x.v); })[0];
    // En una serie con varios territorios, el titulo nombra los que de verdad estan dibujados.
    if (!lugar && figura && /^serie de/i.test(titulo) && !/ en /.test(titulo) && figura.grafico && figura.grafico.tipo === "echarts") {
      var nombres = (figura.grafico.ver.getOption().series || []).map(function (x) { return x.name; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      if (nombres.length === 1 && !falta(nombres[0])) nombres = titulo === propio || !propio ? [] : [propio];   // ficha: el territorio es el titulo de la tarjeta
      if (nombres.length && nombres.length < 5) lugar = { v: nombres.length > 1 ? nombres.slice(0, -1).join(", ") + " y " + nombres[nombres.length - 1] : nombres[0] };
    }
    // La ficha de un territorio no lo repite en el grafico, y "Series" a secas no dice nada fuera de la pantalla.
    if (/^series$/i.test(titulo)) titulo = "Series de " + figura.grafico.ver.getOption().series.map(function (x) { return x.name; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).slice(0, 3).join(" y ");
    if (lugar && falta(lugar.v)) titulo += (/^serie de/i.test(titulo) && !/ en /.test(titulo) ? " en " : ", ") + lugar.v;
    titulo = tildes(titulo);

    var todos = [];
    function datos() { return indicadores().then(function (mapa) { todos = Object.keys(mapa).map(function (i) { return mapa[i].n; }); return codigos(tarjeta, figura).map(function (i) { return mapa[i]; }).filter(Boolean); }); }
    return {
      titulo: titulo,
      imagen: function () {
        return datos().then(function (d) {
          if (!figura) return ampliarTarjeta(tarjeta).then(function (im) { return componer(im, null, im.c.width / im.w); });
          var unidades = d.map(function (x) { return x.u; }).filter(function (u, i, a) { return u && a.indexOf(u) === i; }), escala = Math.max(3, Math.min(6, ANCHO_MINIMO / Math.max(320, figura.clientWidth)));
          if (figura.grafico.tipo !== "mapa") return componer(ampliarEcharts(figura, Math.min(escala, 4), unidades.length === 1 ? unidades[0].replace(/\s*\(el valor est[a\u00e1] multiplicado por 100\)/i, "") : "", todos), null, Math.min(escala, 4));
          var marco = figura.parentElement.querySelector("[aria-label='Leyenda del mapa']"), leyenda = null, lisa = false;
          if (marco) {
            var t = limpio(marco.querySelector("p").textContent); lisa = t === "clase";
            leyenda = { titulo: lisa ? "Agrupamiento" : mayuscula(tildes(t)), items: [].map.call(marco.querySelectorAll("li"), function (l) { return { color: colorMapa(getComputedStyle(l.firstElementChild).backgroundColor, lisa), t: mayuscula(tildes(limpio(l.lastElementChild.textContent))) }; }) };
          }
          return ampliarMapa(figura, escala, lisa).then(function (im) { return componer(im, leyenda, escala); });
        });
      },
      cita: function () {
        return datos().then(function (d) {
          var f = d.map(function (x) { return FUENTES[x.f]; }).filter(function (n, i, a) { return n && a.indexOf(n) === i; });
          var otros = eleg.filter(function (x) { return !/^(indicador|nivel|ano|departamento|territorios?|conjunto|vista)$/.test(normal(x.n)); }).map(function (x) { return tildes(x.n + ": " + x.v); });
          var notas = figura ? [] : [].map.call(tarjeta.querySelectorAll(":scope > p"), function (p) { return tildes(limpio(p.textContent)); });
          return apa(titulo, ["Datos: " + (f.length ? f.join("; ") + "." : FUENTE_GENERAL)].concat(notas, otros.length ? ["Parámetros. " + otros.join(". ") + "."] : []).join(" "),
            "Observatorio Económico Territorial de Colombia", "Plataforma de datos y análisis", "observatorio.html");
        });
      }
    };
  }
  // Texto de una figura en APA 7: numero, titulo, nota y referencia. El numero lo ajusta cada estudiante.
  function apa(titulo, nota, obra, tipo, pagina) {
    var url = SITIO + pagina;
    return "Figura 1\n" + titulo + "\n\nNota. " + nota + " Tomado de " + obra + ", por D. S. Caicedo Mosquera, 2026 (" + url + ").\n\nReferencia\nCaicedo Mosquera, D. S. (2026). " + obra + " [" + tipo + "]. Universidad de los Llanos. " + url;
  }

  /* Leyenda de los graficos interactivos. Solo la llevan los que no tienen los nombres escritos en el dibujo.
     Recibe las opciones marcadas y devuelve { titulo, items: [[color de pantalla, texto]] }. */
  var ORO = "#daf8e3", C = "#ff8a7a", T = "#00c2c7", A = "#97ebdb";
  var LEYENDAS = {
    crudo: function () { return { titulo: "Miles de barriles por día", items: [[C, "Orinoquía"], [T, "Otras regiones"]] }; },
    coca: function () { return { titulo: "Tamaño: hectáreas de coca", items: [[C, "Con cultivos"], ["#3c7086", "Sin cultivos"]] }; },
    regalias: function () { return { sobreRejilla: true, titulo: "Regalías en los ingresos", items: [[C, "30 % o más"], [T, "Menos de 30 %"]] }; },
    primarias: function () { return { titulo: "Tamaño: población", items: [[C, "Produjo crudo, 2013-2025"], [A, "Sin producción de crudo"]] }; },
    sensibilidad: function () { return { titulo: "Valor del patrimonio", items: [[C, "Menor que el caso base"], [T, "Mayor que el caso base"]] }; },
    desvios: function () { return { titulo: "", items: [[A, "Total"], [T, "Aumenta el resultado"], [C, "Reduce el resultado"]] }; },
    decision: function () { return { titulo: "Tamaño: capital invertido", items: [[T, "Rinde más que su costo de capital"], [C, "Rinde menos que su costo de capital"], ["#a6c4cb", "Trimestres anteriores"]] }; },
    red: function () { return { titulo: "", items: [["#ffffff", "Municipio con dos o más condiciones"]] }; },
    islas: function (v) { return v === "Todas las islas" ? { titulo: "", items: [[A, "Isla o archipiélago"], [C, "Ruta de la cocaína"]] } : null; },
    sunburst: function (v) { return v === "Todo el país" ? { titulo: "Región", items: [[C, "Orinoquía"], [T, "Andina"], [A, "Caribe"], ["#4aa8cd", "Amazonía"], [ORO, "Pacífica"]] } : null; }
  };
  var HONDOS = ["pdet", "primarias", "violencias", "islas"];   // sin turquesa: el aguamarina puede ser mas oscuro

  function fichaVivo(fig) {
    var sec = fig.closest(".grafico"), c = fig.querySelector("canvas"), id = fig.getAttribute("data-vivo") || fig.getAttribute("data-valor"), hondo = HONDOS.indexOf(id) >= 0;
    var pregunta = limpio(sec.querySelector("h3").textContent), aviso = limpio((fig.querySelector(".valor-aviso") || {}).textContent), fuente = limpio((sec.querySelector(".grafico-fuente") || {}).textContent), estado = [], marcas = [], valores = [];
    fig.querySelectorAll(".valor-rango").forEach(function (r) { valores.push(limpio(r.querySelector("label").textContent) + ": " + limpio(r.querySelector("output").textContent)); });
    fig.querySelectorAll(".vivo-mandos").forEach(function (m) {
      var b = m.querySelector("input[type=range]"), si = [].map.call(m.querySelectorAll("[aria-pressed=true]"), function (x) { return limpio(x.textContent); });
      if (b) estado.push(limpio(m.querySelector("output").textContent)); else if (si.length && !m.querySelector(".valor-letra")) { marcas = marcas.concat(si); estado = estado.concat(si); }
    });
    if (id === "violencias" && marcas[0] === "Por departamento") hondo = "mapa";
    var leyenda = LEYENDAS[id] ? LEYENDAS[id](marcas[0]) : null, capas = fig.querySelector(".vivo-capas");
    if (leyenda) leyenda.items = leyenda.items.map(function (i) { return { color: relleno(i[0], hondo), t: i[1] }; });
    if (capas) {
      var activa = capas.querySelector("[aria-pressed=true]"), una = activa && activa.querySelector("i"); if (una) estado.push(limpio(activa.textContent));
      leyenda = { titulo: "Región", items: [].filter.call(capas.querySelectorAll("button"), function (b) { return b.querySelector("i") && (!una || b === activa); }).map(function (b) { return { color: relleno(b.querySelector("i").style.background), t: limpio(b.textContent) }; }) };
    }
    var ficticia = /ficticia/i.test(aviso), titulo = pregunta + (estado.length ? " (" + estado.join(", ") + ")" : "");
    return {
      titulo: titulo,
      imagen: function () {
        var escala = Math.max(3, Math.min(7, ANCHO_MINIMO / c.clientWidth));
        return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
          return componer({ c: c.ampliar(escala, function (g) { return lapizDePapel(g, hondo); }), w: c.clientWidth, h: c.clientHeight }, leyenda, escala, ficticia ? aviso + "." : "");
        });
      },
      cita: function () { return Promise.resolve(apa(titulo, [fuente.replace(/laboración propia/g, "laboración de la autora"), ficticia && !/ficticia/i.test(fuente) ? aviso + "." : "", valores.length ? "Supuestos. " + valores.join(". ") + "." : ""].filter(Boolean).join(" "), pregunta, "Gráfico interactivo", location.pathname.split("/").pop() || "graficos.html")); }
    };
  }

  /* ---------- Guardar y copiar ---------- */

  // Abre el cuadro "Guardar como" con el titulo de la figura. Donde el navegador no lo ofrece, descarga con ese nombre.
  function elegirDestino(nombre, tipo) {
    if (!window.showSaveFilePicker) return Promise.resolve(null);
    var acepta = {}; acepta[tipo === "PDF" ? "application/pdf" : "image/png"] = ["." + tipo.toLowerCase()];
    return window.showSaveFilePicker({ suggestedName: nombre, types: [{ description: tipo, accept: acepta }] }).catch(function (e) { if (e.name === "AbortError") throw e; return null; });
  }
  function guardar(blob, nombre, destino) {
    if (destino) return destino.createWritable().then(function (f) { return f.write(blob).then(function () { return f.close(); }); });
    var a = crear("a"); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function copiar(t) {
    function aMano() {
      var c = crear("textarea"), foco = document.activeElement; c.value = t; c.style.cssText = "position:fixed;opacity:0"; document.body.append(c); c.select();
      var si = document.execCommand("copy"); c.remove(); if (foco) foco.focus(); if (!si) throw new Error("copiar");
    }
    return navigator.clipboard ? navigator.clipboard.writeText(t).catch(aMano) : Promise.resolve().then(aMano);
  }

  function barra(titulo, ficha) {
    var d = crear("div", "descarga"), estado = crear("span", "descarga-estado");
    d.setAttribute("role", "group"); d.setAttribute("aria-label", "Descargar el gráfico: " + titulo()); estado.setAttribute("role", "status");
    function boton(texto, tarea) {
      var b = crear("button", "", texto); b.type = "button";
      b.addEventListener("click", function () {
        if (d.getAttribute("aria-busy") === "true") return;
        d.setAttribute("aria-busy", "true"); estado.textContent = "";
        Promise.resolve().then(function () { return tarea(ficha()); }).then(function (t) { estado.textContent = t; })
          .catch(function (e) { if (e.name === "AbortError") return; console.error(e); estado.textContent = "No se pudo completar. Intente de nuevo."; })
          .then(function () { d.removeAttribute("aria-busy"); });
      });
      d.append(b);
    }
    ["PNG", "PDF"].forEach(function (tipo) {
      boton("Descargar " + tipo, function (f) {
        var nombre = archivo(f.titulo) + "." + tipo.toLowerCase();
        // La vista se toma primero: si la persona cambia algo con el cuadro abierto, se guarda la que pidio.
        var destino = elegirDestino(nombre, tipo), imagen = f.imagen(); imagen.catch(function () {});
        return destino.then(function (a) {
          estado.textContent = "Preparando el archivo";
          return imagen.then(function (c) { return tipo === "PDF" ? hacerPdf(c, f.titulo) : new Promise(function (si, no) { c.toBlob(function (x) { if (x) si(x); else no(new Error("png")); }, "image/png"); }); })
            .then(function (blob) { return guardar(blob, nombre, a); });
        }).then(function () { return tipo + " guardado"; });
      });
    });
    boton("Copiar cita APA", function (f) { return f.cita().then(copiar).then(function () { return "Cita copiada"; }); });
    d.append(estado);
    return d;
  }

  var hoja = crear("style", "", ".descarga{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-top:.75rem}" +
    ".descarga button{min-height:44px;padding:0 1rem;border:1px solid #3a9bbb;border-radius:.6rem;background:transparent;color:#97ebdb;font:600 .85rem/1.2 inherit;font-family:inherit;cursor:pointer}" +
    ".descarga button:hover{background:rgba(151,235,219,.12)}.descarga button:focus-visible{outline:3px solid #00c2c7;outline-offset:2px}" +
    ".descarga[aria-busy=true] button{opacity:.6;cursor:progress}.descarga-estado{font-size:.8rem;color:#97ebdb}@media print{.descarga{display:none}}");
  document.head.append(hoja);

  // Observatorio: las pantallas cambian sin recargar, asi que se revisa cada vez que cambia el contenido.
  if (app) {
    var revisar = function () {
      app.querySelectorAll(".tarjeta, .col-tema").forEach(function (t) {
        var figs = [].filter.call(t.querySelectorAll("[data-etiqueta]"), function (e) { return e.closest(".tarjeta") === t; }), barras = t.querySelector(".barra-pista");
        var ya = [].filter.call(t.querySelectorAll(".descarga"), function (d) { return d.closest(".tarjeta, .col-tema") === t; });
        var claves = figs.length ? figs : barras ? [null] : [];
        ya.forEach(function (d) { if (claves.indexOf(d.figura) < 0) d.remove(); });
        claves.forEach(function (fig) {
          var d = ya.filter(function (x) { return x.figura === fig; })[0];
          var nombre = function () { var h = t.querySelector("h3, h4"); return (claves.length > 1 && fig.getAttribute("data-etiqueta")) || limpio(h ? h.textContent : fig && fig.getAttribute("data-etiqueta")); };
          if (!d) { d = barra(nombre, function () { return fichaObservatorio(t, fig); }); d.figura = fig; if (claves.length > 1) fig.after(d); else t.append(d); }
          else { var et = "Descargar el gráfico: " + nombre(); if (d.getAttribute("aria-label") !== et) d.setAttribute("aria-label", et); if (claves.length === 1 && t.lastElementChild !== d) t.append(d); }
        });
      });
    }, pendiente = 0;
    new MutationObserver(function () { if (!pendiente) pendiente = requestAnimationFrame(function () { pendiente = 0; revisar(); }); }).observe(app, { childList: true, subtree: true });
    revisar();
  }

  // Graficos interactivos del sitio: vivos.js y valoracion.js avisan cuando un grafico queda montado.
  function montarVivo(fig) {
    if (fig.querySelector(".descarga")) return;
    fig.append(barra(function () { return limpio(fig.closest(".grafico").querySelector("h3").textContent); }, function () { return fichaVivo(fig); }));
  }
  document.addEventListener("grafico-listo", function (e) { montarVivo(e.target); });
  document.querySelectorAll(".vivo canvas").forEach(function (c) { if (c.ampliar) montarVivo(c.closest(".vivo")); });
})();
