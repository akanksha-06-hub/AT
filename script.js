// ═══════════════════════════════════════════════
//  script.js — Lexical Analyzer (3 Steps)
//  Step1: Input → Step2: Space/Comment
//  Step3: Tokens
// ═══════════════════════════════════════════════

const KEYWORDS = new Set([
  'int','float','double','char','void',
  'if','else','while','for','return',
  'break','continue','switch','case','default',
  'struct','typedef','include','define','main'
]);

// Global state
let gSpaces   = [];
let gComments = [];
let gTokens   = [];

// ─────────────────────────────────────
// STEPPER
// ─────────────────────────────────────
function goToStep(n) {
  document.querySelectorAll('.step-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.step').forEach(s => { s.classList.remove('active'); s.classList.remove('done'); });

  document.getElementById('panel-' + n).classList.add('active');
  document.getElementById('step-tab-' + n).classList.add('active');

  for (let i = 1; i < n; i++) {
    document.getElementById('step-tab-' + i).classList.add('done');
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─────────────────────────────────────
// STEP 1 → STEP 2
// ─────────────────────────────────────
function runStep1() {
  const src = document.getElementById('codeInput').value;
  if (!src.trim()) return;

  showLoading();
  setTimeout(() => {
    const result = findSpacesAndComments(src);
    gSpaces   = result.spaces;
    gComments = result.comments;

    renderHighlighted(src, gSpaces, gComments);
    renderSpacesList(gSpaces);
    renderCommentsList(gComments);

    document.getElementById('stat-spaces').textContent   = gSpaces.length;
    document.getElementById('stat-comments').textContent = gComments.length;
    document.getElementById('spaces-meta').textContent   = gSpaces.length + ' spaces';
    document.getElementById('comments-meta').textContent = gComments.length + ' comments';

    hideLoading();
    goToStep(2);
  }, 300);
}

// ─────────────────────────────────────
// STEP 2 → STEP 3
// ─────────────────────────────────────
function runStep3() {
  const src = document.getElementById('codeInput').value;
  showLoading();
  setTimeout(() => {
    gTokens = tokenize(src);
    renderTokens(gTokens);
    renderStats(gTokens);
    renderSymbolTable(gTokens);
    renderErrors(gTokens);
    hideLoading();
    goToStep(3);
  }, 300);
}

// ─────────────────────────────────────
// SPACE & COMMENT FINDER
// ─────────────────────────────────────
function findSpacesAndComments(src) {
  const spaces   = [];
  const comments = [];
  let i = 0, line = 1, col = 1;

  function peek(o = 0) { return src[i + o] || ''; }
  function advance() {
    const ch = src[i++];
    if (ch === '\n') { line++; col = 1; } else { col++; }
    return ch;
  }

  while (i < src.length) {
    const ch = peek();
    if (ch === ' ' || ch === '\t') {
      spaces.push({ char: ch === '\t' ? 'Tab' : 'Space', position: i, line, col });
      advance(); continue;
    }
    if (ch === '\n') { advance(); continue; }
    if (ch === '/' && peek(1) === '/') {
      const sp = i, sl = line;
      let txt = '';
      while (i < src.length && peek() !== '\n') txt += advance();
      comments.push({ text: txt, line: sl, type: 'single', start: sp, end: i }); continue;
    }
    if (ch === '/' && peek(1) === '*') {
      const sp = i, sl = line;
      advance(); advance();
      let txt = '/*';
      while (i < src.length) {
        if (peek() === '*' && peek(1) === '/') { txt += advance(); txt += advance(); break; }
        txt += advance();
      }
      comments.push({ text: txt, line: sl, type: 'multi', start: sp, end: i }); continue;
    }
    advance();
  }
  return { spaces, comments };
}

// ─────────────────────────────────────
// TOKENIZER
// ─────────────────────────────────────
function tokenize(src) {
  const tokens = [];
  let i = 0, line = 1;
  function peek(o = 0) { return src[i + o]; }
  function advance() { const ch = src[i++]; if (ch === '\n') line++; return ch; }

  while (i < src.length) {
    if (/\s/.test(peek())) { advance(); continue; }
    if (peek() === '/' && peek(1) === '/') { while (i < src.length && peek() !== '\n') advance(); continue; }
    if (peek() === '/' && peek(1) === '*') {
      advance(); advance();
      while (i < src.length) { if (peek() === '*' && peek(1) === '/') { advance(); advance(); break; } advance(); }
      continue;
    }
    const sl = line, ch = peek();
    if (/[a-zA-Z_]/.test(ch)) {
      let w = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(peek())) w += advance();
      tokens.push({ type: KEYWORDS.has(w) ? 'KEYWORD' : 'IDENTIFIER', lexeme: w, line: sl }); continue;
    }
    if (/[0-9]/.test(ch)) {
      let n = '';
      while (i < src.length && /[0-9]/.test(peek())) n += advance();
      if (peek() === '.' && /[0-9]/.test(peek(1))) { n += advance(); while (i < src.length && /[0-9]/.test(peek())) n += advance(); }
      tokens.push({ type: 'NUMBER', lexeme: n, line: sl }); continue;
    }
    if (ch === '"') {
      let s = advance();
      while (i < src.length && peek() !== '"' && peek() !== '\n') s += advance();
      if (peek() === '"') s += advance();
      tokens.push({ type: 'STRING', lexeme: s, line: sl }); continue;
    }
    const two = src.slice(i, i + 2);
    if (['==','!=','<=','>=','&&','||','++','--','+=','-=','*=','/=','->'].includes(two)) {
      advance(); advance(); tokens.push({ type: 'OPERATOR', lexeme: two, line: sl }); continue;
    }
    if ('+-*/=<>!%&|^~'.includes(ch)) { tokens.push({ type: 'OPERATOR', lexeme: advance(), line: sl }); continue; }
    if (';,(){}[]'.includes(ch))       { tokens.push({ type: 'SYMBOL',   lexeme: advance(), line: sl }); continue; }
    tokens.push({ type: 'ERROR', lexeme: advance(), line: sl });
  }
  return tokens;
}

// ─────────────────────────────────────
// RENDER — Step 2
// ─────────────────────────────────────
function renderHighlighted(src, spaces, comments) {
  const spacePos = new Set(spaces.map(s => s.position));
  const cRanges  = comments.map(c => ({ start: c.start, end: c.end, type: c.type }));
  let html = '', i = 0;
  while (i < src.length) {
    const cr = cRanges.find(r => i >= r.start && i < r.end);
    if (cr) {
      const txt = esc(src.slice(cr.start, cr.end));
      html += cr.type === 'single'
        ? `<span class="hl-comment-single">${txt}</span>`
        : `<span class="hl-comment-multi">${txt}</span>`;
      i = cr.end; continue;
    }
    if (spacePos.has(i)) { html += `<span class="hl-space">${src[i] === '\t' ? '→' : '·'}</span>`; i++; continue; }
    html += esc(src[i]); i++;
  }
  document.getElementById('highlightedCode').innerHTML = html;
}

function renderSpacesList(spaces) {
  const el = document.getElementById('spacesList');
  if (!spaces.length) { el.innerHTML = emptyState('No spaces found'); return; }
  const byLine = {};
  spaces.forEach(s => { if (!byLine[s.line]) byLine[s.line] = { spaces: 0, tabs: 0 }; s.char === 'Tab' ? byLine[s.line].tabs++ : byLine[s.line].spaces++; });
  el.innerHTML = Object.entries(byLine).map(([ln, d]) => {
    const sp = d.spaces > 0 ? `${d.spaces} space${d.spaces > 1 ? 's' : ''}` : '';
    const tb = d.tabs   > 0 ? `${d.tabs} tab${d.tabs > 1 ? 's' : ''}` : '';
    return `<div class="space-item"><span class="space-info">${[sp,tb].filter(Boolean).join(' + ')}</span><span class="space-line">Line ${ln}</span></div>`;
  }).join('');
}

function renderCommentsList(comments) {
  const el = document.getElementById('commentsList');
  if (!comments.length) { el.innerHTML = emptyState('No comments found'); return; }
  el.innerHTML = comments.map(c =>
    `<div class="comment-item ${c.type === 'multi' ? 'multi' : ''}">
      <div class="comment-meta">
        <span class="comment-type-label ${c.type === 'single' ? 'ct-single' : 'ct-multi'}">${c.type === 'single' ? '//' : '/* */'}</span>
        <span class="comment-line-num">Line ${c.line}</span>
      </div>
      <div class="comment-text-val">${esc(c.text)}</div>
    </div>`
  ).join('');
}

// ─────────────────────────────────────
// REMOVE SPACES & COMMENTS
// ─────────────────────────────────────
function removeSpacesComments() {
  const src = document.getElementById('codeInput').value;
  if (!src.trim()) return;
  let clean = src;
  clean = clean.replace(/\/\*[\s\S]*?\*\//g, '');
  clean = clean.replace(/\/\/[^\n]*/g, '');
  clean = clean
    .split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim())
    .filter(line => line.length > 0)
    .join('\n');
  clean = clean.replace(/\n{3,}/g, '\n\n').trim();
  window.gCleanCode = clean;
  const panel = document.getElementById('cleanPanel');
  panel.style.display = 'block';
  document.getElementById('beforeCode').innerHTML = renderHighlightedInline(src);
  document.getElementById('afterCode').textContent = clean;
  document.getElementById('clean-meta').textContent = `${gSpaces.length} spaces + ${gComments.length} comments removed`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderHighlightedInline(src) {
  const spacePos = new Set(gSpaces.map(s => s.position));
  const cRanges  = gComments.map(c => ({ start: c.start, end: c.end, type: c.type }));
  let html = '', i = 0;
  while (i < src.length) {
    const cr = cRanges.find(r => i >= r.start && i < r.end);
    if (cr) {
      html += cr.type === 'single'
        ? `<span class="hl-comment-single">${esc(src.slice(cr.start,cr.end))}</span>`
        : `<span class="hl-comment-multi">${esc(src.slice(cr.start,cr.end))}</span>`;
      i = cr.end; continue;
    }
    if (spacePos.has(i)) { html += `<span class="hl-space">${src[i] === '\t' ? '→' : '·'}</span>`; i++; continue; }
    html += esc(src[i]); i++;
  }
  return html;
}

function copyCleanCode() {
  navigator.clipboard.writeText(window.gCleanCode || '').then(() => {
    const btn = document.querySelector('.btn-copy');
    btn.textContent = '✅ Copied!';
    setTimeout(() => btn.textContent = '📋 Copy', 1500);
  });
}

// ─────────────────────────────────────
// RENDER — Step 3
// ─────────────────────────────────────
function renderTokens(tokens) {
  document.getElementById('token-count').textContent = tokens.length + ' tokens';
  const el = document.getElementById('tokenOutput');
  if (!tokens.length) { el.innerHTML = emptyState('No tokens found'); return; }
  let html = '<table><thead><tr><th>#</th><th>Line</th><th>Type</th><th>Lexeme</th></tr></thead><tbody>';
  tokens.forEach((t, i) => {
    html += `<tr><td class="line-num">${String(i+1).padStart(2,'0')}</td><td class="line-num">${t.line}</td><td><span class="token-tag tag-${t.type}">${t.type}</span></td><td class="lexeme-val">${esc(t.lexeme)}</td></tr>`;
  });
  el.innerHTML = html + '</tbody></table>';
}

function renderStats(tokens) {
  const c = {};
  tokens.forEach(t => c[t.type] = (c[t.type]||0)+1);
  document.getElementById('stat-kw').textContent  = c.KEYWORD    || 0;
  document.getElementById('stat-id').textContent  = c.IDENTIFIER || 0;
  document.getElementById('stat-num').textContent = c.NUMBER     || 0;
  document.getElementById('stat-op').textContent  = c.OPERATOR   || 0;
  document.getElementById('stat-sym').textContent = c.SYMBOL     || 0;
  document.getElementById('stat-err').textContent = c.ERROR      || 0;
}

function renderSymbolTable(tokens) {
  const seen = {};
  tokens.filter(t => t.type === 'IDENTIFIER').forEach(t => { if (!seen[t.lexeme]) seen[t.lexeme] = { name: t.lexeme, type: '—', line: t.line }; });
  for (let i = 1; i < tokens.length; i++) {
    if (tokens[i-1].type === 'KEYWORD' && tokens[i].type === 'IDENTIFIER' && seen[tokens[i].lexeme])
      seen[tokens[i].lexeme].type = tokens[i-1].lexeme;
  }
  const entries = Object.values(seen);
  document.getElementById('sym-count').textContent = entries.length + ' entries';
  const el = document.getElementById('symbolTable');
  if (!entries.length) { el.innerHTML = emptyState('No identifiers'); return; }
  el.innerHTML = entries.map(e =>
    `<div class="sym-row"><span class="sym-name">${esc(e.name)}</span><span class="sym-type">${e.type}</span><span class="sym-lineno">L${e.line}</span></div>`
  ).join('');
}

function renderErrors(tokens) {
  const errors = tokens.filter(t => t.type === 'ERROR');
  const el = document.getElementById('errorOutput');
  if (!errors.length) { el.innerHTML = ''; return; }
  el.innerHTML = errors.map(e =>
    `<div class="error-item"><span>✕</span><span>Line ${e.line}: Unknown token <b>"${esc(e.lexeme)}"</b></span></div>`
  ).join('');
}

// ─────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────
function showLoading() {
  document.getElementById('loadingBar').style.width = '70%';
  document.getElementById('status-badge').textContent = '● Processing';
  document.getElementById('status-badge').style.color = '#f0a832';
}

function hideLoading() {
  document.getElementById('loadingBar').style.width = '0%';
  document.getElementById('status-badge').textContent = '● Done';
  document.getElementById('status-badge').style.color = '#3dd68c';
}

function clearAll() {
  document.getElementById('codeInput').value = '';
  document.getElementById('status-badge').textContent = '● Ready';
  document.getElementById('status-badge').style.color = '';
  gSpaces = []; gComments = []; gTokens = [];
  goToStep(1);
}

function loadSample() {
  document.getElementById('codeInput').value =
`// Program to calculate sum
int main() {
    /* declare variables */
    int x = 10;
    float price = 3.14;
    // check condition
    if (x == 10) {
        x = x + 1;
    }
    /* end program */
    return 0;
}`;
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function emptyState(msg) {
  return `<div class="empty-state"><div class="empty-icon">⬡</div><div class="empty-text">${msg}</div></div>`;
}
