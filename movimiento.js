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

  // Si el equipo pide menos movimiento el sitio se queda quieto, pero la persona puede decidir otra cosa.
  // La eleccion se guarda en su navegador y la lee _cabecera.html al cargar cada pagina.
  var raiz = document.documentElement;
  if (raiz.classList.contains("pide-calma")) {
    var activas = raiz.classList.contains("mov"), aviso = document.createElement("div"), cambiar = document.createElement("button");
    aviso.className = "aviso-movimiento";
    if (!activas) aviso.innerHTML = "<p>Tu equipo tiene desactivadas las animaciones, por eso el sitio se ve quieto.</p>";
    cambiar.type = "button";
    cambiar.textContent = activas ? "Quitar animaciones" : "Ver con animaciones";
    cambiar.addEventListener("click", function () {
      try { localStorage.setItem("animaciones", activas ? "no" : "si"); sessionStorage.removeItem("entrada"); } catch (e) {}
      window.scrollTo(0, 0);
      location.reload();
    });
    aviso.appendChild(cambiar);
    document.querySelector("header.plancha").after(aviso);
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

  // Barra de progreso de lectura (la anima interaccion.css) y boton para volver arriba.
  var barra = document.createElement("div");
  barra.className = "progreso-lectura";
  barra.setAttribute("aria-hidden", "true");
  document.body.prepend(barra);
  if (document.body.scrollHeight > window.innerHeight * 2.5) {
    var arriba = document.createElement("a");
    arriba.className = "arriba";
    arriba.href = "#contenido";
    arriba.setAttribute("aria-label", "Volver al inicio de la página");
    document.body.appendChild(arriba);
    var revisar = function () { arriba.classList.toggle("mostrar", window.scrollY > window.innerHeight * 1.2); };
    window.addEventListener("scroll", revisar, { passive: true });
    revisar();
  }

  // Botones para copiar correo, telefono y citas, con confirmacion visible y anunciada.
  var avisador = document.createElement("p");
  avisador.className = "saltar";
  avisador.setAttribute("aria-live", "polite");
  document.body.appendChild(avisador);
  var crearCopiar = function (texto, etiqueta, rotulo) {
    rotulo = rotulo || "Copiar";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "copiar";
    b.innerHTML = '<span class="marca" aria-hidden="true"></span><span class="txt">' + rotulo + '</span>';
    b.setAttribute("aria-label", "Copiar " + etiqueta);
    b.addEventListener("click", function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(texto).then(function () {
        b.classList.add("hecho");
        b.querySelector(".txt").textContent = "Copiado";
        avisador.textContent = etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1) + " copiado";
        clearTimeout(b._t);
        b._t = setTimeout(function () { b.classList.remove("hecho"); b.querySelector(".txt").textContent = rotulo; }, 1800);
      });
    });
    return b;
  };
  if (navigator.clipboard && window.isSecureContext) {
    document.querySelectorAll('.canales a[href^="mailto:"], .canales a[href*="wa.me/"]').forEach(function (a) {
      var correo = a.href.indexOf("mailto:") === 0;
      a.after(crearCopiar(correo ? a.href.slice(7) : a.textContent.trim(), correo ? "correo" : "número"));
    });
    document.querySelectorAll(".nota-lectura").forEach(function (p) {
      var t = p.textContent, i = t.indexOf("Para citarlo:");
      if (i < 0) return;
      var cita = document.createElement("span");
      cita.className = "cita-copiable";
      cita.appendChild(crearCopiar(t.slice(i + 13).trim(), "cita", "Copiar cita"));
      p.appendChild(cita);
    });
  }

  // Filtros: cuenta los elementos reales de la pagina para cada opcion.
  document.querySelectorAll("[data-contar]").forEach(function (n) {
    try { n.textContent = document.querySelectorAll(n.getAttribute("data-contar")).length; } catch (e) { n.textContent = ""; }
  });

  // Titulos de seccion: anota que estados contiene su lista, para que el filtro oculte las secciones vacias.
  if (document.querySelector(".chip-filtro #fe-todos")) {
    document.querySelectorAll("main h2 + .trabajos").forEach(function (ul) {
      var t = [];
      if (ul.querySelector('use[href="#s-prep"]')) t.push("prep");
      if (ul.querySelector('use[href="#s-listo"], use[href="#s-final"]')) t.push("avance");
      if (ul.querySelector('use[href="#s-publicado"]')) t.push("doi");
      ul.previousElementSibling.setAttribute("data-tiene", t.join(" "));
    });
  }

  var reducir = raiz.classList.contains("pide-calma") && !raiz.classList.contains("mov");
  var sel = "main h2, .cabeza-pagina, .lineas li, .trabajo, .grafico, .graf-indice li, .hitos li, .glosario div, .leyenda, .contacto, .galeria img, .perfil-largo, .herramientas span, .cifras div, .metodos li, .vitrina li, .agenda li";
  // Lo marcado con data-gsap lo anima transiciones.js.
  var els = Array.prototype.filter.call(document.querySelectorAll(sel), function (el) { return !el.closest("[data-gsap]"); });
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
