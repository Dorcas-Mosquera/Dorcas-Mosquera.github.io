/* Escena de municipios de Inicio y mapas de las lineas de investigacion.
   Cada punto es un municipio real; los datos salen de municipios.json, generado a partir de
   las bases del Observatorio (DNP, DANE, SIMCI y Decreto 893 de 2017).
   Con movimiento reducido los puntos cambian de lugar sin animacion. Sin JavaScript queda el texto. */
(function () {
  var escena = document.querySelector(".puntos");
  if (!escena || !window.Municipios || !window.fetch || !window.IntersectionObserver) return;
  var raiz = document.documentElement;
  raiz.classList.add("con-puntos");

  var U = window.Municipios, AQUA = U.AQUA, TURQUESA = U.TURQUESA, CORAL = U.CORAL, APAGADO = U.APAGADO, LAT = U.LAT;
  var proyectar = U.proyectar, ajustar = U.ajustar;
  var animar = !!window.gsap && raiz.classList.contains("mov");
  var lienzo = escena.querySelector("canvas"), dato = escena.querySelector(".puntos-dato"), ctx = lienzo.getContext("2d");
  var pasoCoca = escena.querySelector('[data-paso="coca"]');
  var M = [], ANIOS = [], TOTALES = [], ancho = 0, alto = 0;
  var puntos = [], actual = "", mezcla = { t: 1, rotulos: 1 }, anio = 0, pendiente = false, tween;

  /* ---------- Formas: a donde va cada punto en cada paso ---------- */
  var eje = null;
  function radioCoca(ha) { return ha ? Math.min(1.2 + Math.sqrt(ha) * alto / 9500, alto / 18) : 1; }
  function forma(paso) {
    var base = Math.max(1.4, Math.min(ancho, alto) / 330);
    var destinos = M.map(function (m) {
      var p = proyectar(m, ancho, alto, 24), d = { x: p[0], y: p[1], r: base, c: AQUA, a: 0.85 };
      if (paso === "regalias") {
        var v = m.regalias || 0;
        d.r = 0.9 + Math.sqrt(v) * base * 0.55; d.c = v >= 30 ? CORAL : TURQUESA; d.a = v >= 30 ? 0.9 : v < 1 ? 0.35 : 0.6;
      }
      if (paso === "pdet" || paso === "brecha") { d.c = m.pdet ? CORAL : APAGADO; d.r = m.pdet ? base * 1.7 : base; d.a = m.pdet ? 1 : 0.8; }
      if (paso === "coca") { var ha = m.coca ? m.coca[anio] : 0; d.r = radioCoca(ha); d.c = ha ? CORAL : APAGADO; d.a = ha ? 0.78 : 0.75; }
      return d;
    });
    if (paso === "brecha") enjambre(destinos, base);
    return destinos;
  }

  // Dos franjas ordenadas por valor agregado por habitante, en escala logaritmica.
  function enjambre(destinos, base) {
    var iz = 20, de = ancho - 28, min = Math.log(2.8), max = Math.log(400);
    var X = function (v) { return iz + (Math.log(v) - min) / (max - min) * (de - iz); };
    var paso = Math.max(2.5, base * 1.95), filas = [alto * 0.27, alto * 0.64], cuenta = [{}, {}];
    M.forEach(function (m, i) {
      var d = destinos[i], g = m.pdet ? 0 : 1;
      if (!m.va) { d.a = 0; return; }
      var k = Math.round(X(m.va) / paso), n = cuenta[g][k] = (cuenta[g][k] || 0) + 1;
      d.x = k * paso; d.y = filas[g] + (n % 2 ? 1 : -1) * Math.floor(n / 2) * paso;
      d.r = Math.min(d.r, paso * 0.5); d.c = m.pdet ? CORAL : AQUA; d.a = 0.9;
    });
    eje = { X: X, filas: filas };
  }
  function mediana(pdet) {
    var v = M.filter(function (m) { return m.va && m.pdet === pdet; }).map(function (m) { return m.va; }).sort(function (a, b) { return a - b; });
    var n = v.length >> 1;
    return v.length % 2 ? v[n] : (v[n - 1] + v[n]) / 2;
  }

  /* ---------- Dibujo ---------- */
  var suave = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function avance(p, t) { return suave(Math.max(0, Math.min(1, t * 1.45 - p.espera * 0.45))); }
  function situar() {
    puntos.forEach(function (p) {
      var k = avance(p, mezcla.t), o = p.de, f = p.a;
      p.x = o.x + (f.x - o.x) * k; p.y = o.y + (f.y - o.y) * k; p.r = o.r + (f.r - o.r) * k; p.o = o.a + (f.a - o.a) * k;
      // El color solo se mezcla mientras cambia, en 12 tonos: asi los puntos se pintan por grupos.
      if (k === 0 || k === 1 || o.c === f.c) p.c = k ? f.c : o.c;
      else { var q = Math.round(k * 12) / 12; p.c = [0, 1, 2].map(function (i) { return Math.round(o.c[i] + (f.c[i] - o.c[i]) * q); }); }
    });
  }
  function dibujar() {
    pendiente = false;
    situar();
    ctx.clearRect(0, 0, ancho, alto);
    var pin = U.pincel(ctx, 40);
    puntos.forEach(function (p) { if (p.o >= 0.02) pin.punto(p.x, p.y, p.r, U.rgb(p.c, Math.round(p.o * 20) / 20)); });
    pin.fin();
    ctx.globalAlpha = mezcla.rotulos;
    if (actual === "brecha" && eje) rotularBrecha();
    if (actual === "coca") rotularCoca();
    ctx.globalAlpha = 1;
  }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(dibujar); } }
  function texto(t, x, y, letra, color, lado) { ctx.font = letra; ctx.fillStyle = color; ctx.textAlign = lado || "left"; ctx.fillText(t, x, y); }
  var SANS = U.SANS, SERIF = U.SERIF;

  function rotularBrecha() {
    var chico = ancho < 520, letra = "500 " + (chico ? 12 : 14) + "px " + SANS, pie = Math.min(alto * 0.9, alto - 52);
    [["PDET", 1, "rgb(" + CORAL + ")"], ["Resto del país", 0, "rgb(" + AQUA + ")"]].forEach(function (g, i) {
      var med = mediana(g[1]), x = eje.X(med), y = eje.filas[i], h = alto * (i ? 0.2 : 0.1);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y + h * 0.9); ctx.stroke();
      texto(g[0] + ", mediana " + med.toFixed(1).replace(".", ",") + " millones", x + 8, y - h + 8, letra, g[2]);
    });
    ctx.strokeStyle = "rgba(151,235,219,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(20, pie); ctx.lineTo(ancho - 28, pie); ctx.stroke();
    [5, 10, 20, 50, 100, 300].forEach(function (v) {
      ctx.beginPath(); ctx.moveTo(eje.X(v), pie); ctx.lineTo(eje.X(v), pie + 5); ctx.stroke();
      texto(String(v), eje.X(v), pie + 20, "400 12px " + SANS, "#a6c4cb", "center");
    });
    texto("Millones de pesos por habitante, 2023 (escala logarítmica)", 20, pie + 40, "400 " + (chico ? 11 : 12.5) + "px " + SANS, "#a6c4cb");
  }
  function rotularCoca() {
    var chico = ancho < 520, t = Math.round(TOTALES[anio] / 1000), y = chico ? 52 : alto * 0.2, x = chico ? ancho - 14 : ancho - 40;
    texto(String(ANIOS[anio]), x, y, "500 " + (chico ? 44 : 92) + "px " + SERIF, "#fff", "right");
    texto(t + " mil hectáreas", x, y + (chico ? 20 : 32), "500 " + (chico ? 13 : 18) + "px " + SANS, "rgb(" + CORAL + ")", "right");
  }

  /* ---------- Cambio de paso ---------- */
  function ir(paso, salto) {
    if (paso === actual && !salto) return;
    actual = paso;
    if (paso === "coca") anio = anioSegunScroll();
    var destinos = forma(paso);
    puntos.forEach(function (p, i) { p.de = { x: p.x, y: p.y, r: p.r, c: p.c, a: p.o }; p.a = destinos[i]; });
    dato.style.opacity = 0;
    if (tween) tween.kill();
    if (animar && !salto) {
      mezcla.t = 0; mezcla.rotulos = 0;
      tween = gsap.timeline({ onUpdate: pedir }).to(mezcla, { t: 1, duration: 1.15, ease: "none" }).to(mezcla, { rotulos: 1, duration: 0.35, ease: "none" }, 0.75);
    } else { mezcla.t = 1; mezcla.rotulos = 1; pedir(); }
  }
  function anioSegunScroll() {
    var r = pasoCoca.getBoundingClientRect(), h = window.innerHeight;
    var t = (h * 0.45 - r.top) / (r.height - h * 0.75);
    return Math.round(Math.max(0, Math.min(1, t)) * (ANIOS.length - 1));
  }
  window.addEventListener("scroll", function () {
    if (actual !== "coca" || !M.length) return;
    var n = anioSegunScroll();
    if (n === anio) return;
    anio = n;
    var destinos = forma("coca");
    puntos.forEach(function (p, i) { p.a = destinos[i]; });
    pedir();
  }, { passive: true });

  /* ---------- Consulta: nombre y dato del municipio mas cercano al cursor ---------- */
  function leer(m) {
    var es = function (n) { return String(n).replace(".", ","); };
    if (actual === "regalias") return m.regalias === null ? "sin dato" : es(m.regalias) + " % de sus ingresos vino de regalías, 2019-2024";
    if (actual === "pdet") return m.pdet ? "municipio PDET" : "no es PDET";
    if (actual === "brecha") return m.va ? es(m.va.toFixed(1)) + " millones de pesos por habitante" : "sin dato";
    if (actual === "coca") return (m.coca ? m.coca[anio] : 0).toLocaleString("es-CO") + " hectáreas de coca en " + ANIOS[anio];
    return m.depto;
  }
  function consultar(e) {
    var r = lienzo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, mejor = null, dist = 18;
    puntos.forEach(function (p, i) { var d = Math.hypot(p.x - x, p.y - y) - p.r; if (p.o > 0.02 && d < dist) { dist = d; mejor = i; } });
    if (mejor === null) { dato.style.opacity = 0; return; }
    var m = M[mejor], p = puntos[mejor];
    dato.textContent = m.nombre + ", " + leer(m);
    var w = dato.offsetWidth;
    dato.style.transform = "translate(" + Math.max(4, Math.min(ancho - w - 4, p.x - w / 2)) + "px," + Math.max(4, p.y - p.r - dato.offsetHeight - 8) + "px)";
    dato.style.opacity = 1;
  }
  lienzo.addEventListener("pointermove", consultar);
  lienzo.addEventListener("pointerdown", consultar);
  lienzo.addEventListener("pointerleave", function () { dato.style.opacity = 0; });

  /* ---------- Mapas pequenos de las lineas de investigacion ---------- */
  var LINEAS = [
    { color: CORAL, pie: "Municipios donde las regalías son el 10 % o más de los ingresos, 2019-2024", si: function (m) { return m.regalias >= 10; } },
    { color: CORAL, pie: "Los 170 municipios PDET", si: function (m) { return m.pdet; } },
    { color: TURQUESA, pie: "Municipios donde las actividades primarias son la mitad o más del valor agregado, 2023", si: function (m) { return m.primarias >= 50; } },
    { color: AQUA, pie: "Cada municipio unido a sus tres vecinos más cercanos", red: true, si: function () { return true; } }
  ];
  var mapas = [];
  document.querySelectorAll("#lineas ~ .lineas > li").forEach(function (li, i) {
    var L = LINEAS[i];
    if (!L) return;
    var cuerpo = document.createElement("div"), caja = document.createElement("div"), pie = document.createElement("p");
    caja.className = "linea-mapa";
    caja.setAttribute("aria-hidden", "true");
    caja.innerHTML = "<canvas></canvas>";
    pie.className = "linea-pie";
    pie.textContent = L.pie;
    pie.style.setProperty("--punto", "rgb(" + L.color + ")");
    while (li.firstChild) cuerpo.appendChild(li.firstChild);
    cuerpo.appendChild(pie);
    li.append(caja, cuerpo);
    mapas.push({ c: caja.firstChild, L: L });
  });
  function vecinos() {
    var pares = [];
    M.forEach(function (m, i) {
      var tres = [[Infinity], [Infinity], [Infinity]];   // los tres mas cercanos en una sola pasada
      M.forEach(function (n, j) {
        var a = m.lon - n.lon, b = m.lat - n.lat, d = a * a + b * b;
        if (j === i || d >= tres[2][0]) return;
        tres[2] = [d, j]; tres.sort(function (u, v) { return u[0] - v[0]; });
      });
      tres.forEach(function (v) { pares.push([i, v[1]]); });
    });
    return pares;
  }
  var red;

  // Forma de grafico de cada linea: de ahi salen los puntos y ahi vuelven al pasar.
  function columnas(valor, tope) {
    return function (w, h) {
      var n = 26, por = [], paso = w / (n + 1), alto = [], max = 1;
      M.forEach(function (m, i) { var v = valor(m), k = Math.min(n - 1, Math.floor((v || 0) / tope * n)); alto[k] = (alto[k] || 0) + 1; por[i] = [k, alto[k]]; max = Math.max(max, alto[k]); });
      // Varias filas por columna para que quepan los municipios sin salirse.
      var lado = 5, dy = Math.min(paso / lado * 1.3, h * 0.86 / Math.ceil(max / lado));
      return por.map(function (p) { return [paso * (p[0] + 0.55) + ((p[1] - 1) % lado) * paso / lado * 0.85, h * 0.95 - Math.floor((p[1] - 1) / lado) * dy]; });
    };
  }
  function grupos(w, h) {
    var c = [0, 0], g = Math.sqrt(w * h) * 0.0135;
    return M.map(function (m) {
      var k = m.pdet ? 0 : 1, n = c[k]++, a = n * 2.39996, r = g * Math.sqrt(n);   // espiral de girasol
      return [w * (k ? 0.63 : 0.17) + r * Math.cos(a) * 0.8, h * (k ? 0.52 : 0.3) + r * Math.sin(a) * 0.8];
    });
  }
  function anillo(w, h) {
    var orden = M.map(function (_, i) { return i; }).sort(function (a, b) { return M[a].lat - M[b].lat; }), pos = [], R = Math.min(w, h) * 0.45;
    orden.forEach(function (i, k) { var a = k / M.length * 6.2832; pos[i] = [w / 2 + R * Math.cos(a), h / 2 + R * Math.sin(a)]; });
    return pos;
  }
  var GRAFICOS = [columnas(function (m) { return m.regalias; }, 50), grupos, columnas(function (m) { return m.primarias; }, 100), anillo];
  function prepararMapas() {
    red = red || vecinos();
    mapas.forEach(function (q, k) {
      var t = ajustar(q.c); q.w = t[0]; q.h = t[1];
      q.mapa = M.map(function (m) { return proyectar(m, t[0], t[1], 6); });
      q.graf = GRAFICOS[k](t[0], t[1]);
      q.t = -1;
    });
    moverMapas();
  }
  // El avance depende de donde esta el mapa en la pantalla: entra como grafico, se vuelve mapa y sale como grafico.
  // Solo se mueve cuando la persona se desplaza, asi que no hace falta un boton de pausa.
  function moverMapas() {
    mapas.forEach(function (q) {
      if (!q.w) return;
      var r = q.c.getBoundingClientRect(), de = innerWidth, al = innerHeight, t = 1;
      if (r.bottom < 0 || r.top > al || r.right < 0 || r.left > de) return;
      if (animar) {
        var y = (r.top + r.height / 2) / al, x = (r.left + r.width / 2) / de;
        t = Math.min((1.02 - y) / 0.42, (y + 0.02) / 0.3);
        if (de > 980) t = Math.min(t, (1.08 - x) / 0.42, (x + 0.1) / 0.24);
        t = Math.max(0, Math.min(1, t));
      }
      if (Math.abs(t - q.t) > 0.002) { q.t = t; pintarMapa(q); }
    });
  }
  function pintarMapa(q) {
    var g = q.c.getContext("2d"), b = Math.max(0.9, q.h / 330), pos = M.map(function (m, i) {
      var k = U.suave(q.t * 1.5 - (i % 97) / 97 * 0.5);
      return [U.mezclar(q.graf[i][0], q.mapa[i][0], k), U.mezclar(q.graf[i][1], q.mapa[i][1], k)];
    });
    g.clearRect(0, 0, q.w, q.h);
    if (q.L.red) {
      g.strokeStyle = U.rgb(AQUA, 0.12 + 0.33 * q.t); g.lineWidth = 0.8; g.beginPath();
      red.forEach(function (e) { g.moveTo(pos[e[0]][0], pos[e[0]][1]); g.lineTo(pos[e[1]][0], pos[e[1]][1]); });
      g.stroke();
    }
    [false, true].forEach(function (si) {
      var color = U.rgb(si ? q.L.color : APAGADO), pin = U.pincel(g, 400);
      M.forEach(function (m, i) { if (!!q.L.si(m) === si) pin.punto(pos[i][0], pos[i][1], si && !q.L.red ? b * 1.9 : b, color); });
      pin.fin();
    });
  }
  var enCola = false;
  function pedirMapas() { if (!enCola) { enCola = true; requestAnimationFrame(function () { enCola = false; moverMapas(); }); } }
  // Con GSAP el recorrido lateral se suaviza un poco despues del scroll: se sigue un segundo mas y se para.
  // Asi, con la pagina quieta, no queda nada trabajando.
  var ultimo = 0, siguiendo = false;
  function seguir() { moverMapas(); siguiendo = performance.now() - ultimo < 1000; if (siguiendo) requestAnimationFrame(seguir); }
  window.addEventListener("scroll", function () {
    if (!animar) { pedirMapas(); return; }
    ultimo = performance.now();
    if (!siguiendo) { siguiendo = true; requestAnimationFrame(seguir); }
  }, { passive: true });

  function medir() {
    var t = ajustar(lienzo);
    ancho = t[0]; alto = t[1];
    if (actual) ir(actual, true);
    prepararMapas();
  }

  U.cargar().then(function (j) {
    ANIOS = j.anios; M = j.lista; TOTALES = j.totales;
    var t = ajustar(lienzo); ancho = t[0]; alto = t[1];
    // Al inicio los municipios estan en desorden; el primer paso los lleva a su lugar.
    puntos = M.map(function (m, i) {
      var az = (Math.sin(i * 127.1) * 43758.5453) % 1, bz = (Math.sin(i * 311.7) * 12543.853) % 1;
      return { x: Math.abs(az) * ancho, y: Math.abs(bz) * alto, r: 1.2, c: AQUA, o: 0, espera: (LAT[1] - m.lat) / (LAT[1] - LAT[0]) };
    });
    prepararMapas();
    var angosto = matchMedia("(max-width: 980px)").matches;
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) ir(e.target.getAttribute("data-paso")); });
    }, { rootMargin: angosto ? "-72% 0px -27% 0px" : "-58% 0px -41% 0px" });
    escena.querySelectorAll(".paso").forEach(function (p) { obs.observe(p); });
    var espera;
    window.addEventListener("resize", function () { clearTimeout(espera); espera = setTimeout(function () { if (lienzo.clientWidth !== ancho || Math.abs(lienzo.clientHeight - alto) > 90) medir(); }, 150); });
  }).catch(function () { raiz.classList.remove("con-puntos"); document.querySelectorAll(".linea-mapa, .linea-pie").forEach(function (e) { e.remove(); }); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
