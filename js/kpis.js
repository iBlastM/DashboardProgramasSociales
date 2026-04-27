// ── KPIS.JS ── DashboardProgramasSociales ──────────────────────────────────

document.addEventListener('datosListos', () => {
    const data = window.dashData || [];
    const totalApoyos = data.length;
    const curpsUnicos = new Set(data.map(r => r.CURP).filter(Boolean)).size;
    const promApoyos = curpsUnicos ? (totalApoyos / curpsUnicos) : 0;
    const edades = data.map(r => r.EDAD).filter(v => v > 0);
    const edadProm = edades.length ? (edades.reduce((a, b) => a + b, 0) / edades.length) : 0;
    const mujeres = data.filter(r => r.GENERO === 'MUJER').length;
    const hombres = data.filter(r => r.GENERO === 'HOMBRE').length;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set('kpi-total-apoyos-val', fmt(totalApoyos));
    set('kpi-total-val', fmt(curpsUnicos));
    set('kpi-prom-apoyos-val', promApoyos.toLocaleString('es-MX', { maximumFractionDigits: 2 }));
    set('kpi-edad-val', edadProm.toLocaleString('es-MX', { maximumFractionDigits: 1 }));
    set('kpi-mujeres-val', fmt(mujeres));
    set('kpi-hombres-val', fmt(hombres));
});
