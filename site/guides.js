const params = new URLSearchParams(location.search);
const lang = params.get("lang") || navigator.language;
const fr = /^fr\b/i.test(lang);
document.documentElement.lang = fr ? "fr" : "en";
const next = fr ? "en" : "fr";
const toggle = document.querySelector(".language-switch");
toggle.textContent = next.toUpperCase();
toggle.setAttribute("aria-label", fr ? "English" : "Français");
toggle.lang = next;
toggle.hreflang = next;
function updateLink() {
  toggle.href = "?lang=" + next + location.hash;
  for (const link of document.querySelectorAll(".guide-nav a")) {
    if (location.hash === link.hash)
      link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
updateLink();
window.addEventListener("hashchange", updateLink);
for (const link of document.querySelectorAll('a[href^="./"]')) {
  link.href += "?lang=" + document.documentElement.lang;
}

for (const [i, block] of document.querySelectorAll("pre").entries()) {
  const code = block.querySelector("code");
  code.id = "snippet-" + i;
  const toolbar = document.createElement("div");
  toolbar.className = "copy-toolbar";
  const label = document.createElement("span");
  label.textContent = block.dataset.type || "Terminal";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = fr ? "Copier" : "Copy";
  button.setAttribute("aria-controls", code.id);
  button.setAttribute(
    "aria-label",
    button.textContent + " · " + label.textContent + " " + (i + 1),
  );
  toolbar.append(label, status, button);
  block.before(toolbar);
  let timer;
  button.addEventListener("click", async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = fr ? "Copié ✓" : "Copied ✓";
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(code);
      status.textContent = fr
        ? "Sélectionné. Copiez manuellement."
        : "Selected. Copy manually.";
    }
    timer = setTimeout(() => {
      status.textContent = "";
    }, 5000);
  });
}
