/* Puente de solo lectura: el mismo Index.html puede mostrar productos y fichas en GitHub Pages.
   Apps Script original usa google.script.run, disponible solo en HTML Service.
   En GitHub Pages replicamos únicamente los dos métodos públicos existentes mediante JSONP.
*/
(function (w) {
  'use strict';
  if (w.google && w.google.script && w.google.script.run) return;
  var seq = 0;
  var TIMEOUT = 25000;

  function pedir(accion, codigo, onOk, onError) {
    var base = String(w.DXN_PWA_API_URL || '').trim();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(?:\?.*)?$/i.test(base)) {
      onError(new Error('Configura pwa-config.js con la URL /exec de Apps Script.'));
      return;
    }
    var callback = 'dxnPwaCb_' + Date.now().toString(36) + '_' + (++seq);
    var url = new URL(base);
    url.searchParams.set('dxn_pwa', '1');
    url.searchParams.set('accion', accion);
    url.searchParams.set('callback', callback);
    if (codigo !== null) url.searchParams.set('codigo', String(codigo));
    var tag = document.createElement('script');
    tag.async = true;
    var completado = false;
    var timer;
    function limpiar() {
      clearTimeout(timer);
      if (tag.parentNode) tag.parentNode.removeChild(tag);
      try { delete w[callback]; } catch (_) { w[callback] = undefined; }
    }
    w[callback] = function (payload) {
      if (completado) return;
      completado = true;
      limpiar();
      if (payload && payload.error) onError(new Error(String(payload.error)));
      else onOk(payload);
    };
    tag.onerror = function () {
      if (completado) return;
      completado = true;
      limpiar();
      onError(new Error('No se pudo comunicar con Apps Script. Verifica el despliegue y los permisos.'));
    };
    timer = setTimeout(function () {
      if (completado) return;
      completado = true;
      limpiar();
      onError(new Error('Apps Script tardó demasiado en responder.'));
    }, TIMEOUT);
    tag.src = url.href;
    document.head.appendChild(tag);
  }

  function encadenar(exito, error) {
    return {
      withSuccessHandler: function (fn) { return encadenar(fn, error); },
      withFailureHandler: function (fn) { return encadenar(exito, fn); },
      obtenerCatalogo: function () { pedir('catalogo', null, exito, error); },
      obtenerFichaOficialDXN: function (codigo) { pedir('ficha', codigo, exito, error); }
    };
  }
  w.google = w.google || {};
  w.google.script = w.google.script || {};
  w.google.script.run = encadenar(function(){}, function(e){console.error(e);});
})(window);
