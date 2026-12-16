const urlAppsScript = "https://script.google.com/macros/s/AKfycbxC4Q2rPVwBMbdBdEhQVCIjPm_YxPucKJ6eS0fcKL1we734KNuCusPWzWnydWcyyP4Nyw/exec"; 

(function () {
  var KEY = 'aurea-sesion', PIN_MAX = 8, usuarioSel = null, pin = '';
  var qs = new URLSearchParams(location.search);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function volverA() { var v = qs.get('volver') || ''; return /^[a-z0-9_-]+\.html(\?[\w=&%.-]*)?$/i.test(v) ? v : 'portal.html'; }

  function pintarPin() {
    var p = document.getElementById('puntos'); p.replaceChildren();
    for (var i = 0; i < Math.max(4, pin.length); i++) p.appendChild(el('i', i < pin.length ? 'lleno' : ''));
  }
  function msg(t, ok) { var m = document.getElementById('msg'); m.textContent = t || ''; m.className = 'msg' + (ok ? ' ok' : ''); }

  function elegir(u, btn) {
    usuarioSel = u; pin = ''; pintarPin(); msg('');
    document.querySelectorAll('.persona').forEach(function (b) { b.classList.toggle('sel', b === btn); });
    document.getElementById('panel-pin').classList.add('visible');
    document.getElementById('quien').textContent = 'Hola ' + u.nombre + ', ingresá tu PIN';
    try { localStorage.setItem('aurea-ultimo-usuario', u.usuario); } catch (e) {}
  }
  function tecla(t) {
    if (!usuarioSel) return;
    if (t === 'del') pin = pin.slice(0, -1);
    else if (t === 'ok') return enviar();
    else if (pin.length < PIN_MAX) pin += t;
    pintarPin(); msg('');
  }
  async function enviar() {
    if (!usuarioSel || pin.length < 4) { msg('Ingresá al menos 4 números.'); return; }
    var ok = document.getElementById('k-ok'); ok.disabled = true; msg('Verificando…', true);
    try {
      var r = await fetch(urlAppsScript, { method: 'POST', body: JSON.stringify({ accion: 'login', usuario: usuarioSel.usuario, pin: pin }) });
      var j = await r.json();
      if (j.status === 'ok') {
        localStorage.setItem('aurea-url-pedidos', urlAppsScript);
        localStorage.setItem(KEY, JSON.stringify({ usuario: j.usuario, nombre: j.nombre, rol: j.rol, token: j.token, exp: j.exp }));
        msg('✔ Bienvenido/a', true); document.body.classList.add('au-saliendo'); setTimeout(function () { location.replace(volverA()); }, 250);
      } else { pin = ''; pintarPin(); msg(j.mensaje || 'No se pudo ingresar.'); document.getElementById('panel-pin').classList.add('error'); setTimeout(function () { document.getElementById('panel-pin').classList.remove('error'); }, 400); }
    } catch (e) { msg('Sin conexión con el servidor. Revisá internet e intentá de nuevo.'); }
    ok.disabled = false;
  }
  async function cargarUsuarios() {
    var cont = document.getElementById('personas'); cont.replaceChildren(el('p', 'cargando', 'Cargando usuarios…'));
    try {
      var r = await fetch(urlAppsScript + '?accion=usuarios'); var j = await r.json();
      cont.replaceChildren();
      if (!j.usuarios || !j.usuarios.length) { cont.appendChild(el('p', 'cargando', 'Todavía no hay usuarios creados. Ejecutá instalarUsuarios() en el Apps Script.')); return; }
      var ultimo = ''; try { ultimo = localStorage.getItem('aurea-ultimo-usuario') || ''; } catch (e) {}
      j.usuarios.forEach(function (u) {
        var b = el('button', 'persona'); b.type = 'button';
        b.appendChild(el('span', 'avatar', String(u.nombre).charAt(0).toUpperCase())); b.appendChild(el('span', 'nom', u.nombre));
        b.onclick = function () { elegir(u, b); }; cont.appendChild(b);
        if (u.usuario === ultimo) elegir(u, b);
      });
    } catch (e) {
      cont.replaceChildren(el('p', 'cargando', 'No se pudo conectar con el servidor.')); var b = el('button', 'btn-aurea', 'Reintentar'); b.onclick = cargarUsuarios; cont.appendChild(b);
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (qs.get('motivo') === 'vencida') msg('Tu sesión venció. Volvé a ingresar.');
    var pad = document.getElementById('teclado'); pad.replaceChildren();
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(function (t) {
      var b = el('button', 'tecla' + (t === 'ok' ? ' ok' : ''), t === 'del' ? '⌫' : t === 'ok' ? 'Entrar' : t); b.type = 'button'; if (t === 'ok') b.id = 'k-ok';
      b.onclick = function () { tecla(t); }; pad.appendChild(b);
    });
    document.addEventListener('keydown', function (e) {
      if (/^\d$/.test(e.key)) tecla(e.key); else if (e.key === 'Backspace') tecla('del'); else if (e.key === 'Enter') tecla('ok');
    });
    pintarPin(); cargarUsuarios();
  });
})();
