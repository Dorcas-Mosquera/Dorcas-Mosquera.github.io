"""Prepara observatorio-app/assets/app.js para descarga.js.

app.js es un archivo compilado. Si se vuelve a compilar el Observatorio, hay que correr de nuevo
este programa desde la raiz del sitio:  python3 herramientas/parche-observatorio.py
Y revisar que observatorio-app/index.html siga cargando ../descarga.js.
"""
from pathlib import Path

RUTA = Path("observatorio-app/assets/app.js")
CAMBIOS = [
    # Graficos de ECharts: deja la instancia al alcance de descarga.js.
    ("devicePixelRatio:Math.max(2,window.devicePixelRatio||1)});let e=new ResizeObserver",
     "devicePixelRatio:Math.max(2,window.devicePixelRatio||1)}),r.current.grafico={tipo:`echarts`,ver:i.current,crear:tte};let e=new ResizeObserver"),
    ('L.jsx(`div`,{ref:r,role:`img`,"aria-label":n,style:{height:t,width:`100%`}})',
     'L.jsx(`div`,{ref:r,role:`img`,"aria-label":n,"data-etiqueta":n,"data-ids":q?.join(),style:{height:t,width:`100%`}})'),
    # Codigos de los indicadores de cada vista: con ellos se escribe la fuente correcta.
    ("function H7({opcion:e,alto:t=340,etiqueta:n}){", "function H7({opcion:e,alto:t=340,etiqueta:n,ids:q}){"),
    ("function R({titulo:e,acciones:t,children:n,className:r=``}){return L.jsxs(`section`,{className:", "function R({titulo:e,acciones:t,children:n,className:r=``,ids:q}){return L.jsxs(`section`,{\"data-ids\":q?.join(),className:"),
    ("L.jsxs(`button`,{ref:y,id:e,type:`button`,", "L.jsxs(`button`,{ref:y,id:e,\"data-ids\":a.join(),type:`button`,"),
    ("L.jsx(H7,{etiqueta:`Conjunto ${O?.nombre}`,", "L.jsx(H7,{ids:O.ids,etiqueta:`Conjunto ${O?.nombre}`,"),
    ("L.jsx(H7,{etiqueta:`${e.titulo} de ${k}`,", "L.jsx(H7,{ids:e.ids,etiqueta:`${e.titulo} de ${k}`,"),
    ("L.jsx(H7,{etiqueta:`Valor agregado por sector de ${k}`,", "L.jsx(H7,{ids:[`dane_va.va_total`],etiqueta:`Valor agregado por sector de ${k}`,"),
    ("L.jsx(H7,{etiqueta:`Estructura productiva de ${k} en ${g.anio}`,", "L.jsx(H7,{ids:[`dane_va.va_total`],etiqueta:`Estructura productiva de ${k} en ${g.anio}`,"),
    ("L.jsxs(R,{titulo:`Avance de coberturas`,", "L.jsxs(R,{ids:b.map(e=>e.id),titulo:`Avance de coberturas`,"),
    ("L.jsxs(R,{titulo:f===`pais`?`Departamentos con mayor peso`", "L.jsxs(R,{ids:[n],titulo:f===`pais`?`Departamentos con mayor peso`"),
    ("L.jsxs(R,{titulo:`Pobreza y dependencia fiscal`,", "L.jsxs(R,{ids:E.map(e=>e.id),titulo:`Pobreza y dependencia fiscal`,"),
    ("L.jsxs(`section`,{\"aria-label\":e.tema,", "L.jsxs(`section`,{\"data-ids\":t.map(e=>e.i.id).join(),\"aria-label\":e.tema,"),
    # Mapas: lo mismo con la instancia de MapLibre.
    ("e.on(`load`,()=>d(!0)),l.current=e,()=>{", "e.on(`load`,()=>d(!0)),l.current=e,c.current.grafico={tipo:`mapa`,ver:e},()=>{"),
    ('L.jsx(`div`,{ref:c,role:`img`,"aria-label":r,className:`esqueleto mapa-marco',
     'L.jsx(`div`,{ref:c,role:`img`,"aria-label":r,"data-etiqueta":r,className:`esqueleto mapa-marco'),
    # Al elegir otro departamento o nivel, el mapa se acerca al territorio elegido (antes quedaba con el encuadre anterior).
    ("if(i)i.setData(_);else{",
     "let q=_.features.map(e=>e.properties.cod).join();if(i){if(i.setData(_),e.codigos!==q){e.codigos=q;let t=new WM,n=e=>{typeof e[0]==`number`?t.extend(e):e.forEach(n)};_.features.forEach(e=>n(e.geometry.coordinates)),t.isEmpty()||e.fitBounds(t,{padding:16,duration:0})}}else{e.codigos=q;"),
]

texto = RUTA.read_text(encoding="utf-8")
for antes, despues in CAMBIOS:
    if despues in texto:
        continue
    if texto.count(antes) != 1:
        raise SystemExit(f"No se encontro un lugar unico para el cambio: {antes[:70]}")
    texto = texto.replace(antes, despues)
RUTA.write_text(texto, encoding="utf-8")

# Las barras de "Pesos de los donantes" (control sintetico) no se veian: el elemento era en linea y no tenia color.
HOJA = Path("observatorio-app/assets/index.css")
estilos = HOJA.read_text(encoding="utf-8")
if ".barra-llena{display:block;background:#00c2c7;" not in estilos:
    HOJA.write_text(estilos.replace(".barra-llena{border-radius", ".barra-llena{display:block;background:#00c2c7;border-radius", 1), encoding="utf-8")
print("Listo")
