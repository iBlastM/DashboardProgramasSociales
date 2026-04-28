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

    const contornoTrace = window.corregidoraContour ? {
        type: 'scattermapbox',
        mode: 'lines',
        lon: window.corregidoraContour.lon,
        lat: window.corregidoraContour.lat,
        line: { color: C.isLight ? '#111111' : '#ffffff', width: 2 },
        hoverinfo: 'skip',
        showlegend: false,
    } : null;

    // Colormap invertida: blanco = menor valor
    const colorScaleInv = [
        [0, '#ffffff'],
        [0.2, '#e8f5e9'],
        [0.4, '#a8e063'],
        [0.6, '#56ab2f'],
        [0.8, '#267e28'],
        [1, '#1b5e20'],
    ];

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
            yaxis: { autorange: 'reversed', automargin: true },
            margin: { t: 48, r: 60, b: 40, l: 200 },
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
            yaxis: { autorange: 'reversed', automargin: true },
            margin: { t: 48, r: 60, b: 40, l: 220 },
        });
        Plotly.newPlot(containerTopCol, [trace], layout);
        containerTopCol._renderTop = renderTopColonias;
    }
    renderTopColonias(10);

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
            colorscale: colorScaleInv,
            marker: { opacity: 0.85, line: { width: 0.5, color: C.borderColor } },
            colorbar: { title: 'Beneficiarios', thickness: 12, tickformat: ',d' },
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
        });
        Plotly.newPlot(containerMapaCol, contornoTrace ? [trace, contornoTrace] : [trace], layout);
    }

    // 5. Mapa de rezago social + beneficiarios + contorno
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
                    const valMap = { 'MUY BAJO': 0, 'BAJO': 1, 'MEDIO': 2, 'ALTO': 3, 'MUY ALTO': 4, 'SIN': -1 };
                    valuesRez.push(valMap[rez] ?? -1);
                });

                const rezagoTrace = {
                    type: 'choroplethmapbox',
                    geojson: geoRezago,
                    locations: labelsRez,
                    z: valuesRez,
                    featureidkey: 'properties.NOM_COL',
                    zmin: 0,
                    zmax: 4,
                    colorscale: [
                        [0,   'rgb(253,245,188)'],
                        [0.2, 'rgb(253,245,188)'],
                        [0.2, 'rgb(250,221,162)'],
                        [0.4, 'rgb(250,221,162)'],
                        [0.4, 'rgb(237,143,123)'],
                        [0.6, 'rgb(237,143,123)'],
                        [0.6, 'rgb(226,117,125)'],
                        [0.8, 'rgb(226,117,125)'],
                        [0.8, 'rgb(210,93,131)'],
                        [1,   'rgb(210,93,131)'],
                    ],
                    showscale: false,
                    marker: { opacity: 0.8, line: { width: 0.3, color: C.borderColor } },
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

                const legendText = '<b>Rezago social</b><br>' +
                    '<span style="color:#d25d83">&#9632;</span> Muy alto<br>' +
                    '<span style="color:#e2757d">&#9632;</span> Alto<br>' +
                    '<span style="color:#ed8f7b">&#9632;</span> Medio<br>' +
                    '<span style="color:#fadda2">&#9632;</span> Bajo<br>' +
                    '<span style="color:#fdf5bc">&#9632;</span> Muy bajo<br>' +
                    '<span style="color:#555555">&#9632;</span> Sin dato';

                const layout = getLayout('Cruce con índice de rezago social', {
                    mapbox: {
                        style: C.isLight ? 'carto-positron' : 'carto-darkmatter',
                        center: { lat: 20.55, lon: -100.45 },
                        zoom: 11,
                    },
                    margin: { t: 40, r: 10, b: 10, l: 10 },
                    showlegend: false,
                    annotations: [{
                        x: 0.01, y: 0.01, xref: 'paper', yref: 'paper',
                        text: legendText,
                        showarrow: false,
                        font: { size: 12, color: C.textColor, family: C.fuente },
                        bgcolor: C.isLight ? 'rgba(255,255,255,0.92)' : 'rgba(12,12,12,0.85)',
                        bordercolor: C.borderColor,
                        borderwidth: 1,
                        borderpad: 6,
                        align: 'left',
                    }],
                });

                const traces = [rezagoTrace, benefTrace];
                if (contornoTrace) traces.push(contornoTrace);
                Plotly.newPlot(containerMapaRezago, traces, layout);
            })
            .catch(err => {
                console.error('Error cargando rezago social:', err);
                containerMapaRezago.innerHTML = '<p style="text-align:center;padding:2rem;">No se pudo cargar la capa de rezago social.</p>';
            });
    }
});
