/* ÁUREA AUTH v1 — sesión por PIN, permisos por pantalla y firma automática de cada pedido al servidor.
   Se carga primero en el <head> de cada página. El control REAL de permisos lo hace el servidor (Apps Script);
   esto solo evita mostrar pantallas y botones que no corresponden. */
(function () {
  'use strict';
  var KEY = 'aurea-sesion';
  // Qué roles pueden abrir cada pantalla. Para cambiar un permiso, editar acá.
  var PANTALLAS = {
    'index.html':        ['admin'],                 // Entrada: carga de pedidos
    'pendientes.html':   ['admin'],                 // Confirmaciones con el cliente
    'archivo.html':      ['admin'],
    'facturacion.html':  ['admin'],
    'disenador.html':    ['admin', 'produccion'],
    'taller.html':       ['admin', 'produccion'],
    'despacho.html':     ['admin', 'produccion'],
    'stock.html':        ['admin', 'produccion'],
    'tablero.html':      ['admin', 'produccion'],   // Monitor: todos
    'historial.html':    ['admin', 'produccion'],
    'portal.html':       ['admin', 'produccion'],
    'imprimir.html':     ['admin', 'produccion']
  };
  var ROLES = { admin: 'Administración', produccion: 'Producción' };

  var pagina = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var esLogin = pagina === 'login.html';

  function leer() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.token && s.exp > Date.now()) return s; } catch (e) {}
    return null;
  }
  var ses = leer();

  function irALogin(motivo) {
    try { localStorage.removeItem(KEY); } catch (e) {}
    var volver = pagina + (location.search || '');
    location.replace('login.html?volver=' + encodeURIComponent(volver) + (motivo ? '&motivo=' + motivo : ''));
  }
  function logout() { try { localStorage.removeItem(KEY); } catch (e) {} location.replace('login.html'); }
  function puede(p) { p = String(p).split('?')[0].toLowerCase(); if (!ses) return false; var r = PANTALLAS[p]; return !r || r.indexOf(ses.rol) !== -1; }

  // ---- Guardia de acceso
  if (!esLogin) {
    if (!ses) { document.documentElement.style.display = 'none'; irALogin(); }
    else if (!puede(pagina)) { document.documentElement.style.display = 'none'; location.replace('portal.html?sinpermiso=1'); }
    else { document.documentElement.setAttribute('data-rol', ses.rol); }
  } else if (ses) { location.replace('portal.html'); }

  // ---- Firma automática de los pedidos al servidor de Google
  var f0 = window.fetch ? window.fetch.bind(window) : null;
  if (f0) {
    window.fetch = function (input, init) {
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        if (ses && /script\.google\.com/.test(url)) {
          init = Object.assign({}, init || {});
          if (String(init.method || 'GET').toUpperCase() === 'POST') {
            if (typeof init.body === 'string') {
              try { var o = JSON.parse(init.body); if (!o.token) o.token = ses.token; init.body = JSON.stringify(o); } catch (e) {}
            }
          } else if (typeof input === 'string') {
            input = url + (url.indexOf('?') > -1 ? '&' : '?') + 'token=' + encodeURIComponent(ses.token);
          }
        }
      } catch (e) {}
      return f0(input, init).then(function (r) {
        try {
          if (ses && r && r.type !== 'opaque' && /script\.google\.com|googleusercontent/.test(r.url || '')) {
            r.clone().json().then(function (j) { if (j && !Array.isArray(j) && j.codigo === 'auth') irALogin('vencida'); }).catch(function () {});
          }
        } catch (e) {}
        return r;
      });
    };
  }

  // ---- Interfaz: chip de usuario, "Mi cuenta", filtro del portal
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }

  function cuenta() {
    if (document.getElementById('au-modal')) return;
    var fondo = el('div', 'au-modal-fondo'); fondo.id = 'au-modal';
    var caja = el('div', 'au-modal');
    caja.appendChild(el('h3', '', 'Mi cuenta'));
    caja.appendChild(el('p', 'au-sub', ses.nombre + ' · ' + (ROLES[ses.rol] || ses.rol)));
    var campos = {};
    [['actual', 'PIN actual'], ['nuevo', 'PIN nuevo (4 a 8 números)'], ['repetir', 'Repetir PIN nuevo']].forEach(function (c) {
      var l = el('label', '', c[1]); var i = document.createElement('input');
      i.type = 'password'; i.inputMode = 'numeric'; i.maxLength = 8; i.autocomplete = 'off'; campos[c[0]] = i; l.appendChild(i); caja.appendChild(l);
    });
    var msg = el('div', 'au-msg', ''); caja.appendChild(msg);
    var fila = el('div', 'au-fila');
    var b1 = el('button', 'btn-aurea', 'Guardar PIN');
    var b2 = el('button', 'au-sec', 'Cerrar sesión');
    var b3 = el('button', 'au-sec', 'Cancelar');
    b1.onclick = function () {
      msg.className = 'au-msg'; msg.textContent = '';
      if (!/^\d{4,8}$/.test(campos.nuevo.value)) { msg.textContent = 'El PIN nuevo debe tener entre 4 y 8 números.'; return; }
      if (campos.nuevo.value !== campos.repetir.value) { msg.textContent = 'Los PIN nuevos no coinciden.'; return; }
      b1.disabled = true;
      fetch(ES_URL(), { method: 'POST', body: JSON.stringify({ accion: 'cambiar_pin', pinActual: campos.actual.value, pinNuevo: campos.nuevo.value }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          b1.disabled = false;
          if (j.status === 'ok') { msg.className = 'au-msg ok'; msg.textContent = '✔ PIN actualizado'; setTimeout(function () { fondo.remove(); }, 1200); }
          else msg.textContent = j.mensaje || 'No se pudo cambiar el PIN.';
        }).catch(function () { b1.disabled = false; msg.textContent = 'Sin conexión con el servidor.'; });
    };
    b2.onclick = logout; b3.onclick = function () { fondo.remove(); };
    fila.appendChild(b1); fila.appendChild(b2); fila.appendChild(b3); caja.appendChild(fila);
    fondo.appendChild(caja); fondo.addEventListener('click', function (e) { if (e.target === fondo) fondo.remove(); });
    document.body.appendChild(fondo); campos.actual.focus();
  }
  // La URL del servidor de pedidos la define cada página (const urlAppsScript); la leemos del script de la página.
  function ES_URL() { try { return localStorage.getItem('aurea-url-pedidos') || (new Function('return typeof urlAppsScript!=="undefined"?urlAppsScript:""'))(); } catch (e) { return ''; } }

  function montarChip(cont) {
    if (!ses || !cont) return;
    var b = el('button', 'au-chip'); b.type = 'button'; b.title = 'Mi cuenta';
    b.appendChild(el('span', 'au-ini', ses.nombre.charAt(0).toUpperCase()));
    b.appendChild(el('span', 'au-nom', ses.nombre));
    b.onclick = cuenta; cont.appendChild(b);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!ses || esLogin) return;
    if (pagina === 'portal.html') {
      var hero = document.querySelector('.hero');
      if (hero) { var c = el('div', 'au-chip-portal'); montarChip(c); hero.appendChild(c); }
      var cards = document.querySelectorAll('.btn-portal');
      for (var i = 0; i < cards.length; i++) if (!puede(cards[i].getAttribute('href'))) cards[i].style.display = 'none';
      var secs = document.querySelectorAll('.seccion');
      for (var j = 0; j < secs.length; j++) {
        var g = secs[j].nextElementSibling; if (g && !g.querySelector('.btn-portal:not([style*="display: none"])')) { secs[j].style.display = 'none'; g.style.display = 'none'; }
      }
      if (/sinpermiso=1/.test(location.search) && hero) {
        var av = el('div', 'au-aviso', '🔒 Tu usuario no tiene acceso a esa pantalla.'); hero.parentNode.insertBefore(av, hero.nextSibling);
        setTimeout(function () { av.remove(); }, 6000); history.replaceState(null, '', 'portal.html');
      }
    }
  });

  window.AUREA_AUTH = { sesion: ses, rol: ses && ses.rol, nombre: ses && ses.nombre, puede: puede, logout: logout, cuenta: cuenta, montarChip: montarChip, key: KEY };
})();
