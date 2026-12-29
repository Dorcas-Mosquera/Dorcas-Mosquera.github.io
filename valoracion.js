/* Graficos interactivos de valoracion y desempeno financiero. Usan la empresa ficticia de empresa.js.
   Cada <figure class="vivo" data-valor="..."> recibe un lienzo, sus controles, una lectura y una tabla.

   Para agregar uno: una entrada en GRAFICOS con
     estado    valores iniciales de los controles
     mandos    controles: rango, opciones, casillas o anios (con boton de reproducir)
     valores   convierte el estado en una lista de numeros; GSAP lleva la lista de un estado al siguiente
     dibujar   pinta esa lista y devuelve las zonas que responden al cursor, al dedo y al teclado
     lectura   frase que resume el estado actual
     tabla     las mismas cifras en texto: [encabezados, filas] */
(function () {
  var figuras = document.querySelectorAll(".vivo[data-valor]"), U = window.Municipios, E = window.Empresa;
  if (!figuras.length || !U || !E || !window.IntersectionObserver) return;
  var CORAL = U.CORAL, AQUA = U.AQUA, TURQUESA = U.TURQUESA, NEUTRO = [38, 84, 108], GRIS = "#a6c4cb", CLARO = "#e3f1ee";
  var texto = U.texto, rgb = U.rgb, es = U.es, mezclar = U.mezclar, suma = E.suma;

  function letra(px, peso) { return (peso || 500) + " " + px + "px " + U.SANS; }
  function signo(v, d) { var t = es(Math.abs(v), d); return (Number(Math.abs(v).toFixed(d || 0)) === 0 ? "" : v < 0 ? "-" : "+") + t; }
  function pesos(v) { return es(v) + " mil millones"; }
  // Texto claro u oscuro, el que mas contraste tenga sobre el color (formula de luminancia de WCAG).
  function luz(c) { return suma(c.map(function (x, i) { x /= 255; return [0.2126, 0.7152, 0.0722][i] * (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); })); }
  function contraste(c) { var l = luz(c) + 0.05; return 1.05 / l > l / (luz([0, 24, 38]) + 0.05) ? "#fff" : "#001826"; }
  function linea(g, x0, y0, x1, y1, color, ancho) { g.strokeStyle = color; g.lineWidth = ancho || 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function tramo(p, i, n) { return U.suave(p * (1 + n * 0.12) - i * 0.12); }   // entrada escalonada
  function bloque(g, x, y, w, h, color) { g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, Math.min(3, Math.abs(h) / 2, w / 2)); else g.rect(x, y, w, h); g.fill(); }
  function partir(g, t, x, y, px, color, peso) { t.split("\n").forEach(function (r, i) { texto(g, r, x, y + i * (px + 3), letra(px, peso), color, "center"); }); }

  /* Cascada: filas { n: nombre, desde, hasta, total: si o no, color, t: consulta }. La usan dcf y desvios. */
  function cascada(g, w, h, p, filas, tope, rotulo) {
    var chico = w < 520, x0 = 4, base = h - 46, paso = (w - x0 * 2) / filas.length, ancho = Math.min(74, paso * (chico ? 0.8 : 0.7)), px = chico ? 10.5 : 13, zonas = [];
    var Y = function (v) { return base - v / tope * (base - 30); };
    linea(g, x0, base, w - x0, base, "rgba(151,235,219,.35)");
    filas.forEach(function (f, i) {
      var k = tramo(p, i, filas.length), x = x0 + paso * i + (paso - ancho) / 2, fin = mezclar(f.desde, f.hasta, k), alto = Math.max(1.5, Math.abs(Y(fin) - Y(f.desde))), y = Math.min(Y(fin), Y(f.desde));
      g.globalAlpha = Math.min(1, k * 3);
      bloque(g, x, y, ancho, alto, rgb(f.color, 0.92));
      if (i < filas.length - 1 && k > 0.95) linea(g, x + ancho, Y(f.hasta), x + paso, Y(f.hasta), "rgba(227,241,238,.4)");
      texto(g, rotulo(f), x + ancho / 2, y - 7, letra(chico ? 11 : f.total ? 17 : 13.5, f.total ? 700 : 500), f.total ? "#fff" : CLARO, "center");
      partir(g, chico && f.corto ? f.corto : f.n, x + ancho / 2, base + 18, px, f.total ? CLARO : GRIS, f.total ? 600 : 400);
      g.globalAlpha = 1;
      zonas.push({ x: x + ancho / 2, y: y + alto / 2, w: paso / 2, h: Math.max(16, alto / 2), t: f.t });
    });
    return zonas;
  }

  var UNI = E.UNIDADES, NOMBRES = UNI.map(function (u) { return u.nombre; });

  var GRAFICOS = {
    /* 1. Flujo de caja descontado */
    dcf: function () {
      var campos = ["crecimiento", "margen", "wacc", "g"];
      return {
        estado: Object.assign({}, E.BASE),
        mandos: [
          { tipo: "rango", clave: "crecimiento", nombre: "Crecimiento de ventas", min: 0, max: 12, paso: 0.5, u: " %" },
          { tipo: "rango", clave: "margen", nombre: "Margen operativo", min: 10, max: 15, paso: 0.5, u: " %" },
          { tipo: "rango", clave: "wacc", nombre: "Costo de capital (WACC)", min: 8, max: 14, paso: 0.5, u: " %" },
          { tipo: "rango", clave: "g", nombre: "Crecimiento a perpetuidad", min: 1, max: 4, paso: 0.5, u: " %" }
        ],
        reiniciar: "Volver al caso base",
        valores: function (s) { var d = E.dcf(s); return d.presentes.concat(d.vpTerminal, Math.max(1000, d.empresa * 1.04)); },
        dibujar: function (g, w, h, v, p, s) {
          var d = E.dcf(s), filas = [], a = 0;
          for (var i = 0; i < 5; i++) (function (i) {
            filas.push({ n: "Año " + (6 + i), corto: "A" + (6 + i), desde: a, hasta: a += v[i], color: TURQUESA, t: function () { return "Año " + (6 + i) + ": flujo de " + es(d.flujos[i], 1) + ", que hoy vale " + es(d.presentes[i], 1); } });
          })(i);
          filas.push({ n: "Valor\nterminal", corto: "Valor\nterm.", desde: a, hasta: a += v[5], color: AQUA, t: function () { return "Valor terminal: " + es(d.terminal) + " en el año 10, que hoy vale " + es(d.vpTerminal); } });
          filas.push({ n: "Valor de la\nempresa", corto: "Empr.", total: true, desde: 0, hasta: a, color: TURQUESA, t: function () { return "Valor de la empresa: " + pesos(d.empresa); } });
          filas.push({ n: "Deuda\nneta", corto: "Deuda", desde: a, hasta: a - E.DEUDA, color: CORAL, t: function () { return "Se resta la deuda neta de " + pesos(E.DEUDA); } });
          filas.push({ n: "Valor del\npatrimonio", corto: "Patrim.", total: true, desde: 0, hasta: a - E.DEUDA, color: AQUA, t: function () { return "Valor del patrimonio: " + pesos(d.patrimonio); } });
          return cascada(g, w, h, p, filas, v[6], function (f) { return es(f.hasta - f.desde < 0 ? f.desde - f.hasta : f.hasta - f.desde); });
        },
        lectura: function (s) {
          var d = E.dcf(s), b = E.dcf({}), dif = (d.patrimonio / b.patrimonio - 1) * 100;
          var igual = campos.every(function (k) { return s[k] === E.BASE[k]; });
          return "Con estos supuestos el patrimonio vale " + pesos(d.patrimonio) + (igual ? ", que es el caso base" : ", un " + es(Math.abs(dif)) + " % " + (dif < 0 ? "menos" : "más") + " que en el caso base") + ". El valor terminal aporta el " + es(d.vpTerminal / d.empresa * 100) + " % del valor de la empresa.";
        },
        tabla: function (s) {
          var d = E.dcf(s);
          return [["Concepto", "Flujo", "Valor hoy"], d.flujos.map(function (f, i) { return ["Año " + (6 + i), es(f, 1), es(d.presentes[i], 1)]; }).concat([["Valor terminal", es(d.terminal, 1), es(d.vpTerminal, 1)], ["Valor de la empresa", "", es(d.empresa, 1)], ["Deuda neta", "", "-" + es(E.DEUDA, 1)], ["Valor del patrimonio", "", es(d.patrimonio, 1)]])];
        }
      };
    },

    /* 2. Sensibilidad: mapa de calor y tornado */
    sensibilidad: function () {
      var W = [9, 10, 11, 12, 13], G = [4, 3.5, 3, 2.5, 2], base = E.dcf({}).patrimonio;
      var celdas = []; G.forEach(function (gg, f) { W.forEach(function (ww, c) { celdas.push({ f: f, c: c, g: gg, w: ww, v: E.dcf({ wacc: ww, g: gg }).patrimonio }); }); });
      var supuestos = [["margen", "Margen operativo", 1], ["wacc", "Costo de capital", 1], ["capex", "Inversión sobre ventas", 0.5], ["crecimiento", "Crecimiento de ventas", 2], ["g", "Crecimiento perpetuo", 0.5]].map(function (q) {
        function con(x) { var o = {}; o[q[0]] = E.BASE[q[0]] + x; return E.dcf(o).patrimonio; }
        return { nombre: q[1], paso: q[2], menos: con(-q[2]), mas: con(q[2]) };
      }).sort(function (a, b) { return Math.abs(b.mas - b.menos) - Math.abs(a.mas - a.menos); });
      return {
        estado: { vista: 0 },
        mandos: [{ tipo: "opciones", clave: "vista", nombre: "Forma de ver la sensibilidad", opciones: ["Dos supuestos a la vez", "Uno por uno"] }],
        valores: function (s) { return [s.vista]; },
        dibujar: function (g, w, h, v, p, s) {
          var chico = w < 520, zonas = [], k1 = U.suave(1 - v[0] * 2), k2 = U.suave(v[0] * 2 - 1);
          if (k1 > 0) {
            var x0 = chico ? 40 : 62, y1 = h - 52, y0 = 26, cw = (w - x0 - 2) / 5, ch = (y1 - y0) / 5;
            celdas.forEach(function (c) {
              var k = U.suave(p * 2 - (c.f + c.c) * 0.12) * k1, x = x0 + c.c * cw, y = y0 + c.f * ch, dif = c.v / base - 1, m = Math.min(1, Math.abs(dif) / 0.5), col = [0, 1, 2].map(function (i) { return mezclar(NEUTRO[i], (dif < 0 ? CORAL : TURQUESA)[i], m); }), centro = c.w === 11 && c.g === 3;
              g.globalAlpha = k;
              bloque(g, x + 1 + (1 - k) * cw / 2, y + 1 + (1 - k) * ch / 2, (cw - 2) * k, (ch - 2) * k, rgb(col));
              if (centro) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, cw - 6, ch - 6); }
              var tinta = contraste(col);
              texto(g, es(c.v), x + cw / 2, y + ch / 2 + (chico ? 4 : 0), letra(chico ? 14 : 19, 600), tinta, "center");
              if (!chico) texto(g, centro ? "caso base" : signo(dif * 100) + " %", x + cw / 2, y + ch / 2 + 19, letra(12.5, 500), tinta, "center");
              g.globalAlpha = 1;
              if (!s.vista) zonas.push({ x: x + cw / 2, y: y + ch / 2, w: cw / 2, h: ch / 2, t: function () { return "WACC " + es(c.w) + " % y crecimiento " + es(c.g, 1) + " %: " + es(c.v) + (centro ? ", caso base" : " (" + signo(dif * 100) + " %)"); } });
            });
            g.globalAlpha = k1;
            G.forEach(function (n, i) { texto(g, es(n, 1), x0 - 9, y0 + (i + 0.5) * ch + 4, letra(chico ? 12 : 13), GRIS, "right"); });
            W.forEach(function (n, i) { texto(g, es(n) + " %", x0 + (i + 0.5) * cw, y1 + 19, letra(chico ? 12 : 13), GRIS, "center"); });
            texto(g, "Crecimiento a perpetuidad (%)", 0, 13, letra(12.5, 400), GRIS);
            texto(g, "Costo de capital (WACC)", w, h - 10, letra(12.5, 400), GRIS, "right");
            g.globalAlpha = 1;
          }
          if (k2 > 0) {
            var izq = 8, der = w - 8, lo = 450, hi = 730, X = function (n) { return izq + (n - lo) / (hi - lo) * (der - izq); }, arriba = 34, alto = (h - arriba - 40) / 5;
            g.globalAlpha = k2;
            supuestos.forEach(function (q, i) {
              var y = arriba + i * alto, bh = Math.min(34, alto * 0.42), by = y + 24;
              texto(g, q.nombre + ", " + es(q.paso, q.paso % 1 ? 1 : 0) + (q.paso === 1 ? " punto" : " puntos") + " más o menos", chico ? 4 : X(base), y + 15, letra(chico ? 12.5 : 14), CLARO, chico ? "left" : "center");
              [[q.menos, "menos"], [q.mas, "más"]].forEach(function (z) {
                var fin = mezclar(base, z[0], k2), a = Math.min(X(base), X(fin)), largo = Math.abs(X(fin) - X(base)), baja = z[0] < base;
                bloque(g, a + (baja ? 0 : 1), by, Math.max(1, largo - 1), bh, rgb(baja ? CORAL : TURQUESA, 0.92));
                var dentro = largo > 78;
                texto(g, es(z[0]), baja ? a + (dentro ? 8 : -6) : a + largo + (dentro ? -8 : 6), by + bh / 2 + 5, letra(13, 600), dentro ? "#00253a" : CLARO, baja === dentro ? "left" : "right");
                if (s.vista) zonas.push({ x: a + largo / 2, y: by + bh / 2, w: largo / 2 + 4, h: bh / 2 + 6, t: function () { return q.nombre + ", " + es(q.paso, q.paso % 1 ? 1 : 0) + (q.paso === 1 ? " punto " : " puntos ") + z[1] + ": " + es(z[0]) + " (" + signo((z[0] / base - 1) * 100) + " %)"; } });
              });
            });
            supuestos.forEach(function (q, i) { var y = arriba + i * alto + 20; linea(g, X(base), y, X(base), y + Math.min(34, alto * 0.42) + 8, "#fff", 2); });
            texto(g, "Caso base: " + es(base), X(base), h - 14, letra(13, 600), "#fff", "center");
            g.globalAlpha = 1;
          }
          return zonas;
        },
        lectura: function (s) {
          var margen = supuestos.filter(function (q) { return q.nombre === "Margen operativo"; })[0];
          return s.vista ? "Un solo punto de margen operativo mueve el valor en unos " + pesos((margen.mas - margen.menos) / 2) + " hacia cada lado. El supuesto que más pesa es el de arriba, " + supuestos[0].nombre.toLowerCase() + "."
            : "En las combinaciones que se muestran el patrimonio va de " + es(Math.min.apply(null, celdas.map(function (c) { return c.v; }))) + " a " + pesos(Math.max.apply(null, celdas.map(function (c) { return c.v; }))) + ", con un caso base de " + es(base) + ".";
        },
        tabla: function (s) {
          return s.vista ? [["Supuesto", "Cambio (puntos)", "Si baja", "Si sube"], supuestos.map(function (q) { return [q.nombre, es(q.paso, 1), es(q.menos), es(q.mas)]; })]
            : [["Crecimiento"].concat(W.map(function (n) { return "WACC " + n + " %"; })), G.map(function (n, f) { return [es(n, 1) + " %"].concat(celdas.filter(function (c) { return c.f === f; }).map(function (c) { return es(c.v); })); })];
        }
      };
    },

    /* 3. Multiplos de comparables */
    multiplos: function () {
      var M = E.MULTIPLOS, C = E.COMPARABLES, dc = [E.dcf({ wacc: 12, g: 2.5 }).patrimonio, E.dcf({}).patrimonio, E.dcf({ wacc: 10, g: 3.5 }).patrimonio];
      function resumen(s, m) { var v = C.filter(function (_, i) { return s.usa[i]; }).map(function (c) { return c[m.clave]; }); return [Math.min.apply(null, v), E.mediana(v), Math.max.apply(null, v)]; }
      return {
        estado: { vista: 0, usa: C.map(function () { return 1; }) },
        mandos: [
          { tipo: "opciones", clave: "vista", nombre: "Qué mostrar", opciones: ["Múltiplos", "Valor del patrimonio"] },
          { tipo: "casillas", clave: "usa", nombre: "Comparables que entran en el cálculo", opciones: C.map(function (c) { return c.nombre.slice(-1); }), minimo: 2 }
        ],
        valores: function (s) { return [s.vista].concat(s.usa, [].concat.apply([], M.map(function (m) { return resumen(s, m); }))); },
        dibujar: function (g, w, h, v, p, s) {
          var chico = w < 520, x0 = 12, x1 = w - 12, k = U.suave(v[0]), zonas = [], pie = h - 44, alto = pie / 4;
          var comun = function (n) { return x0 + (n - 360) / (1080 - 360) * (x1 - x0); };
          M.forEach(function (m, i) {
            var todos = C.map(function (c) { return c[m.clave]; }), lo = Math.min.apply(null, todos), hi = Math.max.apply(null, todos), r = v.slice(7 + i * 3, 10 + i * 3), y = alto * (i + mezclar(0.72, 0.62, k)) + (1 - k) * i * alto * 0.3, dec = m.clave === "ventas" ? 2 : 1;
            var X = function (n) { return mezclar(x0 + 12 + (n - lo) / (hi - lo) * (x1 - x0 - 24), comun(m.patrimonio(n)), k); }, en = U.suave(p * 1.6 - i * 0.2), med = X(r[1]);
            g.globalAlpha = en;
            texto(g, m.nombre, x0, y - (chico ? 28 : 38), letra(chico ? 13.5 : 15.5, 600), "#fff");
            bloque(g, mezclar(med, X(r[0]), en), y - 13, Math.max(2, (X(r[2]) - X(r[0])) * en), 26, rgb(TURQUESA, 0.3));
            C.forEach(function (c, j) {
              var x = mezclar(med, X(c[m.clave]), en);
              U.punto(g, x, y, chico ? 6 : 7.5, v[1 + j] > 0.5 ? rgb(TURQUESA, 0.95) : "rgba(166,196,203,.3)");
              zonas.push({ x: x, y: y, r: 8, t: function () { return c.nombre + ": " + es(c[m.clave], dec) + " veces" + (s.usa[j] ? "" : ", excluida") + ". Implica un patrimonio de " + es(m.patrimonio(c[m.clave])); } });
            });
            linea(g, med, y - 18, med, y + 18, "#fff", 2.5);
            texto(g, "Mediana " + (k < 0.5 ? es(r[1], dec) + " veces" : es(m.patrimonio(r[1]))), med, y + (chico ? 31 : 34), letra(chico ? 12.5 : 14, 600), "#fff", "center");
            g.globalAlpha = 1;
          });
          if (k > 0) {
            var y = alto * 3.62; g.globalAlpha = k;
            texto(g, "Flujo de caja descontado", x0, y - (chico ? 28 : 38), letra(chico ? 13.5 : 15.5, 600), "#fff");
            bloque(g, comun(dc[0]), y - 13, (comun(dc[2]) - comun(dc[0])) * k, 26, rgb(CORAL, 0.45));
            linea(g, comun(dc[1]), y - 18, comun(dc[1]), y + 18, "#fff", 2.5);
            texto(g, "Caso base " + es(dc[1]), comun(dc[1]), y + (chico ? 31 : 34), letra(chico ? 12.5 : 14, 600), "#fff", "center");
            if (s.vista) zonas.push({ x: (comun(dc[0]) + comun(dc[2])) / 2, y: y, w: (comun(dc[2]) - comun(dc[0])) / 2, h: 16, t: function () { return "Flujo de caja descontado: de " + es(dc[0]) + " a " + es(dc[2]) + " al mover el WACC un punto y el crecimiento medio punto"; } });
            linea(g, x0, pie + 8, x1, pie + 8, "rgba(151,235,219,.35)");
            [400, 600, 800, 1000].forEach(function (n) { texto(g, es(n), comun(n), pie + 25, letra(12, 400), GRIS, "center"); });
            texto(g, chico ? "Patrimonio, miles de millones" : "Valor del patrimonio, miles de millones de pesos", x0, h - 3, letra(12, 400), GRIS);
          }
          g.globalAlpha = 1 - k;
          if (k < 1) texto(g, chico ? "Cada fila tiene su propia escala" : "Cada fila tiene su propia escala, del múltiplo más bajo al más alto", x0, h - 6, letra(12.5, 400), GRIS);
          g.globalAlpha = 1;
          return zonas;
        },
        lectura: function (s) {
          var v = M.map(function (m) { return m.patrimonio(resumen(s, m)[1]); }), n = suma(s.usa), a = Math.min.apply(null, v), b = Math.max.apply(null, v);
          return "Con " + n + " comparables, las medianas ubican el patrimonio entre " + es(a) + " y " + pesos(b) + ", frente a " + es(dc[1]) + " del flujo de caja descontado.";
        },
        tabla: function (s) {
          return [["Método", "Bajo", "Central", "Alto", "Patrimonio central"], M.map(function (m) { var r = resumen(s, m), d = m.clave === "ventas" ? 2 : 1; return [m.nombre].concat(r.map(function (x) { return es(x, d); }), es(m.patrimonio(r[1]))); }).concat([["Flujo descontado"].concat(dc.map(function (x) { return es(x); }), es(dc[1]))])];
        }
      };
    },

    /* 4. EVA por unidad: ancho = capital, alto = ROIC menos WACC, area = EVA */
    eva: function () {
      function de(s, i) { return E.eva(UNI[i], s.anio, s.wacc); }
      return {
        estado: { anio: 4, wacc: E.BASE.wacc },
        mandos: [
          { tipo: "anios", clave: "anio", nombre: "Año", etiquetas: E.ANIOS },
          { tipo: "rango", clave: "wacc", nombre: "Costo de capital (WACC)", min: 8, max: 14, paso: 0.5, u: " %" }
        ],
        valores: function (s) { return [].concat.apply([], UNI.map(function (_, i) { var e = de(s, i); return [e.capital, e.brecha]; })); },
        dibujar: function (g, w, h, v, p, s) {
          var chico = w < 520, x = chico ? 30 : 44, ancho = w - x - 4, cero = h * 0.52, esc = (h * 0.52 - 44) / 8, zonas = [], total = 0;
          [-6, -3, 3, 6].forEach(function (n) { linea(g, x, cero - n * esc, w, cero - n * esc, "rgba(151,235,219,.14)"); texto(g, signo(n), x - 7, cero - n * esc + 4, letra(12, 400), GRIS, "right"); });
          UNI.forEach(function (u, i) {
            var cap = v[i * 2], b = v[i * 2 + 1] * U.suave(p * 1.5 - i * 0.2), an = cap / 700 * ancho, alto = Math.abs(b) * esc, y = b < 0 ? cero : cero - alto, e = de(s, i), ev = b * cap / 100, cx = x + an / 2, px = chico ? 11.5 : 15;
            cx = Math.max(cx, x + (chico ? 31 : 40));   // que el rotulo no invada el bloque vecino
            total += ev;
            bloque(g, x + 1, y, an - 2, Math.max(1.5, alto), rgb(b < 0 ? CORAL : TURQUESA, 0.92));
            // Nombre y EVA del lado contrario a la barra, para que nunca se pisen.
            texto(g, u.nombre, cx, b < 0 ? cero - 28 : cero + 21, letra(px, 600), "#fff", "center");
            texto(g, "EVA " + signo(ev, 1), cx, b < 0 ? cero - 10 : cero + 39, letra(chico ? 11.5 : 14), CLARO, "center");
            zonas.push({ x: cx, y: b < 0 ? cero + alto / 2 : cero - alto / 2, w: an / 2, h: Math.max(18, alto / 2), t: function () { return u.nombre + ": ROIC " + es(e.roic, 1) + " %, capital " + es(e.capital) + ", EVA " + signo(e.eva, 1); } });
            x += an;
          });
          linea(g, chico ? 30 : 44, cero, w, cero, "#fff", 2);
          texto(g, chico ? "ROIC menos WACC (puntos)" : "ROIC menos WACC, en puntos porcentuales", 0, 13, letra(12.5, 400), GRIS);
          texto(g, chico ? "Ancho: capital invertido" : "El ancho de cada bloque es el capital invertido", chico ? 30 : 44, h - 8, letra(12.5, 400), GRIS);
          texto(g, E.ANIOS[s.anio], w - 6, chico ? 40 : 58, "500 " + (chico ? 30 : 54) + "px " + U.SERIF, "#fff", "right");
          texto(g, "EVA total " + signo(total, 1), w - 6, chico ? 60 : 82, letra(chico ? 12.5 : 16), CLARO, "right");
          return zonas;
        },
        lectura: function (s) {
          var v = UNI.map(function (_, i) { return de(s, i).eva; }), t = suma(v), malas = NOMBRES.filter(function (_, i) { return v[i] < 0; });
          return "En el " + E.ANIOS[s.anio].toLowerCase() + ", con un WACC de " + es(s.wacc, s.wacc % 1 ? 1 : 0) + " %, la empresa " + (t < 0 ? "destruye " : "crea ") + es(Math.abs(t), 1) + " mil millones de valor" + (malas.length ? ". No " + (malas.length > 1 ? "cubren" : "cubre") + " su costo de capital: " + malas.join(" y ") + "." : ", y todas las unidades cubren su costo de capital.");
        },
        tabla: function (s) { return [["Unidad", "Capital", "ROIC", "EVA"], UNI.map(function (u, i) { var e = de(s, i); return [u.nombre, es(e.capital), es(e.roic, 1) + " %", signo(e.eva, 1)]; })]; }
      };
    },

    /* 5. Desviaciones del EBITDA frente al presupuesto */
    desvios: function () {
      var datos = [E.desviacionTotal()].concat(UNI.map(E.desviacion)), claves = ["volumen", "precio", "costo", "fijo"], rot = ["Volumen", "Precio", "Costo\nvariable", "Gastos\nfijos"], corto = ["Volum.", "Precio", "Costo\nvar.", "Gastos\nfijos"];
      var que = ["vender más o menos unidades", "vender a otro precio", "producir a otro costo por unidad", "gastar distinto en lo que no depende de las ventas"];
      return {
        estado: { unidad: 0 },
        mandos: [{ tipo: "opciones", clave: "unidad", nombre: "Unidad de negocio", opciones: ["Toda la empresa"].concat(NOMBRES) }],
        valores: function (s) { var d = datos[s.unidad]; return [d.presupuesto].concat(claves.map(function (k) { return d[k]; }), Math.max(d.presupuesto, d.real, d.presupuesto + Math.max(0, d.volumen) + Math.max(0, d.precio)) * 1.03); },
        dibujar: function (g, w, h, v, p) {
          var a = v[0], filas = [{ n: "Presupuesto", corto: "Presup.", total: true, desde: 0, hasta: a, color: AQUA, t: function () { return "EBITDA presupuestado: " + es(v[0], 1); } }];
          claves.forEach(function (k, i) { var x = v[i + 1]; filas.push({ n: rot[i], corto: corto[i], desde: a, hasta: a += x, color: x < 0 ? CORAL : TURQUESA, t: function () { return signo(x, 1) + " por " + que[i]; } }); });
          filas.push({ n: "Resultado", corto: "Result.", total: true, desde: 0, hasta: a, color: AQUA, t: function () { return "EBITDA obtenido: " + es(a, 1) + " (" + signo((a / v[0] - 1) * 100, 1) + " %)"; } });
          return cascada(g, w, h, p, filas, v[5], function (f) { return f.total ? es(f.hasta, 1) : signo(f.hasta - f.desde, 1); });
        },
        lectura: function (s) {
          return ["El EBITDA quedó 2,4 % por debajo de lo presupuestado. La diferencia parece pequeña porque Alimentos y Comercio compensan la caída de Logística, así que conviene mirar cada unidad antes de decidir.",
            "Alimentos superó la meta porque vendió más y a mejor precio, aunque el costo por unidad absorbió buena parte de la mejora. La recomendación es renegociar insumos antes de volver a subir precios.",
            "Logística perdió en los cuatro frentes y el precio fue el que más pesó. La recomendación es revisar tarifas y contratos por cliente antes de recortar gastos fijos.",
            "Comercio superó la meta sobre todo por precio, y el volumen casi no cambió. La recomendación es comprobar que ese precio se sostiene antes de incluirlo en el próximo presupuesto."][s.unidad];
        },
        tabla: function () { return [["Unidad", "Presupuesto", "Volumen", "Precio", "Costo", "Fijos", "Resultado"], datos.map(function (d, i) { return [i ? NOMBRES[i - 1] : "Empresa", es(d.presupuesto, 1)].concat(claves.map(function (k) { return signo(d[k], 1); }), es(d.real, 1)); })]; }
      };
    },

    /* 6. Tablero de decision: cumplimiento del presupuesto contra creacion de valor */
    decision: function () {
      var S = UNI.map(function (u) { return [0, 1, 2, 3].map(function (q) { return E.seguimiento(u, q); }); });
      function consejo(d) {
        return d.brecha >= 0 ? (d.desvio >= 0 ? "sostener la inversión y revisar si la meta quedó corta" : "corregir la ejecución sin frenar la inversión")
          : (d.desvio >= 0 ? "cumple la meta, pero debe mejorar margen o rotación antes de recibir más capital" : "frenar la inversión nueva y fijar un plan con plazo para tarifas y costos");
      }
      return {
        estado: { q: 3 },
        mandos: [{ tipo: "anios", clave: "q", nombre: "Trimestre", etiquetas: E.TRIMESTRES }],
        valores: function (s) { return [].concat.apply([], S.map(function (f) { return [f[s.q].desvio, f[s.q].brecha]; })); },
        dibujar: function (g, w, h, v, p, s) {
          var chico = w < 520, x0 = chico ? 26 : 40, x1 = w - 4, y0 = 24, y1 = h - 44, X = function (n) { return x0 + (n + 32) / 62 * (x1 - x0); }, Y = function (n) { return y1 - (n + 6.5) / 13.5 * (y1 - y0); }, zonas = [], px = chico ? 11.5 : 14;
          g.fillStyle = rgb(TURQUESA, 0.09); g.fillRect(X(0), y0, x1 - X(0), Y(0) - y0);
          g.fillStyle = rgb(CORAL, 0.09); g.fillRect(x0, Y(0), X(0) - x0, y1 - Y(0));
          linea(g, x0, Y(0), x1, Y(0), "rgba(255,255,255,.55)"); linea(g, X(0), y0, X(0), y1, "rgba(255,255,255,.55)");
          texto(g, chico ? "Corregir ejecución" : "Corregir la ejecución", x0 + 8, y0 + 19, letra(px, 600), CLARO); texto(g, chico ? "Sostener" : "Sostener y crecer", x1 - 8, y0 + 19, letra(px, 600), CLARO, "right");
          texto(g, chico ? "Frenar y replantear" : "Frenar inversión y replantear", x0 + 8, y1 - 10, letra(px, 600), CLARO); texto(g, chico ? "Mejorar retorno" : "Mejorar la rentabilidad", x1 - 8, y1 - 10, letra(px, 600), CLARO, "right");
          [-30, -20, -10, 0, 10, 20].forEach(function (n) { texto(g, signo(n), X(n), y1 + 17, letra(12, 400), GRIS, "center"); });
          [-5, 0, 5].forEach(function (n) { texto(g, signo(n), x0 - 6, Y(n) + 4, letra(12, 400), GRIS, "right"); });
          texto(g, chico ? "ROIC menos WACC (puntos)" : "ROIC menos WACC, en puntos porcentuales", 0, 13, letra(12.5, 400), GRIS);
          texto(g, chico ? "Desviación del EBITDA (%)" : "Desviación del EBITDA acumulado frente al presupuesto (%)", w, h - 6, letra(12.5, 400), GRIS, "right");
          UNI.forEach(function (u, i) {
            var x = X(v[i * 2]), y = Y(v[i * 2 + 1]), r = Math.sqrt(u.capital[4]) * (chico ? 1.05 : 1.75) * U.suave(p * 1.5 - i * 0.2), d = S[i][s.q], col = v[i * 2 + 1] < 0 ? CORAL : TURQUESA;
            for (var q = 0; q < s.q; q++) U.punto(g, X(S[i][q].desvio), Y(S[i][q].brecha), chico ? 2.5 : 3.5, "rgba(227,241,238,.6)");
            U.punto(g, x, y, r, rgb(col, 0.85)); g.strokeStyle = "#00253a"; g.lineWidth = 2; g.stroke();
            texto(g, u.nombre, x, y - r - 7, letra(chico ? 12.5 : 15, 600), "#fff", "center");
            zonas.push({ x: x, y: y, r: r, t: function () { return u.nombre + ": EBITDA " + signo(d.desvio, 1) + " % frente a la meta, ROIC " + es(d.roic, 1) + " %"; } });
          });
          texto(g, E.TRIMESTRES[s.q], x1 - 10, y0 + (chico ? 52 : 74), "500 " + (chico ? 30 : 48) + "px " + U.SERIF, "#fff", "right");
          return zonas;
        },
        lectura: function (s) { return S.map(function (f, i) { return NOMBRES[i] + ": " + consejo(f[s.q]) + "."; }); },
        tabla: function (s) { return [["Unidad", "EBITDA", "Meta", "Desviación", "ROIC"], S.map(function (f, i) { var d = f[s.q]; return [NOMBRES[i], es(d.real, 1), es(d.meta, 1), signo(d.desvio, 1) + " %", es(d.roic, 1) + " %"]; })]; }
      };
    }
  };

  function crear(etiqueta, clase, contenido) { var e = document.createElement(etiqueta); if (clase) e.className = clase; if (contenido !== undefined) e.textContent = contenido; return e; }
  function boton(t, clase) { var b = crear("button", clase, t); b.type = "button"; return b; }

  function montar(fig, G) {
    var c = fig.querySelector("canvas"), g = c.getContext("2d"), titulo = fig.closest(".grafico").querySelector("h3").textContent, inicial = JSON.stringify(G.estado), s = G.estado;
    var caja = crear("div", "vivo-caja"), dato = crear("p", "vivo-dato"), voz = crear("p", "vivo-voz"), panel = crear("div", "valor-panel"), lectura = crear(Array.isArray(G.lectura(s)) ? "ul" : "p", "valor-lectura"), detalle = crear("details", "valor-tabla");
    var animado = U.animar && window.gsap, w = 0, h = 0, v = G.valores(s), p = { n: animado ? 0 : 1 }, zonas = [], activa = -1, reloj = 0, tiempo = 0, corre = true, aVista = false, paso = null, refrescos = [];
    dato.setAttribute("aria-hidden", "true"); voz.setAttribute("aria-live", "polite"); lectura.setAttribute("aria-live", "polite");
    c.before(crear("p", "valor-aviso", G.aviso || "Empresa ficticia con cifras simuladas, en miles de millones de pesos"), caja); caja.append(c, dato, voz);
    detalle.append(crear("summary", "", "Ver las cifras en una tabla"), crear("div", "valor-rueda"));
    fig.append(panel, lectura, detalle);
    c.tabIndex = 0; c.setAttribute("aria-label", c.getAttribute("aria-label") + " Con las flechas del teclado se recorren los valores.");

    function pintar() {
      if (!w) return;
      g.clearRect(0, 0, w, h); G.activa = activa; zonas = G.dibujar(g, w, h, v, p.n, s, tiempo);
      var z = zonas[activa]; if (!z) return;
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath();
      if (z.r === undefined) g.strokeRect(z.x - z.w + 1, z.y - z.h + 1, z.w * 2 - 2, z.h * 2 - 2); else { g.arc(z.x, z.y, z.r + 3, 0, 6.2832); g.stroke(); }
    }
    function escribir() {
      var l = G.lectura(s), t = G.tabla(s), tabla = crear("table"), cab = crear("tr"), cuerpo = crear("tbody"), cabeza = crear("thead");
      if (Array.isArray(l)) lectura.replaceChildren.apply(lectura, l.map(function (x) { return crear("li", "", x); })); else lectura.textContent = l;
      t[0].forEach(function (x) { var th = crear("th", "", x); th.scope = "col"; cab.append(th); });
      t[1].forEach(function (f) { var tr = crear("tr"); f.forEach(function (x, i) { var td = crear(i ? "td" : "th", "", x); if (!i) td.scope = "row"; tr.append(td); }); cuerpo.append(tr); });
      cabeza.append(cab); tabla.append(crear("caption", "", titulo), cabeza, cuerpo); detalle.lastChild.replaceChildren(tabla);
      refrescos.forEach(function (f) { f(); });
    }
    // Lleva las cifras desde donde estan hasta el nuevo estado, aunque haya otro cambio a medio camino.
    function cambiar(duracion) {
      var desde = v.slice(), hasta = G.valores(s), k = { n: 0 };
      if (paso) paso.kill();
      soltar(); escribir();
      if (!animado) { v = hasta; pintar(); return; }
      paso = gsap.to(k, { n: 1, duration: duracion || 0.7, ease: "power3.out", onUpdate: function () { v = hasta.map(function (x, i) { return mezclar(desde[i], x, k.n); }); pintar(); }, onComplete: function () { v = hasta; pintar(); } });
    }
    function parar() { clearInterval(reloj); reloj = 0; lectura.setAttribute("aria-live", "polite"); refrescos.forEach(function (f) { f(); }); }

    var id = "mando-" + fig.getAttribute("data-valor");
    G.mandos.forEach(function (m) {
      var fila, tope;
      if (m.tipo === "rango") {
        fila = crear("div", "valor-rango"); var et = crear("label", "", m.nombre), r = crear("input"), o = crear("output");
        r.type = "range"; r.id = id + "-" + m.clave; et.htmlFor = r.id; o.htmlFor = r.id; o.setAttribute("aria-live", "off"); r.min = m.min; r.max = m.max; r.step = m.paso;
        r.addEventListener("input", function () { s[m.clave] = Number(r.value); cambiar(0.35); });
        refrescos.push(function () { var t = es(s[m.clave], 1) + m.u; r.value = s[m.clave]; o.textContent = t; r.setAttribute("aria-valuetext", t); });
        fila.append(et, r, o);
      } else if (m.tipo === "anios") {
        fila = crear("div", "vivo-mandos"); tope = m.etiquetas.length - 1;
        var re = boton("Reproducir", "vivo-reproducir"), b = crear("input"), sal = crear("output");
        b.type = "range"; b.id = id + "-" + m.clave; b.min = 0; b.max = tope; b.step = 1; b.setAttribute("aria-label", m.nombre + ". " + titulo); sal.setAttribute("aria-live", "off");
        b.addEventListener("input", function () { if (reloj) parar(); s[m.clave] = Number(b.value); cambiar(0.5); });
        re.addEventListener("click", function () {
          if (reloj) { parar(); return; }
          lectura.setAttribute("aria-live", "off"); s[m.clave] = s[m.clave] >= tope ? 0 : s[m.clave] + 1;
          reloj = setInterval(function () { if (s[m.clave] >= tope) { parar(); return; } s[m.clave]++; cambiar(0.9); }, 1300);
          cambiar(0.9);
        });
        refrescos.push(function () { b.value = s[m.clave]; sal.textContent = m.etiquetas[s[m.clave]]; b.setAttribute("aria-valuetext", m.etiquetas[s[m.clave]]); re.textContent = reloj ? "Pausar" : "Reproducir"; });
        fila.append(re, b, sal);
      } else {
        fila = crear("div", "vivo-mandos valor-opciones"); fila.setAttribute("role", "group"); fila.setAttribute("aria-label", m.nombre);
        var varias = m.tipo === "casillas";
        if (varias) fila.append(crear("span", "", "Comparables incluidas"));
        m.opciones.forEach(function (n, i) {
          var q = boton(n, varias ? "valor-letra" : ""); if (varias) q.setAttribute("aria-label", "Comparable " + n);
          q.addEventListener("click", function () {
            if (!varias) s[m.clave] = i;
            else { if (s[m.clave][i] && suma(s[m.clave]) <= m.minimo) { voz.textContent = "Se necesitan al menos " + m.minimo + " comparables."; return; } s[m.clave][i] = s[m.clave][i] ? 0 : 1; }
            cambiar(varias ? 0.5 : 0.9);
          });
          refrescos.push(function () { var si = varias ? s[m.clave][i] === 1 : s[m.clave] === i; q.setAttribute("aria-pressed", String(si)); if (varias) q.setAttribute("aria-disabled", String(si && suma(s[m.clave]) <= m.minimo)); });
          fila.append(q);
        });
      }
      panel.append(fila);
    });
    if (G.reiniciar) {
      var vuelta = crear("div", "vivo-mandos"), bv = boton(G.reiniciar); vuelta.append(bv); panel.append(vuelta);
      bv.addEventListener("click", function () { Object.assign(s, JSON.parse(inicial)); cambiar(0.7); });
    }

    // Graficos con movimiento continuo: solo corren a la vista y se pueden pausar.
    G.listo = pintar;
    if (G.continuo && animado) {
      var mov = crear("div", "vivo-mandos"), bm = boton("Pausar movimiento"); mov.append(bm); panel.append(mov);
      bm.addEventListener("click", function () { corre = !corre; bm.textContent = corre ? "Pausar movimiento" : "Reanudar movimiento"; });
      gsap.ticker.add(function (t, dif) { if (!corre || !aVista || p.n < 1) return; tiempo += Math.min(dif, 100) / 1000; pintar(); });
    }

    // Consulta con cursor, dedo o teclado.
    function soltar() { activa = -1; dato.style.opacity = 0; }
    function mostrar(i, hablar) {
      if (i < 0) { if (activa >= 0) { soltar(); pintar(); } return; }
      var z = zonas[i], alto = z.r === undefined ? z.h : z.r, t = z.t();
      activa = i; dato.textContent = t; if (hablar) voz.textContent = t;
      var y = z.y - alto - dato.offsetHeight - 8; if (y < 2) y = Math.min(h - dato.offsetHeight - 2, z.y + alto + 8);
      dato.style.transform = "translate(" + Math.max(2, Math.min(w - dato.offsetWidth - 2, z.x - dato.offsetWidth / 2)) + "px," + y + "px)"; dato.style.opacity = 1; pintar();
    }
    function apuntar(e) {
      if (p.n < 1 || (paso && paso.isActive())) return;
      var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, mejor = -1, dist = 14;
      zonas.forEach(function (z, i) { var q = z.dentro ? (z.dentro(x, y) ? 0 : 99) : z.r === undefined ? (Math.abs(z.x - x) <= z.w && Math.abs(z.y - y) <= z.h ? 0 : 99) : Math.hypot(z.x - x, z.y - y) - z.r; if (q < dist) { dist = q; mejor = i; } });
      if (mejor !== activa) mostrar(mejor);
    }
    c.addEventListener("pointermove", apuntar); c.addEventListener("pointerdown", apuntar);
    c.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") mostrar(-1); }); c.addEventListener("blur", function () { mostrar(-1); });
    // Una zona con "ir" cambia el estado al tocarla o con Enter (por ejemplo, abrir un departamento).
    function abrir() { var z = zonas[activa]; if (!z || !z.ir) return false; if (reloj) parar(); Object.assign(s, z.ir); cambiar(0.9); return true; }
    c.addEventListener("click", abrir);
    c.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && abrir()) { e.preventDefault(); return; }
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); mostrar(activa < 0 ? (d > 0 ? 0 : zonas.length - 1) : (activa + d + zonas.length) % zonas.length, true); } else if (e.key === "Escape") mostrar(-1);
    });

    function medir() { var m = U.ajustar(c); w = m[0]; h = m[1]; soltar(); pintar(); }
    escribir(); medir();
    // Copia en alta resolucion de lo que se ve, para descarga.js.
    c.ampliar = function (escala, preparar) {
      var k = document.createElement("canvas"), q = k.getContext("2d");
      k.width = w * escala; k.height = h * escala; q.scale(escala, escala); if (preparar) q = preparar(q); G.activa = -1; G.dibujar(q, w, h, G.valores(s), 1, s, tiempo);   // completo, aunque la animacion no haya terminado
      return k;
    };
    fig.dispatchEvent(new CustomEvent("grafico-listo", { bubbles: true }));
    if (window.ResizeObserver) new ResizeObserver(function () { if (c.clientWidth !== w || c.clientHeight !== h) medir(); }).observe(c);
    if (document.fonts) document.fonts.ready.then(pintar);
    new IntersectionObserver(function (e) {
      var vis = aVista = e[e.length - 1].isIntersecting;
      if (!vis && reloj) parar();   // fuera de pantalla no sigue corriendo
      if (vis && animado && p.n === 0) gsap.to(p, { n: 1, duration: 1.5, ease: "power1.inOut", onUpdate: pintar });
    }, { threshold: 0.3 }).observe(c);
  }

  // Un grafico puede devolver una promesa si necesita cargar datos antes de montarse.
  figuras.forEach(function (f) {
    var k = f.getAttribute("data-valor");
    Promise.resolve().then(function () { return (GRAFICOS[k] || window.GraficosExtra[k])(); }).then(function (G) { montar(f, G); })
      .catch(function (e) { console.error(e); f.append(crear("p", "valor-aviso", "No se pudieron cargar los datos de este gráfico.")); });
  });
})();
