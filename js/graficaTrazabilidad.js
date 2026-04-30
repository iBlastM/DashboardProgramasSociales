// ── GRAFICA_TRAZABILIDAD.JS ── DashboardProgramasSociales ─────────────────
// Calcula métricas de trazabilidad desde window.dashData para respetar filtros activos.

document.addEventListener('datosListos', () => {
    if (window._programaActual !== 'trazabilidad') return;
    if (window._tabActual !== 'trazabilidad') return;

    const data = window.dashData || [];
    if (!data.length) return;

    // ── Recalcular métricas desde datos filtrados ──────────────────────────
    const curpConteo = {};
    const curpAnios = {};
    const curpPrimerAnio = {};
    const curpUltimoAnio = {};
    const curpColonia = {};
    const curpSeccion = {};

    data.forEach(r => {
        const curp = r.CURP;
        if (!curp) return;

        curpConteo[curp] = (curpConteo[curp] || 0) + 1;

        const anio = r.ANIO_BASE;
        if (anio != null) {
            if (!curpAnios[curp]) curpAnios[curp] = new Set();
            curpAnios[curp].add(anio);
            if (curpPrimerAnio[curp] == null || anio < curpPrimerAnio[curp]) curpPrimerAnio[curp] = anio;
            if (curpUltimoAnio[curp] == null || anio > curpUltimoAnio[curp]) curpUltimoAnio[curp] = anio;
        }

        const col = r.COLONIA;
        if (col && col !== 'Sin dato') {
            if (!curpColonia[curp]) curpColonia[curp] = {};
            curpColonia[curp][col] = (curpColonia[curp][col] || 0) + 1;
        }

        const sec = r.SEC_ELECT_2024;
        if (sec != null) {
            if (!curpSeccion[curp]) curpSeccion[curp] = {};
            curpSeccion[curp][sec] = (curpSeccion[curp][sec] || 0) + 1;
        }
    });

    const totalCurps = Object.keys(curpConteo).length;
    const totalApoyos = data.length;

    // 1. Tasa de recurrencia global
    const recurrentes = Object.values(curpConteo).filter(c => c > 1).length;
    const tasaRecurrencia = totalCurps ? (recurrentes / totalCurps * 100) : 0;
    const elRec = document.getElementById('traz-recurrencia');
    if (elRec) elRec.textContent = tasaRecurrencia.toLocaleString('es-MX', { maximumFractionDigits: 2 }) + '%';

    // 2. Índice de intensidad
    const intensidad = totalCurps ? (totalApoyos / totalCurps) : 0;
    const elInt = document.getElementById('traz-intensidad');
    if (elInt) elInt.textContent = intensidad.toLocaleString('es-MX', { maximumFractionDigits: 2 });

    // 3. Churn / abandono 2020
    let churn = 0;
    Object.entries(curpPrimerAnio).forEach(([curp, primer]) => {
        const ultimo = curpUltimoAnio[curp];
        if (primer === 2020 && ultimo === 2020) churn += 1;
    });
    const elChurn = document.getElementById('traz-churn');
    if (elChurn) elChurn.textContent = fmt(churn);

    // 4. Pareto: % de apoyos en top 20% de CURPs
    const conteos = Object.values(curpConteo).sort((a, b) => b - a);
    const total = conteos.reduce((a, b) => a + b, 0);
    const top20pct = Math.max(1, Math.floor(conteos.length * 0.2));
    const sumTop20 = conteos.slice(0, top20pct).reduce((a, b) => a + b, 0);
    const pareto = total ? (sumTop20 / total * 100) : 0;
    const elPareto = document.getElementById('traz-pareto');
    if (elPareto) elPareto.textContent = pareto.toLocaleString('es-MX', { maximumFractionDigits: 1 }) + '%';

    // 5. Top CURP con más beneficios
    const containerTopCurp = document.getElementById('traz-top-curp');
    function renderTopCurp(n = 15) {
        if (!containerTopCurp) return;
        const items = Object.entries(curpConteo).sort((a, b) => b[1] - a[1]).slice(0, n);
        const colors = items.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: items.map(i => i[1]),
            y: items.map(i => i[0]),
            orientation: 'h',
            marker: { color: colors },
            text: items.map(i => fmt(i[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Top CURP con mayor número de beneficios', {
            xaxis: { title: 'Apoyos recibidos' },
            yaxis: { autorange: 'reversed', automargin: true },
            margin: { t: 48, r: 60, b: 40, l: 160 },
        });
        Plotly.newPlot(containerTopCurp, [trace], layout);
        containerTopCurp._renderTop = renderTopCurp;
    }
    renderTopCurp(15);

    // 6. Pareto chart — curva acumulada suavizada
    const containerPareto = document.getElementById('traz-pareto-chart');
    if (containerPareto) {
        const sorted = Object.values(curpConteo).sort((a, b) => b - a);
        const n = sorted.length;
        const maxPoints = 500;
        const samplePctPop = [];
        const samplePctApoyos = [];
        let acum = 0;
        for (let i = 0; i < n; i++) {
            acum += sorted[i];
            if (i % Math.max(1, Math.floor(n / maxPoints)) === 0 || i === n - 1) {
                samplePctPop.push(((i + 1) / n * 100));
                samplePctApoyos.push(total ? (acum / total * 100) : 0);
            }
        }

        const trace = {
            type: 'scatter',
            x: samplePctPop,
            y: samplePctApoyos,
            mode: 'lines',
            fill: 'tozeroy',
            line: { color: C.paleta[0], width: 2, shape: 'spline' },
            fillcolor: 'rgba(123,193,29,0.15)',
            name: '% acumulado de apoyos',
            hovertemplate: '%{x:.1f}% de los beneficiarios acumulan %{y:.1f}% de los apoyos<extra></extra>',
        };

        const ref80 = {
            type: 'scatter',
            x: [0, 100],
            y: [0, 100],
            mode: 'lines',
            line: { color: C.isLight ? 'rgba(15,23,42,0.25)' : 'rgba(255,255,255,0.25)', width: 1, dash: 'dash' },
            name: 'Distribución perfectamente uniforme',
            hoverinfo: 'skip',
        };

        const layout = getLayout('Concentración de beneficios (Pareto)', {
            xaxis: { title: '% de beneficiarios (de mayor a menor número de apoyos)', ticksuffix: '%', range: [0, 100] },
            yaxis: { title: '% acumulado de apoyos', ticksuffix: '%', range: [0, 105] },
            showlegend: true,
        });
        Plotly.newPlot(containerPareto, [trace, ref80], layout);
    }

    // 7. Top colonias con mayor número de beneficiarios reincidentes
    const containerTopColRei = document.getElementById('traz-top-colonias-rei');
    function renderTopColRei(n = 10) {
        if (!containerTopColRei) return;
        const coloniaRei = {};
        Object.entries(curpColonia).forEach(([curp, cols]) => {
            if ((curpConteo[curp] || 0) > 1) {
                Object.entries(cols).forEach(([col, c]) => {
                    coloniaRei[col] = (coloniaRei[col] || 0) + c;
                });
            }
        });
        const items = sortedDesc(coloniaRei).slice(0, n);
        const colors = items.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: items.map(i => i[1]),
            y: items.map(i => formatDisplayText(i[0])),
            orientation: 'h',
            marker: { color: colors },
            text: items.map(i => fmt(i[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Top colonias con mayor número de beneficiarios reincidentes', {
            xaxis: { title: 'Apoyos a reincidentes' },
            yaxis: { autorange: 'reversed', automargin: true },
            margin: { t: 48, r: 60, b: 40, l: 200 },
        });
        Plotly.newPlot(containerTopColRei, [trace], layout);
        containerTopColRei._renderTop = renderTopColRei;
    }
    renderTopColRei(10);

    // 8. Top secciones con mayor número de beneficiarios reincidentes
    const containerTopSecRei = document.getElementById('traz-top-secciones-rei');
    function renderTopSecRei(n = 10) {
        if (!containerTopSecRei) return;
        const secRei = {};
        Object.entries(curpSeccion).forEach(([curp, secs]) => {
            if ((curpConteo[curp] || 0) > 1) {
                Object.entries(secs).forEach(([sec, c]) => {
                    secRei[sec] = (secRei[sec] || 0) + c;
                });
            }
        });
        const items = sortedDesc(secRei).slice(0, n);
        const colors = items.map((_, i) => i === 0 ? C.paleta[0] : C.paleta[6]);
        const trace = {
            type: 'bar',
            x: items.map(i => i[1]),
            y: items.map(i => 'Sección ' + fmt(i[0])),
            orientation: 'h',
            marker: { color: colors },
            text: items.map(i => fmt(i[1])),
            textposition: 'auto',
        };
        const layout = getLayout('Top secciones electorales con mayor número de beneficiarios reincidentes', {
            xaxis: { title: 'Apoyos a reincidentes' },
            yaxis: { autorange: 'reversed', automargin: true },
            margin: { t: 48, r: 60, b: 40, l: 160 },
        });
        Plotly.newPlot(containerTopSecRei, [trace], layout);
        containerTopSecRei._renderTop = renderTopSecRei;
    }
    renderTopSecRei(10);
});
