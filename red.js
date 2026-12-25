/* Diagrama de red: municipios unidos a las condiciones que cumplen. Lo monta valoracion.js (data-valor="red").
   Usa municipios.json y series.json, que ya carga la pagina. Las posiciones salen de una simulacion sencilla
   de fuerzas (cada municipio busca el centro de sus condiciones y se aparta de los demas) y son siempre iguales. */
window.GraficosExtra = window.GraficosExtra || {};
window.GraficosExtra.red = function () {
  var U = window.Municipios, es = U.es, rgb = U.rgb;
  return Promise.all([U.cargar(), U.series()]).then(function (r) {
    var L = r[0].lista, S = r[1].m;
    var COND = [
      { n: "PDET", color: U.CORAL, x: 0.24, y: 0.3, si: function (m) { return m.pdet === 1; } },
      { n: "Coca en 2023", color: U.AQUA, x: 0.42, y: 0.76, si: function (m) { return !!m.coca && m.coca[m.coca.length - 1] >= 1; } },
      { n: "Petróleo", color: U.TURQUESA, x: 0.8, y: 0.62, si: function (m, i) { return S[i][3] === 1; } },
      { n: "Regalías altas", color: [218, 248, 227], x: 0.68, y: 0.2, si: function (m) { return m.regalias !== null && m.regalias >= 30; } }
    ];
    var nodos = [];
    L.forEach(function (m, i) {
      var c = COND.map(function (k, j) { return k.si(m, i) ? j : -1; }).filter(function (j) { return j >= 0; });
      if (c.length) nodos.push({ m: { nombre: m.nombre.replace(/ De(l?) /g, " de$1 "), depto: m.depto }, c: c });
    });
    nodos.sort(function (a, b) { return b.c.length - a.c.length; });
    COND.forEach(function (k, j) { k.total = nodos.filter(function (n) { return n.c.indexOf(j) >= 0; }).length; });
    var cuantos = [1, 2, 3, 4].map(function (q) { return nodos.filter(function (n) { return n.c.length >= q; }).length; }), medida = "", puestos = [];

    function radio(n, w) { return (w < 520 ? 2.6 : 3.8) + (n.c.length - 1) * (w < 520 ? 0.9 : 1.4); }
    function acomodar(w, h) {
      if (medida === w + "x" + h) return puestos;
      medida = w + "x" + h;
      var aire = w < 520 ? 1.6 : 2.6, rc = w < 520 ? 25 : 34;
      puestos = nodos.map(function (n, i) {
        var a = i * 2.39996, d = 20 + (i % 17) * 3, x = 0, y = 0;
        n.c.forEach(function (j) { x += COND[j].x * w / n.c.length; y += COND[j].y * h / n.c.length; });
        return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, mx: x, my: y, r: radio(n, w) };
      });
      for (var paso = 0; paso < 160; paso++) {
        puestos.forEach(function (p) { p.x += (p.mx - p.x) * 0.045; p.y += (p.my - p.y) * 0.045; });
        for (var i = 0; i < puestos.length; i++) {
          var p = puestos[i];
          for (var k = i + 1; k < puestos.length; k++) {
            var q = puestos[k], dx = q.x - p.x, dy = q.y - p.y, min = p.r + q.r + aire, d2 = dx * dx + dy * dy;
            if (d2 >= min * min) continue;
            var d = Math.sqrt(d2) || 0.01, f = (min - d) / d / 2;
            p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f;
          }
          COND.forEach(function (c) { var dx = p.x - c.x * w, dy = p.y - c.y * h, d = Math.hypot(dx, dy) || 0.01, min = rc + p.r + 4; if (d < min) { p.x += dx / d * (min - d); p.y += dy / d * (min - d); } });
          p.x = Math.max(p.r + 2, Math.min(w - p.r - 2, p.x)); p.y = Math.max(p.r + 2, Math.min(h - p.r - 2, p.y));
        }
      }
      return puestos;
    }
    function nombres(n) { return n.c.map(function (j) { return COND[j].n; }).join(", "); }

    var G = {
      aviso: "Cada punto es un municipio y cada línea lo une con una condición que cumple.",
      estado: { q: 0 }, activa: -1,
      mandos: [{ tipo: "opciones", clave: "q", nombre: "Filtrar municipios", opciones: ["Todos", "Dos o más condiciones", "Tres o más", "Las cuatro"] }],
      valores: function (s) { return [1, 2, 3, 4].map(function (c) { return c > s.q ? 1 : 0; }); },
      dibujar: function (g, w, h, v, p, s) {
        var P = acomodar(w, h), chico = w < 520, rc = chico ? 25 : 34, zonas = [], k = U.suave(p), visibles = [];
        nodos.forEach(function (n, i) { if (n.c.length > s.q) visibles.push(i); });
        var foco = visibles[G.activa];
        function sitio(i) { return [U.mezclar(w / 2, P[i].x, k), U.mezclar(h / 2, P[i].y, k)]; }
        nodos.forEach(function (n, i) {
          var o = v[n.c.length - 1]; if (o < 0.02) return;
          var a = sitio(i), fuerte = i === foco;
          n.c.forEach(function (j) {
            g.strokeStyle = rgb(COND[j].color, fuerte ? 1 : o * k * (foco !== undefined ? 0.08 : n.c.length > 1 ? 0.3 : 0.14)); g.lineWidth = fuerte ? 2.5 : 1;
            g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(COND[j].x * w, COND[j].y * h); g.stroke();
          });
        });
        nodos.forEach(function (n, i) {
          var o = v[n.c.length - 1], a = sitio(i); if (o < 0.02) return;
          U.punto(g, a[0], a[1], P[i].r * Math.max(0.3, k), n.c.length > 1 ? rgb([255, 255, 255], o) : rgb(COND[n.c[0]].color, 0.75 * o));
        });
        visibles.forEach(function (i) { var n = nodos[i]; zonas.push({ x: P[i].x, y: P[i].y, r: P[i].r, t: function () { return n.m.nombre + ", " + n.m.depto + ": " + nombres(n); } }); });
        COND.forEach(function (c) {
          var x = c.x * w, y = c.y * h, partes = c.n.split(" ");
          U.punto(g, x, y, rc, "#00253a"); U.punto(g, x, y, rc - 2, rgb(c.color));
          U.texto(g, es(c.total), x, y + (chico ? 5 : 7), "700 " + (chico ? 16 : 21) + "px " + U.SANS, "#001826", "center");
          g.font = "700 " + (chico ? 12 : 14.5) + "px " + U.SANS; g.textAlign = "center"; g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "#00253a";
          g.strokeText(c.n, x, y - rc - 7); g.fillStyle = "#fff"; g.fillText(c.n, x, y - rc - 7);
        });
        return zonas;
      },
      lectura: function (s) {
        if (s.q === 3) return "Cinco municipios cumplen las cuatro condiciones: " + nodos.filter(function (n) { return n.c.length === 4; }).map(function (n) { return n.m.nombre + " (" + n.m.depto + ")"; }).join(", ") + ".";
        if (s.q === 2) return cuantos[2] + " municipios cumplen tres o más condiciones, y " + nodos.filter(function (n) { return n.c.length > 2 && n.m.depto === "Putumayo"; }).length + " de ellos están en Putumayo.";
        if (s.q === 1) return cuantos[1] + " municipios cumplen dos o más condiciones. La coincidencia más común es la de PDET y coca.";
        return cuantos[0] + " de los " + es(L.length) + " municipios y áreas no municipalizadas del mapa cumplen al menos una condición, y " + cuantos[1] + " cumplen dos o más.";
      },
      tabla: function (s) { return [["Municipio", "Departamento", "Condiciones"], nodos.filter(function (n) { return n.c.length > s.q; }).map(function (n) { return [n.m.nombre, n.m.depto, nombres(n)]; })]; }
    };
    return G;
  });
};
