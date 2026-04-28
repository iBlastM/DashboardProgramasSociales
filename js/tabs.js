// ── TABS.JS ── DashboardProgramasSociales ──────────────────────────────────
// Navegación por programas vía dropdown en top-bar y pestañas internas de sección.

window.PROGRAMAS = [
    { id: 'todos',            label: 'Todos los programas' },
    { id: 'impermeabilizantes', label: 'Impermeabilizantes' },
    { id: 'calentadores',       label: 'Calentadores solares' },
    { id: 'tinacos',            label: 'Tinacos' },
    { id: 'cocina',             label: 'Cocina móvil' },
    { id: 'trazabilidad',       label: 'Trazabilidad' },
];

window.TABS_POR_PROGRAMA = {
    todos: [
        { id: 'demografico', label: 'Demográfico' },
        { id: 'territorial', label: 'Territorial' },
        { id: 'electoral',   label: 'Electoral' },
    ],
    impermeabilizantes: [
        { id: 'demografico', label: 'Demográfico' },
        { id: 'territorial', label: 'Territorial' },
        { id: 'electoral',   label: 'Electoral' },
    ],
    calentadores: [
        { id: 'demografico', label: 'Demográfico' },
        { id: 'territorial', label: 'Territorial' },
        { id: 'electoral',   label: 'Electoral' },
    ],
    tinacos: [
        { id: 'demografico', label: 'Demográfico' },
        { id: 'territorial', label: 'Territorial' },
        { id: 'electoral',   label: 'Electoral' },
    ],
    cocina: [
        { id: 'demografico', label: 'Demográfico' },
        { id: 'territorial', label: 'Territorial' },
        { id: 'electoral',   label: 'Electoral' },
    ],
};

window.PROGRAMA_A_FILTRO = {
    impermeabilizantes: 'IMPERMEABILIZANTES',
    calentadores:       'CALENTADORES SOLARES',
    tinacos:            'TINACOS',
    cocina:             'COCINA MOVIL',
};

window._programaActual = null;
window._tabActual = null;

function sincronizarFiltroPrograma(programaId) {
    const wrap = document.getElementById('ms-programa');
    if (!wrap) return;
    const map = window.PROGRAMA_A_FILTRO;
    const checkbox = wrap.querySelector('input[value="' + map[programaId] + '"]');
    if (checkbox) {
        wrap.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
        checkbox.checked = true;
        const btn = wrap.querySelector('.ms-btn');
        if (btn) {
            const label = checkbox.closest('label').textContent.trim();
            btn.querySelector('.ms-text').textContent = label;
        }
    }
}

function activarPrograma(programaId) {
    window._programaActual = programaId;
    const select = document.getElementById('programa-select');
    if (select && select.value !== programaId) select.value = programaId;

    // Mostrar/ocultar filtro de programa solo en trazabilidad
    const wrapProg = document.getElementById('ms-programa');
    if (wrapProg) {
        const grupo = wrapProg.closest('.filtro-grupo');
        if (grupo) {
            if (programaId === 'trazabilidad') {
                grupo.style.display = '';
            } else {
                grupo.style.display = 'none';
                wrapProg.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
            }
        }
    }

    // Sincronizar filtro de programa según selección del dropdown (solo si no es trazabilidad)
    const map = window.PROGRAMA_A_FILTRO;
    if (map[programaId]) {
        sincronizarFiltroPrograma(programaId);
    }

    // Actualizar filtros de año según el programa seleccionado
    if (typeof actualizarFiltroAnios === 'function') actualizarFiltroAnios();

    const tabsNav = document.getElementById('tabs-nav');
    const panels = document.getElementById('tab-panels');
    panels.innerHTML = '';

    if (programaId === 'trazabilidad') {
        if (tabsNav) tabsNav.style.display = 'none';

        const section = document.createElement('section');
        section.id = 'tab-trazabilidad';
        section.className = 'tab-section';
        panels.appendChild(section);
        window._tabActual = 'trazabilidad';

        fetch('partials/trazabilidad.html')
            .then(r => r.ok ? r.text() : '')
            .then(html => {
                section.innerHTML = html;
                window.dispatchEvent(new Event('resize'));
                if (typeof aplicarFiltros === 'function') aplicarFiltros();
            })
            .catch(() => { section.innerHTML = '<p>Error al cargar trazabilidad</p>'; });
    } else {
        if (tabsNav) tabsNav.style.display = '';

        const tabs = window.TABS_POR_PROGRAMA[programaId] || [];
        tabsNav.innerHTML = '';
        tabs.forEach((tab, i) => {
            const btn = document.createElement('button');
            btn.className = i === 0 ? 'tab-btn active' : 'tab-btn';
            btn.dataset.tab = tab.id;
            btn.textContent = tab.label;
            btn.addEventListener('click', () => activarTab(tab.id));
            tabsNav.appendChild(btn);
        });

        tabs.forEach((tab, i) => {
            const section = document.createElement('section');
            section.id = 'tab-' + tab.id;
            section.className = 'tab-section';
            section.hidden = i !== 0;
            const src = 'partials/' + tab.id + '.html';
            fetch(src)
                .then(r => r.ok ? r.text() : '')
                .then(html => {
                    section.innerHTML = html;
                    if (i === 0) {
                        window.dispatchEvent(new Event('resize'));
                        if (typeof aplicarFiltros === 'function') aplicarFiltros();
                    }
                })
                .catch(() => { section.innerHTML = '<p>Error al cargar ' + src + '</p>'; });
            panels.appendChild(section);
        });

        if (tabs.length) {
            activarTab(tabs[0].id);
        }
    }
}

function activarTab(tabId) {
    window._tabActual = tabId;
    document.querySelectorAll('.tab-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.tab === tabId)
    );
    document.querySelectorAll('.tab-section').forEach(s => {
        s.hidden = s.id !== 'tab-' + tabId;
    });
    setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
        const activeSection = document.getElementById('tab-' + tabId);
        if (activeSection && window.Plotly) {
            activeSection.querySelectorAll('.js-plotly-plot').forEach(gd => {
                Plotly.Plots.resize(gd);
            });
        }
        if (window.dashDataFull && window.dashDataFull.length) {
            document.dispatchEvent(new Event('datosListos'));
        }
    }, 80);
}

document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('programa-select');
    if (select) {
        select.addEventListener('change', (e) => activarPrograma(e.target.value));
    }
    activarPrograma('todos');
});
