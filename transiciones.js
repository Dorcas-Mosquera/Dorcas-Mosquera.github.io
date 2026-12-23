/* Transiciones del sitio con GSAP, ScrollTrigger y SplitText.
   - Se carga antes de movimiento.js y marca con data-gsap lo que anima, para que ese
     archivo no lo revele tambien.
   - Si GSAP no carga o el visitante pide menos movimiento, no hace nada: el contenido
     queda visible y movimiento.js funciona como antes.
   - Lo que espera su turno usa opacity, nunca visibility: asi el teclado y los lectores
     de pantalla llegan a los enlaces antes de que aparezcan. */
(function () {
  var raiz = document.documentElement;
  var listo = function () { raiz.classList.remove("mov-espera", "intro-espera"); };
  if (!raiz.classList.contains("mov")) return;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { raiz.classList.remove("mov"); listo(); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: "power3.out", duration: 0.8 });

  var uno = function (s, en) { return (en || document).querySelector(s); };
  var todos = function (s, en) { return gsap.utils.toArray((en || document).querySelectorAll(s)); };
  var marcar = function (els) { els.forEach(function (e) { e.setAttribute("data-gsap", ""); }); return els; };
  var ESCRITORIO = "(min-width: 981px) and (min-height: 600px)";
  var inicio = uno(".apertura");
  var mm = gsap.matchMedia();

  /* ---------- Titulo principal: las lineas suben desde una mascara ---------- */
  function abrirTitulo(espera) {
    var h1 = uno("#contenido h1:not(.title)"); // .title es el titulo oculto de Quarto
    if (!h1) return;
    marcar([h1]);
    SplitText.create(h1, {
      type: "lines", mask: "lines", autoSplit: true,
      onSplit: function (s) {
        raiz.classList.remove("mov-espera");
        return gsap.from(s.lines, { yPercent: 110, duration: 0.95, stagger: 0.09, delay: espera });
      }
    });
    if (!inicio) return;
    gsap.from(todos(".apertura > div > :not(h1)"), { y: 22, opacity: 0, stagger: 0.08, delay: espera + 0.25, clearProps: "all" });
    gsap.fromTo(".apertura .retrato", { clipPath: "inset(100% -12% -12% -12%)" }, { clipPath: "inset(-12% -12% -12% -12%)", duration: 1.1, delay: espera + 0.15, clearProps: "clipPath" });
  }

  /* ---------- Entrada con el logotipo: una vez por visita, solo en Inicio ---------- */
  function entrada() {
    var capa = document.createElement("div");
    capa.className = "intro";
    capa.setAttribute("aria-hidden", "true");
    capa.innerHTML = '<div class="intro-color"></div>';
    var logo = uno(".marca .logo").cloneNode(true);
    capa.appendChild(logo);
    document.body.appendChild(capa);
    raiz.classList.remove("intro-espera");

    var trazos = todos("path", logo);
    trazos.forEach(function (p) { p.setAttribute("pathLength", "1"); });
    gsap.set(trazos, { strokeDasharray: "1 1.1", strokeDashoffset: 1, autoAlpha: 0 });
    // El color nace dentro de la D y desde ahi cubre la pantalla.
    var d = trazos[0].getBoundingClientRect();
    var centro = (d.left + d.width / 2) + "px " + (d.top + d.height / 2) + "px";
    gsap.set(".intro-color", { clipPath: "circle(0% at " + centro + ")" });
    gsap.set(logo, { transformOrigin: "22% 50%" });

    var tl = gsap.timeline({ onComplete: terminar });
    tl.set(trazos[0], { autoAlpha: 1 })
      .to(trazos[0], { strokeDashoffset: 0, duration: 0.55, ease: "power2.inOut" })
      .set(trazos[1], { autoAlpha: 1 }, "-=0.2")
      .to(trazos[1], { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" }, "<")
      .from(todos("rect", logo), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.35, stagger: 0.06 }, "-=0.3")
      .from(todos("circle", logo), { scale: 0, transformOrigin: "50% 50%", duration: 0.3, stagger: 0.05 }, "<")
      .set(trazos[2], { autoAlpha: 1 }, "<0.1")
      .to(trazos[2], { strokeDashoffset: 0, duration: 0.3 }, "<")
      .to(logo, { scale: 5, autoAlpha: 0, duration: 0.55, ease: "power2.in" }, "+=0.1")
      .to(".intro-color", { clipPath: "circle(110% at " + centro + ")", duration: 0.5, ease: "power2.in" }, "<0.05")
      .set(capa, { backgroundColor: "transparent" })
      .add(function () { abrirTitulo(0.15); })
      .to(capa, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "power3.inOut" });

    // Cualquier gesto la salta: nadie tiene que esperar para leer.
    var gestos = ["keydown", "pointerdown", "wheel", "touchmove"];
    function saltar() { tl.timeScale(5); }
    function terminar() {
      capa.remove();
      gestos.forEach(function (g) { window.removeEventListener(g, saltar); });
    }
    gestos.forEach(function (g) { window.addEventListener(g, saltar, { passive: true }); });
  }

  if (raiz.classList.contains("intro-espera") && inicio && window.scrollY < 10) entrada();
  else { listo(); raiz.classList.add("mov-espera"); abrirTitulo(0.05); }

  if (!inicio) return;

  /* ========== Desde aqui, solo la pagina de Inicio ========== */

  /* Titulos de seccion: letra por letra */
  var titulos = marcar(todos("#contenido h2"));
  titulos.forEach(function (h) {
    SplitText.create(h, {
      type: "words,chars", mask: "words", autoSplit: true,
      onSplit: function (s) {
        return gsap.from(s.chars, {
          yPercent: 105, duration: 0.6, stagger: { amount: 0.35 },
          scrollTrigger: { trigger: h, start: "top 90%", once: true }
        });
      }
    });
  });

  /* Retrato: se mueve un poco mas lento que el texto */
  mm.add("(min-width: 981px)", function () { gsap.to(".apertura .retrato", { y: 50, ease: "none", scrollTrigger: { trigger: ".apertura", start: "top top", end: "bottom top", scrub: true } }); });

  /* Documentos: salen de un mazo y se reparten en su lugar */
  var docs = marcar(todos(".estante li"));
  mm.add({ ancho: "(min-width: 981px)", angosto: "(max-width: 980px)" }, function (c) {
    var fila = docs[0].parentElement;
    var tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: fila, start: "top 95%", end: c.conditions.ancho ? "top 58%" : "top 45%", scrub: 0.25, invalidateOnRefresh: true } });
    docs.forEach(function (li, i) {
      gsap.set(li, { zIndex: docs.length - i });
      tl.from(li, c.conditions.ancho
        ? { x: function () { return fila.offsetWidth / 2 - (li.offsetLeft - fila.offsetLeft) - li.offsetWidth / 2; }, y: 90, rotation: (i - 1) * 9 }
        : { y: 40 * (i + 1), rotation: i % 2 ? 3 : -3 }, 0);
    });
  });

  /* Agenda: la frase se ilumina palabra por palabra */
  var frase = uno(".agenda > div > p");
  frase.classList.add("frase");
  marcar([frase]);
  // aria "none": el texto sigue siendo texto, sin etiquetas agregadas a un parrafo.
  var palabras = SplitText.create(frase, { type: "words", aria: "none" }).words;
  gsap.from(palabras, { opacity: 0.28, ease: "none", stagger: 0.1, scrollTrigger: { trigger: frase, start: "top 80%", end: "bottom 55%", scrub: 0.3 } });
  marcar(todos(".agenda > ul li")).forEach(function (li) {
    gsap.from(li, { x: 48, opacity: 0, clearProps: "all", scrollTrigger: { trigger: li, start: "top 92%", once: true } });
  });

  /* Graficos destacados: se descubren de abajo hacia arriba */
  marcar(todos(".vitrina li")).forEach(function (li, i) {
    gsap.from(li, { clipPath: "inset(100% 0% 0% 0%)", y: 40, duration: 0.95, delay: (i % 3) * 0.1, clearProps: "all", scrollTrigger: { trigger: ".vitrina", start: "top 82%", once: true } });
  });

  /* Observatorio: la cifra cuenta hasta su valor real */
  var parrafo = uno(".obs-franja p");
  var hallada = parrafo && parrafo.innerHTML.match(/\d{1,3}(?:\.\d{3})+/);
  if (hallada) {
    parrafo.innerHTML = parrafo.innerHTML.replace(hallada[0], '<span class="cifra">' + hallada[0] + "</span>");
    var cifra = uno(".cifra", parrafo), cuenta = { n: 0 }, meta = Number(hallada[0].replace(/\./g, ""));
    gsap.to(cuenta, {
      n: meta, duration: 1.3, ease: "power2.out",
      scrollTrigger: { trigger: parrafo, start: "top 88%", once: true },
      onUpdate: function () { cifra.textContent = String(Math.round(cuenta.n)).replace(/\B(?=(\d{3})+$)/g, "."); },
      onComplete: function () { cifra.textContent = hallada[0]; }
    });
  }

  /* Lineas de investigacion: paneles grandes que avanzan de lado (escritorio) */
  var lineas = uno(".lineas"), tituloLineas = uno("#lineas");
  var paneles = marcar(todos("li", lineas));
  var seccion = document.createElement("section");
  tituloLineas.before(seccion);
  seccion.append(tituloLineas, lineas);

  mm.add(ESCRITORIO, function () {
    seccion.classList.add("panorama");
    var recorrido = function () { return Math.max(0, lineas.scrollWidth - seccion.offsetWidth); };
    var mover = gsap.to(lineas, {
      x: function () { return -recorrido(); }, ease: "none",
      scrollTrigger: { trigger: seccion, start: "center center", end: function () { return "+=" + recorrido(); }, pin: true, scrub: 0.25, invalidateOnRefresh: true }
    });
    // El mapa se mueve un poco menos que su panel: da profundidad.
    paneles.forEach(function (li) {
      gsap.fromTo(uno("canvas", li), { x: 70 }, { x: -70, ease: "none", scrollTrigger: { trigger: li, containerAnimation: mover, start: "left right", end: "right left", scrub: true } });
    });
    // Teclado: al enfocar un panel fuera de vista, la pagina se desplaza hasta el.
    var enfocar = function (e) {
      var li = e.target.closest("li"), st = mover.scrollTrigger, r = recorrido();
      if (!li || !e.target.matches(":focus-visible")) return;
      var x = gsap.utils.clamp(0, r, li.offsetLeft - lineas.offsetLeft);
      window.scrollTo({ top: st.start + (r ? x / r : 0) * (st.end - st.start), behavior: "instant" });
    };
    lineas.addEventListener("focusin", enfocar);
    return function () {
      seccion.classList.remove("panorama");
      lineas.removeEventListener("focusin", enfocar);
      gsap.set(lineas, { clearProps: "all" });
    };
  });
  mm.add("not all and " + ESCRITORIO, function () {
    paneles.forEach(function (li) {
      gsap.from(li, { y: 50, opacity: 0, scrollTrigger: { trigger: li, start: "top 90%", once: true } });
    });
  });

  /* Trabajos recientes y contacto */
  marcar(todos(".estado-trabajos .trabajo, .estado-trabajos .leyenda")).forEach(function (el) {
    el.classList.add("animando");
    gsap.from(el, { y: 60, scale: 0.96, opacity: 0, clearProps: "all", scrollTrigger: { trigger: el, start: "top 92%", once: true }, onComplete: function () { el.classList.remove("animando"); } });
  });
  var contacto = marcar(todos(".contacto"))[0];
  gsap.from(contacto, { clipPath: "inset(12% 8% 12% 8% round 28px)", y: 60, ease: "none", scrollTrigger: { trigger: contacto, start: "top 95%", end: "top 55%", scrub: 0.25 } });

  /* Cierre: el nombre en grande, como firma */
  var cierre = document.createElement("div");
  cierre.className = "cierre";
  cierre.setAttribute("aria-hidden", "true");
  cierre.textContent = "Dorcas Caicedo";
  uno("#contenido").appendChild(cierre);
  var letras = SplitText.create(cierre, { type: "words,chars", aria: "none" }).chars;
  gsap.from(letras, { yPercent: 110, ease: "none", stagger: 0.05, scrollTrigger: { trigger: cierre, start: "top 98%", end: "bottom 92%", scrub: 0.25 } });

  ScrollTrigger.sort();
  window.addEventListener("load", function () {
    ScrollTrigger.refresh();
    // La seccion fija alarga la pagina: se corrige la llegada por enlace (index.html#contacto).
    var destino = location.hash && document.getElementById(location.hash.slice(1));
    if (destino) destino.scrollIntoView({ behavior: "instant" });
  });
})();
