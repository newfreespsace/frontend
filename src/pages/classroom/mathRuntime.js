// Runs inside the lesson iframe, before any author scripts.
import katex from "katex";
import renderMathInElement from "katex/contrib/auto-render";

const options = {
  trust: false,
  throwOnError: false,
  maxSize: 20,
  maxExpand: 1000,
  delimiters: [
    { left: "$$", right: "$$", display: true },
    { left: "\\[", right: "\\]", display: true },
    { left: "\\(", right: "\\)", display: false },
    { left: "$", right: "$", display: false }
  ],
  ignoredTags: [
    "script",
    "noscript",
    "style",
    "textarea",
    "pre",
    "code",
    "option",
    "template",
    "svg",
    "math",
    "kbd",
    "samp"
  ],
  ignoredClasses: ["katex", "katex-display", "katex-error", "no-math", "MathJax"]
};
const skip = options.ignoredTags.concat(options.ignoredClasses.map(name => "." + name)).join(",");
function renderMath(element, tex, display = false) {
  katex.render(tex, element, { ...options, displayMode: display });
}
function typeset(element = document.body) {
  if (element && !element.closest(skip)) renderMathInElement(element, options);
}
window.NSOJ = Object.assign(window.NSOJ || {}, { renderMath, typeset });
document.addEventListener(
  "DOMContentLoaded",
  () => {
    const body = document.body;
    if (!body) return;
    const observer = new MutationObserver(records => {
      const roots = new Set();
      for (const record of records) {
        if (record.type === "characterData") roots.add(record.target.parentElement);
        else
          for (const node of record.addedNodes) {
            if (node.nodeType === 1) roots.add(node);
            else if (node.nodeType === 3) roots.add(node.parentElement);
          }
      }
      if (!roots.size) return;
      // Ignore the mutations produced by KaTeX itself, including malformed TeX fallbacks.
      observer.disconnect();
      try {
        for (const root of roots) if (root && root.isConnected) typeset(root);
      } finally {
        watch();
      }
    });
    function watch() {
      observer.observe(body, { childList: true, characterData: true, subtree: true });
    }
    typeset(document.body);
    watch();
  },
  { once: true }
);
