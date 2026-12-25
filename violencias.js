/* Grafico interactivo sobre embarazo en ninas y conflicto armado. Lo monta valoracion.js (data-valor="violencias").
   Tres vistas: por departamento, en el tiempo y segun el legado de violencia sexual del conflicto.
   Cifras del documento Herencia de violencia sexual y silencio (Caicedo Mosquera y Gaitan Mosquera, 2026):
   CON y SIN son los valores leidos de su Figura 2, y LEGADO son medianas municipales por cuartil.
   departamentos.json trae [nombre, tasa, contornos] por codigo DANE; las tasas son de TerriData del DNP. */
window.GraficosExtra = window.GraficosExtra || {};
window.GraficosExtra.violencias = function () {
  return fetch("departamentos.json").then(function (r) { if (!r.ok) throw new Error("departamentos.json " + r.status); return r.json(); }).then(function (j) {
    var U = window.Municipios, es = U.es, rgb = U.rgb, GRIS = "#a6c4cb", CLARO = "#e3f1ee", K = 1.01;
    var CON = [3.98, 4.04, 4.31, 4.28, 4.64, 4.15, 3.84, 4.23, 3.56, 3.18, 3, 3.58, 3.02, 2.73, 2.22, 2];
    var SIN = [2.78, 2.74, 2.94, 2.9, 2.73, 2.57, 2.46, 2.56, 2.18, 1.83, 1.72, 1.97, 1.79, 1.64, 1.38, 1.37];
    var LEGADO = [["Pobreza alta", [1.96, 2.56, 2.96, 3.44]], ["Pobreza media", [1.51, 1.87, 2.22, 2.59]], ["Pobreza baja", [1.23, 1.44, 1.78, 1.58]]];
    var UNIDAD = " nacimientos por cada mil niñas";

    function nombre(n) {
      if (/^ARCHIP/.test(n)) return "San Andrés y Providencia";
      if (n === "QUINDIO") return "Quindío";
      return n.toLowerCase().split(" ").map(function (p) { return /^(de|del|la)$/.test(p) && n.indexOf("LA ") !== 0 ? p : p.charAt(0).toUpperCase() + p.slice(1); }).join(" ");
    }
    var deptos = Object.keys(j.dep).map(function (k) {
      var d = j.dep[k], mayor = d[2].reduce(function (a, b) { return b.length > a.length ? b : a; }), x = 0, y = 0, a = 0;
      mayor.forEach(function (p, i) { var q = mayor[(i + 1) % mayor.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; });
      return { n: nombre(d[0]), v: d[1], anillos: d[2], isla: k === "88", c: [x / (3 * a), y / (3 * a)] };
    }).sort(function (a, b) { return b.v - a.v; });

    function color(v) {
      var k = Math.max(0, Math.min(1, (v - 0.8) / 5.8)), a = [13, 74, 99], b = U.TURQUESA, c = U.CORAL;
      return a.map(function (x, i) { return k < 0.45 ? U.mezclar(x, b[i], k / 0.45) : U.mezclar(b[i], c[i], (k - 0.45) / 0.55); });
    }
    function letra(px, peso) { return (peso || 500) + " " + px + "px " + U.SANS; }
    function disco(g, x, y, r, c) { U.punto(g, x, y, r, rgb(c)); }
    function linea(g, x0, y0, x1, y1, c, ancho) { g.strokeStyle = c; g.lineWidth = ancho || 1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

    function mapa(g, w, h, p) {
      var chico = w < 520, e = Math.min((w - 20) / 12.4, (h - 20) / (17 * K)), x0 = w / 2 + 73.1 * e + (chico ? 20 : 60), y0 = h / 2 + 4.15 * e * K, zonas = [];
      deptos.forEach(function (d, i) {
        var o = U.suave(p * 2.4 - i / deptos.length * 1.4), z = d.isla ? null : new Path2D(), cx = x0 + d.c[0] * e, cy = y0 - d.c[1] * e * K;
        if (d.isla) { cx = Math.max(58, x0 - 79.4 * e); cy = y0 - 11.6 * e * K; z = new Path2D(); z.arc(cx, cy, 7, 0, 6.2832); }
        else d.anillos.forEach(function (r) { r.forEach(function (q, n) { z[n ? "lineTo" : "moveTo"](x0 + q[0] * e, y0 - q[1] * e * K); }); z.closePath(); });
        g.fillStyle = "#123f57"; g.fill(z);
        var base = g.globalAlpha; g.globalAlpha = base * o; g.fillStyle = rgb(color(d.v)); g.fill(z); g.globalAlpha = base;
        g.strokeStyle = "#00253a"; g.lineWidth = 1; g.stroke(z);
        if (d.isla) U.texto(g, "San Andrés", cx, cy + 22, letra(11), GRIS, "center");
        zonas.push({ x: cx, y: cy, r: 5, dentro: function (x, y) { var t = g.getTransform(); return g.isPointInPath(z, x * t.a, y * t.d); }, t: function () { return d.n + ": " + es(d.v, 1) + UNIDAD; } });
      });
      for (var i = 0; i < 100; i++) { g.fillStyle = rgb(color(0.8 + 5.8 * i / 99)); g.fillRect(8 + i * 1.3, h - 30, 1.8, 10); }
      U.texto(g, "0,8", 8, h - 6, letra(12), GRIS); U.texto(g, "6,6", 139, h - 6, letra(12), GRIS, "right");
      U.texto(g, "Promedio nacional: " + es(j.pais, 1), 8, h - 40, letra(12, 600), CLARO);
      return zonas;
    }

    function tiempo(g, w, h, p) {
      var chico = w < 520, x0 = 30, x1 = w - (chico ? 16 : 130), y1 = h - 34, X = function (i) { return x0 + 12 + i / 15 * (x1 - x0 - 24); }, Y = function (v) { return y1 - v / 5 * (y1 - 40); }, zonas = [];
      for (var v = 0; v <= 5; v++) { linea(g, x0, Y(v), x1, Y(v), "rgba(151,235,219,.16)"); U.texto(g, String(v), x0 - 8, Y(v) + 4, letra(12, 400), GRIS, "right"); }
      [0, 5, 10, 15].forEach(function (i) { U.texto(g, String(2010 + i), X(i), y1 + 20, letra(12, 400), GRIS, "center"); });
      linea(g, X(6.9), Y(5), X(6.9), y1, "rgba(255,255,255,.5)"); U.texto(g, "Acuerdo de Paz", X(6.9) + 7, Y(5) + 12, letra(12), CLARO);
      U.texto(g, "Nacimientos por cada mil niñas de 10 a 14 años", 0, 14, letra(chico ? 11.5 : 13, 400), GRIS);
      var hasta = Math.max(0.001, p * 15);
      [[CON, U.CORAL, "Con grupos armados", -14], [SIN, U.AQUA, "Sin grupos armados", 22]].forEach(function (f, k) {
        g.strokeStyle = rgb(f[1]); g.lineWidth = 3; g.lineJoin = "round"; g.setLineDash(k ? [8, 5] : []); g.beginPath();
        f[0].forEach(function (v, i) {
          if (i <= hasta) g[i ? "lineTo" : "moveTo"](X(i), Y(v));
          else if (i - 1 < hasta) g.lineTo(X(hasta), Y(U.mezclar(f[0][i - 1], v, hasta - i + 1)));
        });
        g.stroke(); g.setLineDash([]);
        f[0].forEach(function (v, i) {
          if (i > hasta + 0.01) return;
          disco(g, X(i), Y(v), 4, f[1]);
          zonas.push({ x: X(i), y: Y(v), r: 5, t: function () { return f[2] + ", " + (2010 + i) + ": " + es(v, 1) + UNIDAD; } });
        });
        if (p > 0.95) {
          if (chico) U.texto(g, f[2], X(15), Y(k ? 0.85 : 4.1), letra(12, 600), rgb(f[1]), "right");
          else { U.texto(g, f[2].slice(0, 10), X(15) + 14, Y(f[0][15]) + f[3] - 2, letra(13, 600), rgb(f[1])); U.texto(g, "armados", X(15) + 14, Y(f[0][15]) + f[3] + 14, letra(13, 600), rgb(f[1])); }
        }
      });
      return zonas;
    }

    function legado(g, w, h, p) {
      var chico = w < 520, x0 = 12, x1 = w - 24, X = function (v) { return x0 + (v - 1) / 2.7 * (x1 - x0); }, zonas = [], arriba = 74, paso = (h - arriba - 34) / 3;
      U.texto(g, "Nacimientos por cada mil niñas de 10 a 14 años", 0, 14, letra(chico ? 11.5 : 13, 400), GRIS);
      disco(g, 6, 38, 6, U.AQUA); U.texto(g, chico ? "Menor legado" : "Municipios con menor legado", 18, 42, letra(12.5), rgb(U.AQUA));
      var xl = chico ? 128 : 230; disco(g, xl, 38, 6, U.CORAL); U.texto(g, chico ? "Mayor legado" : "Municipios con mayor legado", xl + 12, 42, letra(12.5), rgb(U.CORAL));
      [1, 2, 3].forEach(function (v) { linea(g, X(v), arriba, X(v), h - 28, "rgba(151,235,219,.16)"); U.texto(g, String(v), X(v), h - 8, letra(12, 400), GRIS, "center"); });
      LEGADO.forEach(function (f, i) {
        var y = arriba + paso * (i + 0.68), a = f[1][0], b = f[1][3], k = U.suave(p * 1.4 - i * 0.2);
        U.texto(g, f[0], x0, y - paso * 0.4, letra(14, 600), "#fff");
        linea(g, X(a), y, X(U.mezclar(a, b, k)), y, "rgba(227,241,238,.45)", 5);
        f[1].forEach(function (v, c) {
          var x = X(U.mezclar(a, v, k)), extremo = c === 0 || c === 3, col = c === 0 ? U.AQUA : c === 3 ? U.CORAL : [166, 196, 203];
          disco(g, x, y, extremo ? 10 : 5, col);
          if (extremo) U.texto(g, es(v, 1), x, y - 17, letra(15, 700), "#fff", "center");
          zonas.push({ x: x, y: y, r: extremo ? 10 : 5, t: function () { return f[0] + ", cuartil " + (c + 1) + " de legado: " + es(v, 1) + UNIDAD; } });
        });
      });
      return zonas;
    }

    var VISTAS = [mapa, tiempo, legado];
    return {
      aviso: "Este gráfico trata sobre violencia sexual contra niñas y adolescentes.",
      estado: { v: 0 },
      mandos: [{ tipo: "opciones", clave: "v", nombre: "Elegir vista", opciones: ["Por departamento", "En el tiempo", "Según el legado de la guerra"] }],
      valores: function (s) { return VISTAS.map(function (_, i) { return s.v === i ? 1 : 0; }); },
      dibujar: function (g, w, h, v, p, s) {
        var zonas = [];
        VISTAS.forEach(function (f, i) {
          if (v[i] < 0.01) return;
          g.globalAlpha = v[i];
          var z = f(g, w, h, i === s.v ? Math.min(p, v[i]) : 1);
          if (i === s.v) zonas = z;
        });
        g.globalAlpha = 1;
        return zonas;
      },
      lectura: function (s) {
        return ["Entre 2017 y 2024 hubo en promedio 2,3 nacimientos por cada mil niñas de 10 a 14 años. Guainía llegó a 6,6 y Cundinamarca a 1,1. En Guainía y Vichada viven pocas niñas, y unos cuantos casos mueven la tasa.",
          "La tasa bajó en los dos grupos de municipios. La distancia entre ellos pasó de cerca de 1,7 nacimientos por cada mil niñas en 2017 a 0,6 en 2025, pero no se cerró.",
          "En los tres niveles de pobreza, los municipios con mayor legado de violencia sexual del conflicto tienen tasas más altas que los de menor legado. En los más pobres la mediana pasa de 2,0 a 3,4."][s.v];
      },
      tabla: function (s) {
        if (s.v === 0) return [["Departamento", "Nacimientos por cada mil niñas, promedio 2017-2024"], deptos.map(function (d) { return [d.n, es(d.v, 1)]; })];
        if (s.v === 1) return [["Año", "Con grupos armados", "Sin grupos armados"], CON.map(function (v, i) { return [String(2010 + i), es(v, 1), es(SIN[i], 1)]; })];
        return [["Nivel de pobreza", "Menor legado", "Segundo cuartil", "Tercer cuartil", "Mayor legado"], LEGADO.map(function (f) { return [f[0]].concat(f[1].map(function (v) { return es(v, 1); })); })];
      }
    };
  });
};
