/* Added by ScopeLens. Lets the page around this template show a client's own business name in it,
   show or hide sections, and scroll to one. It only listens to the page that frames it, and sends nothing out. */
(function () {
  if (window.parent === window) return;
  var MAP = __MAP__, BRANDS = __BRANDS__, seen = [], sections = {};
  var squash = function (s) { return s.toLowerCase().replace(/[^\p{L}\p{N}&]/gu, ""); };
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var full = BRANDS.map(squash);
  var word = new RegExp("(^|[^\\p{L}\\p{N}@.])(" + BRANDS.map(esc).join("|") + ")(?=$|[^\\p{L}\\p{N}])", "gu");
  function collect() {
    // Names drawn letter by letter or as one word: replace the whole element.
    document.querySelectorAll("a,span,p,div,h1,h2,strong,b").forEach(function (el) {
      if (el.childElementCount && el.childElementCount < 40 && !el.querySelector(el.tagName === "H1" ? "svg,video" : "img,svg,picture,video") && full.indexOf(squash(el.textContent)) > -1 && !seen.some(function (s) { return s.el && s.el.contains(el); })) seen.push({ el: el, html: el.innerHTML, was: el.textContent });
    });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || seen.some(function (s) { return s.el && s.el.contains(n); })) continue;
      var t = n.data;
      if (full.indexOf(squash(t)) > -1) seen.push({ node: n, whole: true, text: t });
      else if (word.test(t)) seen.push({ node: n, text: t });
      else if (/\S+@\S+\.example/.test(t)) seen.push({ node: n, mail: true, text: t });
      word.lastIndex = 0;
    }
    Object.keys(MAP).forEach(function (k) { sections[k] = MAP[k].map(function (id) { return document.querySelector('[data-8b-section="' + id + '"]') || document.getElementById(id); }).filter(Boolean); });
  }
  // A long name takes the width the template's own name had, so big headings never run off the page.
  function fit(el, was, name) {
    el.style.fontSize = "";
    if (!name) return;
    var size = parseFloat(getComputedStyle(el).fontSize), ratio = squash(was).length / name.length;
    if (size > 44 && ratio < 1) el.style.fontSize = Math.max(28, size * ratio * 0.96) + "px";
  }
  var current = "";
  function rename(name) {
    current = name;
    seen.forEach(function (s) {
      if (s.el) {
        // The size often sits on the letters inside, so read it from there before they go.
        s.el.innerHTML = s.html;
        s.el.style.fontSize = s.el.style.fontWeight = "";
        if (name) {
          var own = parseFloat(getComputedStyle(s.el).fontSize), big = own;
          s.el.querySelectorAll("*").forEach(function (c) { big = Math.max(big, parseFloat(getComputedStyle(c).fontSize) || 0); });
          s.el.textContent = name;
          if (big > own) s.el.style.fontSize = big + "px";
          if (big < 30) s.el.style.fontWeight = 700;
          var ratio = squash(s.was).length / name.length;
          if (big > 44 && ratio < 1) s.el.style.fontSize = Math.max(28, big * ratio * 0.96) + "px";
        }
      } else if (!name) { s.node.data = s.text; if (s.whole) fit(s.node.parentElement, s.text, ""); }
      else if (s.mail) s.node.data = s.text.replace(/\S+@\S+\.example/g, "your email");
      else if (s.whole) { s.node.data = name; fit(s.node.parentElement, s.text, name); }
      else s.node.data = s.text.replace(word, function (_, a) { return a + name; });
    });
  }
  var wait, landing;
  window.addEventListener("resize", function () { clearTimeout(wait); wait = setTimeout(function () { if (current) rename(current); }, 200); });
  function parts(keep) {
    Object.keys(sections).forEach(function (k) { sections[k].forEach(function (el) { el.style.display = keep && keep.indexOf(k) < 0 ? "none" : ""; }); });
    window.dispatchEvent(new Event("resize"));
  }
  function show(k) {
    if (k !== "top" && !(sections[k] || []).length) return;
    var el = k === "top" ? null : (sections[k] || [])[0];
    var go = function (how) { window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 40 : 0, behavior: how }); };
    go(matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
    // Photos and pinned scenes can change the page's height on the way there, so land exactly once it settles.
    clearTimeout(landing);
    landing = setTimeout(function () { if (el && Math.abs(el.getBoundingClientRect().top - 40) > 60) go("auto"); }, 1100);
  }
  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || !e.data || e.data.scopelens !== 1) return;
    var d = e.data;
    if ("name" in d) rename(String(d.name || "").slice(0, 60));
    if ("parts" in d) parts(Array.isArray(d.parts) ? d.parts : null);
    if (d.show) setTimeout(function () { show(String(d.show)); }, 60);
  });
  document.addEventListener("submit", function (e) { e.preventDefault(); }, true);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (a && !/^#/.test(a.getAttribute("href"))) e.preventDefault();
  }, true);
  collect();
  window.parent.postMessage({ scopelens: 1, ready: true }, "*");
})();
