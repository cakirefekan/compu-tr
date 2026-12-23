/* compu.tr/embed.js: pages written while the code editor was at compu.tr load this address. It loads the
 * editor's script from ide.compu.tr with the same options (the data-* attributes of this tag), which
 * shows the code blocks of the page as before. For new pages:
 *  <script src="https://ide.compu.tr/embed.js" async></script>
 *  Source and license (Apache-2.0): https://github.com/cakirefekan/compu-tr */
(function () {
  "use strict";
  if (window.computr && window.computr.scan) return;
  var me = document.currentScript, s = document.createElement("script");
  s.src = "https://ide.compu.tr/embed.js";
  s.async = true;
  if (me) for (var i = 0; i < me.attributes.length; i++) {
    var a = me.attributes[i];
    if (a.name.indexOf("data-") === 0) s.setAttribute(a.name, a.value);
  }
  (document.head || document.documentElement).appendChild(s);
})();
