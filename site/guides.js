const params = new URLSearchParams(location.search);
const lang = params.get("lang") || navigator.language;
document.documentElement.lang = /^fr\b/i.test(lang) ? "fr" : "en";
const next = document.documentElement.lang === "en" ? "fr" : "en";
const toggle = document.querySelector(".language-switch");
toggle.textContent = next === "fr" ? "Français" : "English";
toggle.lang = next;
toggle.hreflang = next;
function updateLink() {
  toggle.href = "?lang=" + next + location.hash;
}
updateLink();
window.addEventListener("hashchange", updateLink);
for (const link of document.querySelectorAll('a[href="./index.html"]')) {
  link.href += "?lang=" + document.documentElement.lang;
}
