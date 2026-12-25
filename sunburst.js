/* Diagrama sunburst de la produccion de crudo: region, departamento y municipio. Lo monta valoracion.js
   (data-valor="sunburst"). El angulo de cada arco es su parte de los barriles por dia del anio elegido.
   Al elegir un departamento, los demas se cierran y ese ocupa todo el circulo. Datos: series.json (ANH). */
window.GraficosExtra = window.GraficosExtra || {};
window.GraficosExtra.sunburst = function () {
  var U = window.Municipios, es = U.es, rgb = U.rgb, V = 2 * Math.PI;
  return U.series().then(function (S) {
    var REGIONES = [
      { n: "Orinoquía", c: U.CORAL, dep: ["Meta", "Casanare", "Arauca", "Vichada"] },
      { n: "Andina", c: U.TURQUESA, dep: ["Santander", "Boyacá", "Huila", "Antioquia", "Tolima", "Norte de Santander", "Cundinamarca"] },
      { n: "Caribe", c: U.AQUA, dep: ["Cesar", "Bolívar", "Magdalena", "Atlántico", "Sucre", "La Guajira", "Córdoba"] },
      { n: "Amazonía", c: [74, 168, 205], dep: ["Putumayo", "Caquetá"] },
      { n: "Pacífica", c: [218, 248, 227], dep: ["Cauca", "Nariño"] }
    ];
    var ELEGIR = ["Meta", "Casanare", "Arauca", "Santander", "Boyacá", "Putumayo", "Huila", "Cesar"], hojas = [];
    REGIONES.forEach(function (r, i) { r.dep.forEach(function (d) { S.crudo.forEach(function (f) { if (f[1] === d) hojas.push({ n: f[0].replace(/ De(l?) /g, " de$1 "), d: d, r: i, v: f[2] }); }); }); });
    var anios = S.crudo_anios, ultimo = anios.length - 1;
    function suma(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    function mezcla(c, blanco) { return c.map(function (x) { return U.mezclar(x, 255, blanco); }); }
    function arco(g, cx, cy, r0, r1, a0, a1, color) {
      g.beginPath(); g.arc(cx, cy, r1, a0, a1); g.arc(cx, cy, r0, a1, a0, true); g.closePath(); g.fillStyle = color; g.fill();
      if (a1 - a0 > 0.012 && a1 - a0 < V - 0.001) { g.strokeStyle = "#00253a"; g.lineWidth = 1.2; g.stroke(); }
    }
    // Escribe el nombre solo si cabe: horizontal en los arcos anchos y a lo largo del radio en los angostos.
    function rotulo(g, t, cx, cy, r0, r1, a0, a1, px, peso) {
      var a = (a0 + a1) / 2, r = (r0 + r1) / 2, hueco = r1 - r0 - 8, arco = (a1 - a0) * r, izq = Math.cos(a) < 0, ancho;
      function letra() { return (peso || 600) + " " + px + "px " + U.SANS; }
      g.font = letra(); ancho = g.measureText(t).width;
      if (arco > ancho * 1.5 && (ancho <= hueco || Math.abs(Math.sin(a)) > 0.8)) { U.texto(g, t, cx + Math.cos(a) * r, cy + Math.sin(a) * r + px * 0.35, letra(), "#001826", "center"); return; }
      while (ancho > hueco && px > 9) { px -= 0.5; g.font = letra(); ancho = g.measureText(t).width; }
      if (ancho > hueco && t.indexOf(" ") > 0) { t = t.split(" ").map(function (p, i, l) { return i < l.length - 1 ? p.charAt(0) + "." : p; }).join(" "); ancho = g.measureText(t).width; }
      if (ancho > hueco || arco < px * 1.15) return;
      g.save(); g.translate(cx, cy); g.rotate(izq ? a + Math.PI : a);
      U.texto(g, t, (izq ? -1 : 1) * r, px * 0.35, letra(), "#001826", "center"); g.restore();
    }
    return {
      aviso: "Toque un departamento para abrirlo. El centro muestra el total de barriles por día.",
      estado: { a: ultimo, d: 0 },
      mandos: [
        { tipo: "anios", clave: "a", nombre: "Año", etiquetas: anios.map(String) },
        { tipo: "opciones", clave: "d", nombre: "Elegir departamento", opciones: ["Todo el país"].concat(ELEGIR) }
      ],
      valores: function (s) { return hojas.map(function (f) { return !s.d || f.d === ELEGIR[s.d - 1] ? f.v[s.a] : 0; }); },
      dibujar: function (g, w, h, v, p, s) {
        var chico = w < 520, R = Math.min(w, h) / 2 - (chico ? 4 : 8), cx = w / 2, cy = h / 2, total = suma(v) || 1, giro = V * U.suave(p), zonas = [];
        var r = [R * 0.27, R * 0.45, R * 0.7, R], px = chico ? 10 : 12.5, a = -Math.PI / 2, niveles = [{}, {}];
        function zona(r0, r1, a0, a1, texto, ir) {
          var m = (a0 + a1) / 2, rm = (r0 + r1) / 2;
          zonas.push({ x: cx + Math.cos(m) * rm, y: cy + Math.sin(m) * rm, r: 4, ir: ir, t: texto,
            dentro: function (x, y) { var q = Math.hypot(x - cx, y - cy), f = ((Math.atan2(y - cy, x - cx) - a0) % V + V) % V; return q >= r0 && q < r1 && f < a1 - a0; } });
        }
        function parte(x) { return es(x) + " barriles por día, " + es(100 * x / total, 1) + " % del " + (s.d ? "departamento" : "país"); }
        hojas.forEach(function (f, i) {
          var a1 = a + v[i] / total * giro;
          [[0, f.r], [1, f.d]].forEach(function (k) { var o = niveles[k[0]][k[1]] = niveles[k[0]][k[1]] || { a0: a, v: 0, r: f.r }; o.a1 = a1; o.v += v[i]; });
          if (a1 - a > 0.0005) {
            arco(g, cx, cy, r[2], r[3], a, a1, rgb(mezcla(REGIONES[f.r].c, 0.38)));
            rotulo(g, f.n, cx, cy, r[2], r[3], a, a1, px);
            zona(r[2], r[3], a, a1, function () { return f.n + ", " + f.d + ": " + parte(f.v[s.a]); });
          }
          a = a1;
        });
        Object.keys(niveles[1]).forEach(function (d) {
          var o = niveles[1][d], n = ELEGIR.indexOf(d) + 1; if (o.a1 - o.a0 < 0.0005) return;
          arco(g, cx, cy, r[1], r[2], o.a0, o.a1, rgb(mezcla(REGIONES[o.r].c, 0.16)));
          rotulo(g, d, cx, cy, r[1], r[2], o.a0, o.a1, px, 700);
          zona(r[1], r[2], o.a0, o.a1, function () { return d + ": " + parte(o.v); }, n ? { d: s.d === n ? 0 : n } : null);
        });
        Object.keys(niveles[0]).forEach(function (k) {
          var o = niveles[0][k], q = REGIONES[k]; if (o.a1 - o.a0 < 0.0005) return;
          arco(g, cx, cy, r[0], r[1], o.a0, o.a1, rgb(q.c));
          rotulo(g, q.n, cx, cy, r[0], r[1], o.a0, o.a1, chico ? 9 : 12, 700);
          zona(r[0], r[1], o.a0, o.a1, function () { return "Región " + q.n + ": " + parte(o.v); }, s.d ? { d: 0 } : null);
        });
        U.texto(g, es(total / 1000), cx, cy + 2, "500 " + (chico ? 22 : 34) + "px " + U.SERIF, "#fff", "center");
        U.texto(g, "mil barriles", cx, cy + (chico ? 15 : 20), "500 " + (chico ? 9.5 : 12) + "px " + U.SANS, "#a6c4cb", "center");
        U.texto(g, anios[s.a] + (s.d && !chico ? ", " + ELEGIR[s.d - 1] : ""), cx, cy - (chico ? 20 : 34), "600 " + (chico ? 10.5 : 13) + "px " + U.SANS, rgb(U.AQUA), "center");
        return zonas;
      },
      lectura: function (s) {
        var d = s.d && ELEGIR[s.d - 1], pais = suma(hojas.map(function (f) { return f.v[s.a]; })), grupo = hojas.filter(function (f) { return !d || f.d === d; }).slice().sort(function (x, y) { return y.v[s.a] - x.v[s.a]; });
        var t = suma(grupo.map(function (f) { return f.v[s.a]; }));
        if (d) return "En " + anios[s.a] + ", " + d + " produjo " + es(t) + " barriles por día, el " + es(100 * t / pais, 1) + " % del país. " + grupo[0].n + " aportó el " + es(100 * grupo[0].v[s.a] / t, 1) + " % del departamento.";
        var o = suma(hojas.filter(function (f) { return f.r === 0; }).map(function (f) { return f.v[s.a]; }));
        return "En " + anios[s.a] + " el país produjo " + es(t) + " barriles por día. La Orinoquía aportó el " + es(100 * o / t, 1) + " % y " + grupo[0].n + ", un solo municipio, el " + es(100 * grupo[0].v[s.a] / t, 1) + " %.";
      },
      tabla: function (s) {
        var d = s.d && ELEGIR[s.d - 1];
        return [["Municipio", "Departamento", "Barriles por día en " + anios[s.a]], hojas.filter(function (f) { return (!d || f.d === d) && f.v[s.a] > 0; }).sort(function (x, y) { return y.v[s.a] - x.v[s.a]; }).map(function (f) { return [f.n, f.d, es(f.v[s.a])]; })];
      }
    };
  });
};
