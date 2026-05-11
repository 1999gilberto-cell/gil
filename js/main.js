// ===== GAMEZONE LIVE — DeepAI API =====
// Conecta con DeepAI text-generator para noticias de gaming y tecnología

const DEEPAI_URL = 'https://api.deepai.org/api/text-generator';

// ── Categorías predefinidas ──
const CATEGORIES = [
    { label: '🎮 Consolas',  query: 'últimas noticias y novedades consolas PlayStation Xbox Nintendo 2025 2026 precios ofertas' },
    { label: '💻 PC Gaming', query: 'novedades PC gaming GPUs procesadores hardware gaming 2025 2026 RTX ofertas' },
    { label: '📱 Móviles',   query: 'últimas noticias celulares smartphones gaming móvil 2025 2026 precios nuevos modelos' },
    { label: '🔥 Ofertas',   query: 'mejores ofertas descuentos videojuegos hardware gaming 2025 2026' },
    { label: '🚀 Próximos',  query: 'próximos lanzamientos videojuegos tecnología gaming 2025 2026 anuncios' },
    { label: '⚡ Hardware',  query: 'novedades hardware tecnología PC componentes tarjetas gráficas 2025 2026' },
];

let activeCategory = null;
let isLoading = false;

const searchInput = document.getElementById('search-input');
const searchBtn   = document.getElementById('search-btn');
const statusEl    = document.getElementById('results-status');
const gridEl      = document.getElementById('results-grid');
const chipsEl     = document.getElementById('category-chips');

function buildChips() {
    if (!chipsEl) return;
    CATEGORIES.forEach((cat, i) => {
        const btn = document.createElement('button');
        btn.className = 'chip';
        btn.textContent = cat.label;
        btn.addEventListener('click', () => {
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = i;
            searchInput.value = '';
            fetchNews(cat.query, cat.label);
        });
        chipsEl.appendChild(btn);
    });
}

function buildPrompt(query) {
    const today = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });
    return `Eres el editor de tecnologia y gaming del portal GameZone Latinoamerica. Hoy es ${today}.

Genera informacion DETALLADA y REALISTA sobre: ${query}

Responde UNICAMENTE con un bloque JSON valido, sin texto antes ni despues, sin backticks:

{"items":[{"title":"Titulo llamativo max 75 chars","category":"PC|Consola|Movil|Hardware|Oferta|Lanzamiento","tag":"una_palabra","summary":"Resumen de 2-3 oraciones con datos tecnicos concretos y realistas.","price":"precio en USD si aplica o vacio","date":"fecha aproximada ej Mayo 2026","badge":"NEW|HOT|DEAL|TECH","highlight":"dato clave breve ej 9.4/10 o -60% o 16GB"}]}

Genera exactamente 6 items variados y detallados. Usa datos tecnicos realistas y actuales para el tema dado.`;
}

async function fetchNews(query, label) {
    if (isLoading) return;
    isLoading = true;
    searchBtn.disabled = true;
    setStatus('loading', `Consultando DeepAI: "${label || query}"...`);
    gridEl.innerHTML = '';

    const apiKey = (window.DEEPAI_API_KEY || '').trim();
    if (!apiKey) {
        setStatus('error', 'API Key de DeepAI no configurada — edita js/config.js');
        gridEl.innerHTML = emptyState('X', 'Agrega tu DeepAI API Key en js/config.js');
        isLoading = false; searchBtn.disabled = false; return;
    }

    try {
        const form = new FormData();
        form.append('text', buildPrompt(query));

        const res = await fetch(DEEPAI_URL, {
            method: 'POST',
            headers: { 'api-key': apiKey },
            body: form
        });

        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            throw new Error(`HTTP ${res.status}${errText ? ' - ' + errText.slice(0,100) : ''}`);
        }

        const data = await res.json();
        const raw  = (data.output || '').trim();
        if (!raw) throw new Error('Respuesta vacia de DeepAI');

        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('Formato de respuesta inesperado');

        const parsed = JSON.parse(jsonMatch[0]);
        if (!parsed.items || !parsed.items.length) throw new Error('Sin items en la respuesta');

        renderCards(parsed.items);
        setStatus('ok', parsed.items.length + ' resultados generados via DeepAI · ' + new Date().toLocaleTimeString('es-CO'));

    } catch (e) {
        console.error('DeepAI Error:', e);
        setStatus('error', 'Error: ' + e.message);
        gridEl.innerHTML = emptyState('X', 'ERROR: ' + e.message);
    } finally {
        isLoading = false;
        searchBtn.disabled = false;
    }
}

function renderCards(items) {
    gridEl.innerHTML = '';
    items.forEach((item, i) => {
        const badgeClass = { NEW:'badge-new', HOT:'badge-hot', DEAL:'badge-deal', TECH:'badge-tech' }[item.badge] || 'badge-new';
        const card = document.createElement('div');
        card.className = 'result-card';
        card.style.animationDelay = (i * 65) + 'ms';
        card.innerHTML =
            '<div class="rc-tag">' + escHtml(item.tag || 'gaming') + '</div>' +
            '<div class="rc-cat"><span class="rc-badge ' + badgeClass + '">' + escHtml(item.badge || 'NEW') + '</span>&nbsp;' + escHtml(item.category || 'Tecnologia') + '</div>' +
            '<h3 class="rc-title">' + escHtml(item.title) + '</h3>' +
            '<p class="rc-body">' + escHtml(item.summary) + '</p>' +
            '<div class="rc-footer">' +
            (item.price ? '<span class="rc-price">' + escHtml(item.price) + '</span>'
            : item.highlight ? '<span class="rc-price" style="color:var(--neon-cyan)">' + escHtml(item.highlight) + '</span>'
            : '<span></span>') +
            '<span class="rc-date">' + escHtml(item.date || '') + '</span></div>';
        gridEl.appendChild(card);
    });
}

function emptyState(icon, msg) {
    return '<div class="empty-state"><span class="empty-icon">' + icon + '</span>' +
        '<p class="empty-msg">// ' + escHtml(msg) + '</p>' +
        '<p class="empty-msg" style="margin-top:8px;color:var(--neon-cyan);font-size:.65rem;">DEEPAI.ORG · GAMEZONE LIVE</p></div>';
}

function setStatus(type, msg) {
    statusEl.className = 'results-status ' + type;
    statusEl.textContent = '// ' + msg;
}

function escHtml(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

searchBtn.addEventListener('click', () => {
    const q = searchInput.value.trim();
    if (!q) return;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    activeCategory = null;
    fetchNews(q, q);
});
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') searchBtn.click(); });

const observer = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
        if (entry.isIntersecting) setTimeout(() => entry.target.classList.add('visible'), i * 80);
    });
}, { threshold: 0.1 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
    navbar.style.background = window.scrollY > 40 ? 'rgba(2,5,9,0.99)' : 'rgba(2,5,9,0.94)';
});

const counterObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const tgt = parseInt(el.dataset.target);
        const sfx = el.dataset.suffix || '';
        let n = 0;
        const step = tgt / (1400 / 16);
        const timer = setInterval(() => {
            n += step;
            if (n >= tgt) { n = tgt; clearInterval(timer); }
            el.textContent = Math.floor(n).toLocaleString() + sfx;
        }, 16);
        counterObs.unobserve(el);
    });
});
document.querySelectorAll('.stat-n[data-target]').forEach(el => counterObs.observe(el));

const dateEl = document.getElementById('hero-date');
if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase();
}

document.addEventListener('DOMContentLoaded', () => {
    buildChips();
    setStatus('', 'Elige una categoria o escribe tu busqueda — powered by DeepAI');
    console.log('%c GAMEZONE LIVE ', 'background:#00f5ff;color:#020509;font-family:monospace;font-size:18px;font-weight:bold;padding:8px;');
    console.log('%c Apache Tomcat 11 · DeepAI API · Gaming Portal ', 'color:#ff0080;font-family:monospace;font-size:11px;');
});
