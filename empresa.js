/* Empresa ficticia de los graficos de valoracion. TODAS LAS CIFRAS SON SIMULADAS.
   Montos en miles de millones de pesos; tasas en porcentaje. Los seis graficos leen de aqui,
   de modo que los ingresos, el EBITDA y el capital coinciden entre ellos.
   Solo hay datos y formulas: no toca la pagina, asi que se puede probar con node. */
(function (raiz) {
  var IMPUESTO = 0.35, DEPRECIACION = 0.04, DEUDA = 260, TASA_DEUDA = 0.10, CAPITAL_TRABAJO = 0.12;
  var ANIOS = ["Año 1", "Año 2", "Año 3", "Año 4", "Año 5"], TRIMESTRES = ["T1", "T2", "T3", "T4"];
  var BASE = { crecimiento: 6, margen: 11.5, wacc: 11, g: 3, capex: 5.5 };

  // vol, precio y costo: [presupuesto, real]. El precio, el costo y el gasto fijo reales salen de los ingresos y el margen del anio 5.
  var UNIDADES = [
    { nombre: "Alimentos", ingresos: [420, 448, 476, 505, 530], margen: [12, 12.4, 12.9, 13.2, 13.5], capital: [260, 270, 282, 290, 300], vol: [100, 104], precio: 5.00, costo: [3.30, 3.42], fijo: 82, reparto: [0.24, 0.245, 0.255, 0.26] },
    { nombre: "Logística", ingresos: [210, 235, 262, 288, 310], margen: [11, 10.6, 10.1, 9.6, 9.2], capital: [150, 180, 212, 240, 262], vol: [100, 97], precio: 3.25, costo: [2.03, 2.06], fijo: 68, reparto: [0.30, 0.265, 0.235, 0.20] },
    { nombre: "Comercio", ingresos: [180, 182, 185, 190, 198], margen: [7, 7.6, 8.4, 9.1, 9.8], capital: [120, 118, 115, 112, 110], vol: [100, 101], precio: 1.92, costo: [1.22, 1.21], fijo: 47, reparto: [0.21, 0.24, 0.265, 0.285] }
  ];
  // Empresas comparables, tambien ficticias.
  var COMPARABLES = [
    { nombre: "Comparable A", ebitda: 4.6, utilidad: 8.2, ventas: 0.62 },
    { nombre: "Comparable B", ebitda: 5.3, utilidad: 9.6, ventas: 0.78 },
    { nombre: "Comparable C", ebitda: 5.7, utilidad: 10.3, ventas: 0.84 },
    { nombre: "Comparable D", ebitda: 5.9, utilidad: 10.8, ventas: 0.88 },
    { nombre: "Comparable E", ebitda: 6.4, utilidad: 11.9, ventas: 0.97 },
    { nombre: "Comparable F", ebitda: 7.9, utilidad: 14.6, ventas: 1.25 }
  ];
  function suma(v) { return v.reduce(function (a, b) { return a + b; }, 0); }
  function mediana(v) { v = v.slice().sort(function (a, b) { return a - b; }); var n = v.length >> 1; return v.length % 2 ? v[n] : (v[n - 1] + v[n]) / 2; }

  var ventas = suma(UNIDADES.map(function (u) { return u.ingresos[4]; }));
  var ebit = suma(UNIDADES.map(function (u) { return u.ingresos[4] * u.margen[4] / 100; }));
  var ebitda = ebit + ventas * DEPRECIACION;
  var utilidad = (ebit - DEUDA * TASA_DEUDA) * (1 - IMPUESTO);

  /* Flujo de caja libre = EBIT despues de impuestos + depreciacion - inversion - aumento del capital de trabajo.
     El valor terminal usa el flujo del anio 11, que ya crece a la tasa g. */
  function dcf(cambios) {
    var s = Object.assign({}, BASE, cambios), k = s.wacc / 100, previo = ventas, flujos = [], presentes = [];
    function flujo(tasa) {
      var v = previo * (1 + tasa / 100), f = v * s.margen / 100 * (1 - IMPUESTO) + v * DEPRECIACION - v * s.capex / 100 - (v - previo) * CAPITAL_TRABAJO;
      previo = v; return f;
    }
    for (var i = 1; i <= 5; i++) { var f = flujo(s.crecimiento); flujos.push(f); presentes.push(f / Math.pow(1 + k, i)); }
    var terminal = flujo(s.g) / (k - s.g / 100), vpTerminal = terminal / Math.pow(1 + k, 5), empresa = suma(presentes) + vpTerminal;
    return { flujos: flujos, presentes: presentes, terminal: terminal, vpTerminal: vpTerminal, empresa: empresa, patrimonio: empresa - DEUDA };
  }

  // EVA = (ROIC - WACC) x capital invertido.
  function eva(u, a, wacc) {
    var c = u.capital[a], n = u.ingresos[a] * u.margen[a] / 100 * (1 - IMPUESTO), roic = n / c * 100;
    return { capital: c, nopat: n, roic: roic, brecha: roic - wacc, eva: (roic - wacc) / 100 * c };
  }

  // Valor del patrimonio que implica cada multiplo.
  var MULTIPLOS = [
    { clave: "ebitda", nombre: "Valor / EBITDA", patrimonio: function (m) { return m * ebitda - DEUDA; } },
    { clave: "utilidad", nombre: "Precio / utilidad", patrimonio: function (m) { return m * utilidad; } },
    { clave: "ventas", nombre: "Valor / ventas", patrimonio: function (m) { return m * ventas - DEUDA; } }
  ];

  /* Presupuesto contra resultado del anio 5. Los cuatro efectos suman exactamente la desviacion del EBITDA. */
  function desviacion(u) {
    var V = u.vol, precio = u.ingresos[4] / V[1], real = u.ingresos[4] * (u.margen[4] / 100 + DEPRECIACION), fijo = u.ingresos[4] - V[1] * u.costo[1] - real;
    return {
      presupuesto: V[0] * (u.precio - u.costo[0]) - u.fijo,
      volumen: (V[1] - V[0]) * (u.precio - u.costo[0]),
      precio: (precio - u.precio) * V[1],
      costo: -(u.costo[1] - u.costo[0]) * V[1],
      fijo: -(fijo - u.fijo),
      real: real
    };
  }
  function desviacionTotal() {
    return UNIDADES.map(desviacion).reduce(function (a, b) { var r = {}; Object.keys(a).forEach(function (k) { r[k] = a[k] + b[k]; }); return r; });
  }

  // Acumulado hasta el trimestre q (0 a 3). El presupuesto se reparte por igual entre trimestres.
  function seguimiento(u, q) {
    var d = desviacion(u), real = d.real * suma(u.reparto.slice(0, q + 1)), meta = d.presupuesto * (q + 1) / 4;
    var roic = (real * 4 / (q + 1) - u.ingresos[4] * DEPRECIACION) * (1 - IMPUESTO) / u.capital[4] * 100;
    return { real: real, meta: meta, desvio: (real / meta - 1) * 100, roic: roic, brecha: roic - BASE.wacc, capital: u.capital[4] };
  }

  var E = { ANIOS: ANIOS, TRIMESTRES: TRIMESTRES, BASE: BASE, DEUDA: DEUDA, UNIDADES: UNIDADES, COMPARABLES: COMPARABLES, MULTIPLOS: MULTIPLOS, ventas: ventas, ebit: ebit, ebitda: ebitda, utilidad: utilidad, suma: suma, mediana: mediana, dcf: dcf, eva: eva, desviacion: desviacion, desviacionTotal: desviacionTotal, seguimiento: seguimiento };
  if (typeof module === "object" && module.exports) module.exports = E; else raiz.Empresa = E;
})(this);
