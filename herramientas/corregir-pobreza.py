"""Corrige la pobreza monetaria del Observatorio.

El anexo departamental del DANE trae, en hojas seguidas, la incidencia (%) y las personas (miles). El proceso que
arma los datos tomo la hoja de personas y la rotulo como porcentaje: por eso salia 244 para el Meta. Aqui se pone
la incidencia. Ademas, la brecha y la severidad cargadas son las de la pobreza extrema, y se rotulan asi.

  Departamentos, 2021 a 2024: TerriData (DNP), indicadores 140010004 y 140010005, que republican al DANE.
  Departamentos, 2025:        DANE, comunicado y presentacion de pobreza monetaria departamental 2025.
  Colombia, 2021 a 2025:      DANE, presentacion de pobreza monetaria 2025.
Uso, desde la raiz del sitio: python3 herramientas/corregir-pobreza.py . Se puede correr mas de una vez.
"""
import csv, gzip, io

BASE = "observatorio-app/data/"
# codigo: (incidencia 2025, incidencia extrema 2025)
DANE_2025 = {
    "27": (65.3, 44.3), "44": (60.2, 33.8), "70": (51.8, 19.1), "47": (46.5, 21.5), "13": (44.8, 15.7), "20": (44.4, 16.5),
    "23": (44.0, 17.9), "19": (40.9, 18.5), "41": (39.8, 14.5), "18": (34.9, 12.3), "54": (33.7, 7.9), "52": (33.4, 10.1),
    "15": (31.6, 10.6), "73": (28.0, 7.3), "08": (27.3, 7.4), "68": (24.0, 5.7), "50": (22.1, 8.0), "76": (21.8, 7.7),
    "63": (20.9, 5.1), "66": (20.2, 4.4), "05": (19.2, 5.4), "11": (17.8, 3.6), "17": (17.5, 4.7), "25": (15.1, 6.0),
}
COLOMBIA = {"2021": (39.7, 13.7), "2022": (36.6, 13.8), "2023": (34.6, 12.6), "2024": (31.8, 11.7), "2025": (28.0, 9.6)}
COLUMNA = {"pobreza.monetaria": 0, "pobreza.extrema": 1}
NOMBRES = {
    "pobreza.brecha": ("Brecha de pobreza monetaria,", "Brecha de pobreza monetaria extrema,"),
    "pobreza.severidad": ("Severidad de pobreza monetaria,", "Severidad de pobreza monetaria extrema,"),
}


def leer(ruta):
    with gzip.open(ruta, "rt", encoding="utf-8", newline="") as f:
        return f.read()


def incidencias():
    v = {}
    for f in csv.DictReader(io.StringIO(leer(BASE + "shards/terridata_pobreza.csv.gz"))):
        i = {"terridata.140010004": "pobreza.monetaria", "terridata.140010005": "pobreza.extrema"}.get(f["indicador_id"])
        cod = "11" if f["cod_territorio"] == "11001" else f["cod_territorio"]   # Bogota viene con codigo de municipio
        if i and len(cod) == 2:
            v[cod, f["anio"], i] = float(f["valor"])
    for i, k in COLUMNA.items():
        v.update({(c, "2025", i): x[k] for c, x in DANE_2025.items()})
        v.update({("00", a, i): x[k] for a, x in COLOMBIA.items()})
    return v


def main():
    valores, cambios, salida = incidencias(), 0, []
    for linea in leer(BASE + "observatorio_datos.csv.gz").split("\n"):
        c = linea.split(",")
        if len(c) > 4 and c[3] in COLUMNA:
            c[4] = str(valores[c[0], c[2], c[3]])   # si falta un dato, el programa se detiene
            cambios += linea != ",".join(c)
            linea = ",".join(c)
        salida.append(linea)
    with open(BASE + "observatorio_datos.csv.gz", "wb") as f, gzip.GzipFile("", "wb", 9, f, mtime=0) as z:
        z.write("\n".join(salida).encode("utf-8"))
    for nombre in ("indicadores.csv", "fichas_indicadores.csv"):
        with open(BASE + nombre, encoding="utf-8", newline="") as f:
            texto = f.read()
        for antes, despues in NOMBRES.values():
            texto = texto.replace(antes, despues)
        with open(BASE + nombre, "w", encoding="utf-8", newline="") as f:
            f.write(texto)
    print("Valores corregidos:", cambios)


main()
