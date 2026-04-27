// ── CARGAR_DATOS.JS ── DashboardProgramasSociales ─────────────────────────
// Carga data_a.json y data_b.json (JSON Lines) en paralelo, los fusiona
// por índice de fila y dispara el evento global 'datosListos'.

async function cargarDatos() {
    document.querySelectorAll('.chart-container').forEach(el => el.classList.add('loading'));

    try {
        const [respA, respB, respT] = await Promise.all([
            fetch('./data_a.json'),
            fetch('./data_b.json'),
            fetch('./data_trazabilidad.json'),
        ]);
        if (!respA.ok) throw new Error(`HTTP ${respA.status}: data_a.json`);
        if (!respB.ok) throw new Error(`HTTP ${respB.status}: data_b.json`);
        if (!respT.ok) throw new Error(`HTTP ${respT.status}: data_trazabilidad.json`);

        const [textA, textB] = await Promise.all([respA.text(), respB.text()]);
        const jsonT = await respT.json();

        const parseLines = text => text
            .trim()
            .split('\n')
            .filter(l => l.trim().length > 0)
            .map(l => JSON.parse(l.replace(/:\s*NaN\b/g, ': null')));

        const dataA = parseLines(textA);
        const dataB = parseLines(textB);

        const data = dataA.map((a, i) => ({ ...a, ...dataB[i] }));

        data.forEach(d => {
            d.EDAD = Number(d.EDAD) || 0;
            d.ANIO_BASE = d.ANIO_BASE != null ? Number(d.ANIO_BASE) : null;
            d.D_FEDERAL = d.D_FEDERAL != null ? Number(d.D_FEDERAL) : null;
            d.D_LOCAL = d.D_LOCAL != null ? Number(d.D_LOCAL) : null;
            d.SEC_ELECT_2024 = d.SEC_ELECT_2024 != null ? Number(d.SEC_ELECT_2024) : null;
            d.SEC_ELEC_2025 = d.SEC_ELEC_2025 != null ? Number(d.SEC_ELEC_2025) : null;
            d.LAT = d.LAT != null ? Number(d.LAT) : null;
            d.LON = d.LON != null ? Number(d.LON) : null;
        });

        window.dashDataFull = data;
        window.dashData     = data;
        window.dashTrazabilidad = jsonT;

        // Cargar contorno del municipio de Corregidora
        try {
            const respC = await fetch('./GeoJsons/Corregidora.geojson');
            if (respC.ok) {
                const geoC = await respC.json();
                const feat = geoC.features?.[0];
                if (feat && feat.geometry) {
                    const coords = feat.geometry.coordinates;
                    let ring = [];
                    if (feat.geometry.type === 'Polygon') {
                        ring = coords[0];
                    } else if (feat.geometry.type === 'MultiPolygon') {
                        ring = coords[0][0];
                    }
                    window.corregidoraContour = {
                        lon: ring.map(c => c[0]),
                        lat: ring.map(c => c[1]),
                    };
                }
            }
        } catch (e) {
            console.warn('No se pudo cargar contorno de Corregidora:', e);
        }

        // Precalcular años disponibles por programa
        const aniosPorPrograma = {};
        const aniosTodos = new Set();
        data.forEach(r => {
            const anio = r.ANIO_BASE;
            if (!anio) return;
            aniosTodos.add(String(anio));
            const prog = r.PROGRAMA;
            if (!aniosPorPrograma[prog]) aniosPorPrograma[prog] = new Set();
            aniosPorPrograma[prog].add(String(anio));
        });
        // Convertir Sets a arrays ordenados
        window.aniosPorPrograma = {};
        Object.keys(aniosPorPrograma).forEach(prog => {
            window.aniosPorPrograma[prog] = Array.from(aniosPorPrograma[prog]).sort();
        });
        window.aniosTodos = Array.from(aniosTodos).sort();

        if (typeof actualizarFiltroAnios === 'function') actualizarFiltroAnios();
        if (typeof aplicarFiltros === 'function') aplicarFiltros();
        else document.dispatchEvent(new Event('datosListos'));

    } catch (err) {
        console.error('[Dashboard] Error al cargar datos:', err);
        const banner = document.getElementById('error-msg');
        if (banner) banner.style.display = 'block';
        document.querySelectorAll('.chart-container').forEach(el => el.classList.remove('loading'));
    }
}
