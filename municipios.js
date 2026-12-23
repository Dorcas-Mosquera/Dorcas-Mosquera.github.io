/* Base comun de los graficos de puntos: datos, colores, proyeccion y utilidades de lienzo.
   La usan puntos.js (Inicio) y vivos.js (graficos animados del resto del sitio). */
window.Municipios = (function () {
  var LON = [-81.8, -66.8], LAT = [-4.3, 13.5], guardado = {};
  var AQUA = [151, 235, 219], TURQUESA = [0, 194, 199], CORAL = [255, 138, 122], APAGADO = [60, 112, 134];
  function json(ruta) {
    return guardado[ruta] = guardado[ruta] || fetch(ruta).then(function (r) { if (!r.ok) throw new Error(ruta + " " + r.status); return r.json(); });
  }
  // Crear un formato de numero es costoso: se guardan los tres que usa el sitio.
  var formatos = [0, 1, 2].map(function (d) { return new Intl.NumberFormat("es-CO", { minimumFractionDigits: d, maximumFractionDigits: d }); });
  return {
    AQUA: AQUA, TURQUESA: TURQUESA, CORAL: CORAL, APAGADO: APAGADO, LAT: LAT,
    SANS: '"Public Sans", sans-serif', SERIF: "Spectral, Georgia, serif",
    // Movimiento permitido: lo decide _cabecera.html segun la preferencia del visitante.
    animar: document.documentElement.classList.contains("mov"),
    series: function () { return json("series.json"); },
    cargar: function () {
      return json("municipios.json").then(function (j) {
        return { anios: j.anios, totales: j.totales, lista: j.m.map(function (f) { return { nombre: f[0], depto: f[1], lon: f[2], lat: f[3], pdet: f[4], regalias: f[5], va: f[6], primarias: f[7], coca: f[8] }; }) };
      });
    },
    // Proyeccion equirrectangular, suficiente para la latitud de Colombia.
    proyectar: function (m, w, h, margen) {
      var e = Math.min((w - margen * 2) / (LON[1] - LON[0]), (h - margen * 2) / (LAT[1] - LAT[0]));
      return [(w - e * (LON[1] - LON[0])) / 2 + (m.lon - LON[0]) * e, (h - e * (LAT[1] - LAT[0])) / 2 + (LAT[1] - m.lat) * e];
    },
    ajustar: function (c) {
      var w = c.clientWidth, h = c.clientHeight;
      // Hasta 1,2 millones de pixeles por lienzo: en pantallas grandes, mas nitidez no se nota y si frena.
      var d = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1.2e6 / Math.max(1, w * h))));
      c.width = w * d; c.height = h * d;
      c.getContext("2d").setTransform(d, 0, 0, d, 0, 0);
      return [w, h];
    },
    rgb: function (c, a) { return "rgba(" + c.map(Math.round) + "," + (a === undefined ? 1 : a) + ")"; },
    mezclar: function (a, b, t) { return a + (b - a) * t; },
    suave: function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); },
    punto: function (g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, Math.max(0.3, r), 0, 6.2832); g.fill(); },
    // Pinta muchos puntos con pocas llamadas: junta los del mismo color y rellena por tandas.
    // Las tandas cortas conservan el efecto de densidad cuando el color es transparente.
    pincel: function (g, tanda) {
      var colas = {};
      function vaciar(color) {
        var q = colas[color];
        g.fillStyle = color; g.beginPath();
        for (var i = 0; i < q.length; i += 3) { g.moveTo(q[i] + q[i + 2], q[i + 1]); g.arc(q[i], q[i + 1], q[i + 2], 0, 6.2832); }
        g.fill(); q.length = 0;
      }
      return {
        punto: function (x, y, r, color) { var q = colas[color] = colas[color] || []; q.push(x, y, Math.max(0.3, r)); if (q.length >= tanda * 3) vaciar(color); },
        fin: function () { for (var c in colas) if (colas[c].length) vaciar(c); }
      };
    },
    texto: function (g, t, x, y, letra, color, lado) { g.font = letra; g.fillStyle = color; g.textAlign = lado || "left"; g.fillText(t, x, y); },
    es: function (n, d) { return formatos[d || 0].format(n); }
  };
})();
