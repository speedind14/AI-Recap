/* Recap Studio — Android (Capacitor) bridge
   Download / Pull-to-refresh / Notification ကို APK ထဲမှာ အလုပ်လုပ်စေတယ်။
   Chrome (web) မှာ ဘာမှ မပြောင်းပါ — isNative() မဟုတ်ရင် ဘာမှမလုပ်ပါ။ */
(function () {
  'use strict';

  function cap() { return window.Capacitor; }
  function isNative() {
    var c = cap();
    try { return !!(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; }
  }
  function plug(n) { var c = cap(); return c && c.Plugins ? c.Plugins[n] : null; }

  /* ---------- toast ---------- */
  var toastEl, toastT;
  function toast(msg) {
    try {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);max-width:88%;' +
          'padding:10px 16px;border-radius:12px;background:rgba(20,20,35,.95);color:#fff;font:14px/1.4 sans-serif;' +
          'z-index:2147483647;box-shadow:0 4px 20px rgba(0,0,0,.5);pointer-events:none;opacity:0;transition:opacity .2s';
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.style.opacity = '1';
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.style.opacity = '0'; }, 4500);
    } catch (e) { /* ignore */ }
  }

  /* ---------- 1) DOWNLOAD ---------- */
  function mimeOf(name) {
    var ext = (String(name).split('.').pop() || '').toLowerCase();
    var m = {
      mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', srt: 'application/x-subrip',
      wav: 'audio/wav', mp3: 'audio/mpeg', m4a: 'audio/mp4', png: 'image/png', jpg: 'image/jpeg',
      jpeg: 'image/jpeg', json: 'application/json', txt: 'text/plain', zip: 'application/zip'
    };
    return m[ext] || 'application/octet-stream';
  }

  function b64(u8) {
    var s = '', i = 0, n = 0x8000;
    for (; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n));
    return btoa(s);
  }

  function saveNative(blob, name) {
    var S = plug('SaveFile');
    if (!S) { toast('✗ SaveFile plugin မတွေ့ပါ'); return Promise.resolve(false); }
    var CH = 2 * 1024 * 1024, id = null;
    toast('⬇ သိမ်းနေသည်… ' + name);
    return S.begin({ name: name, mime: blob.type || mimeOf(name) }).then(function (b) {
      id = b.id;
      var off = 0;
      function next() {
        if (off >= blob.size) return S.end({ id: id });
        var end = Math.min(off + CH, blob.size);
        return blob.slice(off, end).arrayBuffer().then(function (buf) {
          off = end;
          return S.write({ id: id, data: b64(new Uint8Array(buf)) });
        }).then(next);
      }
      return next();
    }).then(function (r) {
      toast('✓ သိမ်းပြီး: ' + ((r && r.path) || ('Downloads/RecapStudio/' + name)));
      return true;
    }).catch(function (e) {
      if (id) { try { S.abort({ id: id }); } catch (_) { /* ignore */ } }
      toast('✗ သိမ်းမရပါ: ' + ((e && (e.message || e)) || 'error'));
      return false;
    });
  }
  window.recapSaveBlob = saveNative;

  function interceptAnchor(a) {
    if (!isNative() || !a) return false;
    var dl = a.getAttribute && a.getAttribute('download');
    if (dl === null || dl === undefined) return false;
    var href = a.href || '';
    if (href.indexOf('blob:') !== 0 && href.indexOf('data:') !== 0) return false;
    var name = dl || a.download || 'recap-file';
    fetch(href).then(function (r) { return r.blob(); })
      .then(function (b) { return saveNative(b, name); })
      .catch(function (e) { toast('✗ ဖိုင်ဖတ်မရပါ: ' + ((e && e.message) || e)); });
    return true;
  }

  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (interceptAnchor(this)) return;
    return origClick.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (a && interceptAnchor(a)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- 2) PULL-TO-REFRESH ---------- */
  (function () {
    var startY = null, startX = 0, dy = 0, ind = null;

    function scrolled(el) {
      while (el && el !== document.documentElement) {
        if (el.scrollTop > 0) return true;
        el = el.parentElement;
      }
      return (window.pageYOffset || document.documentElement.scrollTop || 0) > 0;
    }
    function ensure() {
      if (ind) return ind;
      ind = document.createElement('div');
      ind.textContent = '↻';
      ind.style.cssText = 'position:fixed;top:0;left:50%;width:40px;height:40px;margin-left:-20px;border-radius:50%;' +
        'background:#7c3aed;color:#fff;font:22px/40px sans-serif;text-align:center;z-index:2147483646;' +
        'transform:translateY(-60px);pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.5)';
      document.body.appendChild(ind);
      return ind;
    }
    function hide() {
      if (ind) { ind.style.transition = 'transform .15s'; ind.style.transform = 'translateY(-60px)'; }
    }

    document.addEventListener('touchstart', function (e) {
      if (!isNative() || e.touches.length !== 1 || scrolled(e.target)) { startY = null; return; }
      startY = e.touches[0].clientY; startX = e.touches[0].clientX; dy = 0;
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
      if (startY === null) return;
      var t = e.touches[0];
      dy = t.clientY - startY;
      if (dy < 0 || Math.abs(t.clientX - startX) > Math.abs(dy)) { startY = null; hide(); return; }
      if (dy > 12) {
        var i = ensure();
        i.style.transition = 'none';
        i.style.transform = 'translateY(' + (Math.min(dy * 0.5, 80) - 60) + 'px) rotate(' + (dy * 2) + 'deg)';
      }
    }, { passive: true });

    document.addEventListener('touchend', function () {
      var go = startY !== null && dy > 150;
      startY = null; dy = 0; hide();
      if (go && confirm('Page ကို Refresh လုပ်မလား?\n(Render လုပ်နေရင် ရပ်သွားပါမယ်)')) location.reload();
    }, { passive: true });
  })();

  /* ---------- 3) NOTIFICATION ---------- */
  var permState = 'default';
  function LN() { return plug('LocalNotifications'); }
  var nid = 1;

  function ensurePerm() {
    var L = LN();
    if (!L) return Promise.resolve(false);
    return L.checkPermissions().then(function (p) {
      if (p.display === 'granted') { permState = 'granted'; return true; }
      return L.requestPermissions().then(function (r) {
        permState = r.display === 'granted' ? 'granted' : 'denied';
        return permState === 'granted';
      });
    }).catch(function () { return false; });
  }

  function notify(title, body) {
    var L = LN();
    if (!L) return Promise.resolve(false);
    return ensurePerm().then(function (ok) {
      if (!ok) return false;
      return L.schedule({ notifications: [{ id: nid++, title: String(title), body: String(body || '') }] })
        .then(function () { return true; });
    }).catch(function () { return false; });
  }
  window.recapNotify = notify;

  // Web Notification API ကို သုံးထားတဲ့ code တွေအတွက် APK ထဲမှာ native notification အဖြစ် ပြောင်းပေးတယ်
  try {
    var OrigN = window.Notification;
    var N = function (title, opts) {
      if (isNative()) { notify(title, opts && opts.body); return this; }
      return new OrigN(title, opts);
    };
    N.requestPermission = function (cb) {
      var p = isNative() ? ensurePerm().then(function (ok) { return ok ? 'granted' : 'denied'; })
                         : (OrigN ? OrigN.requestPermission() : Promise.resolve('denied'));
      if (typeof cb === 'function') p.then(cb);
      return p;
    };
    Object.defineProperty(N, 'permission', {
      get: function () { return isNative() ? permState : (OrigN ? OrigN.permission : 'denied'); }
    });
    window.Notification = N;
  } catch (e) { /* ignore */ }

  // Render ပြီးလို့ Download button (.rs-dl) ပေါ်လာတဲ့အခါ app က နောက်ခံမှာဆိုရင် notification ပို့တယ်
  window.addEventListener('DOMContentLoaded', function () {
    if (isNative()) setTimeout(ensurePerm, 2000);
    try {
      new MutationObserver(function (muts) {
        if (!isNative() || !document.hidden) return;
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType === 1 && ((n.matches && n.matches('.rs-dl')) || (n.querySelector && n.querySelector('.rs-dl')))) {
              notify('Recap Studio', 'Render ပြီးပါပြီ — app ထဲဝင်ပြီး Download နှိပ်ပါ');
              return;
            }
          }
        }
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) { /* ignore */ }
  });
})();
