#!/usr/bin/env node
// Generates index.html (general page) and for/<slug>/index.html (one per themes/*.json).
// No dependencies. Run: node build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const c = read('content.json');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const DEFAULT = {
  tone: 'light',
  colors: { bg: '#f4f1ea', surface: '#fbfaf6', text: '#14130f', muted: '#5e5b52', line: '#dedacd', primary: '#1b2978', onPrimary: '#ffffff', accent: '#e2552b' },
  fonts: { display: 'Bricolage Grotesque', body: 'Inter', mono: 'JetBrains Mono' },
  displayWeight: 600,
  radius: '12px',
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const FONT = /^[A-Za-z0-9 ]{2,40}$/;

function validate(t, file) {
  const err = (m) => { throw new Error(`${file}: ${m}`); };
  if (!/^[a-z0-9-]+$/.test(t.slug || '')) err('slug must be lowercase letters, digits and dashes');
  for (const k of ['company', 'role', 'why']) if (!t[k]) err(`missing ${k}`);
  if (!c.tracks[t.track]) err(`track must be one of ${Object.keys(c.tracks)}`);
  if (!Array.isArray(t.projects) || t.projects.length !== 3) err('projects must list exactly 3 ids');
  for (const p of t.projects) if (!c.projects[p]) err(`unknown project "${p}"`);
  if (!['light', 'dark'].includes(t.tone)) err('tone must be light or dark');
  for (const k of Object.keys(DEFAULT.colors)) if (!HEX.test(t.colors?.[k] || '')) err(`colors.${k} must be #rrggbb`);
  for (const k of ['display', 'body', 'mono']) if (!FONT.test(t.fonts?.[k] || '')) err(`fonts.${k} must be a Google Fonts family name`);
}

const fontsHref = (f, w) => {
  const fams = [...new Set([f.display, f.body, f.mono])];
  return 'https://fonts.googleapis.com/css2?' + fams.map((n) => `family=${n.replace(/ /g, '+')}:wght@400;500;600;700`).join('&') + '&display=swap';
};

function projectCard(id, featured, n) {
  const p = c.projects[id];
  const ext = p.link && p.link.startsWith('http');
  return `<article class="card${featured ? ' card--top' : ''}">
  <p class="label">${featured ? `<span class="num">0${n}</span>` : ''}${esc(p.kind)}</p>
  <h3>${esc(p.title)}</h3>
  <p>${esc(p.body)}</p>
  <ul class="tags">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
  ${p.link ? `<a class="more" href="${esc(p.link)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(p.linkLabel)} <span aria-hidden="true">→</span></a>` : ''}
</article>`;
}

function page(t) {
  const resume = t && t.resume ? t.resume : c.resume;
  const th = { ...DEFAULT, ...(t || {}) };
  const col = th.colors;
  const top = t ? t.projects : c.defaultProjects;
  const rest = Object.keys(c.projects).filter((id) => !top.includes(id));
  const trackOrder = t ? [t.track, ...Object.keys(c.tracks).filter((k) => k !== t.track)] : Object.keys(c.tracks);
  const title = t ? `${c.name} for ${t.company}` : `${c.name} — AI engineer, video editor, growth`;
  const desc = t ? `${c.name}'s work, arranged for the ${t.role} role at ${t.company}.` : c.sub;
  const vars = `--bg:${col.bg};--surface:${col.surface};--text:${col.text};--muted:${col.muted};--line:${col.line};--primary:${col.primary};--on-primary:${col.onPrimary};--accent:${col.accent};--font-display:'${th.fonts.display}',system-ui,sans-serif;--font-body:'${th.fonts.body}',system-ui,sans-serif;--font-mono:'${th.fonts.mono}',ui-monospace,monospace;--display-weight:${th.displayWeight};--radius:${th.radius}`;

  return `<!doctype html>
<html lang="en" data-tone="${th.tone}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${col.bg}">
${t ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsHref(th.fonts)}">
<link rel="stylesheet" href="/site.css">
<style>:root{${vars}}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="brand" href="/">${esc(c.name)}</a>
  <nav aria-label="Sections">
    <a href="#work">Work</a>
    <a href="#creators">Video</a>
    <a href="#contact">Contact</a>
    <a class="btn btn--small" href="${resume}" download>Resume</a>
  </nav>
</header>
<main id="main">
<section class="hero${t ? " hero--for" : ""}">
  ${t ? `<p class="for"><span class="dot" aria-hidden="true"></span>For the ${esc(t.role)} role at ${esc(t.company)}</p>
  <h1>${esc(t.why)}</h1>
  <p class="sub">${t.track==="video" ? "I edit creator reels, YouTube videos and ads in Premiere Pro and DaVinci Resolve. Explore the agency work at Yatri Media and my selected edits below." : esc(c.sub)}</p>` : `<p class="for"><span class="dot" aria-hidden="true"></span>${esc(c.location)}</p>
  <h1>${esc(c.headline)}</h1>
  <p class="sub">${esc(c.sub)}</p>`}
  <div class="cta">
    ${t?.track==="video" ? `<a class="btn" href="https://www.yatrimedia.com/">Yatri Media · Video portfolio ↗</a>` : ""}
    <a class="btn" href="mailto:${c.email}">Email me</a>
    <a class="btn btn--ghost" href="${resume}" download>Download resume</a>
    <a class="link" href="#work">See the work <span aria-hidden="true">↓</span></a>
  </div>
</section>

${t && t.pitch ? `<section class="work pitch" aria-label="What I would build for ${esc(t.company)}">
  <div class="head">
    <p class="label">For ${esc(t.company)}</p>
    <h2>${esc(t.pitch.title)}</h2>
  </div>
  <div class="grid">
    <article class="card card--top"><p class="label"><span class="num">01</span>What I noticed</p><p>${esc(t.pitch.gap)}</p></article>
    <article class="card card--top"><p class="label"><span class="num">02</span>What I'd build</p><p>${esc(t.pitch.plan)}</p>${t.pitch.link ? `<a class="more" href="${esc(t.pitch.link)}" target="_blank" rel="noopener">See it <span aria-hidden="true">→</span></a>` : ''}</article>
  </div>
</section>` : ''}

${t?.track==='video' ? '' : `<section class="tracks" aria-label="What I do">
  ${trackOrder.map((k, i) => {
    const tr = c.tracks[k];
    return `<div class="track${t && i === 0 ? ' track--lead' : ''}">
    <p class="label">${t && i === 0 ? 'Most relevant here' : `Track 0${i + 1}`}</p>
    <h2>${esc(tr.label)}</h2>
    <p>${esc(tr.body)}</p>
    <ul class="tags">${tr.tags.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
  </div>`;
  }).join('\n  ')}
</section>`}

<section id="work" class="work">
  <div class="head">
    <p class="label">Work</p>
    <h2>${t ? `Three projects closest to this role` : 'Selected projects'}</h2>
  </div>
  <div class="grid grid--top">
    ${top.map((id, i) => projectCard(id, true, i + 1)).join('\n    ')}
  </div>
  ${t?.track==='video' ? '' : `<h3 class="minor">More work</h3>
  <div class="grid">
    ${rest.map((id) => projectCard(id, false)).join('\n    ')}
  </div>`}
</section>

<section id="creators" class="creators">
  <div class="head">
    <p class="label">Video</p>
    <h2>Creators I edit for</h2>
  </div>
  <div class="creator-row">
    ${c.creators.map((cr) => `<a class="creator" href="${cr.url}" target="_blank" rel="noopener">
      ${cr.stat ? `<span class="stat">${esc(cr.stat)}</span><span class="stat-label">${esc(cr.statLabel)}</span>` : '<span class="stat stat--quiet">Reels</span><span class="stat-label">ongoing editing</span>'}
      <span class="handle">@${esc(cr.handle)} <span aria-hidden="true">↗</span></span>
    </a>`).join('\n    ')}
  </div>
  <p class="note">Two years of ecommerce video editing in Premiere Pro: reels, YouTube and ads. <a href="${c.samples}" target="_blank" rel="noopener">Open the work samples folder</a>.</p>
</section>

<section id="contact" class="contact">
  <h2>${t ? `Happy to walk the ${esc(t.company)} team through any of this.` : 'Have a role or a project in mind?'}</h2>
  <a class="mail" href="mailto:${c.email}">${c.email}</a>
  <div class="cta">
    <a class="btn" href="${resume}" download>Download resume</a>
    <a class="btn btn--ghost" href="${c.linkedin}" target="_blank" rel="noopener">LinkedIn</a>
    <a class="btn btn--ghost" href="${c.github}" target="_blank" rel="noopener">GitHub</a>
  </div>
</section>
</main>
<footer class="foot">
  ${t ? `<p>Kanishk Thakar made this page for his application to ${esc(t.company)}. It is a personal page: it is not affiliated with, made by, or endorsed by ${esc(t.company)}.</p>` : ''}
  <p>© ${new Date().getFullYear()} ${esc(c.name)} · ${esc(c.location)}${t ? ' · <a href="/">General portfolio</a>' : ''} · <a href="/human.html">The experimental version of this site</a></p>
</footer>
</body>
</html>
`;
}

writeFileSync(join(root, 'index.html'), page(null));
rmSync(join(root, 'for'), { recursive: true, force: true });
const made = [];
for (const f of readdirSync(join(root, 'themes')).filter((f) => f.endsWith('.json')).sort()) {
  const t = read(join('themes', f));
  validate(t, f);
  if (`${t.slug}.json` !== f) throw new Error(`${f}: slug must match file name`);
  mkdirSync(join(root, 'for', t.slug), { recursive: true });
  writeFileSync(join(root, 'for', t.slug, 'index.html'), page(t));
  made.push(t.slug);
}
console.log(`Built index.html and ${made.length} company pages: ${made.join(', ')}`);
