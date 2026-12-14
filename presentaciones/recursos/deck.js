/* Presentaciones de Dorcas Caicedo: navegacion y graficos SVG.
   Sin dependencias externas. Los datos de cada grafico van en el atributo
   data-grafico (JSON) de la figura y se toman solo de los documentos fuente. */
(function () {
  "use strict";

  /* ---------- Navegacion ---------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var total = slides.length;
  var actual = 0;
  var btnAnt = document.querySelector("[data-anterior]");
  var btnSig = document.querySelector("[data-siguiente]");
  var contador = document.querySelector(".contador");
  var progreso = document.querySelector(".progreso");
  var aviso = document.querySelector("[data-aviso]");

  function titulo(s) {
    var h = s.querySelector("h1, h2");
    return h ? h.textContent.trim() : "";
  }

  function ir(n, foco) {
    n = Math.max(0, Math.min(total - 1, n));
    slides.forEach(function (s, i) {
      var on = i === n;
      s.classList.toggle("activa", on);
      s.setAttribute("aria-hidden", on ? "false" : "true");
      if (on) { s.removeAttribute("inert"); } else { s.setAttribute("inert", ""); }
    });
    actual = n;
    slides[n].scrollTop = 0;
    if (contador) contador.textContent = (n + 1) + " / " + total;
    if (progreso) progreso.style.width = ((n + 1) / total * 100) + "%";
    if (btnAnt) btnAnt.disabled = n === 0;
    if (btnSig) btnSig.disabled = n === total - 1;
    if (aviso) aviso.textContent = "Diapositiva " + (n + 1) + " de " + total + ": " + titulo(slides[n]);
    if (history.replaceState) history.replaceState(null, "", "#" + (n + 1));
    if (foco) slides[n].focus({ preventScroll: true });
    dibujarEn(slides[n]);
  }

  if (btnAnt) btnAnt.addEventListener("click", function () { ir(actual - 1); });
  if (btnSig) btnSig.addEventListener("click", function () { ir(actual + 1); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || (k === " " && !e.shiftKey)) { e.preventDefault(); ir(actual + 1); }
    else if (k === "ArrowLeft" || k === "PageUp" || (k === " " && e.shiftKey)) { e.preventDefault(); ir(actual - 1); }
    else if (k === "Home") { e.preventDefault(); ir(0); }
    else if (k === "End") { e.preventDefault(); ir(total - 1); }
  });

  /* Deslizamiento horizontal en pantallas tactiles */
  var x0 = null, y0 = null;
  document.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(actual + (dx < 0 ? 1 : -1));
    x0 = y0 = null;
  }, { passive: true });

  slides.forEach(function (s) { s.setAttribute("tabindex", "-1"); });

  /* ---------- Graficos ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, txt) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (txt !== undefined) n.textContent = txt;
    return n;
  }
  function fmt(v, d) {
    return v.toLocaleString("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function ancho(fig) { return Math.max(260, fig.clientWidth - 2 * parseFloat(getComputedStyle(fig).paddingLeft || 0)); }

  function leyenda(fig, cfg) {
    if (cfg.series.length < 2 || fig.querySelector(".leyenda")) return;
    var ul = document.createElement("ul");
    ul.className = "leyenda"; ul.setAttribute("aria-hidden", "true");
    cfg.series.forEach(function (s) {
      var li = document.createElement("li");
      var i = document.createElement("i"); i.style.background = s.color;
      li.appendChild(i); li.appendChild(document.createTextNode(s.nombre));
      ul.appendChild(li);
    });
    var t = fig.querySelector(".titulo-graf");
    fig.insertBefore(ul, t ? t.nextSibling : fig.firstChild);
  }

  function tabla(fig, cfg) {
    if (fig.querySelector("table.sr")) return;
    var tb = document.createElement("table"); tb.className = "sr";
    var cap = fig.querySelector(".titulo-graf");
    if (cap) { var c = document.createElement("caption"); c.textContent = cap.textContent; tb.appendChild(c); }
    var tr = document.createElement("tr"); var th = document.createElement("th"); th.textContent = ""; tr.appendChild(th);
    cfg.series.forEach(function (s) { var h = document.createElement("th"); h.textContent = s.nombre; tr.appendChild(h); });
    tb.appendChild(tr);
    cfg.categorias.forEach(function (cat, i) {
      var r = document.createElement("tr"); var h = document.createElement("th"); h.textContent = cat; r.appendChild(h);
      cfg.series.forEach(function (s) {
        var d = document.createElement("td");
        d.textContent = s.valores[i] === null ? "no disponible" : fmt(s.valores[i], cfg.decimales || 0) + (cfg.unidad ? " " + cfg.unidad : "");
        r.appendChild(d);
      });
      tb.appendChild(r);
    });
    var fc = fig.querySelector("figcaption");
    fig.insertBefore(tb, fc);
  }

  function extremos(cfg) {
    var vals = [];
    cfg.series.forEach(function (s) { s.valores.forEach(function (v) { if (v !== null) vals.push(v); }); });
    var mn = Math.min(0, Math.min.apply(null, vals)), mx = Math.max(0, Math.max.apply(null, vals));
    if (cfg.min !== undefined) mn = cfg.min;
    if (cfg.max !== undefined) mx = cfg.max;
    return [mn, mx];
  }

  function columnas(fig, cfg, W) {
    var e = extremos(cfg), mn = e[0], mx = e[1] * 1.08;
    var gw0 = (W - 16) / cfg.categorias.length, extra = 0;
    cfg.categorias.forEach(function (c) { extra = Math.max(extra, (partir(c, gw0 - 4).length - 1) * 14); });
    var H = Math.round((cfg.alto || 260) * Math.max(0.62, fig._esc || 1)) + extra, top = 22, bot = (mn < 0 ? 46 : 28) + extra, left = 8, right = 8;
    var y = function (v) { return top + (mx - v) / (mx - mn) * (H - top - bot); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true" });
    var nC = cfg.categorias.length, nS = cfg.series.length;
    var gw = (W - left - right) / nC, bw = Math.min(56, gw * 0.72 / nS), gap = 4;
    svg.appendChild(el("line", { x1: left, x2: W - right, y1: y(0), y2: y(0), stroke: "#9fb7bf", "stroke-width": 1 }));
    cfg.categorias.forEach(function (cat, i) {
      var cx = left + gw * i + gw / 2, x = cx - (nS * bw + (nS - 1) * gap) / 2;
      cfg.series.forEach(function (s, j) {
        var v = s.valores[i]; if (v === null) return;
        var y1 = y(Math.max(v, 0)), y2 = y(Math.min(v, 0));
        svg.appendChild(el("rect", { x: x + j * (bw + gap), y: y1, width: bw, height: Math.max(1, y2 - y1), rx: 3, fill: s.color }));
        var ty = v >= 0 ? y1 - 6 : y2 + 14;
        svg.appendChild(el("text", { x: x + j * (bw + gap) + bw / 2, y: ty, "text-anchor": "middle", "font-size": 12, class: "valor" }, fmt(v, cfg.decimales || 0)));
      });
      var lc = partir(cat, gw - 4);
      lc.forEach(function (l, k) { svg.appendChild(el("text", { x: cx, y: H - 8 - (lc.length - 1 - k) * 14, "text-anchor": "middle", "font-size": 12 }, l)); });
    });
    return svg;
  }

  function lineas(fig, cfg, W) {
    var lat = cfg.etiquetas === "extremos";
    var H = Math.round((cfg.alto || 250) * Math.max(0.62, fig._esc || 1)), top = 20, bot = 28, left = lat ? 48 : 16, right = lat ? 48 : 16;
    var e = extremos(cfg), mn = cfg.min !== undefined ? cfg.min : e[0], mx = e[1] * 1.1;
    var nC = cfg.categorias.length;
    var x = function (i) { return left + 14 + (W - left - right - 28) * (nC === 1 ? 0.5 : i / (nC - 1)); };
    var y = function (v) { return top + (mx - v) / (mx - mn) * (H - top - bot); };
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true" });
    svg.appendChild(el("line", { x1: left, x2: W - right, y1: y(mn), y2: y(mn), stroke: "#9fb7bf", "stroke-width": 1 }));
    cfg.categorias.forEach(function (cat, i) {
      svg.appendChild(el("text", { x: x(i), y: H - 8, "text-anchor": "middle", "font-size": 12 }, cat));
    });
    var pend = [];
    cfg.series.forEach(function (s, j) {
      var d = "", started = false;
      s.valores.forEach(function (v, i) {
        if (v === null) { started = false; return; }
        d += (started ? " L" : " M") + x(i).toFixed(1) + " " + y(v).toFixed(1); started = true;
      });
      svg.appendChild(el("path", { d: d, fill: "none", stroke: s.color, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" }));
      s.valores.forEach(function (v, i) {
        if (v === null) return;
        svg.appendChild(el("circle", { cx: x(i), cy: y(v), r: 4.5, fill: "#fff", stroke: s.color, "stroke-width": 2.5 }));
        if (lat && (i === 0 || i === nC - 1)) { pend.push({ i: i, x: x(i), y: y(v), v: v, lado: i === 0 ? -1 : 1 }); return; }
        if (lat) return;
        {
          var arriba = s.posicion !== "abajo";
          svg.appendChild(el("text", { x: x(i), y: arriba ? y(v) - 10 : y(v) + 20, "text-anchor": "middle", "font-size": 12, class: "valor" }, fmt(v, cfg.decimales || 0)));
        }
      });
    });
    /* Etiquetas laterales sin superponerse */
    [-1, 1].forEach(function (lado) {
      var g = pend.filter(function (p) { return p.lado === lado; }).sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < g.length; k++) { if (g[k].y - g[k - 1].y < 15) g[k].y = g[k - 1].y + 15; }
      g.forEach(function (p) {
        svg.appendChild(el("text", { x: p.x + lado * 10, y: p.y + 4, "text-anchor": lado < 0 ? "end" : "start", "font-size": 12, class: "valor" }, fmt(p.v, cfg.decimales || 0)));
      });
    });
    return svg;
  }

  /* Parte una etiqueta en lineas que quepan en el ancho dado (aprox. 6,6 px por caracter a 12 px) */
  function partir(txt, px) {
    var max = Math.max(6, Math.floor(px / 6.6)), pal = String(txt).split(" "), lin = [], cur = "";
    pal.forEach(function (w) {
      if (!cur) cur = w;
      else if ((cur + " " + w).length <= max) cur += " " + w;
      else { lin.push(cur); cur = w; }
    });
    if (cur) lin.push(cur);
    return lin;
  }
  function textoLineas(x, yc, lineas, anchor) {
    var t = el("text", { x: x, y: yc, "text-anchor": anchor, "font-size": 12 });
    var y0 = yc - (lineas.length - 1) * 7;
    lineas.forEach(function (l, k) { t.appendChild(el("tspan", { x: x, y: y0 + k * 14 }, l)); });
    return t;
  }

  function barras(fig, cfg, W) {
    var nC = cfg.categorias.length, nS = cfg.series.length;
    var esc = fig._esc || 1;
    var bh = Math.max(9, Math.round((cfg.alto_barra || 26) * esc)), gap = esc < 0.7 ? 2 : 4, grupo = nS * bh + (nS - 1) * gap;
    var sep = Math.max(6, Math.round(14 * esc));
    var etiq = Math.min(W * 0.42, cfg.ancho_etiqueta || 150);
    var e = extremos(cfg), mx = e[1];
    var maxTxt = 0;
    cfg.series.forEach(function (s) { s.valores.forEach(function (v) { if (v !== null) maxTxt = Math.max(maxTxt, fmt(v, cfg.decimales || 0).length); }); });
    var x0 = etiq + 8, ancho = W - x0 - Math.max(40, maxTxt * 7.4 + 10);
    var lineas = cfg.categorias.map(function (c) { return partir(c, etiq - 4); });
    var filas = lineas.map(function (l) { return Math.max(grupo, l.length * 14) + sep; });
    var top = 4, H = top + filas.reduce(function (a, b) { return a + b; }, 0);
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true" });
    var yf = top;
    cfg.categorias.forEach(function (cat, i) {
      var g0 = yf + (filas[i] - sep - grupo) / 2;
      svg.appendChild(textoLineas(etiq, yf + (filas[i] - sep) / 2 + 4, lineas[i], "end"));
      cfg.series.forEach(function (s, j) {
        var v = s.valores[i]; if (v === null) return;
        var w = Math.max(2, v / mx * ancho), yb = g0 + j * (bh + gap);
        var color = (s.resaltar && s.resaltar.indexOf(i) > -1) ? (s.color_resalte || "#ff8a7a") : s.color;
        svg.appendChild(el("rect", { x: x0, y: yb, width: w, height: bh, rx: 3, fill: color }));
        svg.appendChild(el("text", { x: x0 + w + 6, y: yb + bh / 2 + 4, "font-size": bh < 14 ? 11 : 12, class: "valor" }, fmt(v, cfg.decimales || 0)));
      });
      yf += filas[i];
    });
    return svg;
  }

  var tipos = { columnas: columnas, lineas: lineas, barras: barras };

  function dibujar(fig) {
    var cfg = fig._cfg || (fig._cfg = JSON.parse(fig.getAttribute("data-grafico")));
    var W = Math.round(ancho(fig));
    var clave = W + "x" + window.innerHeight;
    if (fig._w === clave) return;
    fig._w = clave;
    leyenda(fig, cfg);
    tabla(fig, cfg);
    fig._esc = 1;
    pintar(fig, cfg, W);
    /* En pantallas anchas la diapositiva no debe desbordar: si el grafico la
       hace mas alta que el espacio visible, se reduce hasta que quepa. */
    var s = fig.closest(".slide");
    if (!s || window.innerWidth < 861) return;
    for (var k = 0; k < 6; k++) {
      var sobra = s.scrollHeight - s.clientHeight;
      if (sobra <= 2 || fig._esc <= 0.36) break;
      var h = fig.querySelector("svg").getBoundingClientRect().height || 1;
      fig._esc = Math.max(0.35, fig._esc * Math.max(0.5, (h - sobra - 4) / h));
      pintar(fig, cfg, W);
    }
  }
  function pintar(fig, cfg, W) {
    var viejo = fig.querySelector("svg"); if (viejo) viejo.remove();
    var svg = tipos[cfg.tipo](fig, cfg, W);
    fig.insertBefore(svg, fig.querySelector("table.sr"));
  }
  function dibujarEn(s) {
    Array.prototype.forEach.call(s.querySelectorAll("[data-grafico]"), function (f) { try { dibujar(f); } catch (err) { console.error(err); } });
  }
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { dibujarEn(slides[actual]); }, 120); });

  window.addEventListener("hashchange", function () {
    var n = parseInt((location.hash || "").replace("#", ""), 10);
    if (!isNaN(n) && n - 1 !== actual) ir(n - 1, true);
  });

  /* Inicio: respeta el numero de diapositiva en la direccion (#3) */
  var h = parseInt((location.hash || "").replace("#", ""), 10);
  ir(isNaN(h) ? 0 : h - 1, false);
})();
