// Revela los bloques al entrar en pantalla. Sin JavaScript todo queda visible.
(function () {
  var actual = location.pathname.split("/").pop() || "index.html";
  if (actual === "ficha.html" || actual.indexOf("trabajo-") === 0) actual = "investigacion.html";
  if (actual === "informe-meta.html" || actual.indexOf("lectura-") === 0) actual = "biblioteca.html";
  document.querySelectorAll(".nav a").forEach(function (a) {
    if (a.getAttribute("href") === actual) a.setAttribute("aria-current", "page");
  });

  // Menu desplegable en pantallas pequenas. Sin JavaScript el menu queda siempre visible.
  var cab = document.querySelector("header.plancha");
  var boton = document.querySelector(".menu-boton");
  if (cab && boton) {
    cab.classList.add("con-menu");
    boton.hidden = false;
    var cerrar = function () {
      cab.classList.remove("menu-abierto");
      boton.setAttribute("aria-expanded", "false");
    };
    boton.addEventListener("click", function () {
      var abierto = cab.classList.toggle("menu-abierto");
      boton.setAttribute("aria-expanded", abierto ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && cab.classList.contains("menu-abierto")) { cerrar(); boton.focus(); }
    });
    cab.querySelectorAll(".nav a").forEach(function (a) { a.addEventListener("click", cerrar); });
  }

  // Fotos y graficos: al tocarlos se abren ampliados como tarjeta, sin mover la pagina.
  var fotos = document.querySelectorAll(".galeria img, .grafico img");
  if (fotos.length && typeof HTMLDialogElement === "function") {
    var visor = document.createElement("dialog");
    visor.className = "visor";
    visor.setAttribute("aria-label", "Foto ampliada");
    visor.innerHTML = '<figure class="visor-tarjeta"><img alt=""><figcaption></figcaption></figure><button type="button" class="visor-cerrar" aria-label="Cerrar foto">Cerrar</button>';
    document.body.appendChild(visor);
    var vImg = visor.querySelector("img"), vCap = visor.querySelector("figcaption");
    var cerrarVisor = function () { visor.classList.remove("visible"); setTimeout(function () { visor.close(); }, 180); };
    fotos.forEach(function (f) {
      f.setAttribute("tabindex", "0");
      f.setAttribute("role", "button");
      var abrir = function () {
        vImg.src = f.currentSrc || f.src;
        vImg.alt = f.alt;
        var fig = f.closest("section.grafico, figure");
        var tit = fig && fig.querySelector("h2, h3, figcaption");
        vCap.textContent = tit ? tit.textContent.trim() : f.alt;
        visor.classList.toggle("visor-ancho", !f.closest(".galeria"));
        visor.showModal();
        requestAnimationFrame(function () { visor.classList.add("visible"); });
      };
      f.addEventListener("click", abrir);
      f.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } });
    });
    visor.querySelector(".visor-cerrar").addEventListener("click", cerrarVisor);
    visor.addEventListener("click", function (e) { if (e.target === visor) cerrarVisor(); });
    visor.addEventListener("cancel", function (e) { e.preventDefault(); cerrarVisor(); });
  }

  // Visor del informe: contador de pagina, ir a una pagina y menu contextual desactivado sobre las paginas.
  var visorInf = document.querySelector(".visor-informe");
  if (visorInf) {
    var marcador = visorInf.querySelector("[data-pagina]");
    var paginas = visorInf.querySelectorAll(".visor-paginas li");
    visorInf.addEventListener("contextmenu", function (e) { if (e.target.closest(".visor-paginas")) e.preventDefault(); });
    if ("IntersectionObserver" in window) {
      var obsPag = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) marcador.textContent = en.target.id.replace("pagina-", ""); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      paginas.forEach(function (p) { obsPag.observe(p); });
    }
    visorInf.querySelector(".visor-ir").addEventListener("submit", function (e) {
      e.preventDefault();
      var n = parseInt(visorInf.querySelector("#ir-pagina").value, 10);
      var destino = document.getElementById("pagina-" + n);
      if (destino) destino.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  var botones = document.querySelectorAll(".filtros button");
  botones.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filtro");
      botones.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
      document.querySelectorAll(".grupo-graficos").forEach(function (g) {
        g.hidden = !(f === "todos" || g.getAttribute("data-tema") === f);
        if (!g.hidden) g.querySelectorAll(".revelar").forEach(function (e) { e.classList.add("visible"); });
      });
    });
  });

  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sel = "main h2, .cabeza-pagina, .lineas li, .trabajo, .grafico, .graf-indice li, .hitos li, .glosario div, .leyenda, .contacto, .galeria img, .perfil-largo, .herramientas span, .cifras div, .metodos li, .vitrina li, .agenda li";
  var els = document.querySelectorAll(sel);
  if (reducir || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("anima");
  var grupos = new Map();
  els.forEach(function (el) {
    var p = el.parentElement;
    var n = grupos.get(p) || 0;
    el.style.setProperty("--i", Math.min(n, 6));
    grupos.set(p, n + 1);
    el.classList.add("revelar");
  });
  var io = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(function (el) { io.observe(el); });
  document.querySelectorAll("[data-imprimir]").forEach(function (b) {
    b.addEventListener("click", function () { window.print(); });
  });
})();
