/* Menu de celular: mientras esta abierto bloquea el contenido de atras, y al abrirse los municipios
   se juntan para formar el mapa. movimiento.js sigue a cargo de abrir, cerrar y de la tecla Escape. */
(function () {
  var cab = document.querySelector("header.plancha.con-menu") || document.querySelector("header.plancha");
  var nav = document.getElementById("menu-principal"), U = window.Municipios;
  if (!cab || !nav || !window.MutationObserver) return;
  var chico = window.matchMedia("(max-width: 760px)"), lienzo = null, puntos = null, reloj = 0, avance = 0, abierto = false, altura = 0;
  nav.querySelectorAll("li").forEach(function (li, i) { li.style.setProperty("--i", i); });

  function dibujar() {
    var g = lienzo.getContext("2d"), w = lienzo.clientWidth, h = lienzo.clientHeight;
    g.clearRect(0, 0, w, h);
    puntos.forEach(function (p) {
      var k = 1 - Math.pow(1 - Math.max(0, Math.min(1, avance * 1.5 - p.r)), 3);
      if (k) U.punto(g, U.mezclar(p.x0, p.x, k), U.mezclar(p.y0, p.y, k), p.coral ? 1.9 : 1.3, U.rgb(p.coral ? U.CORAL : U.TURQUESA, k * (p.coral ? 0.75 : 0.5)));
    });
  }
  function reunir() {
    cancelAnimationFrame(reloj);
    var inicio = performance.now();
    avance = U.animar ? 0 : 1; dibujar();
    if (U.animar) reloj = requestAnimationFrame(function paso(t) {
      avance = Math.min(1, Math.max(0, t - inicio) / 1500); dibujar();
      if (avance < 1 && abierto) reloj = requestAnimationFrame(paso);
    });
  }
  function mapa() {
    if (!U || !window.fetch) return;
    U.cargar().then(function (d) {
      if (!abierto) return;
      if (!lienzo) { lienzo = document.createElement("canvas"); lienzo.className = "menu-mapa"; lienzo.setAttribute("aria-hidden", "true"); nav.prepend(lienzo); }
      var t = U.ajustar(lienzo), w = t[0], h = t[1];
      puntos = d.lista.map(function (m, i) {
        var p = U.proyectar(m, w, h, 10), a = i * 2.39996, r = Math.max(w, h) * (0.5 + (i % 7) / 14);
        return { x: p[0], y: p[1], x0: w / 2 + Math.cos(a) * r, y0: h / 2 + Math.sin(a) * r, r: (i % 97) / 97 * 0.5, coral: m.pdet };
      });
      reunir();
    }).catch(function () {});   // sin datos el menu funciona igual, solo que sin mapa
  }
  function actualizar() {
    var ahora = cab.classList.contains("menu-abierto") && chico.matches;
    if (ahora === abierto) return;
    abierto = ahora;
    // El contenido tapado no debe recibir foco ni desplazarse.
    document.querySelectorAll("main, footer").forEach(function (e) { e.inert = abierto; });
    document.documentElement.style.overflow = abierto ? "hidden" : "";
    if (abierto) { altura = window.scrollY; cab.style.setProperty("--alto-cabecera", cab.getBoundingClientRect().bottom + "px"); mapa(); }
    else {
      cancelAnimationFrame(reloj);
      window.scrollTo({ top: altura, behavior: "instant" });   // el foco dentro del menu puede mover la pagina de atras
    }
  }
  new MutationObserver(actualizar).observe(cab, { attributes: true, attributeFilter: ["class"] });
  if (chico.addEventListener) chico.addEventListener("change", actualizar);
})();
