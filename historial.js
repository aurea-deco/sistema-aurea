const urlAppsScript = "https://script.google.com/macros/s/AKfycbxC4Q2rPVwBMbdBdEhQVCIjPm_YxPucKJ6eS0fcKL1we734KNuCusPWzWnydWcyyP4Nyw/exec"; 

const COLORES = [
  [/ingresado/i, '#333'], [/PDF/i, '#0d6efd'], [/confirm/i, '#198754'], [/DXF/i, '#6f42c1'],
  [/Paso de producci/i, '#dc3545'], [/terminada/i, '#dc3545'], [/Despachado|local/i, '#0dcaf0'],
  [/eliminado/i, '#b00020'], [/archivado/i, '#6c757d'], [/editado|Observaci/i, '#d4af37']
];
const colorDe = ev => (COLORES.find(c => c[0].test(ev)) || [0, '#8c5642'])[1];

function dur(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return 'al instante';
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60);
  if (h < 48) return h + ' h ' + (m % 60 ? (m % 60) + ' min' : '');
  return Math.floor(h / 24) + ' días ' + (h % 24) + ' h';
}
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
function fmt(d) { return d.toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }

async function cargar(id) {
  const out = document.getElementById('resultado');
  out.replaceChildren(el('p', 'vacio', 'Buscando… ⏳'));
  try {
    const r = await fetch(urlAppsScript + '?accion=eventos' + (id ? '&id=' + encodeURIComponent(id) : '&limite=60'));
    const j = await r.json();
    const evs = (j.eventos || []).map(e => Object.assign(e, { d: new Date(e.fecha) })).filter(e => !isNaN(e.d));
    out.replaceChildren();
    if (!evs.length) { out.appendChild(el('p', 'vacio', id ? 'No hay historial para ' + id + '. Solo se registran los movimientos hechos desde que se activó el nuevo script.' : 'Todavía no hay movimientos registrados.')); return; }
    if (id) {
      const total = evs[evs.length - 1].d - evs[0].d;
      const res = el('div', 'resumen');
      [['Pedido', id], ['Eventos', evs.length], ['Tiempo desde el ingreso', dur(total)], ['Estado actual', evs[evs.length - 1].estado || '-']].forEach(([k, v]) => {
        const b = el('div', 'dato'); b.appendChild(el('small', '', k)); b.appendChild(el('strong', '', String(v))); res.appendChild(b);
      });
      out.appendChild(res);
    }
    const lista = id ? evs : evs.slice().reverse();
    const linea = el('div', 'linea');
    lista.forEach((e, i) => {
      const it = el('div', 'item'); it.style.setProperty('--c', colorDe(e.evento)); it.style.setProperty('--d', Math.min(i, 14) * 45 + 'ms');
      const cab = el('div', 'cab');
      cab.appendChild(el('strong', '', e.evento));
      if (!id && e.id) { const a = el('a', 'pid', e.id); a.href = 'historial.html?id=' + encodeURIComponent(e.id); cab.appendChild(a); }
      it.appendChild(cab);
      if (e.detalle) it.appendChild(el('div', 'det', e.detalle));
      let meta = fmt(e.d) + (e.estado ? ' · ' + e.estado : '') + (e.usuario ? ' · ' + e.usuario : '');
      if (id && i > 0) meta += ' · +' + dur(e.d - lista[i - 1].d) + ' desde el paso anterior';
      it.appendChild(el('div', 'meta', meta));
      linea.appendChild(it);
    });
    out.appendChild(linea);
  } catch (err) {
    out.replaceChildren(el('p', 'vacio', 'No se pudo cargar el historial. Verificá la conexión y que el script nuevo esté publicado.'));
  }
}
function buscar() {
  const v = document.getElementById('buscar-id').value.trim().toUpperCase();
  history.replaceState(null, '', v ? '?id=' + encodeURIComponent(v) : 'historial.html');
  document.getElementById('titulo-lista').textContent = v ? 'Recorrido del pedido' : 'Actividad reciente';
  cargar(v);
}
document.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(location.search).get('id') || '';
  const inp = document.getElementById('buscar-id'); inp.value = id;
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') buscar(); });
  document.getElementById('titulo-lista').textContent = id ? 'Recorrido del pedido' : 'Actividad reciente';
  cargar(id.toUpperCase());
});
