import json, math, os

INPUT = r'D:\Metrix\DashboardProgramasSociales\data\ProgramasSociales.json'
OUTPUT_DIR = r'D:\Metrix\DashboardProgramasSociales'

def main():
    with open(INPUT, 'r', encoding='utf-8') as f:
        raw = json.load(f)

    keys = list(raw.keys())
    n = len(raw[keys[0]])
    records = []
    for i in range(n):
        row = {}
        for k in keys:
            row[k] = raw[k].get(str(i), None)
        records.append(row)

    # Normalizar nombres de columnas: mayúsculas, sin espacios extra
    normalized = []
    for r in records:
        row = {}
        for k, v in r.items():
            nk = k.strip().upper().replace(' ', '_')
            row[nk] = v
        normalized.append(row)
    records = normalized

    # Asegurar tipos y limpiar
    for r in records:
        # Programa homologado
        prog = str(r.get('PROGRAMA_HOMOLOGADO', '') or '').strip().upper()
        r['PROGRAMA'] = prog
        # Género
        gen = str(r.get('GENERO', '') or '').strip().upper()
        r['GENERO'] = 'MUJER' if 'MUJER' in gen else ('HOMBRE' if 'HOMBRE' in gen else gen)
        # Edad
        try:
            r['EDAD'] = float(r.get('EDAD', 0) or 0)
        except Exception:
            r['EDAD'] = 0
        # Año/Periodo
        anio_raw = str(r.get('ANIO', '') or '').strip()
        r['ANIO'] = anio_raw
        # Extraer año base
        r['ANIO_BASE'] = int(anio_raw.split('-')[0]) if anio_raw else None
        # Delegación, Colonia, Municipio
        for campo in ['DELEGACION', 'COLONIA', 'MUNICIPIO']:
            val = str(r.get(campo, '') or '').strip()
            r[campo] = val if val and val.upper() != 'NAN' else 'Sin dato'
        # Coordenadas
        for campo in ['LAT', 'LON']:
            try:
                r[campo] = float(r.get(campo, None)) if r.get(campo) is not None else None
            except Exception:
                r[campo] = None
        # Distritos y sección electoral
        for campo in ['D_FEDERAL', 'D_LOCAL', 'SEC_ELECT_2024', 'SEC_ELEC_2025']:
            try:
                r[campo] = float(r.get(campo, None)) if r.get(campo) is not None else None
            except Exception:
                r[campo] = None
        # CURP
        curp = str(r.get('CURP', '') or '').strip().upper()
        r['CURP'] = curp if curp and curp != 'NAN' else None
        # Nombre completo
        nombre = str(r.get('NOMBRE_COMPLETO', '') or '').strip()
        r['NOMBRE_COMPLETO'] = nombre if nombre and nombre.upper() != 'NAN' else 'Sin nombre'

        # Grupo de edad
        edad = r['EDAD']
        bins = [0, 18, 25, 35, 45, 55, 65, float('inf')]
        labels = ['0-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+']
        r['GRUPO_EDAD'] = 'Sin dato'
        for i in range(len(bins)-1):
            if bins[i] <= edad < bins[i+1]:
                r['GRUPO_EDAD'] = labels[i]
                break
        if edad >= 65:
            r['GRUPO_EDAD'] = '65+'

    # Calcular métricas de trazabilidad y guardarlas como metadatos globales en window
    # No las guardamos en cada fila, sino que las calcularemos en el frontend.
    # Pero para eficiencia, podemos precalcular algunas cosas.

    # Dividir campos en dos archivos para mantener el esquema JSON Lines
    campos_a = ['NOMBRE_COMPLETO', 'GENERO', 'EDAD', 'GRUPO_EDAD', 'CURP', 'PROGRAMA', 'ANIO', 'ANIO_BASE']
    campos_b = ['MUNICIPIO', 'DELEGACION', 'COLONIA', 'LAT', 'LON', 'D_FEDERAL', 'D_LOCAL', 'SEC_ELECT_2024', 'SEC_ELEC_2025']

    data_a = []
    data_b = []
    for r in records:
        data_a.append({k: r[k] for k in campos_a})
        data_b.append({k: r[k] for k in campos_b})

    def write_jsonl(path, rows):
        with open(path, 'w', encoding='utf-8') as f:
            for row in rows:
                f.write(json.dumps(row, ensure_ascii=False) + '\n')

    write_jsonl(os.path.join(OUTPUT_DIR, 'data_a.json'), data_a)
    write_jsonl(os.path.join(OUTPUT_DIR, 'data_b.json'), data_b)

    # Guardar también un resumen de trazabilidad como JSON pequeño para ayudar al frontend
    from collections import defaultdict, Counter
    curp_programas = defaultdict(set)
    curp_anios = defaultdict(set)
    curp_delegacion = defaultdict(lambda: defaultdict(int))
    curp_colonia = defaultdict(lambda: defaultdict(int))
    curp_seccion = defaultdict(lambda: defaultdict(int))
    curp_conteo = Counter()
    curp_primer_anio = {}
    curp_ultimo_anio = {}
    for r in records:
        curp = r['CURP']
        if not curp:
            continue
        curp_conteo[curp] += 1
        curp_programas[curp].add(r['PROGRAMA'])
        anio = r['ANIO_BASE']
        if anio:
            curp_anios[curp].add(anio)
            if curp not in curp_primer_anio or anio < curp_primer_anio[curp]:
                curp_primer_anio[curp] = anio
            if curp not in curp_ultimo_anio or anio > curp_ultimo_anio[curp]:
                curp_ultimo_anio[curp] = anio
        if r['DELEGACION'] and r['DELEGACION'] != 'Sin dato':
            curp_delegacion[curp][r['DELEGACION']] += 1
        if r['COLONIA'] and r['COLONIA'] != 'Sin dato':
            curp_colonia[curp][r['COLONIA']] += 1
        if r['SEC_ELECT_2024']:
            curp_seccion[curp][r['SEC_ELECT_2024']] += 1

    resumen_trazabilidad = {
        'total_registros': len(records),
        'total_curps_unicas': len(curp_programas),
        'curp_conteo': dict(curp_conteo),
        'curp_programas': {k: list(v) for k, v in curp_programas.items()},
        'curp_anios': {k: list(v) for k, v in curp_anios.items()},
        'curp_primer_anio': curp_primer_anio,
        'curp_ultimo_anio': curp_ultimo_anio,
        'curp_delegacion': {k: dict(v) for k, v in curp_delegacion.items()},
        'curp_colonia': {k: dict(v) for k, v in curp_colonia.items()},
        'curp_seccion': {k: dict(v) for k, v in curp_seccion.items()},
    }

    with open(os.path.join(OUTPUT_DIR, 'data_trazabilidad.json'), 'w', encoding='utf-8') as f:
        json.dump(resumen_trazabilidad, f, ensure_ascii=False)

    print('Listo.')
    print('Registros:', len(records))
    print('data_a.json:', len(data_a))
    print('data_b.json:', len(data_b))
    print('CURPs únicas:', len(curp_programas))

if __name__ == '__main__':
    main()
