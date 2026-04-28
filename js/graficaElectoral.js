// ── GRAFICA_ELECTORAL.JS ── DashboardProgramasSociales ─────────────────────

document.addEventListener('datosListos', () => {
    if (window._programaActual === 'trazabilidad') return;
    if (window._tabActual !== 'electoral') return;
    const data = window.dashData || [];
    if (!data.length) return;

    const containerDF = document.getElementById('electoral-df');
    const containerDL = document.getElementById('electoral-dl');
    const containerMapaSE = document.getElementById('electoral-mapa-seccion');

    // 1. Beneficiarios por Distrito Federal
    if (containerDF) {
        const cuenta = contarPor(data, 'D_FEDERAL');
        const items = sortedDesc(cuenta).filter(([k]) => k != null && k !== 'Sin dato');
        const colors = items.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: items.map(t => `Distrito ${fmt(t[0])}`),
            y: items.map(t => t[1]),
            marker: { color: colors },
            text: items.map(t => fmt(t[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Beneficiarios por distrito federal', {
            xaxis: { title: 'Distrito federal' },
            yaxis: { title: 'Beneficiarios' },
        });
        Plotly.newPlot(containerDF, [trace], layout);
    }

    // 2. Beneficiarios por Distrito Local
    if (containerDL) {
        const cuenta = contarPor(data, 'D_LOCAL');
        const items = sortedDesc(cuenta).filter(([k]) => k != null && k !== 'Sin dato');
        const colors = items.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: items.map(t => `Distrito ${fmt(t[0])}`),
            y: items.map(t => t[1]),
            marker: { color: colors },
            text: items.map(t => fmt(t[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Beneficiarios por distrito local', {
            xaxis: { title: 'Distrito local' },
            yaxis: { title: 'Beneficiarios' },
        });
        Plotly.newPlot(containerDL, [trace], layout);
    }

    // 3. Mapa de secciones electorales (2025 + contorno sección 99 de 2024)
    if (containerMapaSE) {
        const campoSeccion = 'SEC_ELEC_2025';
        const cuenta = {};
        data.forEach(r => {
            const s = r[campoSeccion];
            if (s != null) {
                const k = String(Math.round(s));
                cuenta[k] = (cuenta[k] || 0) + 1;
            }
        });
        const labels = Object.keys(cuenta);
        const values = Object.values(cuenta);

        fetch('./GeoJsons/SE_CORREGIDORA.geojson')
            .then(r => r.ok ? r.json() : null)
            .then(geojson => {
                if (!geojson) return;

                // Contorno de la sección 99 de 2024 (todas las geometrías donde 24_SECCION=99)
                let contourLon = [];
                let contourLat = [];
                geojson.features.forEach(f => {
                    if (f.properties['24_SECCION'] === 99) {
                        const ring = f.geometry.coordinates[0];
                        ring.forEach(([x, y]) => {
                            contourLon.push(x);
                            contourLat.push(y);
                        });
                        contourLon.push(null);
                        contourLat.push(null);
                    }
                });

                const traceMain = {
                    type: 'choroplethmapbox',
                    geojson: geojson,
                    locations: labels,
                    z: values,
                    featureidkey: 'properties.25_SECCION',
                    colorscale: [
                        [0, '#ffffff'],
                        [0.2, '#e8f5e9'],
                        [0.4, '#a8e063'],
                        [0.6, '#56ab2f'],
                        [0.8, '#267e28'],
                        [1, '#1b5e20'],
                    ],
                    marker: { opacity: 0.85, line: { width: 0.5, color: C.borderColor } },
                    colorbar: { title: 'Beneficiarios', thickness: 12, tickformat: ',d' },
                    hovertemplate: 'Sección %{location}: %{z:,d}<extra></extra>',
                };

                const traces = [traceMain];

                if (contourLon.length) {
                    traces.push({
                        type: 'scattermapbox',
                        mode: 'lines',
                        lon: contourLon,
                        lat: contourLat,
                        line: { color: '#ff5722', width: 2 },
                        hoverinfo: 'skip',
                        showlegend: false,
                    });
                }

                if (window.corregidoraContour) {
                    traces.push({
                        type: 'scattermapbox',
                        mode: 'lines',
                        lon: window.corregidoraContour.lon,
                        lat: window.corregidoraContour.lat,
                        line: { color: C.isLight ? '#111111' : '#ffffff', width: 2 },
                        hoverinfo: 'skip',
                        showlegend: false,
                    });
                }

                const layout = getLayout('Distribución de beneficiarios por sección electoral', {
                    mapbox: {
                        style: C.isLight ? 'carto-positron' : 'carto-darkmatter',
                        center: { lat: 20.55, lon: -100.45 },
                        zoom: 11,
                    },
                    margin: { t: 40, r: 10, b: 10, l: 10 },
                });

                Plotly.newPlot(containerMapaSE, traces, layout);
            })
            .catch(err => {
                console.error('Error cargando geojson electoral:', err);
            });
    }
});
