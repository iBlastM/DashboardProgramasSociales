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
        const trace = {
            type: 'bar',
            x: items.map(t => `Distrito ${fmt(t[0])}`),
            y: items.map(t => t[1]),
            marker: { color: C.getPalette(1) },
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
        const trace = {
            type: 'bar',
            x: items.map(t => `Distrito ${fmt(t[0])}`),
            y: items.map(t => t[1]),
            marker: { color: C.getPalette(1, 2) },
            text: items.map(t => fmt(t[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Beneficiarios por distrito local', {
            xaxis: { title: 'Distrito local' },
            yaxis: { title: 'Beneficiarios' },
        });
        Plotly.newPlot(containerDL, [trace], layout);
    }

    // 3. Mapa de secciones electorales (choroplethmapbox con SE_CORREGIDORA)
    if (containerMapaSE) {
        const campoSeccion = 'SEC_ELECT_2024';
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
        const trace = {
            type: 'choroplethmapbox',
            geojson: './GeoJsons/SE_CORREGIDORA.geojson',
            locations: labels,
            z: values,
            featureidkey: 'properties.24_SECCION',
            colorscale: 'Greens',
            marker: { opacity: 0.7, line: { width: 0.5, color: C.borderColor } },
            colorbar: { title: 'Beneficiarios', thickness: 12 },
            hovertemplate: 'Sección %{location}: %{z:,d}<extra></extra>',
        };
        const layout = getLayout('Distribución de beneficiarios por sección electoral', {
            mapbox: {
                style: C.isLight ? 'carto-positron' : 'carto-darkmatter',
                center: { lat: 20.55, lon: -100.45 },
                zoom: 11,
            },
            margin: { t: 40, r: 10, b: 10, l: 10 },
            annotations: [{
                x: 0.01, y: 0.99, xref: 'paper', yref: 'paper',
                text: '<b>Polígonos:</b> Secciones electorales',
                showarrow: false, font: { size: 11, color: C.textColor },
                bgcolor: C.isLight ? 'rgba(255,255,255,0.85)' : 'rgba(12,12,12,0.85)',
                bordercolor: C.borderColor, borderwidth: 1, borderpad: 4,
            }],
        });

        const contourTrace = window.corregidoraContour ? {
            type: 'scattermapbox',
            mode: 'lines',
            lon: window.corregidoraContour.lon,
            lat: window.corregidoraContour.lat,
            line: { color: C.isLight ? '#111111' : '#ffffff', width: 2 },
            hoverinfo: 'skip',
            showlegend: false,
        } : null;

        Plotly.newPlot(containerMapaSE, contourTrace ? [trace, contourTrace] : [trace], layout);
    }
});
