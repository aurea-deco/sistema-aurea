/* ÁUREA UI v1 — barra superior, animaciones de entrada, ripple, estado de conexión e instalación (PWA). No toca la lógica de los módulos. */
(function () {
  'use strict';
  var pagina = (location.pathname.split('/').pop() || 'portal.html').toLowerCase();
  var SIN_NAV = ['portal.html', 'imprimir.html'];
  var MODULOS = [
    ['index.html', 'Entrada'], ['disenador.html', 'Diseño'], ['pendientes.html', 'Confirmaciones'],
    ['taller.html', 'Fábrica'], ['despacho.html', 'Despacho'], ['stock.html', 'Insumos'],
    ['tablero.html', 'Monitor'], ['archivo.html', 'Archivo'], ['historial.html', 'Historial'], ['facturacion.html', 'Facturación']
  ];

  function crearNav() {
    if (SIN_NAV.indexOf(pagina) !== -1 || document.querySelector('.au-nav')) return;
    var nav = document.createElement('nav');
    nav.className = 'au-nav';
    var A = window.AUREA_AUTH;
    var links = MODULOS.filter(function (m) { return !A || A.puede(m[0]); }).map(function (m) {
      return '<a href="' + m[0] + '"' + (m[0] === pagina ? ' class="activo"' : '') + '>' + m[1] + '</a>';
    }).join('');
    nav.innerHTML =
      '<a class="au-marca" href="portal.html" title="Volver al portal"><img src="logo aurea.png" alt=""><span>Áurea</span></a>' +
      '<div class="au-links">' + links + '</div><div class="au-espacio"></div>' +
      '<div class="au-estado" id="au-estado"><i></i><span>En línea</span></div><div class="au-user" id="au-user"></div>';
    document.body.insertBefore(nav, document.body.firstChild);
    document.body.classList.add('au-con-nav');
    if (A) A.montarChip(document.getElementById('au-user'));
  }

  function estadoConexion() {
    var el = document.getElementById('au-estado');
    if (!el) return;
    function pintar() { var on = navigator.onLine; el.classList.toggle('off', !on); el.lastChild.textContent = on ? 'En línea' : 'Sin conexión'; }
    window.addEventListener('online', pintar); window.addEventListener('offline', pintar); pintar();
  }

  // Animación escalonada de tarjetas/tablas: solo en la carga inicial (los módulos se refrescan cada 30 s y no deben "parpadear").
  var SEL = '.tarjeta-aurea, .tarjeta-stock, .aurea-table, .btn-portal';
  function revelar(raiz) {
    var items = (raiz.matches && raiz.matches(SEL) ? [raiz] : []).concat([].slice.call(raiz.querySelectorAll ? raiz.querySelectorAll(SEL) : []));
    items.forEach(function (el, i) {
      if (el.dataset.auVisto) return;
      el.dataset.auVisto = '1';
      el.style.setProperty('--au-d', Math.min(i, 12) * 55 + 'ms');
      el.classList.add('au-reveal');
    });
  }
  function animarEntrada() {
    revelar(document.body);
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) revelar(n); }); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 5000); // después de 5 s, los refrescos no se animan
  }

  function ripple() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button, .btn-aurea');
      if (!b || b.disabled) return;
      var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
      var s = document.createElement('span');
      s.className = 'au-ripple';
      s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
      b.appendChild(s); setTimeout(function () { s.remove(); }, 650);
    }, true);
  }

  function transiciones() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var h = a.getAttribute('href');
      if (!h || h.charAt(0) === '#' || /^(https?:|mailto:|tel:|javascript:)/i.test(h)) return;
      e.preventDefault(); document.body.classList.add('au-saliendo');
      setTimeout(function () { location.href = a.href; }, 170);
    });
    window.addEventListener('pageshow', function () { document.body.classList.remove('au-saliendo'); });
  }

  function instalable() {
    var evt = null;
    var cont = document.createElement('div');
    cont.className = 'au-instalar';
    cont.innerHTML = '<span>Instalá Áurea en este equipo</span><button id="au-inst">Instalar</button><button class="au-x" id="au-cerrar">✕</button>';
    document.body.appendChild(cont);
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); evt = e;
      if (!sessionStorage.getItem('au-no-instalar')) cont.classList.add('visible');
    });
    cont.querySelector('#au-inst').onclick = function () { if (evt) { evt.prompt(); evt = null; } cont.classList.remove('visible'); };
    cont.querySelector('#au-cerrar').onclick = function () { cont.classList.remove('visible'); sessionStorage.setItem('au-no-instalar', '1'); };
    window.addEventListener('appinstalled', function () { cont.classList.remove('visible'); });
  }

  function registrarSW() {
    // Solo con http(s): en la app de escritorio (file://) no hace falta.
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    crearNav(); estadoConexion(); animarEntrada(); ripple(); transiciones(); instalable(); registrarSW();
  });
})();
