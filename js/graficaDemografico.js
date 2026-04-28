// ── GRAFICA_DEMOGRAFICO.JS ── DashboardProgramasSociales ──────────────────

document.addEventListener('datosListos', () => {
    if (window._programaActual === 'trazabilidad') return;
    if (window._tabActual !== 'demografico') return;
    const data = window.dashData || [];
    if (!data.length) return;

    const containerGenero = document.getElementById('demo-genero');
    const containerParidad = document.getElementById('demo-paridad');
    const containerPiramide = document.getElementById('demo-piramide');
    const containerApoyos = document.getElementById('demo-apoyos-beneficiario');

    // 1. Composición por género
    if (containerGenero) {
        const cuenta = contarPor(data, 'GENERO');
        const labels = Object.keys(cuenta);
        const values = Object.values(cuenta);
        const trace = {
            type: 'pie',
            labels: labels.map(l => l === 'MUJER' ? 'Mujer' : (l === 'HOMBRE' ? 'Hombre' : l)),
            values: values,
            hole: 0.45,
            marker: { colors: C.getPalette(labels.length) },
            textinfo: 'label+percent',
            textposition: 'outside',
            automargin: true,
            hovertemplate: '%{value:,d}<extra></extra>',
        };
        const layout = getLayout('Composición por género', { showlegend: false });
        Plotly.newPlot(containerGenero, [trace], layout);
    }

    // 2. Índice de paridad de género — gauge semicircular
    if (containerParidad) {
        const cuenta = contarPor(data, 'GENERO');
        const mujeres = cuenta['MUJER'] || 0;
        const hombres = cuenta['HOMBRE'] || 0;
        const ipg = hombres ? (mujeres / hombres) : 0;
        const gaugeBg = C.isLight ? '#e8e8e8' : '#2d1b2e';
        const trace = {
            type: 'indicator',
            mode: 'gauge+number+delta',
            value: ipg,
            number: { suffix: '', valueformat: '.3f', font: { size: 40, color: C.textColor } },
            delta: { reference: 1, valueformat: '.3f', increasing: { color: '#7bc11d' }, decreasing: { color: '#e74c3c' } },
            gauge: {
                axis: { range: [0, 2], tickvals: [0, 0.5, 1, 1.5, 2], tickwidth: 1, tickcolor: C.borderColor },
                bar: { color: '#7bc11d', thickness: 0.25 },
                bgcolor: 'rgba(0,0,0,0)',
                borderwidth: 0,
                steps: [
                    { range: [0, 0.8], color: gaugeBg },
                    { range: [0.8, 1.2], color: '#7bc11d' },
                    { range: [1.2, 2], color: gaugeBg },
                ],
                threshold: {
                    line: { color: C.textColor, width: 2 },
                    thickness: 0.8,
                    value: 1,
                },
            },
            domain: { x: [0, 1], y: [0, 0.85] },
        };
        const layout = getLayout('Índice de paridad de género', {
            margin: { t: 56, r: 24, b: 24, l: 24 },
        });
        Plotly.newPlot(containerParidad, [trace], layout);
    }

    // 3. Pirámide de edades
    if (containerPiramide) {
        const cuenta = contarPor(data, 'GRUPO_EDAD');
        const orden = ['0-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+'];
        const xM = orden.map(g => - (data.filter(r => r.GRUPO_EDAD === g && r.GENERO === 'HOMBRE').length));
        const xF = orden.map(g => data.filter(r => r.GRUPO_EDAD === g && r.GENERO === 'MUJER').length);
        const traceM = {
            type: 'bar',
            y: orden,
            x: xM,
            name: 'Hombre',
            orientation: 'h',
            marker: { color: C.paleta[0] },
            text: xM.map(v => fmt(Math.abs(v))),
            textposition: 'auto',
        };
        const traceF = {
            type: 'bar',
            y: orden,
            x: xF,
            name: 'Mujer',
            orientation: 'h',
            marker: { color: C.paleta[3] },
            text: xF.map(v => fmt(v)),
            textposition: 'auto',
        };
        const maxVal = Math.max(...xM.map(Math.abs), ...xF);
        const step = Math.ceil(maxVal / 3 / 500) * 500 || 500;
        const ticks = [];
        const tickLabels = [];
        for (let v = -Math.ceil(maxVal/step)*step; v <= Math.ceil(maxVal/step)*step; v += step) {
            ticks.push(v);
            tickLabels.push(fmt(Math.abs(v)));
        }
        const layout = getLayout('Pirámide de edades', {
            barmode: 'relative',
            xaxis: { title: 'Beneficiarios', tickvals: ticks, ticktext: tickLabels },
            yaxis: { title: '' },
        });
        Plotly.newPlot(containerPiramide, [traceM, traceF], layout);
    }

    // 4. Número de apoyos por beneficiario (histograma)
    if (containerApoyos) {
        const porCurp = {};
        data.forEach(r => { const c = r.CURP || 'SIN_CURP'; porCurp[c] = (porCurp[c] || 0) + 1; });
        const valores = Object.values(porCurp);
        const maxApoyos = Math.max(...valores, 1);
        const bins = Array.from({ length: maxApoyos + 1 }, (_, i) => i);
        const cuenta = bins.map(b => valores.filter(v => v === b).length);

        const trace = {
            type: 'bar',
            x: bins,
            y: cuenta,
            marker: { color: C.paleta[1] },
            text: cuenta.map(v => fmt(v)),
            textposition: 'auto',
        };
        const layout = getLayout('Número de apoyos por beneficiario', {
            xaxis: { title: 'Apoyos recibidos', dtick: 1 },
            yaxis: { title: 'Número de beneficiarios' },
        });
        Plotly.newPlot(containerApoyos, [trace], layout);
    }
});
