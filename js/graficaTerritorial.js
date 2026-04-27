// ── GRAFICA_TERRITORIAL.JS ── DashboardProgramasSociales ───────────────────

document.addEventListener('datosListos', () => {
    if (window._programaActual === 'trazabilidad') return;
    if (window._tabActual !== 'territorial') return;
    const data = window.dashData || [];
    if (!data.length) return;

    const containerTopDel = document.getElementById('territorial-top-delegaciones');
    const containerDistDel = document.getElementById('territorial-dist-delegaciones');
    const containerTopCol = document.getElementById('territorial-top-colonias');
    const containerMapaCol = document.getElementById('territorial-mapa-colonias');
    const containerMapaRezago = document.getElementById('territorial-mapa-rezago');

    // 1. Top delegaciones
    function renderTopDelegaciones(n = 10) {
        if (!containerTopDel) return;
        const cuenta = contarPor(data, 'DELEGACION');
        const top = sortedDesc(cuenta).slice(0, n);
        const colors = top.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: top.map(t => t[1]),
            y: top.map(t => formatDisplayText(t[0])),
            orientation: 'h',
            marker: { color: colors },
            text: top.map(t => fmt(t[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Top delegaciones con mayor número de beneficiarios', {
            xaxis: { title: 'Beneficiarios' },
            yaxis: { autorange: 'reversed' },
            margin: { l: 180 },
        });
        Plotly.newPlot(containerTopDel, [trace], layout);
        containerTopDel._renderTop = renderTopDelegaciones;
    }
    renderTopDelegaciones(10);

    // 2. Distribución por delegación (treemap)
    if (containerDistDel) {
        const cuenta = contarPor(data, 'DELEGACION');
        const total = Object.values(cuenta).reduce((a, b) => a + b, 0);
        const items = Object.entries(cuenta).sort((a, b) => b[1] - a[1]);
        const otros = items.filter(([_, v]) => (v / total * 100) < 1);
        const principales = items.filter(([_, v]) => (v / total * 100) >= 1);

        let labels = principales.map(([k]) => formatDisplayText(k));
        let values = principales.map(([_, v]) => v);

        if (otros.length) {
            labels.push('Otro');
            values.push(otros.reduce((a, [_, v]) => a + v, 0));
        }

        const parents = labels.map(() => '');
        const trace = {
            type: 'treemap',
            labels: labels,
            values: values,
            parents: parents,
            textinfo: 'label+value+percent parent',
            marker: { colors: C.getPalette(labels.length) },
            branchvalues: 'total',
        };
        const layout = getLayout('Distribución de beneficiarios por delegación');
        Plotly.newPlot(containerDistDel, [trace], layout);
    }

    // 3. Top colonias
    function renderTopColonias(n = 10) {
        if (!containerTopCol) return;
        const cuenta = contarPor(data, 'COLONIA');
        const top = sortedDesc(cuenta).slice(0, n);
        const colors = top.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: top.map(t => t[1]),
            y: top.map(t => formatDisplayText(t[0])),
            orientation: 'h',
            marker: { color: colors },
            text: top.map(t => fmt(t[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Top colonias con mayor número de beneficiarios', {
            xaxis: { title: 'Beneficiarios' },
            yaxis: { autorange: 'reversed' },
            margin: { l: 200 },
        });
        Plotly.newPlot(containerTopCol, [trace], layout);
        containerTopCol._renderTop = renderTopColonias;
    }
    renderTopColonias(10);

    const contourTrace = window.corregidoraContour ? {
        type: 'scattermapbox',
        mode: 'lines',
        lon: window.corregidoraContour.lon,
        lat: window.corregidoraContour.lat,
        line: { color: C.isLight ? '#111111' : '#ffffff', width: 2 },
        hoverinfo: 'skip',
        showlegend: false,
    } : null;

    // 4. Mapa de colonias (choroplethmapbox)
    if (containerMapaCol) {
        const cuenta = contarPor(data, 'COLONIA');
        const labels = Object.keys(cuenta);
        const values = Object.values(cuenta);
        const trace = {
            type: 'choroplethmapbox',
            geojson: './GeoJsons/COL_LOC_EDO_QRO.geojson',
            locations: labels,
            z: values,
            featureidkey: 'properties.NOM_COL',
            colorscale: 'Greens',
            marker: { opacity: 0.7, line: { width: 0.5, color: C.borderColor } },
            colorbar: { title: 'Beneficiarios', thickness: 12 },
            text: labels.map(formatDisplayText),
            hovertemplate: '%{text}: %{z:,d}<extra></extra>',
        };
        const layout = getLayout('Distribución de beneficiarios por colonia', {
            mapbox: {
                style: C.isLight ? 'carto-positron' : 'carto-darkmatter',
                center: { lat: 20.55, lon: -100.45 },
                zoom: 11,
            },
            margin: { t: 40, r: 10, b: 10, l: 10 },
            annotations: [{
                x: 0.01, y: 0.99, xref: 'paper', yref: 'paper',
                text: '<b>Polígonos:</b> Colonias',
                showarrow: false, font: { size: 11, color: C.textColor },
                bgcolor: C.isLight ? 'rgba(255,255,255,0.85)' : 'rgba(12,12,12,0.85)',
                bordercolor: C.borderColor, borderwidth: 1, borderpad: 4,
            }],
        });
        Plotly.newPlot(containerMapaCol, contourTrace ? [trace, contourTrace] : [trace], layout);
    }

    // 5. Mapa de rezago social (choropleth por colonia) + beneficiarios superpuestos
    if (containerMapaRezago) {
        fetch('./GeoJsons/REZAGO_SOCIAL.geojson')
            .then(r => r.ok ? r.json() : null)
            .then(geoRezago => {
                if (!geoRezago) return;

                const rezMap = {};
                const labelsRez = [];
                const valuesRez = [];
                geoRezago.features.forEach(f => {
                    const col = f.properties.NOM_COL;
                    const rez = f.properties.REZ_SOC || 'SIN';
                    rezMap[col] = rez;
                    labelsRez.push(col);
                    const val = rez === 'MUY BAJO' ? 1 : rez === 'BAJO' ? 2 : rez === 'MEDIO' ? 3 : 0;
                    valuesRez.push(val);
                });

                const rezagoTrace = {
                    type: 'choroplethmapbox',
                    geojson: geoRezago,
                    locations: labelsRez,
                    z: valuesRez,
                    featureidkey: 'properties.NOM_COL',
                    colorscale: [
                        [0, '#555555'],
                        [0.16, '#555555'],
                        [0.17, '#a8e063'],
                        [0.49, '#a8e063'],
                        [0.50, '#7bc11d'],
                        [0.82, '#7bc11d'],
                        [0.83, '#267e28'],
                        [1, '#267e28'],
                    ],
                    zmin: 0,
                    zmax: 3,
                    showscale: false,
                    marker: { opacity: 0.55, line: { width: 0.3, color: C.borderColor } },
                    hovertemplate: '%{text}<extra></extra>',
                    text: labelsRez.map(c => {
                        const r = rezMap[c] || 'Sin dato';
                        return `${formatDisplayText(c)}<br>Rezago social: ${r}`;
                    }),
                };

                const puntos = data.filter(r => r.LAT != null && r.LON != null);
                const benefTrace = {
                    type: 'scattermapbox',
                    lat: puntos.map(r => r.LAT),
                    lon: puntos.map(r => r.LON),
                    mode: 'markers',
                    marker: { size: 5, color: '#ffeb3b', opacity: 0.85, line: { width: 0.5, color: '#111' } },
                    text: puntos.map(r => `${formatDisplayText(r.COLONIA)}<br>${formatDisplayText(r.DELEGACION)}`),
                    hoverinfo: 'text',
                    showlegend: false,
                };

                const layout = getLayout('Cruce con índice de rezago social', {
                    mapbox: {
                        style: C.isLight ? 'carto-positron' : 'carto-darkmatter',
                        center: { lat: 20.55, lon: -100.45 },
                        zoom: 11,
                    },
                    margin: { t: 40, r: 10, b: 10, l: 10 },
                    showlegend: false,
                });

                const traces = [rezagoTrace, benefTrace];
                if (contourTrace) traces.push(contourTrace);
                Plotly.newPlot(containerMapaRezago, traces, layout);
            })
            .catch(err => {
                console.error('Error cargando rezago social:', err);
                containerMapaRezago.innerHTML = '<p style="text-align:center;padding:2rem;">No se pudo cargar la capa de rezago social.</p>';
            });
    }
});
