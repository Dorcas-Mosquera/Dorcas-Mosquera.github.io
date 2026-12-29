/* Graficos en movimiento. Cada <figure class="vivo" data-vivo="..."> recibe un lienzo, un boton
   de reproducir o pausar y un control de anio. Se reproducen una vez al entrar en pantalla.
   Con movimiento reducido muestran el ultimo anio y solo cambian si la persona lo pide.
   Para agregar uno: una funcion en GRAFICOS y un bloque de texto en _vivos/. */
(function () {
  var figuras = document.querySelectorAll(".vivo[data-vivo]"), U = window.Municipios;
  if (!figuras.length || !U || !window.fetch || !window.IntersectionObserver) return;
  var CORAL = U.CORAL, AQUA = U.AQUA, TURQUESA = U.TURQUESA, APAGADO = U.APAGADO, GRIS = "#a6c4cb";
  var texto = U.texto, rgb = U.rgb, es = U.es, mezclar = U.mezclar;

  // Valor interpolado entre dos anios para que el movimiento sea continuo.
  function en(serie, t) {
    var i = Math.floor(t), a = serie[i], b = serie[Math.min(i + 1, serie.length - 1)];
    return a === null ? b : b === null ? a : mezclar(a, b, t - i);
  }
  function mediana(v) { v = v.filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; }); var n = v.length >> 1; return v.length % 2 ? v[n] : (v[n - 1] + v[n]) / 2; }
  function rotuloAnio(g, w, anio, detalle, chico) {
    texto(g, String(anio), w - 8, chico ? 42 : 76, "500 " + (chico ? 44 : 84) + "px " + U.SERIF, "#fff", "right");
    if (detalle) texto(g, detalle, w - 8, chico ? 62 : 104, "500 " + (chico ? 13 : 16) + "px " + U.SANS, rgb(CORAL), "right");
  }
  function eje(g, x0, x1, y, marcas, X, titulo, chico) {
    g.strokeStyle = "rgba(151,235,219,.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y);
    marcas.forEach(function (v) { g.moveTo(X(v), y); g.lineTo(X(v), y + 5); });
    g.stroke();
    marcas.forEach(function (v) { texto(g, es(v), X(v), y + 20, "400 12px " + U.SANS, GRIS, "center"); });
    texto(g, titulo, x0, y + 40, "400 " + (chico ? 11 : 12.5) + "px " + U.SANS, GRIS);
  }

  /* Cada grafico devuelve: anios, dibujar(g, w, h, t) y zonas para la consulta con el cursor. */
  var GRAFICOS = {
    crudo: function (d, s) {
      var filas = s.crudo, N = 10, orinoquia = ["Meta", "Casanare", "Arauca", "Vichada"], tope = Math.max.apply(null, filas[0][2]);
      // Puesto de cada municipio en cada anio.
      var puestos = s.crudo_anios.map(function (_, a) {
        var p = []; filas.map(function (f, i) { return i; }).sort(function (x, y) { return filas[y][2][a] - filas[x][2][a]; }).forEach(function (i, k) { p[i] = k; }); return p;
      });
      return { anios: s.crudo_anios, ritmo: 0.8, dibujar: function (g, w, h, t) {
        var chico = w < 520, arriba = 8, alto = (h - arriba) / N, x0 = chico ? 118 : 165, zonas = [], a = Math.floor(t), b = Math.min(a + 1, puestos.length - 1), k = U.suave((t - a) * 1.6 - 0.3);
        filas.forEach(function (f, i) {
          var p = mezclar(puestos[a][i], puestos[b][i], k);
          if (p > N - 0.2) return;
          var v = en(f[2], t), y = arriba + p * alto, largo = v / tope * (w - x0 - (chico ? 52 : 70)), si = orinoquia.indexOf(f[1]) >= 0;
          g.globalAlpha = Math.min(1, (N - 0.2 - p) * 2);
          g.fillStyle = rgb(si ? CORAL : TURQUESA, 0.92); g.fillRect(x0, y + alto * 0.18, Math.max(1, largo), alto * 0.64);
          texto(g, f[0], x0 - 9, y + alto / 2 + 4, "500 " + (chico ? 11.5 : 14) + "px " + U.SANS, "#e3f1ee", "right");
          texto(g, es(v / 1000, 1), x0 + largo + 7, y + alto / 2 + 4, "500 " + (chico ? 11.5 : 13.5) + "px " + U.SANS, GRIS);
          zonas.push({ x: x0 + largo / 2, y: y + alto / 2, w: largo / 2 + 20, h: alto / 2, t: function () { return f[0] + ", " + f[1] + ": " + es(v) + " barriles por día"; } });
        });
        g.globalAlpha = 1;
        var y0 = h - (chico ? 58 : 92);
        texto(g, String(s.crudo_anios[Math.round(t)]), w - 8, y0 + 12, "500 " + (chico ? 44 : 84) + "px " + U.SERIF, "#fff", "right");
        texto(g, es(en(s.crudo_total, t) / 1000) + " mil barriles por día en el país", w - 8, y0 + (chico ? 32 : 40), "500 " + (chico ? 12 : 15) + "px " + U.SANS, GRIS, "right");
        return zonas;
      } };
    },

    coca: function (d) {
      return { anios: d.anios, ritmo: 0.42, dibujar: function (g, w, h, t) {
        var zonas = [], a = Math.round(t), pin = U.pincel(g, 40), gris = rgb(APAGADO, 0.8), con = rgb(CORAL, 0.78), sin = rgb(APAGADO, 0.78);
        d.lista.forEach(function (m) { if (!m.coca) { var p = U.proyectar(m, w, h, 14); pin.punto(p[0], p[1], 1.1, gris); } });
        pin.fin();
        d.lista.forEach(function (m) {
          if (!m.coca) return;
          var p = U.proyectar(m, w, h, 14), v = en(m.coca, t), r = v ? 1.2 + Math.sqrt(v) * h / 7600 : 1.1;
          pin.punto(p[0], p[1], r, v >= 1 ? con : sin);
          zonas.push({ x: p[0], y: p[1], r: r, t: function () { return m.nombre + ", " + m.depto + ": " + es(m.coca[a]) + " hectáreas en " + d.anios[a]; } });
        });
        pin.fin();
        rotuloAnio(g, w, d.anios[a], es(en(d.totales, t) / 1000) + " mil hectáreas", w < 520);
        return zonas;
      } };
    },

    /* Rosa de Nightingale: un petalo por anio. El area de cada franja es proporcional a las hectareas,
       por eso el radio crece con la raiz cuadrada del acumulado. "capas" permite ver una region sola. */
    rosa: function (d) {
      var capas = [
        { n: "Meta y Guaviare", c: CORAL, dep: ["Meta", "Guaviare"] },
        { n: "Putumayo y Caquetá", c: [0, 134, 173], dep: ["Putumayo", "Caquetá"] },
        { n: "Norte de Santander", c: [218, 248, 227], dep: ["Norte de Santander"] },
        { n: "Pacífico", c: TURQUESA, dep: ["Nariño", "Cauca", "Chocó", "Valle del Cauca"] },
        { n: "Resto del país", c: APAGADO, dep: [] }
      ], N = d.anios.length, paso = 2 * Math.PI / N, tope = Math.max.apply(null, d.totales);
      capas.forEach(function (k) {
        k.v = d.anios.map(function (_, a) { return d.lista.reduce(function (s, m) { return s + (m.coca && k.dep.indexOf(m.depto) >= 0 ? m.coca[a] || 0 : 0); }, 0); });
      });
      // El resto sale del total nacional, asi incluye las areas que no pertenecen a un municipio.
      capas[4].v = d.totales.map(function (t, a) { return t - capas.slice(0, 4).reduce(function (s, k) { return s + k.v[a]; }, 0); });
      var G = { anios: d.anios, ritmo: 0.42, capas: capas, pesos: capas.map(function () { return 1; }), tabla: function () {
        return [["Año"].concat(capas.map(function (k) { return k.n; }), "Total")].concat(d.anios.map(function (a, i) {
          return [String(a)].concat(capas.map(function (k) { return es(k.v[i]); }), es(d.totales[i]));
        }));
      }, dibujar: function (g, w, h, t) {
        var chico = w < 520, aire = chico ? 20 : 26, lado = chico ? 36 : 42, actual = Math.round(t), zonas = [];
        // Radios que ocupa la rosa: 1 arriba, 0,82 a la izquierda y 0,63 a la derecha y abajo. El anio va en la esquina libre.
        var R = Math.min((w - 2 * lado) / 1.45, (h - 2 * aire) / 1.63), cx = (w - R * 1.45) / 2 + R * 0.82, cy = (h - R * 1.63) / 2 + R, radio = function (v) { return R * Math.sqrt(v / tope); };
        g.lineWidth = 1; g.strokeStyle = "rgba(151,235,219,.28)";
        g.beginPath(); g.arc(cx, cy, radio(100000), 0, 6.2832); g.stroke();
        d.anios.forEach(function (anio, i) {
          var crece = U.suave(t - i + 1); if (!crece) return;
          var a0 = -Math.PI / 2 + i * paso, a1 = a0 + paso, medio = a0 + paso / 2, suma = 0, r0 = 0;
          capas.forEach(function (k, j) {
            var v = k.v[i] * G.pesos[j] * crece; if (v <= 0) return;
            suma += v;
            var r1 = radio(suma), b0 = r0;
            g.beginPath(); g.arc(cx, cy, r1, a0, a1); if (b0) g.arc(cx, cy, b0, a1, a0, true); else g.lineTo(cx, cy); g.closePath();
            g.fillStyle = rgb(k.c); g.fill(); g.strokeStyle = "#00253a"; g.lineWidth = chico ? 1 : 1.5; g.stroke();
            zonas.push({ x: cx + Math.cos(medio) * (b0 + r1) / 2, y: cy + Math.sin(medio) * (b0 + r1) / 2, r: (r1 - b0) / 2,
              dentro: function (x, y) { var q = Math.hypot(x - cx, y - cy), f = (Math.atan2(y - cy, x - cx) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI); return q >= b0 && q < r1 && Math.floor(f / paso) === i; },
              t: function () { return k.n + ", " + anio + ": " + es(k.v[i]) + " hectáreas, " + es(100 * k.v[i] / d.totales[i], 1) + " % del país"; } });
            r0 = r1;
          });
          if (i === actual) { g.beginPath(); g.arc(cx, cy, r0 + 3, a0 + 0.02, a1 - 0.02); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); }
          if (chico && i % 5 && i !== N - 1 && i !== actual) return;
          if (chico && i === N - 2 && actual === i) return;
          var rt = Math.max(r0, R * 0.36) + (chico ? 13 : 18);
          g.globalAlpha = crece;
          texto(g, String(anio), cx + Math.cos(medio) * rt, cy + Math.sin(medio) * rt + 4, (i === actual ? "700 " : "500 ") + (chico ? 11 : 12.5) + "px " + U.SANS, i === actual ? "#fff" : GRIS, "center");
          g.globalAlpha = 1;
        });
        var visto = capas.reduce(function (s, k, j) { return s + k.v[actual] * G.pesos[j]; }, 0), y = chico ? 36 : 76;
        texto(g, String(d.anios[actual]), w - 8, y, "500 " + (chico ? 44 : 84) + "px " + U.SERIF, "#fff", "right");
        texto(g, es(visto / 1000, visto < 10000 ? 1 : 0) + " mil hectáreas", w - 8, y + (chico ? 20 : 28), "500 " + (chico ? 13 : 16) + "px " + U.SANS, "#e3f1ee", "right");
        texto(g, "Círculo: 100 mil hectáreas", cx, cy + radio(100000) + 16, "400 " + (chico ? 11 : 12) + "px " + U.SANS, GRIS, "center");
        return zonas;
      } };
      return G;
    },

    regalias: function (d) {
      var grupos = {};
      d.lista.forEach(function (m) { if (m.regalias !== null) (grupos[m.depto] = grupos[m.depto] || []).push(m.regalias); });
      var filas = Object.keys(grupos).filter(function (k) { return grupos[k].length >= 5; }).map(function (k) { return [k, mediana(grupos[k])]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10);
      var lugar = {}; filas.forEach(function (f, i) { lugar[f[0]] = i; });
      return { estados: ["Mapa", "Por departamento"], dibujar: function (g, w, h, t) {
        var chico = w < 520, x0 = chico ? 84 : 120, abajo = h - 52, alto = abajo / filas.length, X = function (v) { return x0 + v / 70 * (w - x0 - 14); }, zonas = [];
        g.globalAlpha = U.suave(t * 2 - 1);
        filas.forEach(function (f, i) {
          var y = (i + 0.5) * alto;
          g.strokeStyle = "rgba(151,235,219,.14)"; g.beginPath(); g.moveTo(x0, y); g.lineTo(w - 14, y); g.stroke();
          texto(g, f[0], x0 - 12, y + 4, "500 " + (chico ? 11.5 : 14) + "px " + U.SANS, "#e3f1ee", "right");
        });
        eje(g, x0, w - 14, abajo, [0, 10, 20, 30, 40, 50, 60], X, chico ? "% de los ingresos, 2019-2024. Línea: mediana" : "Regalías como % de los ingresos del municipio, 2019-2024. La línea blanca es la mediana", chico);
        g.globalAlpha = 1;
        var pin = U.pincel(g, 30);
        d.lista.forEach(function (m, i) {
          if (m.regalias === null) return;
          var k = U.suave(t * 1.5 - (i % 89) / 89 * 0.5), p = U.proyectar(m, w, h, 14), n = lugar[m.depto], hay = n !== undefined;
          var desvio = ((i * 37) % 11 - 5) / 5 * alto * 0.24;
          var x = hay ? mezclar(p[0], X(m.regalias), k) : p[0], y = hay ? mezclar(p[1], (n + 0.5) * alto + desvio, k) : p[1], op = hay ? 0.82 : 0.6 * (1 - k);
          if (op < 0.02) return;
          var r = mezclar(1 + Math.sqrt(m.regalias) * h / 640, chico ? 3 : 4.2, hay ? k : 0);
          pin.punto(x, y, r, rgb(m.regalias >= 30 ? CORAL : TURQUESA, Math.round(op * 20) / 20));
          zonas.push({ x: x, y: y, r: r, t: function () { return m.nombre + ", " + m.depto + ": " + es(m.regalias, 1) + " % de sus ingresos"; } });
        });
        pin.fin();
        g.globalAlpha = U.suave(t * 2 - 1); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath();
        filas.forEach(function (f, i) { g.moveTo(X(f[1]), (i + 0.16) * alto); g.lineTo(X(f[1]), (i + 0.84) * alto); });
        g.stroke(); g.globalAlpha = 1;
        return zonas;
      } };
    },

    pdet: function (d, s) {
      var L = d.lista, n = s.va_anios.length, med = [1, 0].map(function (g) {
        return s.va_anios.map(function (_, a) { return mediana(L.map(function (m, i) { return m.pdet === g ? s.m[i][0][a] : null; })); });
      });
      return { anios: s.va_anios, ritmo: 0.8, dibujar: function (g, w, h, t) {
        var chico = w < 520, x0 = 14, x1 = w - 18, lo = Math.log(14), hi = Math.log(3000), X = function (v) { return x0 + (Math.log(v) - lo) / (hi - lo) * (x1 - x0); };
        var c = [h * 0.3, h * 0.64], zonas = [], pin = U.pincel(g, 60), tinta = [rgb(CORAL, 0.85), rgb(AQUA, 0.5)];
        L.forEach(function (m, i) {
          var v = en(s.m[i][0], t);
          if (!v) return;
          // Altura fija y pseudoaleatoria por municipio, mas densa en el centro: el punto solo se mueve de lado.
          var q = m.pdet ? 0 : 1, a = ((i * 0.6180339) % 1) * 2 - 1, y = c[q] + a * (0.45 + 0.55 * Math.abs(a)) * h * (q ? 0.155 : 0.09), x = X(Math.min(v, 2900)), r = chico ? 2 : 3;
          pin.punto(x, y, r, tinta[q]);
          zonas.push({ x: x, y: y, r: r, t: function () { return m.nombre + ", " + m.depto + ": " + es(v) + " (100 es el municipio mediano)"; } });
        });
        pin.fin();
        [["PDET", 0, CORAL], ["Resto del país", 1, AQUA]].forEach(function (f, q) {
          var v = en(med[q], t), y = c[q], k = h * (q ? 0.18 : 0.11);
          g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(X(v), y - k); g.lineTo(X(v), y + k); g.stroke();
          texto(g, f[0] + ", mediana " + es(v), X(v) + 9, y - k + 9, "600 " + (chico ? 12.5 : 15) + "px " + U.SANS, rgb(f[2]));
        });
        eje(g, x0, x1, h - 52, chico ? [25, 50, 100, 200, 500, 2000] : [25, 50, 100, 200, 500, 1000, 2000], X, chico ? "Valor agregado por habitante (mediana = 100)" : "Valor agregado por habitante, municipio mediano de cada año = 100 (escala logarítmica)", chico);
        rotuloAnio(g, w, s.va_anios[Math.round(t)], "", chico);
        return zonas;
      } };
    },

    primarias: function (d, s) {
      var orden = d.lista.map(function (_, i) { return i; }).sort(function (a, b) { return (s.m[a][3] - s.m[b][3]) || (s.m[b][2] - s.m[a][2]); });
      return { anios: s.va_anios, ritmo: 0.8, dibujar: function (g, w, h, t) {
        var chico = w < 520, x0 = 48, x1 = w - 14, y1 = h - 52, lo = Math.log(14), hi = Math.log(3000), zonas = [];
        var X = function (v) { return x0 + v / 100 * (x1 - x0); }, Y = function (v) { return y1 - 6 - (Math.log(v) - lo) / (hi - lo) * (y1 - 20); };
        [25, 100, 400, 1600].forEach(function (v) {
          g.strokeStyle = v === 100 ? "rgba(255,255,255,.55)" : "rgba(151,235,219,.14)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke();
          texto(g, es(v), x0 - 7, Y(v) + 4, "400 12px " + U.SANS, GRIS, "right");
        });
        var pin = U.pincel(g, 60), tinta = [rgb(AQUA, 0.38), rgb(CORAL, 0.85)];
        orden.forEach(function (i) {
          var f = s.m[i], a = en(f[1], t), v = en(f[0], t), m = d.lista[i];
          if (a === null || !v) return;
          var r = 1.6 + Math.sqrt(f[2]) * h / 66000 * (chico ? 0.7 : 1), x = X(a), y = Y(Math.min(v, 2900));
          pin.punto(x, y, r, tinta[f[3] ? 1 : 0]);
          zonas.push({ x: x, y: y, r: r, t: function () { return m.nombre + ", " + m.depto + ": " + es(a) + " % primario, índice " + es(v); } });
        });
        pin.fin();
        texto(g, "Valor agregado por habitante (municipio mediano = 100)", x0, 12, "400 " + (chico ? 11 : 12.5) + "px " + U.SANS, GRIS);
        eje(g, x0, x1, y1, [0, 20, 40, 60, 80, 100], X, chico ? "% primario del valor agregado" : "Peso de las actividades primarias en el valor agregado (%)", chico);
        texto(g, String(s.va_anios[Math.round(t)]), w - 14, y1 - (chico ? 16 : 24), "500 " + (chico ? 44 : 84) + "px " + U.SERIF, "#fff", "right");
        return zonas;
      } };
    }
  };

  function boton(t, clase) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; if (clase) b.className = clase; return b; }

  function montar(fig, G) {
    var c = fig.querySelector("canvas"), g = c.getContext("2d"), caja = document.createElement("div"), dato = document.createElement("p"), mandos = document.createElement("div");
    var w = 0, h = 0, fin = G.estados ? 1 : G.anios.length - 1, t = U.animar ? 0 : fin, zonas = [], reloj = 0, previo = 0, visto = false, anioVisto = null, barra, salida, repro, opciones = [], destino = t;
    var titulo = fig.closest(".grafico").querySelector("h3").textContent;
    caja.className = "vivo-caja"; dato.className = "vivo-dato"; dato.setAttribute("aria-hidden", "true"); mandos.className = "vivo-mandos";
    c.before(caja); caja.append(c, dato); fig.append(mandos);

    if (G.estados) {
      mandos.setAttribute("role", "group"); mandos.setAttribute("aria-label", "Ordenar los puntos: " + titulo);
      opciones = G.estados.map(function (n, i) { var b = boton(n); b.addEventListener("click", function () { ir(i); }); mandos.append(b); return b; });
    } else {
      repro = boton("Reproducir", "vivo-reproducir");
      barra = document.createElement("input"); barra.type = "range"; barra.min = 0; barra.max = fin; barra.step = 1; barra.setAttribute("aria-label", "Año. " + titulo);
      salida = document.createElement("output"); salida.setAttribute("aria-live", "off");
      mandos.append(repro, barra, salida);
      repro.addEventListener("click", function () { if (reloj) parar(); else { if (t >= fin) t = 0; correr(fin); } });
      barra.addEventListener("input", function () { parar(); t = Number(barra.value); pintar(); });
    }
    // Capas: la leyenda son botones que dejan una sola region, medida desde el centro.
    if (G.capas) {
      var leyenda = document.createElement("div"), todas = boton("Todas"), animo = 0;
      leyenda.className = "vivo-capas"; leyenda.setAttribute("role", "group"); leyenda.setAttribute("aria-label", "Ver una región: " + titulo);
      var filtros = [todas].concat(G.capas.map(function (k) { var b = boton(k.n), m = document.createElement("i"); m.style.background = rgb(k.c); b.prepend(m); return b; }));
      filtros.forEach(function (b, n) {
        b.setAttribute("aria-pressed", String(!n));
        b.addEventListener("click", function () {
          filtros.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
          var de = G.pesos.slice(), a = G.capas.map(function (_, j) { return !n || j === n - 1 ? 1 : 0; }), inicio = performance.now();
          dato.style.opacity = 0; cancelAnimationFrame(animo);
          (function mover(ahora) {
            var k = U.animar ? U.suave((ahora - inicio) / 600) : 1;
            G.pesos = a.map(function (v, j) { return mezclar(de[j], v, k); });
            pintar();
            if (k < 1) animo = requestAnimationFrame(mover);
          })(inicio);
        });
        leyenda.append(b);
      });
      caja.before(leyenda);
    }
    if (G.tabla) {
      var det = document.createElement("details"), res = document.createElement("summary"), marco = document.createElement("div"), tabla = document.createElement("table");
      det.className = "vivo-tabla"; res.textContent = "Ver los datos en una tabla (hectáreas)";
      marco.tabIndex = 0; marco.setAttribute("role", "region"); marco.setAttribute("aria-label", "Datos: " + titulo);
      G.tabla().forEach(function (f, i) {
        var tr = (i ? tabla.tBodies[0] || tabla.createTBody() : tabla.createTHead()).insertRow();
        f.forEach(function (v, j) { var c = document.createElement(i && j ? "td" : "th"); if (!i || !j) c.scope = i ? "row" : "col"; c.textContent = v; tr.append(c); });
      });
      marco.append(tabla); det.append(res, marco); fig.append(det);
    }
    function pintar() {
      if (!w) return;
      g.clearRect(0, 0, w, h);
      zonas = G.dibujar(g, w, h, t);
      if (barra && anioVisto !== Math.round(t)) { anioVisto = Math.round(t); var a = G.anios[anioVisto]; barra.value = Math.round(t); barra.setAttribute("aria-valuetext", a); salida.textContent = a; }
      opciones.forEach(function (b, i) { b.setAttribute("aria-pressed", String(destino === i)); });
    }
    function cuadro(ahora) {
      var dt = Math.max(0, Math.min(0.05, (ahora - previo) / 1000));   // el primer cuadro puede traer una hora anterior al clic
      previo = ahora;
      var v = dt / (G.estados ? 1.7 : G.ritmo);
      t = destino > t ? Math.min(destino, t + v) : Math.max(destino, t - v);
      pintar();
      if (t === destino) parar(); else reloj = requestAnimationFrame(cuadro);
    }
    function correr(a) { destino = a; dato.style.opacity = 0; previo = performance.now(); cancelAnimationFrame(reloj); reloj = requestAnimationFrame(cuadro); if (repro) repro.textContent = "Pausar"; }
    function parar() { cancelAnimationFrame(reloj); reloj = 0; if (repro) repro.textContent = "Reproducir"; }
    function ir(i) { if (U.animar) correr(i); else { t = destino = i; pintar(); } }

    // Consulta: el elemento mas cercano al cursor o al dedo.
    function consultar(e) {
      if (reloj) return;
      var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, mejor = null, dist = 16;
      zonas.forEach(function (z) {
        var q = z.dentro ? (z.dentro(x, y) ? 0 : 99) : z.r === undefined ? (Math.abs(z.x - x) < z.w && Math.abs(z.y - y) < z.h ? 0 : 99) : Math.hypot(z.x - x, z.y - y) - z.r;
        if (q < dist) { dist = q; mejor = z; }
      });
      if (!mejor) { dato.style.opacity = 0; return; }
      dato.textContent = mejor.t();
      dato.style.transform = "translate(" + Math.max(4, Math.min(w - dato.offsetWidth - 4, mejor.x - dato.offsetWidth / 2)) + "px," + Math.max(4, mejor.y - (mejor.dentro ? 8 : mejor.r || mejor.h) - dato.offsetHeight - 6) + "px)";
      dato.style.opacity = 1;
    }
    c.addEventListener("pointermove", consultar); c.addEventListener("pointerdown", consultar);
    c.addEventListener("pointerleave", function () { dato.style.opacity = 0; });

    function medir() { var m = U.ajustar(c); w = m[0]; h = m[1]; pintar(); }
    medir();
    // Copia en alta resolucion de lo que se ve, para descarga.js.
    c.ampliar = function (escala, preparar) {
      var k = document.createElement("canvas"), q = k.getContext("2d");
      k.width = w * escala; k.height = h * escala; q.scale(escala, escala); if (preparar) q = preparar(q); G.dibujar(q, w, h, Math.round(t));   // sin cuadros intermedios de la animacion
      return k;
    };
    fig.dispatchEvent(new CustomEvent("grafico-listo", { bubbles: true }));
    if (window.ResizeObserver) new ResizeObserver(function () { if (c.clientWidth !== w || c.clientHeight !== h) medir(); }).observe(c);
    if (document.fonts) document.fonts.ready.then(pintar);
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { if (!visto && U.animar) { visto = true; correr(fin); } }
      else if (reloj) { parar(); if (!G.estados) visto = false; }   // fuera de pantalla no gasta bateria; sigue al volver
    }, { threshold: 0.45 }).observe(c);
  }

  var cerca = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      cerca.unobserve(e.target);
      Promise.all([U.cargar(), U.series()]).then(function (r) { montar(e.target, GRAFICOS[e.target.getAttribute("data-vivo")](r[0], r[1])); })
        .catch(function () { e.target.textContent = "No se pudieron cargar los datos de este gráfico."; });
    });
  }, { rootMargin: "700px 0px" });
  figuras.forEach(function (f) { cerca.observe(f); });
})();
