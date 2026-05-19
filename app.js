/* ── CSS Markdown Customizer ─────────────────────────── */

const DEFAULT_MARKDOWN = `# CSS Markdown Customizer

Welcome to your live design workspace. Every change you make on the left is reflected here **instantly** — no refresh needed.

---

## How Selectors Work

A **selector** in CSS targets specific HTML elements so you can style them independently. In this app, the selectors available are \`h1\`, \`h2\`, and \`body\` — each maps to what you see rendered here.

For example, targeting \`h1\` lets you control the size, weight, and color of this very heading above. Try it in the **Interactive Panel**!

### The Cascade

CSS stands for *Cascading* Style Sheets. Rules flow from top to bottom — the last rule wins. When you edit styles in the text editor, you're writing real CSS that gets applied live to this preview.

> Tip: The interactive sliders generate valid CSS automatically. Switch between **User Panel** and **Interactive Panel** to see it.

---

## Working with the Panels

The left panel has two modes:

1. **User Panel** — a raw CSS textarea. Write any valid CSS you like.
2. **Interactive Panel** — a visual UI with three categories:
   - **Boxes**: control layout properties like width, padding, and background color
   - **Fonts**: adjust font size, weight, and typeface
   - **Selectors**: target \`h1\`, \`h2\`, or \`body\` independently

Changes made in either mode stay in sync. Edit the slider, see the CSS update. Edit the CSS, see the sliders update.

---

## Exporting Your Work

Once you're happy with your design, use the three **export buttons** at the bottom-right of this panel:

- **Save as Markdown** — downloads a \`.md\` file of this content
- **Save as HTML** — downloads a fully-styled \`.html\` file
- **Copy for Notion** — copies clean text for pasting directly into Notion

---

## You've Got This

Seriously — design feels intimidating until the moment it clicks. And that moment is closer than you think.

Every great stylesheet started exactly where you are right now: a blank canvas, a curious eye, and the willingness to move a slider and see what happens.

**You don't need to know everything to make something beautiful.**

Start small. Change the \`h1\` color. Adjust the font size. Watch the preview respond in real time. That feedback loop — tweak, see, tweak again — is the entire craft of CSS design.

The professionals aren't doing something different. They're just doing this more often.

*Keep going. You're building something real.*
`;

const DEFAULT_CSS = `/* Live CSS — edit me or use the Interactive Panel */

body {
  font-family: Georgia, serif;
  color: #e8e8f0;
  line-height: 1.8;
}

h1 {
  font-size: 2rem;
  color: #a78bfa;
  font-weight: 800;
}

h2 {
  font-size: 1.4rem;
  color: #818cf8;
  font-weight: 700;
}
`;

/* ── State ───────────────────────────────────────────── */
const state = {
  panelMode: 'user',
  activeCategory: 'boxes',
  selectorTarget: 'body',
  css: DEFAULT_CSS,
  markdown: DEFAULT_MARKDOWN,
  parsedRules: {},
};

/* ── DOM refs ────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const cssInput = $('css-input');
const mdInput = $('md-input');
const mdOutput = $('markdown-output');
const userPanel = $('user-panel');
const interactivePanel = $('interactive-panel');
const customStyleEl = $('custom-style');

/* ── Markdown rendering ─────────────────────────────── */
function renderMarkdown() {
  const raw = mdInput.value;
  $('md-char-count').textContent = `${raw.length} chars`;
  if (typeof marked !== 'undefined') {
    mdOutput.innerHTML = marked.parse(raw, { breaks: true });
  } else {
    mdOutput.textContent = raw;
  }
}

/* ── CSS application ─────────────────────────────────── */
function applyCSS(css) {
  customStyleEl.textContent = css
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.endsWith('*/')) return line;
      return line;
    })
    .join('\n');
  state.css = css;
}

/* ── CSS parser (extracts property values per selector) ─ */
function parseCSSToState(css) {
  state.parsedRules = {};
  const ruleRegex = /([^{]+)\{([^}]*)\}/g;
  let match;
  while ((match = ruleRegex.exec(css)) !== null) {
    const selector = match[1].trim();
    const declarations = match[2].trim();
    state.parsedRules[selector] = {};
    declarations.split(';').forEach((decl) => {
      const [prop, ...vals] = decl.split(':');
      if (prop && vals.length) {
        state.parsedRules[selector][prop.trim()] = vals.join(':').trim();
      }
    });
  }
}

function getRule(selector, prop) {
  return (state.parsedRules[selector] && state.parsedRules[selector][prop]) || null;
}

/* ── Build CSS from parsedRules ─────────────────────── */
function buildCSSFromRules() {
  return Object.entries(state.parsedRules)
    .map(([sel, props]) => {
      const declarations = Object.entries(props)
        .map(([p, v]) => `  ${p}: ${v};`)
        .join('\n');
      return `${sel} {\n${declarations}\n}`;
    })
    .join('\n\n');
}

/* ── Sync: CSS textarea → sliders ────────────────────── */
function syncSlidersFromCSS() {
  parseCSSToState(cssInput.value);

  const target = state.selectorTarget;

  // Boxes
  const bgColor = getRule(target, 'background-color') || '#0f0f13';
  const paddingVal = parseInt(getRule(target, 'padding')) || 0;
  const widthVal = getRule(target, 'max-width') ? parseInt(getRule(target, 'max-width')) : 680;

  safeSet('ctrl-bg-color', bgColor);
  safeSet('ctrl-padding', paddingVal);
  updateSliderPct('ctrl-padding');
  safeSet('ctrl-width', widthVal);
  updateSliderPct('ctrl-width');

  // Fonts
  const fontSize = parseInt(getRule(target, 'font-size')) || 16;
  const fontWeight = getRule(target, 'font-weight') || '400';
  const fontFamily = getRule(target, 'font-family') || 'Georgia, serif';

  safeSet('ctrl-font-size', fontSize);
  updateSliderPct('ctrl-font-size');
  safeSet('ctrl-font-weight', fontWeight);
  safeSet('ctrl-font-family', fontFamily.split(',')[0].trim().replace(/['"]/g, ''));

  // Selectors panel
  const selFontSize = parseInt(getRule(target, 'font-size')) || 16;
  const selColor = getRule(target, 'color') || '#e8e8f0';
  const selFontWeight = getRule(target, 'font-weight') || '400';

  safeSet('ctrl-sel-font-size', selFontSize);
  updateSliderPct('ctrl-sel-font-size');
  safeSet('ctrl-sel-color', selColor);
  safeSet('ctrl-sel-weight', selFontWeight);
}

function safeSet(id, value) {
  const el = $(id);
  if (!el) return;
  if (el.type === 'range' || el.type === 'number') {
    el.value = parseInt(value) || 0;
  } else {
    el.value = value;
  }
}

/* ── Sync: sliders → CSS textarea ────────────────────── */
function syncCSSFromSliders() {
  parseCSSToState(cssInput.value);
  const target = state.selectorTarget;

  if (!state.parsedRules[target]) state.parsedRules[target] = {};
  const r = state.parsedRules[target];

  if (state.activeCategory === 'boxes') {
    const bgColor = $('ctrl-bg-color')?.value;
    const padding = $('ctrl-padding')?.value;
    const width = $('ctrl-width')?.value;
    if (bgColor) r['background-color'] = bgColor;
    if (padding !== undefined) r['padding'] = `${padding}px`;
    if (width !== undefined && target === 'body') r['max-width'] = `${width}px`;
  }

  if (state.activeCategory === 'fonts') {
    const fontSize = $('ctrl-font-size')?.value;
    const fontWeight = $('ctrl-font-weight')?.value;
    const fontFamily = $('ctrl-font-family')?.value;
    if (fontSize) r['font-size'] = `${fontSize}px`;
    if (fontWeight) r['font-weight'] = fontWeight;
    if (fontFamily) r['font-family'] = fontFamily;
  }

  if (state.activeCategory === 'selectors') {
    const fontSize = $('ctrl-sel-font-size')?.value;
    const color = $('ctrl-sel-color')?.value;
    const fontWeight = $('ctrl-sel-weight')?.value;
    if (fontSize) r['font-size'] = `${fontSize}px`;
    if (color) r['color'] = color;
    if (fontWeight) r['font-weight'] = fontWeight;
  }

  const newCSS = buildCSSFromRules();
  cssInput.value = newCSS;
  applyCSS(newCSS);
  updateAllValueLabels();
}

/* ── Range slider visual fill ────────────────────────── */
function updateSliderPct(id) {
  const el = $(id);
  if (!el || el.type !== 'range') return;
  const min = parseFloat(el.min) || 0;
  const max = parseFloat(el.max) || 100;
  const val = parseFloat(el.value);
  const pct = ((val - min) / (max - min)) * 100;
  el.style.setProperty('--pct', `${pct}%`);
}

function updateAllValueLabels() {
  document.querySelectorAll('input[type="range"]').forEach((el) => {
    updateSliderPct(el.id);
    const lbl = document.querySelector(`[data-for="${el.id}"]`);
    if (lbl) {
      const suffix = el.dataset.suffix || '';
      lbl.textContent = el.value + suffix;
    }
  });
  document.querySelectorAll('select, input[type="color"]').forEach((el) => {
    const lbl = document.querySelector(`[data-for="${el.id}"]`);
    if (lbl) lbl.textContent = el.value;
  });
}

/* ── Panel toggle ────────────────────────────────────── */
function setPanelMode(mode) {
  state.panelMode = mode;
  const btnUser = $('btn-user-panel');
  const btnInteractive = $('btn-interactive-panel');

  if (mode === 'user') {
    userPanel.style.display = 'flex';
    interactivePanel.classList.remove('active');
    btnUser.classList.add('active');
    btnInteractive.classList.remove('active');
  } else {
    userPanel.style.display = 'none';
    interactivePanel.classList.add('active');
    btnUser.classList.remove('active');
    btnInteractive.classList.add('active');
    syncSlidersFromCSS();
    updateAllValueLabels();
  }
}

/* ── Category nav ────────────────────────────────────── */
function setCategory(cat) {
  state.activeCategory = cat;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });
  document.querySelectorAll('.control-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.dataset.cat !== cat);
  });
}

/* ── Selector target ─────────────────────────────────── */
function setSelectorTarget(target) {
  state.selectorTarget = target;
  document.querySelectorAll('.target-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.target === target);
  });
  syncSlidersFromCSS();
  updateAllValueLabels();
}

/* ── Export functions ────────────────────────────────── */
function saveAsMarkdown() {
  const blob = new Blob([mdInput.value], { type: 'text/markdown' });
  triggerDownload(blob, 'document.md');
  showToast('Saved as Markdown');
}

function saveAsHTML() {
  const css = cssInput.value;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Exported Document</title>
<style>
body { max-width: 760px; margin: 40px auto; padding: 0 24px; font-family: Georgia, serif; line-height: 1.75; color: #1a1a2e; }
h1 { font-size: 2rem; font-weight: 800; margin-bottom: 0.5em; border-bottom: 2px solid #eee; padding-bottom: 0.4em; }
h2 { font-size: 1.4rem; font-weight: 700; margin-top: 1.8em; }
h3 { font-size: 1.1rem; font-weight: 600; margin-top: 1.4em; }
p { margin-bottom: 1em; }
code { font-family: monospace; background: #f4f4f8; padding: 2px 5px; border-radius: 3px; }
pre { background: #f4f4f8; padding: 16px; border-radius: 8px; overflow-x: auto; }
blockquote { border-left: 3px solid #6366f1; padding: 4px 0 4px 16px; margin: 1em 0; color: #666; font-style: italic; }
ul, ol { padding-left: 1.5em; margin-bottom: 1em; }
hr { border: none; border-top: 1px solid #eee; margin: 2em 0; }
${css}
</style>
</head>
<body>
${mdOutput.innerHTML}
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html' });
  triggerDownload(blob, 'document.html');
  showToast('Saved as HTML');
}

function copyForNotion() {
  const plain = mdInput.value;
  navigator.clipboard.writeText(plain).then(() => {
    showToast('Copied for Notion!');
  }).catch(() => {
    const ta = document.createElement('textarea');
    ta.value = plain;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Copied for Notion!');
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Toast ───────────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ── Event wiring ────────────────────────────────────── */
function init() {
  /* Seed content */
  cssInput.value = DEFAULT_CSS;
  mdInput.value = DEFAULT_MARKDOWN;
  applyCSS(DEFAULT_CSS);
  renderMarkdown();
  $('md-char-count').textContent = `${DEFAULT_MARKDOWN.length} chars`;

  /* Panel toggle buttons */
  $('btn-user-panel').addEventListener('click', () => setPanelMode('user'));
  $('btn-interactive-panel').addEventListener('click', () => setPanelMode('interactive'));

  /* CSS textarea → live preview + slider sync */
  cssInput.addEventListener('input', () => {
    applyCSS(cssInput.value);
    if (state.panelMode === 'interactive') {
      syncSlidersFromCSS();
      updateAllValueLabels();
    }
  });

  /* Markdown textarea → live preview */
  mdInput.addEventListener('input', renderMarkdown);

  /* Category nav */
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => setCategory(btn.dataset.cat));
  });

  /* Selector target buttons */
  document.querySelectorAll('.target-btn').forEach((btn) => {
    btn.addEventListener('click', () => setSelectorTarget(btn.dataset.target));
  });

  /* Range sliders */
  document.querySelectorAll('input[type="range"]').forEach((el) => {
    el.addEventListener('input', () => {
      updateSliderPct(el.id);
      const lbl = document.querySelector(`[data-for="${el.id}"]`);
      if (lbl) lbl.textContent = el.value + (el.dataset.suffix || '');
      syncCSSFromSliders();
    });
  });

  /* Color pickers */
  document.querySelectorAll('input[type="color"]').forEach((el) => {
    el.addEventListener('input', () => {
      const lbl = document.querySelector(`[data-for="${el.id}"]`);
      if (lbl) lbl.textContent = el.value;
      syncCSSFromSliders();
    });
  });

  /* Select dropdowns */
  document.querySelectorAll('select').forEach((el) => {
    el.addEventListener('change', () => syncCSSFromSliders());
  });

  /* Export buttons */
  $('btn-save-md').addEventListener('click', saveAsMarkdown);
  $('btn-save-html').addEventListener('click', saveAsHTML);
  $('btn-copy-notion').addEventListener('click', copyForNotion);

  /* Panel divider drag */
  const divider = $('panel-divider');
  const leftPanel = $('css-panel');
  const rightPanel = $('preview-panel');
  const main = $('app-main');

  let dragging = false;
  divider.addEventListener('mousedown', (e) => {
    dragging = true;
    divider.classList.add('dragging');
    e.preventDefault();
  });
  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const rect = main.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const clamped = Math.min(Math.max(pct, 20), 80);
    leftPanel.style.width = `${clamped}%`;
    rightPanel.style.width = `${100 - clamped - 0.3}%`;
  });
  document.addEventListener('mouseup', () => {
    if (dragging) {
      dragging = false;
      divider.classList.remove('dragging');
    }
  });

  /* Keyboard shortcut: Ctrl+Shift+P → toggle panel */
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'P') {
      e.preventDefault();
      setPanelMode(state.panelMode === 'user' ? 'interactive' : 'user');
    }
  });

  /* Init UI state */
  setCategory('boxes');
  updateAllValueLabels();
}

document.addEventListener('DOMContentLoaded', init);
