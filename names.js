/* Two versions of the invitation: add ?b=rabiya to the link (or use /rabiya/) to show "Rabiya" instead of "Natasha". */
(function () {
  var BRIDES = { rabiya: "Rabiya" };
  var key = "";
  try { key = (new URLSearchParams(location.search).get("b") || "").toLowerCase(); } catch (e) {}
  var name = BRIDES[key];
  window.BRIDE = name || "Natasha";
  window.BRIDE_QS = name ? "?b=" + key : "";
  if (!name) return;
  function swap(s) { return s.replace(/Natasha/g, name); }
  document.title = swap(document.title);
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
  while ((n = w.nextNode())) if (n.nodeValue.indexOf("Natasha") > -1) n.nodeValue = swap(n.nodeValue);
  document.querySelectorAll("[alt],[aria-label],[title]").forEach(function (el) {
    ["alt", "aria-label", "title"].forEach(function (a) { var v = el.getAttribute(a); if (v && v.indexOf("Natasha") > -1) el.setAttribute(a, swap(v)); });
  });
  // keep the version on links between pages
  document.querySelectorAll('a[href^="details.html"],a[href^="index.html"]').forEach(function (a) {
    var h = a.getAttribute("href"), i = h.indexOf("#");
    a.setAttribute("href", (i < 0 ? h : h.slice(0, i)) + window.BRIDE_QS + (i < 0 ? "" : h.slice(i)));
  });
})();
