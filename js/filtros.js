// ── FILTROS.JS ── DashboardProgramasSociales ────────────────────────────────

const MUNICIPIOS_FIJOS = ['CORREGIDORA', 'EL MARQUES', 'HUIMILPAN', 'QUERETARO'];

function getCheckedValues(container) {
    if (!container) return [];
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
}

function setTextButton(btn, values, allLabel) {
    if (!btn) return;
    const span = btn.querySelector('.ms-text');
    if (!span) return;
    if (values.length === 0) span.textContent = allLabel;
    else if (values.length === 1) span.textContent = values[0];
    else span.textContent = values.length + ' seleccionados';
}

function aplicarFiltros() {
    if (!window.dashDataFull || !window.dashDataFull.length) return;

    const anioSel = getCheckedValues(document.querySelector('#ms-anio .ms-panel'));
    const generoSel = getCheckedValues(document.querySelector('#ms-genero .ms-panel'));
    const delegacionSel = getCheckedValues(document.querySelector('#ms-delegacion .ms-panel'));
    const coloniaSel = getCheckedValues(document.querySelector('#ms-colonia .ms-panel'));

    setTextButton(document.querySelector('#ms-anio .ms-btn'), anioSel, 'Todos');
    setTextButton(document.querySelector('#ms-genero .ms-btn'), generoSel, 'Todos');
    setTextButton(document.querySelector('#ms-delegacion .ms-btn'), delegacionSel, 'Todas');
    setTextButton(document.querySelector('#ms-colonia .ms-btn'), coloniaSel, 'Todas');

    let data = window.dashDataFull || [];

    // Filtrar por programa según la selección del dropdown superior
    const programaId = window._programaActual;
    const map = window.PROGRAMA_A_FILTRO;
    if (programaId && map[programaId]) {
        data = data.filter(r => r.PROGRAMA === map[programaId]);
    } else if (programaId === 'trazabilidad') {
        // trazabilidad usa todos los programas (sin filtro de programa)
    }

    if (anioSel.length) {
        data = data.filter(r => anioSel.includes(String(r.ANIO_BASE || '')));
    }
    if (generoSel.length) {
        data = data.filter(r => generoSel.includes(r.GENERO));
    }
    if (delegacionSel.length) {
        data = data.filter(r => delegacionSel.includes(r.DELEGACION));
    }
    if (coloniaSel.length) {
        data = data.filter(r => coloniaSel.includes(r.COLONIA));
    }

    window.dashData = data;
    document.dispatchEvent(new Event('datosListos'));
}

function actualizarFiltroAnios() {
    const wrap = document.getElementById('ms-anio');
    if (!wrap) return;
    const panel = wrap.querySelector('.ms-panel');
    const btn = wrap.querySelector('.ms-btn');
    if (!panel) return;

    const programaId = window._programaActual;
    const map = window.PROGRAMA_A_FILTRO;
    let aniosDisponibles = [];
    if (programaId === 'trazabilidad') {
        aniosDisponibles = window.aniosTodos || [];
    } else if (programaId && map[programaId] && window.aniosPorPrograma) {
        aniosDisponibles = window.aniosPorPrograma[map[programaId]] || [];
    }

    // Guardar selección actual
    const seleccionados = getCheckedValues(panel);

    // Reconstruir panel
    panel.innerHTML = '';
    aniosDisponibles.forEach(anio => {
        const label = document.createElement('label');
        label.className = 'ms-opt';
        label.innerHTML = `<input type="checkbox" value="${anio}"> ${anio}`;
        label.querySelector('input').addEventListener('change', aplicarFiltros);
        panel.appendChild(label);
    });

    // Restaurar selección solo si el año sigue disponible
    if (seleccionados.length) {
        const disponiblesSet = new Set(aniosDisponibles);
        const aunValidos = seleccionados.filter(a => disponiblesSet.has(a));
        panel.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = aunValidos.includes(cb.value);
        });
        setTextButton(btn, aunValidos, 'Todos');
    } else {
        setTextButton(btn, [], 'Todos');
    }
}

function poblarDelegaciones() {
    const panel = document.querySelector('#ms-delegacion .ms-panel');
    if (!panel || panel.children.length) return;
    const data = window.dashDataFull || [];
    const delegaciones = [...new Set(data.map(r => r.DELEGACION).filter(Boolean))].sort();
    delegaciones.forEach(d => {
        const label = document.createElement('label');
        label.className = 'ms-opt';
        label.innerHTML = `<input type="checkbox" value="${escapeHtml(d)}"> ${escapeHtml(d)}`;
        label.querySelector('input').addEventListener('change', aplicarFiltros);
        panel.appendChild(label);
    });
}

function poblarColonias() {
    const checkboxes = document.querySelector('#ms-colonia .ms-checkboxes');
    if (!checkboxes || checkboxes.children.length) return;
    const data = window.dashDataFull || [];
    const colonias = [...new Set(data.map(r => r.COLONIA).filter(Boolean))].sort();
    colonias.forEach(c => {
        const label = document.createElement('label');
        label.className = 'ms-opt';
        label.innerHTML = `<input type="checkbox" value="${escapeHtml(c)}"> ${escapeHtml(c)}`;
        label.querySelector('input').addEventListener('change', aplicarFiltros);
        checkboxes.appendChild(label);
    });

    const search = document.getElementById('colonia-search');
    if (search) {
        search.addEventListener('input', () => {
            const q = search.value.trim().toLowerCase();
            checkboxes.querySelectorAll('.ms-opt').forEach(opt => {
                opt.style.display = opt.textContent.toLowerCase().includes(q) ? '' : 'none';
            });
        });
    }
}

function initFiltros() {
    // Género
    const wrapGen = document.getElementById('ms-genero');
    if (wrapGen) {
        const btn = wrapGen.querySelector('.ms-btn');
        const panel = wrapGen.querySelector('.ms-panel');
        btn.addEventListener('click', () => {
            const open = !panel.hidden;
            document.querySelectorAll('.ms-panel').forEach(p => p.hidden = true);
            panel.hidden = open;
        });
        panel.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', aplicarFiltros);
        });
    }

    // Año (se actualiza dinámicamente según programa)
    const wrapAnio = document.getElementById('ms-anio');
    if (wrapAnio) {
        const btn = wrapAnio.querySelector('.ms-btn');
        const panel = wrapAnio.querySelector('.ms-panel');
        btn.addEventListener('click', () => {
            const open = !panel.hidden;
            document.querySelectorAll('.ms-panel').forEach(p => p.hidden = true);
            panel.hidden = open;
        });
    }

    // Delegación
    const wrapDel = document.getElementById('ms-delegacion');
    if (wrapDel) {
        const btn = wrapDel.querySelector('.ms-btn');
        const panel = wrapDel.querySelector('.ms-panel');
        btn.addEventListener('click', () => {
            const open = !panel.hidden;
            document.querySelectorAll('.ms-panel').forEach(p => p.hidden = true);
            panel.hidden = open;
        });
    }

    // Colonia
    const wrapCol = document.getElementById('ms-colonia');
    if (wrapCol) {
        const btn = wrapCol.querySelector('.ms-btn');
        const panel = wrapCol.querySelector('.ms-panel');
        btn.addEventListener('click', () => {
            const open = !panel.hidden;
            document.querySelectorAll('.ms-panel').forEach(p => p.hidden = true);
            panel.hidden = open;
        });
    }

    document.getElementById('filtro-limpiar').addEventListener('click', () => {
        document.querySelectorAll('.ms-panel input[type="checkbox"]').forEach(cb => cb.checked = false);
        aplicarFiltros();
    });

    document.addEventListener('click', e => {
        if (!e.target.closest('.ms-wrap')) {
            document.querySelectorAll('.ms-panel').forEach(p => p.hidden = true);
        }
    });

    // Poblar listas dinámicas una vez que los datos estén listos
    document.addEventListener('datosListos', () => {
        poblarDelegaciones();
        poblarColonias();
    }, { once: true });
}

initFiltros();
