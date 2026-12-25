/* Grafico interactivo de la cocaina en islas y archipielagos. Lo monta valoracion.js (data-valor="islas").
   LUGARES guarda por isla: posicion, vista del mapa [oeste, este, sur, norte], tramos de la ruta documentada,
   cifra, que mide esa cifra, lectura y fuente. Las cifras no son comparables entre si: unas son totales de un
   ano y otras son un solo decomiso, por eso los circulos del mapa tienen todos el mismo tamano.
   mundo.json contiene la linea de costa de Natural Earth (dominio publico). */
window.GraficosExtra = window.GraficosExtra || {};
window.GraficosExtra.islas = function () {
  var U = window.Municipios, texto = U.texto, es = U.es, GRIS = "#a6c4cb", CLARO = "#e3f1ee", tierra = null;
  // Cocaina incautada en operaciones maritimas y fluviales, en kilogramos (clorhidrato). No incluye incautaciones en tierra. TerriData del DNP: departamento de San Andres y pais, 2010-2022.
  var SAN = [8746, 18269, 7164, 7498, 4810, 3206, 1330, 557, 2169, 2363, 6015, 8446, 6832];
  var PAIS = [67622, 72376, 48763, 32416, 36334, 44278, 79113, 66108, 63579, 82427, 91652, 128296, 134077];
  function suma(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  var LUGARES = [
    { n: "San Andrés", lon: -81.7, lat: 12.55, vista: [-88, -72, 6.5, 17], ruta: [[-75.8, 10.7, "Costa Caribe de Colombia"], 0, [-83.7, 11.8, "Centroamérica"]], cifra: "77,4 t", mide: "Incautado entre 2010 y 2022",
      lee: "En San Andrés, Providencia y Santa Catalina se incautaron 77,4 toneladas de cocaína entre 2010 y 2022, el 8 % de lo incautado en el mar y los ríos de Colombia. En 2011 fueron 18,3 toneladas, una cuarta parte de ese total. El archipiélago queda a unos 110 kilómetros de Nicaragua y a unos 720 de la costa colombiana.", fuente: "TerriData del DNP; InSight Crime, 2022" },
    { n: "Rep. Dominicana", lon: -69.9, lat: 18.5, vista: [-80, 6, 2, 46], ruta: [[-62.3, 10.7, "Venezuela"], 0, [-5.6, 36.1, "España"]], cifra: "19,6 t", mide: "Incautado en 2025",
      lee: "República Dominicana informó 19,6 toneladas de cocaína decomisadas en 2025. La droga llega por mar pasando de isla en isla por las Antillas Menores, y buena parte de la que sale por sus puertos va hacia España.", fuente: "DNCD, citada por Acento, 2025; CSIS, 2023" },
    { n: "Curazao y Aruba", lon: -69, lat: 12.2, vista: [-80, 12, 3, 56], ruta: [[-70.2, 11.3, "Venezuela"], 0, [4, 51.9, "Países Bajos"]], cifra: "5,8 t", mide: "Incautado en 2025",
      lee: "La Guardia Costera del Reino de los Países Bajos en el Caribe incautó 5,8 toneladas de cocaína en 2025. Aruba está a unos 23 kilómetros de Venezuela, y desde estas islas la droga sigue por mar o por aire hacia los Países Bajos.", fuente: "Guardia Costera, citada por Curaçao Chronicle, 2026; CSIS, 2023" },
    { n: "Guadalupe y Martinica", lon: -61.3, lat: 15.4, vista: [-80, 8, 4, 54], ruta: [[-72, 12, "Colombia y Venezuela"], 0, [0.1, 49.5, "Norte de Europa"]], cifra: "Más de 31 t", mide: "Incautado en 2025 en la zona marítima Antillas",
      lee: "Las fuerzas armadas francesas en las Antillas incautaron más de 31 toneladas de cocaína en 2025. La cifra cubre toda su zona marítima y no solo las dos islas. La droga sale de las costas de Colombia y Venezuela, se guarda en las islas y sigue hacia puertos del norte de Europa.", fuente: "RCI, 2026; RFI, 2025" },
    { n: "Cabo Verde", lon: -23.5, lat: 14.95, vista: [-66, 4, -2, 42], ruta: [[-59, 10.5, "Suramérica y el Caribe"], 0, [-5.9, 35.7, "Marruecos"]], cifra: "9,6 t", mide: "Un solo barco, enero de 2019",
      lee: "En enero de 2019 la policía de Cabo Verde encontró 9.570 kilogramos de cocaína en un barco que venía de Suramérica y seguía hacia Tánger. Había entrado al puerto de Praia porque murió un tripulante.", fuente: "Diário de Notícias, 2019; Radio Free Europe, 2020" },
    { n: "Canarias", lon: -15.6, lat: 28.1, vista: [-52, 8, -14, 46], ruta: [[-35, -8, "Brasil"], 0, [-6.4, 36.8, "Europa"]], cifra: "10 t", mide: "Un solo barco, enero de 2026",
      lee: "En enero de 2026 la policía española halló 9.994 kilogramos de cocaína bajo un cargamento de sal, en un barco que iba de Brasil a Europa y que fue remolcado hasta Canarias. En mayo el Ministerio del Interior informó de otro con unas 30 toneladas cerca del archipiélago.", fuente: "Ministerio del Interior de España, 2026; La Voz de Lanzarote, 2026" },
    { n: "Azores", lon: -27.5, lat: 38.4, vista: [-66, 4, 0, 50], ruta: [[-52, 6, "América Latina"], 0], cifra: "Casi 9 t", mide: "Un semisumergible, enero de 2026",
      lee: "En enero de 2026 Portugal anunció la incautación de casi nueve toneladas de cocaína en un semisumergible que venía de América Latina. Lo interceptaron a unos 426 kilómetros de las Azores.", fuente: "Euronews, con datos de la policía portuguesa, 2026" },
    { n: "Galápagos", lon: -90.6, lat: -0.6, vista: [-126, -74, -8, 37], ruta: [[-80.7, -1, "Ecuador"], 0, [-117.4, 32.7, "Estados Unidos"]], cifra: "1,5 t", mide: "Un solo decomiso, junio de 2026",
      lee: "En junio de 2026 la policía de Ecuador decomisó 1.479 kilogramos de cocaína en Galápagos, en una ruta marítima hacia Estados Unidos. Las lanchas pasan al norte y al sur de las islas, donde otras embarcaciones les llevan combustible.", fuente: "Vistazo, 2026; El Universo, 2025" },
    { n: "Polinesia Francesa", lon: -149.5, lat: -17.6, vista: [-214, -132, -46, 4], ruta: [0, [-208.6, -33.8, "Australia y Nueva Zelanda"]], cifra: "4,2 t", mide: "Un solo barco, enero de 2026",
      lee: "El 30 de enero de 2026 Francia incautó 4,2 toneladas de cocaína en un barco que navegaba por aguas de la Polinesia Francesa. La carga no iba para las islas, y las autoridades señalan a Australia y Nueva Zelanda como los principales mercados del Pacífico.", fuente: "Aduana de Francia, 2026; Outremers 360, 2026" }
  ];
  LUGARES.forEach(function (l) { l.ruta = l.ruta.map(function (q) { return q || [l.lon, l.lat]; }); });
  var ANCHA = [-213, 12, -44, 60], ESTRECHA = [-98, 10, -14, 56];

  // Curva suave entre dos puntos: el control se aparta hacia un lado para que ida y llegada no se pisen.
  function curva(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], q = a[0] < -85 && b[0] < -110 && b[1] > 20 ? -0.2 : 0.14; return [(a[0] + b[0]) / 2 - dy * q, (a[1] + b[1]) / 2 + dx * q * (dx < 0 ? -1 : 1)]; }
  function en(a, m, b, t) { var u = 1 - t; return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]]; }

  var G = {
    aviso: "Datos de incautaciones. Los trazos son esquemáticos y no indican recorridos exactos.",
    estado: { l: 0 }, continuo: true, listo: null,
    mandos: [{ tipo: "opciones", clave: "l", nombre: "Elegir archipiélago", opciones: ["Todas las islas"].concat(LUGARES.map(function (l) { return l.n; })) }],
    // [vista x 4, banda de barras, visibilidad de cada lugar]
    valores: function (s) {
      var l = LUGARES[s.l - 1], vista = l ? l.vista : window.innerWidth < 700 ? ESTRECHA : ANCHA;
      return vista.concat(s.l === 1 ? 1 : 0, LUGARES.map(function (x, i) { return !s.l || s.l === i + 1 ? 1 : 0; }));
    },
    dibujar: function (g, w, h, v, p, s, seg) {
      var chico = w < 520, banda = v[4] * Math.min(190, h * 0.4), H = h - banda, zonas = [], K = 1.1;
      var e = Math.min(w / (v[1] - v[0]), H / ((v[3] - v[2]) * K)), cx = (v[0] + v[1]) / 2, cy = (v[2] + v[3]) / 2;
      function X(lon) { return w / 2 + (lon - cx) * e; } function Y(lat) { return H / 2 - (lat - cy) * K * e; }
      g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip();
      if (tierra) {
        g.save(); g.translate(w / 2 - cx * e, H / 2 + cy * K * e); g.scale(e, -K * e);
        g.fillStyle = "#0f4560"; g.fill(tierra); g.lineWidth = 0.8 / e; g.strokeStyle = "rgba(151,235,219,.3)"; g.stroke(tierra); g.restore();
      }
      LUGARES.forEach(function (l, i) {
        var a = v[5 + i]; if (a < 0.02) return;
        var solo = s.l === i + 1, n = l.ruta.length - 1;
        for (var k = 0; k < n; k++) {
          var de = l.ruta[k], a1 = l.ruta[k + 1], m = curva(de, a1), fin = U.suave(p * 1.3 * n - k);
          g.globalAlpha = a * (solo ? 0.95 : 0.55); g.strokeStyle = "#ff8a7a"; g.lineWidth = solo ? 2.5 : 1.5; g.beginPath();
          for (var j = 0; j <= 40; j++) { var q = en(de, m, a1, fin * j / 40); if (j) g.lineTo(X(q[0]), Y(q[1])); else g.moveTo(X(q[0]), Y(q[1])); }
          g.stroke();
          if (fin === 1) for (var d = 0; d < 3; d++) { var o = en(de, m, a1, ((seg || 0) * (solo ? 0.16 : 0.1) + d / 3 + i * 0.13) % 1); g.globalAlpha = a; U.punto(g, X(o[0]), Y(o[1]), solo ? 4 : 2.6, "#ffd3cb"); }
        }
        g.globalAlpha = a;
        if (solo) l.ruta.forEach(function (q) {
          if (!q[2]) return; var x = X(q[0]), y = Y(q[1]), le = "500 " + (chico ? 12.5 : 14.5) + "px " + U.SANS; g.font = le; var an = g.measureText(q[2]).width / 2;
          U.punto(g, x, y, 5, GRIS); rotulo(q[2], Math.max(an + 4, Math.min(w - an - 4, x)), y + 22 > H ? y - 12 : y + 22, le, CLARO);
        });
        var x = X(l.lon), y = Y(l.lat), r = solo ? 9 : chico ? 5 : 6;
        U.punto(g, x, y, r + 5, "rgba(151,235,219,.25)"); U.punto(g, x, y, r, "#97ebdb");
        if (solo) { g.font = "600 " + (chico ? 15 : 18) + "px " + U.SANS; var hw = g.measureText(l.n).width / 2; rotulo(l.n, Math.max(hw + 4, Math.min(w - hw - 4, x)), y - 19, g.font, "#fff"); }
        if (x > 0 && x < w) zonas.push({ x: x, y: y, r: r, t: function () { return l.n + ": " + l.cifra + ". " + l.mide; } });
      });
      function rotulo(t, x, y, letra, color) { g.font = letra; g.textAlign = "center"; g.lineJoin = "round"; g.strokeStyle = "#00253a"; g.lineWidth = 5; g.strokeText(t, x, y); texto(g, t, x, y, letra, color, "center"); }
      g.restore(); g.globalAlpha = 1;
      if (!s.l && window.innerWidth < 700) rotulo("Polinesia Francesa queda fuera de este encuadre", w / 2, H - 8, "500 12px " + U.SANS, CLARO);
      if (banda > 4) {   // barras de San Andres por anio
        var base = h - 22, alto = banda - 62, paso = w / SAN.length, k2 = v[4];
        g.globalAlpha = k2; texto(g, chico ? "Cocaína incautada en San Andrés, toneladas" : "Cocaína incautada en San Andrés, Providencia y Santa Catalina, toneladas", 0, h - banda + 16, "500 " + (chico ? 12.5 : 14) + "px " + U.SANS, CLARO);
        SAN.forEach(function (kg, i) {
          var a = alto * kg / 18269 * k2, x = i * paso, an = paso * 0.72;
          g.fillStyle = i === 1 ? "#ff8a7a" : "#00c2c7"; g.fillRect(x + (paso - an) / 2, base - a, an, a);
          texto(g, es(kg / 1000, 1), x + paso / 2, base - a - 5, "500 " + (chico ? 10.5 : 13) + "px " + U.SANS, "#fff", "center");
          texto(g, chico ? "'" + (10 + i) : String(2010 + i), x + paso / 2, h - 5, "400 " + (chico ? 11 : 12.5) + "px " + U.SANS, GRIS, "center");
          if (s.l === 1) zonas.push({ x: x + paso / 2, y: base - a / 2, w: paso / 2, h: Math.max(14, a / 2), t: function () { return (2010 + i) + ": " + es(kg) + " kg, " + es(kg / PAIS[i] * 100, 1) + " % de lo incautado en el mar y los ríos del país"; } });
        });
        g.globalAlpha = 1;
      }
      return zonas;
    },
    lectura: function (s) {
      var l = LUGARES[s.l - 1];
      return l ? l.lee + " Fuente: " + l.fuente + "." : "Nueve islas y archipiélagos que aparecen en rutas de la cocaína hacia Norteamérica, Europa y Oceanía. Al elegir una, el mapa se acerca y muestra su ruta, su cifra y su fuente.";
    },
    tabla: function (s) {
      if (s.l === 1) return [["Año", "San Andrés (kg)", "Mar y ríos de Colombia (kg)", "Parte del total"], SAN.map(function (k, i) { return [String(2010 + i), es(k), es(PAIS[i]), es(k / PAIS[i] * 100, 1) + " %"]; }).concat([["2010-2022", es(suma(SAN)), es(suma(PAIS)), es(suma(SAN) / suma(PAIS) * 100, 1) + " %"]])];
      return [["Lugar", "Cifra", "Qué mide", "Fuente"], LUGARES.map(function (l) { return [l.n, l.cifra, l.mide, l.fuente]; })];
    }
  };
  fetch("mundo.json").then(function (r) { return r.json(); }).then(function (j) {
    var t = new Path2D(); j.tierra.forEach(function (a) { t.moveTo(a[0], a[1]); for (var i = 2; i < a.length; i += 2) t.lineTo(a[i], a[i + 1]); t.closePath(); });
    tierra = t; if (G.listo) G.listo();
  }).catch(function () { /* sin costa, las rutas y la tabla siguen disponibles */ });
  return G;
};
