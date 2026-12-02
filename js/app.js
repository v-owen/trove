import {
  CATEGORIES, CATEGORY_ORDER, classifyFile, classifyText, classifyUrl,
  extOf, isTextLikeFile, mergeTags, normalizeUrl, titleFromFileName, titleFromUrl,
} from './classify.js';
import {
  classifyWithAI, clearAIConfig, getAIStatus, listModels, loadAIConfig, saveAIConfig, testAIConfig,
} from './ai.js';
import * as db from './storage.js';
import { playFilingSound, prepareFilingSound, setFilingSoundsEnabled } from './sound.js';
import {
  FILE_SCORE_CURVE, MAX_FILE_MULTIPLIER, WORLDS, fileMultiplier, formatDistance, formatMultiplier,
  formatScoringSize, journeyAmount, journeyAt, journeyPoint, milestonesReached, stepUnits, stepsFromUnits,
} from './worlds.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const ICON = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const state = {
  items: [],
  view: 'all',
  query: '',
  sort: 'newest',
  layout: localStorage.getItem('trove-layout') || 'grid',
  theme: localStorage.getItem('trove-theme') || 'light',
  soundEnabled: localStorage.getItem('trove-sounds') !== 'off',
  world: localStorage.getItem('trove-world') || 'sea',
  journeys: {},
  storageMode: 'browser',
  selectedId: null,
  blobs: new Map(),
  blobUrls: new Map(),
  loading: true,
  pendingUndo: null,
  addMode: null,
  confirmAction: null,
  animateNext: true,
  ai: { configured: false, baseUrl: '', model: '', source: 'none', hasKey: false },
  aiWarned: false,
};

const els = {
  html: document.documentElement,
  sidebar: $('#sidebar'),
  sidebarScrim: $('#sidebar-scrim'),
  menuBtn: $('#menu-btn'),
  smartNav: $('#smart-nav'),
  categoryNav: $('#category-nav'),
  collectionCount: $('#collection-count'),
  statItems: $('#stat-items'),
  statSize: $('#stat-size'),
  search: $('#search'),
  searchWrap: $('.search-wrap'),
  searchClear: $('#search-clear'),
  sort: $('#sort'),
  layoutGrid: $('#layout-grid'),
  layoutList: $('#layout-list'),
  themeToggle: $('#theme-toggle'),
  soundToggle: $('#sound-toggle'),
  worldPicker: $('#world-picker'),
  worldBtn: $('#world-btn'),
  worldPop: $('#world-pop'),
  worldOptions: $$('#world-options .world-option'),
  worldCurrent: $('#world-current'),
  exportBtn: $('#export-btn'),
  importBtn: $('#import-btn'),
  importInput: $('#import-input'),
  clearBtn: $('#clear-btn'),
  fileInput: $('#file-input'),
  pickFiles: $('#pick-files'),
  pasteClipboard: $('#paste-clipboard'),
  addLink: $('#add-link'),
  addNote: $('#add-note'),
  dropzone: $('#dropzone'),
  storageNote: $('#storage-note'),
  storageStamp: $('#storage-stamp'),
  dropTitle: $('#drop-title'),
  dropOverlay: $('#drop-overlay'),
  dropOrbIcon: $('#drop-orb-icon'),
  dropPrompt: $('#drop-prompt'),
  dropReward: $('#drop-reward'),
  journeyIcon: $('#journey-icon'),
  journeyMetric: $('#journey-metric'),
  journeyPosition: $('#journey-position'),
  journeyTotal: $('#journey-total'),
  journeyProgress: $('#journey-progress'),
  journeyDestination: $('#journey-destination'),
  journeyRemaining: $('#journey-remaining'),
  journeyMilestones: $('#journey-milestones'),
  journeyBaseScore: $('#journey-base-score'),
  journeyScoreExamples: $('#journey-score-examples'),
  catalog: $('#catalog'),
  viewEyebrow: $('#view-eyebrow'),
  viewCreature: $('#view-creature'),
  viewTitle: $('#view-title'),
  viewBlurb: $('#view-blurb'),
  resultCount: $('#result-count'),
  filterClear: $('#filter-clear'),
  drawer: $('#drawer'),
  drawerScrim: $('#drawer-scrim'),
  dCatChip: $('#d-cat-chip'),
  dCatLabel: $('#d-cat-label'),
  dFav: $('#d-fav'),
  dClose: $('#d-close'),
  dPreview: $('#d-preview'),
  dTitle: $('#d-title'),
  dMeta: $('#d-meta'),
  dWhy: $('#d-why'),
  dWhyText: $('#d-why-text'),
  dCategory: $('#d-category'),
  dTags: $('#d-tags'),
  dNotes: $('#d-notes'),
  dFacts: $('#d-facts'),
  dOpen: $('#d-open'),
  dCopy: $('#d-copy'),
  dDelete: $('#d-delete'),
  addDialog: $('#add-dialog'),
  addForm: $('#add-form'),
  addTitle: $('#add-title'),
  addFields: $('#add-fields'),
  addError: $('#add-error'),
  addSubmit: $('#add-submit'),
  confirmDialog: $('#confirm-dialog'),
  confirmTitle: $('#confirm-title'),
  confirmCopy: $('#confirm-copy'),
  confirmOk: $('#confirm-ok'),
  aiBtn: $('#ai-btn'),
  aiNote: $('#ai-note'),
  aiNoteText: $('#ai-note-text'),
  aiDialog: $('#ai-dialog'),
  aiForm: $('#ai-form'),
  aiBase: $('#ai-base'),
  aiModel: $('#ai-model'),
  aiKey: $('#ai-key'),
  aiError: $('#ai-error'),
  aiTest: $('#ai-test'),
  aiStatus: $('#ai-status'),
  aiStatusText: $('#ai-status-text'),
  aiClear: $('#ai-clear'),
  aiTestBtn: $('#ai-test-btn'),
  toasts: $('#toasts'),
  seaBubbles: $('#sea-bubbles'),
  filing: $('#filing'),
  filingBubbles: $('#filing-bubbles'),
  filingImpact: $('#filing-impact'),
  filingIcon: $('#filing-icon'),
  filingTitle: $('#filing-title'),
  filingCount: $('#filing-count'),
  filingHabitat: $('#filing-habitat'),
  filingAward: $('#filing-award'),
  filingScoreBasis: $('#filing-score-basis'),
  filingFrom: $('#filing-from'),
  filingTo: $('#filing-to'),
  filingPosition: $('#filing-position'),
};

const SEA_VIEWS = {
  all: { label: 'The Whole Sea', icon: 'wave', eyebrow: 'Every depth', blurb: 'Everything you’ve dropped, drifting in one place.' },
  favorites: { label: 'Keepers', icon: 'star', eyebrow: 'Set aside', blurb: 'The things you want within reach.' },
  recent: { label: 'Fresh Catch', icon: 'clock', eyebrow: 'Last seven days', blurb: 'What surfaced this week.' },
};
const SMART_VIEWS = {
  all: { label: 'All items', icon: 'grid', eyebrow: 'Catalogue', blurb: 'Your saved links, files and notes.' },
  favorites: SEA_VIEWS.favorites,
  recent: { label: 'Recently added', icon: 'clock', eyebrow: 'Last seven days', blurb: 'Items you’ve added this week.' },
};

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------------------------------------- *
 * Helpers
 * ---------------------------------------------------------------- */

const uid = () => 'it_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

function categoryOf(key) {
  return CATEGORIES[key] || CATEGORIES.other;
}

function catStyle(key) {
  return `--cat: var(--c-${CATEGORIES[key] ? key : 'other'})`;
}

function fmtBytes(bytes = 0) {
  if (!bytes) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const n = bytes / 1024 ** i;
  return `${n >= 10 || i === 0 ? Math.round(n) : n.toFixed(1)} ${units[i]}`;
}

function fmtDate(ts) {
  const date = new Date(ts);
  const now = new Date();
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric',
  });
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const min = 60_000;
  const hour = 60 * min;
  const day = 24 * hour;
  if (diff < min) return 'just now';
  if (diff < hour) return `${Math.floor(diff / min)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  if (diff < 2 * day) return 'yesterday';
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return fmtDate(ts);
}

function itemSize(item) {
  if (item.size) return item.size;
  if (item.kind === 'text') return new Blob([item.text || '']).size;
  if (item.kind === 'link') return new Blob([item.url || '']).size;
  return 0;
}

function totalSize() {
  return state.items.reduce((sum, item) => sum + itemSize(item), 0);
}

function faviconUrl(domain) {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain || '')}&sz=64`;
}

function itemSub(item) {
  if (item.kind === 'link') return item.domain || '';
  if (item.kind === 'text') {
    const words = (item.text || '').trim().split(/\s+/).filter(Boolean).length;
    return `${words} word${words === 1 ? '' : 's'}`;
  }
  const ext = (item.ext || extOf(item.fileName || '')).toUpperCase();
  const size = item.size ? fmtBytes(item.size) : '';
  return [ext, size].filter(Boolean).join(' · ');
}

function searchHaystack(item) {
  const cat = categoryOf(item.category).label;
  return [
    item.title, item.url, item.domain, item.fileName,
    item.preview?.slice(0, 2000), item.text?.slice(0, 4000), item.notes,
    cat, ...(item.tags || []),
  ].filter(Boolean).join(' ').toLowerCase();
}

function wordCount(text = '') {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isImageItem(item) {
  return item.kind === 'file' && (String(item.mime || '').startsWith('image/') || item.category === 'images');
}

function isVideoItem(item) {
  return item.kind === 'file' && (String(item.mime || '').startsWith('video/') || item.category === 'video');
}

function isAudioItem(item) {
  return item.kind === 'file' && (String(item.mime || '').startsWith('audio/') || item.category === 'audio');
}

async function getObjectUrl(item) {
  if (!item || item.kind !== 'file') return null;
  if (state.blobUrls.has(item.id)) return state.blobUrls.get(item.id);
  let blob = state.blobs.get(item.id);
  if (!blob) {
    blob = await db.getBlob(item.id);
    if (blob) state.blobs.set(item.id, blob);
  }
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  state.blobUrls.set(item.id, url);
  return url;
}

const pendingSaves = new Map();
const deletingItems = new Set();

function saveSoon(item, delay = 400) {
  clearTimeout(item._saveTimer);
  item._saveTimer = setTimeout(() => saveNow(item), delay);
}

function stripRuntime(item) {
  const copy = { ...item };
  delete copy._saveTimer;
  return copy;
}

function queueItemSave(item) {
  const snapshot = stripRuntime(item);
  const previous = pendingSaves.get(item.id);
  const pending = previous
    ? previous.catch(() => {}).then(() => db.putItem(snapshot))
    : db.putItem(snapshot);
  pendingSaves.set(item.id, pending);
  const release = () => {
    if (pendingSaves.get(item.id) === pending) pendingSaves.delete(item.id);
  };
  pending.then(release, release);
  return pending;
}

async function saveNow(item) {
  clearTimeout(item._saveTimer);
  if (deletingItems.has(item.id)) return false;
  item.updatedAt = Date.now();
  try {
    await queueItemSave(item);
    return true;
  } catch (error) {
    toast(error.message || 'Could not save the item.', { icon: 'box' });
    return false;
  }
}

/* ---------------------------------------------------------------- *
 * Boot
 * ---------------------------------------------------------------- */

async function init() {
  applyTheme(state.theme);
  applySoundPreference(state.soundEnabled);
  applyWorld(state.world);
  applyLayout(state.layout);
  els.sort.value = state.sort;
  buildCategorySelect();
  bindEvents();
  setShortcutLabels();
  buildBubbleField(els.seaBubbles, 18);
  els.filingImpact.innerHTML = Array.from({ length: 8 }, (_, index) => `<i style="--angle: ${index * 45}deg"></i>`).join('');

  loadAIConfig().then((ai) => {
    state.ai = ai;
    updateAIUI();
  });

  try {
    state.storageMode = await db.storageMode();
    if (state.storageMode === 'postgres') {
      els.storageNote.textContent = 'Saved in PostgreSQL';
      els.storageStamp.textContent = 'Stored in PostgreSQL';
    }
    const [items, journeys] = await Promise.all([db.getAllItems(), db.getJourneys()]);
    for (const [world, steps] of Object.entries(journeys)) {
      state.journeys[world] = Math.max(state.journeys[world] || 0, steps);
    }
    const loaded = items
      .filter((item) => item && item.id)
      .map((item) => ({
        favorite: false,
        tags: [],
        notes: '',
        kind: 'file',
        ...item,
        tags: item.tags || [],
        category: CATEGORIES[item.category] ? item.category : 'other',
      }));
    const byId = new Map(loaded.map((item) => [item.id, item]));
    for (const item of state.items) byId.set(item.id, item);
    state.items = [...byId.values()].sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    console.error('Could not load catalog', err);
    const message = err.message || 'Could not open catalogue storage.';
    toast(message, { icon: 'box', duration: 7000 });
  }

  state.loading = false;
  renderSidebar();
  renderJourney();
  render();
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

/* ---------------------------------------------------------------- *
 * Theme & layout
 * ---------------------------------------------------------------- */

function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  els.html.dataset.theme = state.theme;
  localStorage.setItem('trove-theme', state.theme);
  els.themeToggle.innerHTML = ICON(state.theme === 'dark' ? 'sun' : 'moon');
  els.themeToggle.setAttribute('aria-label', `Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`);
}

function applySoundPreference(enabled) {
  state.soundEnabled = enabled;
  setFilingSoundsEnabled(enabled);
  localStorage.setItem('trove-sounds', enabled ? 'on' : 'off');
  els.soundToggle.setAttribute('aria-pressed', String(enabled));
  els.soundToggle.title = enabled ? 'Mute filing sounds' : 'Enable filing sounds';
  els.soundToggle.innerHTML = ICON(enabled ? 'volume' : 'volume-off');
}

function applyWorld(world) {
  const selected = els.worldOptions.find((option) => option.dataset.world === world) || els.worldOptions[0];
  if (state.world !== selected.dataset.world) hideFilingScene();
  state.world = selected.dataset.world;
  els.html.dataset.world = state.world;
  localStorage.setItem('trove-world', state.world);
  els.worldCurrent.textContent = $('strong', selected).textContent;
  els.dropTitle.textContent = state.world === 'sea' ? 'Drop it in the deep' : 'Drop anything';
  const theme = WORLDS[state.world];
  els.dropOrbIcon.setAttribute('href', `#i-${theme.icon}`);
  els.dropPrompt.textContent = theme.prompt;
  const base = formatDistance(state.world, theme.step);
  els.dropReward.textContent = `Links and notes earn ${base}. File size raises the reward up to ${formatMultiplier(MAX_FILE_MULTIPLIER)}.`;
  renderJourney();
  renderScoring(state.world, base);
  for (const option of els.worldOptions) {
    option.setAttribute('aria-selected', String(option === selected));
  }
}

function renderScoring(world, base) {
  els.journeyBaseScore.textContent = `Links and notes earn ${base} each. File rewards rise between these examples. Batches add up each file’s reward.`;
  els.journeyScoreExamples.innerHTML = FILE_SCORE_CURVE.map(([size, multiplier]) => {
    const sizeLabel = size === 0 ? '0 B' : `${size} MiB${multiplier === MAX_FILE_MULTIPLIER ? ' and up' : ''}`;
    const reward = formatDistance(world, journeyAmount(world, multiplier));
    return `<tr><td>${sizeLabel}</td><td>${esc(reward)} <small>${esc(formatMultiplier(multiplier))}</small></td></tr>`;
  }).join('');
}

function renderJourney() {
  const world = state.world;
  const { icon, metric, milestones } = WORLDS[world];
  const amount = journeyAmount(world, state.journeys[world]);
  const { point, stage, next, remaining, percent } = journeyAt(world, amount);
  els.journeyIcon.innerHTML = ICON(icon);
  els.journeyMetric.textContent = metric;
  els.journeyPosition.textContent = world === 'atlas' ? `${point} · ${stage}` : stage;
  els.journeyTotal.textContent = formatDistance(world, amount);
  els.journeyProgress.value = percent;
  els.journeyDestination.textContent = next ? `Next: ${next}` : 'All milestones reached';
  els.journeyRemaining.hidden = !next;
  els.journeyRemaining.textContent = next ? `${formatDistance(world, remaining)} to go` : '';
  els.journeyMilestones.innerHTML = milestones.slice(1).map(([target, name]) => {
    const reached = amount >= target;
    const status = reached ? 'reached' : name === next ? 'next' : 'pending';
    const label = reached ? 'Reached' : name === next ? 'Next' : '';
    const marker = reached ? ICON('check') : '<span aria-hidden="true"></span>';
    return `<li data-status="${status}"><span class="milestone-marker">${marker}</span><span>${esc(name)}${label ? ` <small>${label}</small>` : ''}</span><span class="milestone-target">${esc(journeyPoint(world, target))}</span></li>`;
  }).join('');
}

function setWorldPickerOpen(open, restoreFocus = false) {
  els.worldPop.hidden = !open;
  els.worldBtn.setAttribute('aria-expanded', String(open));
  if (open) {
    $('[aria-selected="true"]', els.worldPop).focus();
  } else if (restoreFocus) {
    els.worldBtn.focus();
  }
}

function onWorldPickerKeyDown(event) {
  const index = els.worldOptions.indexOf(event.target);
  const count = els.worldOptions.length;
  let next;
  switch (event.key) {
    case 'ArrowDown': next = (index + 1) % count; break;
    case 'ArrowUp': next = (index + count - 1) % count; break;
    case 'Home': next = 0; break;
    case 'End': next = count - 1; break;
    default: return;
  }
  event.preventDefault();
  els.worldOptions[next].focus();
}

function applyLayout(layout) {
  state.layout = layout === 'list' ? 'list' : 'grid';
  localStorage.setItem('trove-layout', state.layout);
  els.layoutGrid?.classList.toggle('is-active', state.layout === 'grid');
  els.layoutList?.classList.toggle('is-active', state.layout === 'list');
  els.catalog.classList.toggle('is-list', state.layout === 'list');
}

function setShortcutLabels() {
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
  if (isMac) return;
  const searchKbd = $('.search-kbd');
  if (searchKbd) searchKbd.textContent = 'Ctrl K';
  const hint = $('.dz-hint span');
  if (hint) hint.innerHTML = 'or paste with <kbd>Ctrl</kbd><kbd>V</kbd>';
}

/* ---------------------------------------------------------------- *
 * Sidebar
 * ---------------------------------------------------------------- */

function renderSidebar() {
  const counts = Object.fromEntries(CATEGORY_ORDER.map((key) => [key, 0]));
  let favorites = 0;
  for (const item of state.items) {
    counts[item.category] = (counts[item.category] || 0) + 1;
    if (item.favorite) favorites += 1;
  }

  const smartCounts = { all: state.items.length, favorites, recent: 0 };
  const recentCutoff = Date.now() - 7 * 86400_000;
  smartCounts.recent = state.items.filter((item) => item.createdAt > recentCutoff).length;

  const smartViews = state.world === 'sea' ? SEA_VIEWS : SMART_VIEWS;
  els.smartNav.innerHTML = Object.entries(smartViews).map(([key, view]) => `
    <button class="nav-item ${state.view === key ? 'is-active' : ''}" type="button" data-view="${key}" style="--cat: var(--accent)">
      <svg class="icon nav-icon" aria-hidden="true"><use href="#i-${view.icon}"/></svg>
      <span class="nav-label">${view.label}</span>
      <span class="nav-count">${smartCounts[key]}</span>
    </button>
  `).join('');

  els.categoryNav.innerHTML = CATEGORY_ORDER.map((key) => {
    const cat = CATEGORIES[key];
    const active = state.view === `cat:${key}`;
    return `
      <button class="nav-item ${active ? 'is-active' : ''}" type="button" data-view="cat:${key}" style="${catStyle(key)}">
        <svg class="icon nav-icon" aria-hidden="true"><use href="#i-${cat.icon}"/></svg>
        <span class="nav-label">${cat.label}</span>
        <span class="nav-count">${counts[key]}</span>
      </button>`;
  }).join('');

  const activeCollections = CATEGORY_ORDER.filter((key) => counts[key] > 0).length;
  els.collectionCount.textContent = `${activeCollections} in use`;
  els.statItems.textContent = state.items.length.toLocaleString();
  els.statSize.textContent = fmtBytes(totalSize());
}

/* ---------------------------------------------------------------- *
 * Catalog
 * ---------------------------------------------------------------- */

function getFiltered() {
  let items = state.items;

  if (state.view === 'favorites') items = items.filter((item) => item.favorite);
  else if (state.view === 'recent') {
    const cutoff = Date.now() - 7 * 86400_000;
    items = items.filter((item) => item.createdAt > cutoff);
  } else if (state.view.startsWith('cat:')) {
    const category = state.view.slice(4);
    items = items.filter((item) => item.category === category);
  }

  const tokens = state.query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length) {
    items = items.filter((item) => {
      const hay = searchHaystack(item);
      return tokens.every((token) => hay.includes(token));
    });
  }

  const sorted = [...items];
  switch (state.sort) {
    case 'oldest': sorted.sort((a, b) => a.createdAt - b.createdAt); break;
    case 'name': sorted.sort((a, b) => (a.title || '').localeCompare(b.title || '')); break;
    case 'largest': sorted.sort((a, b) => itemSize(b) - itemSize(a)); break;
    case 'category': sorted.sort((a, b) => (CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)) || (b.createdAt - a.createdAt)); break;
    default: sorted.sort((a, b) => b.createdAt - a.createdAt);
  }
  return sorted;
}

function viewMeta() {
  if (state.view.startsWith('cat:')) {
    const cat = categoryOf(state.view.slice(4));
    return { label: cat.label, icon: cat.icon, eyebrow: 'Habitat', blurb: cat.blurb };
  }
  const smartViews = state.world === 'sea' ? SEA_VIEWS : SMART_VIEWS;
  return smartViews[state.view] || smartViews.all;
}

function renderViewHeading() {
  const meta = viewMeta();
  els.viewCreature.innerHTML = ICON(meta.icon || 'wave');
  els.viewTitle.textContent = meta.label;
  els.viewBlurb.textContent = meta.blurb;
  els.viewEyebrow.textContent = meta.eyebrow;
}

function render() {
  renderViewHeading();
  const filtered = getFiltered();
  const query = state.query.trim();
  els.catalog.classList.toggle('no-anim', !state.animateNext);
  state.animateNext = false;
  els.resultCount.textContent = query
    ? `${filtered.length} of ${state.items.length}`
    : `${filtered.length} item${filtered.length === 1 ? '' : 's'}`;
  els.filterClear.hidden = !query;
  els.searchWrap.classList.toggle('has-value', Boolean(els.search.value));
  els.searchClear.hidden = !els.search.value;

  if (state.loading) {
    els.catalog.innerHTML = `<div class="empty"><p>Opening the dive…</p></div>`;
    return;
  }

  if (!state.items.length) {
    els.catalog.innerHTML = emptyCatalogHTML();
    return;
  }

  if (!filtered.length) {
    els.catalog.innerHTML = noResultsHTML(query);
    return;
  }

  els.catalog.innerHTML = filtered.map((item, index) => cardHTML(item, index)).join('');
  hydrateImages(filtered);
}

function cardHTML(item, index) {
  const cat = categoryOf(item.category);
  const tags = (item.tags || []).slice(0, 3);
  const fav = Boolean(item.favorite);
  const sub = itemSub(item);
  const time = timeAgo(item.createdAt);
  return `
    <article class="card" data-id="${esc(item.id)}" tabindex="0" role="button" aria-label="${esc(item.title)}" style="${catStyle(item.category)}; --i: ${Math.min(index, 24)}">
      <div class="card-preview">
        ${previewHTML(item)}
      </div>
      <div class="card-body">
        <h3 class="card-title" title="${esc(item.title)}">${esc(item.title)}</h3>
        <div class="card-meta">
          <span class="cat-dot"></span>
          <span class="meta-cat">${cat.label}</span>
          ${sub ? `<span class="meta-sep">·</span><span class="meta-sub">${esc(sub)}</span>` : ''}
          <time datetime="${new Date(item.createdAt).toISOString()}" title="${esc(new Date(item.createdAt).toLocaleString())}">${time}</time>
        </div>
        <div class="card-tags">
          ${tags.map((tag) => `<span class="tag-pill">${esc(tag)}</span>`).join('')}
        </div>
      </div>
      <button class="icon-btn fav-btn ${fav ? 'is-active' : ''}" type="button" data-fav="${esc(item.id)}"
        aria-label="${fav ? 'Remove from favorites' : 'Add to favorites'}" aria-pressed="${fav}" title="Favorite">
        ${ICON('star')}
      </button>
    </article>`;
}

function previewHTML(item) {
  const cat = categoryOf(item.category);

  if (isImageItem(item)) {
    return `
      <div class="card-media-icon">${ICON(cat.icon)}</div>
      <img class="card-thumb" data-thumb="${esc(item.id)}" alt="" />
      <span class="ext-badge">${esc((item.ext || extOf(item.fileName || '')).toUpperCase() || 'IMG')}</span>`;
  }

  if (item.kind === 'link') {
    return `
      <div class="card-link-content">
        ${linkTile(item)}
        <span class="card-host">${esc(item.domain || '')}</span>
      </div>`;
  }

  if (item.kind === 'text') {
    const snippet = (item.text || '').replace(/\s+/g, ' ').slice(0, 220);
    return `
      <div class="card-media-icon list-only">${ICON(cat.icon)}</div>
      <div class="card-quote">${esc(snippet)}</div>
      <span class="card-note-label">Note</span>`;
  }

  if (item.preview && String(item.preview).trim()) {
    const snippet = item.preview.replace(/\s+/g, ' ').slice(0, 220);
    return `
      <div class="card-media-icon list-only">${ICON(cat.icon)}</div>
      <div class="card-quote">${esc(snippet)}</div>
      <span class="ext-badge">${esc((item.ext || '').toUpperCase())}</span>`;
  }

  return `
    <div class="card-media-icon">${ICON(cat.icon)}</div>
    <span class="ext-badge">${esc((item.ext || '').toUpperCase() || 'FILE')}</span>`;
}

function linkTile(item) {
  const domain = item.domain || '';
  const letter = (domain.replace(/^www\./, '')[0] || '?').toUpperCase();
  return `
    <div class="card-favicon">
      <span class="favicon-fallback">${esc(letter)}</span>
      <img src="${faviconUrl(domain)}" alt="" loading="lazy" referrerpolicy="no-referrer"
        onerror="this.style.display='none'" />
    </div>`;
}

async function hydrateImages(items) {
  const images = items.filter(isImageItem).slice(0, 80);
  await Promise.all(images.map(async (item) => {
    const img = $(`img.card-thumb[data-thumb="${CSS.escape(item.id)}"]`);
    if (!img) return;
    const url = await getObjectUrl(item);
    if (!url) return;
    img.onload = () => img.classList.add('is-loaded');
    img.src = url;
    if (img.complete) img.classList.add('is-loaded');
  }));
}

function emptyCatalogHTML() {
  return `
    <div class="empty">
      <h2>Nothing filed yet</h2>
      <p>Drop a link, a file, a screenshot or a note. Trove reads the clues and finds a habitat.</p>
      <div class="empty-actions">
        <button class="btn primary" type="button" data-demo>${ICON('plus')} Load sample entries</button>
        <button class="btn ghost" type="button" data-empty-files>${ICON('folder')} Choose files</button>
      </div>
    </div>`;
}

function noResultsHTML(query) {
  const meta = viewMeta();
  return `
    <div class="empty">
      <h2>No matches${query ? ` for “${esc(query)}”` : ''}</h2>
      <p>Nothing in ${esc(meta.label)} matches that search. Try a shorter word, a tag, or a domain.</p>
      <div class="empty-actions">
        <button class="btn ghost" type="button" data-clear-search>${ICON('close')} Clear search</button>
      </div>
    </div>`;
}

/* ---------------------------------------------------------------- *
 * Events
 * ---------------------------------------------------------------- */

let searchTimer = 0;
let dragDepth = 0;

function bindEvents() {
  function unlockSound(event) {
    if (event.isTrusted && navigator.userActivation?.hasBeenActive !== false) prepareFilingSound();
  }
  document.addEventListener('click', unlockSound, { capture: true });
  document.addEventListener('keydown', unlockSound, { capture: true });

  els.sidebar.addEventListener('click', (event) => {
    const target = event.target.closest('[data-view]');
    if (!target) return;
    event.preventDefault();
    setView(target.dataset.view);
    if (window.innerWidth <= 940) closeSidebar();
  });

  els.search.addEventListener('input', () => {
    els.searchWrap.classList.toggle('has-value', Boolean(els.search.value));
    els.searchClear.hidden = !els.search.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = els.search.value;
      render();
    }, 80);
  });

  els.searchClear.addEventListener('click', () => {
    clearSearch();
    els.search.focus();
  });

  els.filterClear.addEventListener('click', clearSearch);
  els.sort.addEventListener('change', () => {
    state.sort = els.sort.value;
    render();
  });

  els.layoutGrid.addEventListener('click', () => {
    applyLayout('grid');
    render();
  });
  els.layoutList.addEventListener('click', () => {
    applyLayout('list');
    render();
  });

  els.themeToggle.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  els.soundToggle.addEventListener('click', () => {
    applySoundPreference(!state.soundEnabled);
    if (state.soundEnabled) prepareFilingSound();
  });

  els.worldBtn.addEventListener('click', () => setWorldPickerOpen(els.worldPop.hidden, true));
  els.worldPop.addEventListener('click', (event) => {
    const option = event.target.closest('.world-option');
    if (!option) return;
    applyWorld(option.dataset.world);
    renderSidebar();
    renderViewHeading();
    if (els.sidebar.classList.contains('is-open')) {
      closeSidebar();
      els.menuBtn.focus();
    } else {
      setWorldPickerOpen(false, true);
    }
  });
  els.worldPop.addEventListener('keydown', onWorldPickerKeyDown);
  function dismissWorldPicker(event) {
    if (!els.worldPop.hidden && !els.worldPicker.contains(event.target)) setWorldPickerOpen(false);
  }
  document.addEventListener('click', dismissWorldPicker);
  document.addEventListener('focusin', dismissWorldPicker);

  els.menuBtn.addEventListener('click', openSidebar);
  els.sidebarScrim.addEventListener('click', closeSidebar);

  els.pickFiles.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', () => {
    if (els.fileInput.files?.length) ingestFiles([...els.fileInput.files]);
    els.fileInput.value = '';
  });

  els.addLink.addEventListener('click', () => openAddDialog('link'));
  els.addNote.addEventListener('click', () => openAddDialog('note'));

  els.exportBtn.addEventListener('click', exportCatalog);
  els.importBtn.addEventListener('click', () => els.importInput.click());
  els.importInput.addEventListener('change', () => {
    const file = els.importInput.files?.[0];
    if (file) importCatalog(file);
    els.importInput.value = '';
  });
  els.clearBtn.addEventListener('click', confirmClearCatalog);

  els.catalog.addEventListener('click', handleCatalogClick);
  els.catalog.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('button')) return;
    const card = event.target.closest('.card');
    if (!card) return;
    event.preventDefault();
    openDrawer(card.dataset.id);
  });

  /* Global drag & drop */
  window.addEventListener('dragenter', onDragEnter);
  window.addEventListener('dragover', onDragOver);
  window.addEventListener('dragleave', onDragLeave);
  window.addEventListener('drop', onDrop);
  window.addEventListener('dragend', hideDropOverlay);
  window.addEventListener('blur', hideDropOverlay);

  document.addEventListener('paste', onPaste);
  els.pasteClipboard.addEventListener('click', readClipboard);

  /* Detail drawer */
  els.dClose.addEventListener('click', closeDrawer);
  els.drawerScrim.addEventListener('click', closeDrawer);
  els.dFav.addEventListener('click', () => {
    if (state.selectedId) toggleFavorite(state.selectedId, { fromDrawer: true });
  });
  els.dDelete.addEventListener('click', () => {
    const item = selectedItem();
    if (item) removeItem(item);
  });
  els.dOpen.addEventListener('click', openSelected);
  els.dCopy.addEventListener('click', copySelected);

  bindDrawerFields();
  bindAddDialog();
  bindConfirmDialog();
  bindAIDialog();

  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', () => {
    if (window.innerWidth > 940) closeSidebar();
  });
}

function setView(view) {
  state.view = view || 'all';
  state.animateNext = true;
  renderSidebar();
  render();
}

function clearSearch() {
  els.search.value = '';
  state.query = '';
  els.searchWrap.classList.remove('has-value');
  els.searchClear.hidden = true;
  render();
}

function handleCatalogClick(event) {
  const fav = event.target.closest('[data-fav]');
  if (fav) {
    event.stopPropagation();
    toggleFavorite(fav.dataset.fav);
    return;
  }
  if (event.target.closest('[data-demo]')) {
    loadDemoCatalog();
    return;
  }
  if (event.target.closest('[data-empty-files]')) {
    els.fileInput.click();
    return;
  }
  if (event.target.closest('[data-clear-search]')) {
    clearSearch();
    return;
  }
  const card = event.target.closest('.card');
  if (card) openDrawer(card.dataset.id);
}

function openSidebar() {
  els.sidebar.classList.add('is-open');
  els.sidebarScrim.hidden = false;
}
function closeSidebar() {
  els.sidebar.classList.remove('is-open');
  els.sidebarScrim.hidden = true;
  if (!els.worldPop.hidden) setWorldPickerOpen(false);
}

async function toggleFavorite(id, { fromDrawer = false } = {}) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  item.favorite = !item.favorite;
  const buttons = $$(`[data-fav="${CSS.escape(id)}"]`);
  for (const button of buttons) {
    button.classList.toggle('is-active', item.favorite);
    button.setAttribute('aria-pressed', String(item.favorite));
    button.setAttribute('aria-label', item.favorite ? 'Remove from favorites' : 'Add to favorites');
  }
  if (fromDrawer || state.selectedId === id) {
    els.dFav.classList.toggle('is-active', item.favorite);
    els.dFav.setAttribute('aria-pressed', String(item.favorite));
  }
  await saveNow(item);
  renderSidebar();
  if (state.view === 'favorites') render();
}

/* ---------------------------------------------------------------- *
 * Drag, drop & paste
 * ---------------------------------------------------------------- */

function hasDragData(event) {
  const types = [...(event.dataTransfer?.types || [])];
  return types.includes('Files') || types.includes('text/uri-list') || types.includes('text/plain') || types.includes('text/html');
}

function onDragEnter(event) {
  if (!hasDragData(event)) return;
  event.preventDefault();
  dragDepth += 1;
  els.dropOverlay.classList.add('is-visible');
  els.dropOverlay.setAttribute('aria-hidden', 'false');
}

function onDragOver(event) {
  if (!hasDragData(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
  if (!els.dropOverlay.classList.contains('is-visible')) onDragEnter(event);
}

function onDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) hideDropOverlay();
}

function hideDropOverlay() {
  dragDepth = 0;
  els.dropOverlay.classList.remove('is-visible');
  els.dropOverlay.setAttribute('aria-hidden', 'true');
}

function onDrop(event) {
  event.preventDefault();
  hideDropOverlay();
  const transfer = event.dataTransfer;
  if (!transfer) return;

  const files = [...(transfer.files || [])];
  if (files.length) {
    ingestFiles(files);
    return;
  }

  const entries = extractLinksFromTransfer(transfer);
  if (entries.length) {
    ingestUrls(entries);
    return;
  }

  const text = transfer.getData('text/plain');
  if (text.trim()) {
    if (isOnlyUrls(text)) ingestUrls(urlsInText(text).map((url) => ({ url })));
    else ingestText(text);
    return;
  }

  toast('Couldn’t read that drop. Try a file or a link.', { icon: 'box' });
}

function extractLinksFromTransfer(transfer) {
  const uriList = (transfer.getData('text/uri-list') || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  let anchors = [];
  const html = transfer.getData('text/html');
  if (html) {
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      anchors = [...doc.querySelectorAll('a[href]')]
        .map((anchor) => ({
          url: anchor.getAttribute('href') || '',
          title: (anchor.textContent || '').replace(/\s+/g, ' ').trim(),
        }))
        .filter((entry) => /^https?:\/\//i.test(entry.url));
    } catch {}
  }

  if (uriList.length) {
    return uriList
      .filter((uri) => /^https?:\/\//i.test(uri))
      .map((uri, index) => {
        const match = anchors.find((anchor) => sameUrl(anchor.url, uri)) || anchors[index];
        return { url: uri, title: match?.title && !isOnlyUrls(match.title) ? match.title : '' };
      });
  }
  if (anchors.length) return anchors.slice(0, 20);

  const plain = transfer.getData('text/plain');
  if (plain && isOnlyUrls(plain)) return urlsInText(plain).map((url) => ({ url }));
  return [];
}

function sameUrl(a, b) {
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    return ua.hostname === ub.hostname && ua.pathname.replace(/\/$/, '') === ub.pathname.replace(/\/$/, '') && ua.search === ub.search;
  } catch {
    return a === b;
  }
}

function onPaste(event) {
  const target = event.target;
  const inPasteDialog = els.addDialog.open && state.addMode === 'paste';
  if ((target.closest?.('input, textarea, select') || target.isContentEditable) && !inPasteDialog) return;
  if (document.querySelector('dialog[open]') && !inPasteDialog) return;

  const transfer = event.clipboardData;
  if (!transfer) return;
  const files = [...transfer.files];
  if (!files.length) {
    files.push(...[...transfer.items]
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter(Boolean));
  }
  if (files.length) {
    event.preventDefault();
    if (inPasteDialog) els.addDialog.close();
    ingestFiles(files);
    return;
  }

  const text = transfer.getData('text/plain');
  if (!text.trim() || isOnlyUrls(text)) {
    const links = extractLinksFromTransfer(transfer);
    if (links.length && !inPasteDialog) {
      event.preventDefault();
      ingestUrls(links);
      return;
    }
    if (links.length && !text.trim()) {
      event.preventDefault();
      $('#add-note-text').value = links.map(({ url }) => url).join('\n');
      return;
    }
  }

  if (!text.trim() || inPasteDialog) return;
  event.preventDefault();
  ingestPastedText(text);
}

function ingestPastedText(text) {
  const urls = isOnlyUrls(text) ? urlsInText(text) : [];
  return urls.length ? ingestUrls(urls.map((url) => ({ url }))) : ingestText(text);
}

async function readClipboard() {
  const button = els.pasteClipboard;
  button.disabled = true;
  try {
    const clipboard = navigator.clipboard;
    if (clipboard?.read) {
      const files = [];
      const texts = [];
      for (const item of await clipboard.read()) {
        const imageType = item.types.find((type) => type.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const extension = imageType.split('/')[1].split('+')[0];
          files.push(new File([blob], `clipboard.${extension}`, { type: imageType }));
        } else if (item.types.includes('text/plain')) {
          texts.push(await (await item.getType('text/plain')).text());
        }
      }
      if (files.length) return await ingestFiles(files);
      const text = texts.join('\n');
      if (text.trim()) return await ingestPastedText(text);
    } else if (clipboard?.readText) {
      const text = await clipboard.readText();
      if (text.trim()) return await ingestPastedText(text);
    }
  } catch (error) {
    console.debug('Could not read clipboard directly', error);
  } finally {
    button.disabled = false;
  }
  if (!document.querySelector('dialog[open]')) openAddDialog('paste');
}

function urlsInText(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return [...new Set(lines.map((line) => normalizeUrl(line)?.href).filter(Boolean))];
}

function isOnlyUrls(text) {
  const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return false;
  return lines.every((line) => /^(https?:\/\/|www\.)[^\s]+$/i.test(line));
}

/* ---------------------------------------------------------------- *
 * Ingest
 * ---------------------------------------------------------------- */

function aiInputFor(item) {
  const input = { kind: item.kind, title: item.title || '' };
  if (item.kind === 'link') {
    input.url = item.url || '';
    input.domain = item.domain || '';
  } else if (item.kind === 'file') {
    input.fileName = item.fileName || '';
    input.mime = item.mime || '';
    input.ext = item.ext || '';
    if (item.preview && isTextLikeFile({ name: item.fileName, type: item.mime })) {
      input.text = item.preview;
    }
  } else {
    input.text = item.text || item.preview || '';
  }
  // The local rules already made a guess from the host, extension or words.
  // Passing it along anchors a small model and keeps known sites consistent.
  if (item.category) input.hint = item.category;
  if (item.reason) input.hintReason = item.reason;
  return input;
}

/* Let the model re-file an item in the background. The item is saved with
 * local rules first, so dropping something never waits on the network. */
async function refileWithAI(item) {
  if (!state.ai.configured) return;
  const result = await classifyWithAI(aiInputFor(item));
  if (!result) {
    if (state.ai.configured && !state.aiWarned) {
      state.aiWarned = true;
      toast('Filing model unavailable · kept the local filing', { icon: 'box', duration: 6000 });
    }
    return;
  }

  const current = state.items.find((entry) => entry.id === item.id);
  if (!current || deletingItems.has(item.id)) return;
  // If the person re-filed it while the model was thinking, leave it alone.
  if (current.category !== current.autoCategory) return;

  const previous = current.category;
  const changed = previous !== result.category;

  current.category = result.category;
  current.autoCategory = result.category;
  current.tags = mergeTags(result.tags, current.tags);
  current.reason = result.reason;
  current.filedBy = 'model';
  current.aiModel = result.model || state.ai.model;
  current.aiConfidence = result.confidence;
  current.updatedAt = Date.now();

  await queueItemSave(current).catch((err) => {
    console.warn('Could not save the model’s filing', err);
  });

  renderSidebar();
  render();
  if (state.selectedId === current.id) populateDrawer(current);

  if (changed) {
    pulseNav(current.category);
    toast(`Re-filed under ${categoryOf(current.category).label} · ${current.aiModel}`, { icon: 'check' });
  }
}

async function buildFileItem(file) {
  const cls = classifyFile(file);
  let category = cls.category;
  let tags = cls.tags;
  let reason = cls.reason;
  let preview = '';

  if (isTextLikeFile(file) && file.size < 2_500_000) {
    try { preview = (await file.text()).slice(0, 24_000); } catch {}
    if (preview && ['txt', 'md', 'markdown', 'rtf', 'log'].includes(cls.ext)) {
      const guess = classifyText(preview);
      if (guess.reason.startsWith('Spotted')) {
        category = guess.category;
        tags = mergeTags(tags, guess.tags);
        reason = `${guess.reason} in the file`;
      }
    }
  }

  const now = Date.now();
  return {
    id: uid(),
    kind: 'file',
    title: titleFromFileName(file.name),
    fileName: file.name,
    mime: file.type || '',
    size: file.size || 0,
    ext: cls.ext || extOf(file.name),
    category,
    autoCategory: category,
    tags,
    reason,
    filedBy: 'rules',
    preview,
    favorite: false,
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

async function storeNewItem(item, world, blob) {
  if (world) {
    const multiplier = fileMultiplier(blob?.size ?? 0);
    item.journeyAward = { world, multiplier, amount: journeyAmount(world, multiplier) };
  }
  const steps = await db.fileNewItem(stripRuntime(item), { world, blob });
  if (world) state.journeys[world] = Math.max(state.journeys[world] || 0, steps);
  if (blob) state.blobs.set(item.id, blob);
  state.items.unshift(item);
  return steps;
}

async function ingestFiles(files, { notify = true } = {}) {
  const list = [...files].filter(Boolean);
  if (!list.length) return;
  const world = notify ? state.world : null;
  const added = [];

  for (const file of list) {
    try {
      const item = await buildFileItem(file);
      const steps = await storeNewItem(item, world, file);
      added.push({ item, steps });
      refileWithAI(item);
    } catch (err) {
      console.error('Could not add file', file?.name, err);
    }
  }

  if (!added.length) {
    toast('Couldn’t save those files. Storage may be full.', { icon: 'box', duration: 6000 });
    return;
  }
  renderSidebar();
  render();
  if (world) notifyAdded(added, world);
}

async function ingestUrls(entries, { notify = true } = {}) {
  const world = notify ? state.world : null;
  const added = [];
  let failed = false;
  for (const entry of entries) {
    const url = normalizeUrl(entry.url);
    if (!url) continue;
    const href = url.href;
    const existing = state.items.find((item) => item.kind === 'link' && item.url === href);
    if (existing) {
      if (notify) toast(`Already filed under ${categoryOf(existing.category).label}`, { icon: 'check' });
      continue;
    }

    const cls = classifyUrl(url, entry.title || '');
    const rawTitle = (entry.title || '').trim();
    const title = (rawTitle && rawTitle.length > 1 && !/^https?:\/\//i.test(rawTitle) ? rawTitle : titleFromUrl(url)).slice(0, 160);
    const now = Date.now() + added.length;
    const item = {
      id: uid(),
      kind: 'link',
      title,
      url: href,
      domain: url.hostname.replace(/^www\./, ''),
      category: cls.category,
      autoCategory: cls.category,
      tags: cls.tags,
      reason: cls.reason,
      filedBy: 'rules',
      favorite: false,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    try {
      const steps = await storeNewItem(item, world);
      added.push({ item, steps });
      refileWithAI(item);
    } catch (err) {
      console.error('Could not add link', href, err);
      failed = true;
    }
  }

  if (failed && notify) toast('Couldn’t save some links. Try pasting again.', { icon: 'box' });
  if (!added.length) return;
  renderSidebar();
  render();
  if (world) notifyAdded(added, world);
}

function titleFromText(text) {
  const first = text.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || '';
  const cleaned = first
    .replace(/^#{1,6}\s*/, '')
    .replace(/^[-*+]\s+(\[[ x]\]\s*)?/i, '')
    .replace(/^>\s*/, '')
    .replace(/\*\*/g, '')
    .replace(/[`_]/g, '')
    .trim();
  if (!cleaned) return 'Untitled note';
  return cleaned.length > 88 ? cleaned.slice(0, 86).trimEnd() + '…' : cleaned;
}

async function ingestText(text, title = null, { notify = true } = {}) {
  const clean = String(text || '').trim();
  if (!clean) return;
  const world = notify ? state.world : null;
  const cls = classifyText(clean);
  const now = Date.now();
  const item = {
    id: uid(),
    kind: 'text',
    title: title?.trim() || titleFromText(clean),
    text: clean.slice(0, 200_000),
    preview: clean.slice(0, 24_000),
    category: cls.category,
    autoCategory: cls.category,
    tags: cls.tags,
    reason: cls.reason,
    filedBy: 'rules',
    favorite: false,
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
  let steps;
  try {
    steps = await storeNewItem(item, world);
  } catch (err) {
    console.error('Could not add note', err);
    toast('Couldn’t save that note.', { icon: 'box' });
    return;
  }
  renderSidebar();
  render();
  refileWithAI(item);
  if (world) notifyAdded([{ item, steps }], world);
}

let filingTimer = 0;

function buildBubbleField(host, count, { wide = false } = {}) {
  if (!host) return;
  host.innerHTML = Array.from({ length: count }, () => {
    const size = 3 + Math.random() * (wide ? 13 : 8);
    const left = Math.random() * 100;
    const delay = Math.random() * 2.4;
    const duration = 2.6 + Math.random() * 2.8;
    const drift = -18 + Math.random() * 36;
    return `<i style="--x:${left.toFixed(2)}%;--s:${size.toFixed(1)}px;--d:${delay.toFixed(2)}s;--t:${duration.toFixed(2)}s;--r:${drift.toFixed(1)}px"></i>`;
  }).join('');
}

function hideFilingScene() {
  clearTimeout(filingTimer);
  els.filing.classList.remove('is-visible');
}

function playFilingScene({ added, world, steps, rewardSteps, gain, summary, scoreBasis, milestone }) {
  if (world !== state.world || reduceMotion()) return false;
  const startSteps = stepsFromUnits(stepUnits(steps) - stepUnits(rewardSteps));
  const from = journeyAt(world, journeyAmount(world, startSteps));
  const to = journeyAt(world, journeyAmount(world, steps));
  const travel = .6 + .4 * (Math.min(rewardSteps, MAX_FILE_MULTIPLIER) - 1) / (MAX_FILE_MULTIPLIER - 1);
  els.filing.style.setProperty('--filing-travel', String(travel));
  els.filing.style.setProperty('--filing-from-progress', `${from.percent}%`);
  els.filing.style.setProperty('--filing-gain-progress', `${to.percent - from.percent}%`);
  els.filingIcon.innerHTML = ICON(WORLDS[world].icon);
  els.filingTitle.textContent = added[0].title;
  els.filingCount.hidden = added.length <= 1;
  els.filingCount.textContent = `+${added.length - 1} more`;
  els.filingHabitat.textContent = summary;
  els.filingAward.textContent = `+${formatDistance(world, gain)}`;
  els.filingScoreBasis.textContent = scoreBasis;
  els.filingScoreBasis.hidden = !scoreBasis;
  els.filingFrom.textContent = from.point;
  els.filingTo.textContent = to.point;
  els.filingPosition.textContent = milestone || to.stage;
  if (world === 'sea') buildBubbleField(els.filingBubbles, 16, { wide: true });

  hideFilingScene();
  els.filing.classList.toggle('is-milestone', Boolean(milestone));
  void els.filing.offsetWidth;
  els.filing.classList.add('is-visible');
  filingTimer = setTimeout(hideFilingScene, milestone ? 2800 : 2250);
  return true;
}

function pulseNav(key) {
  const nav = els.categoryNav.querySelector(`[data-view="cat:${CSS.escape(key)}"]`);
  if (!nav) return;
  nav.classList.remove('is-splashing');
  void nav.offsetWidth;
  nav.classList.add('is-splashing');
  setTimeout(() => nav.classList.remove('is-splashing'), 1700);
}

function notifyAdded(receipts, world) {
  const added = receipts.map(({ item }) => item);
  const { steps } = receipts.at(-1);
  const counts = {};
  for (const item of added) counts[item.category] = (counts[item.category] || 0) + 1;
  const summary = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key, n]) => CATEGORIES[key].label + (n > 1 ? ` ×${n}` : ''))
    .join(', ');
  const { step } = WORLDS[world];
  const rewardSteps = stepsFromUnits(added.reduce((total, item) => total + stepUnits(item.journeyAward.multiplier), 0));
  const gain = journeyAmount(world, rewardSteps);
  const unlocked = receipts.flatMap(({ item, steps: total }) => {
    const before = stepsFromUnits(stepUnits(total) - stepUnits(item.journeyAward.multiplier));
    return milestonesReached(world, journeyAmount(world, before), journeyAmount(world, total));
  });
  const milestone = unlocked.length === 1
    ? `Milestone reached · ${unlocked[0]}`
    : unlocked.length > 1 ? `${unlocked.length} milestones reached · ${unlocked.at(-1)}` : '';
  const first = added[0];
  const singleFile = added.length === 1 && first.kind === 'file';
  const fileSize = singleFile ? formatScoringSize(first.size) : '';
  let scoreBasis = '';
  if (first.kind === 'file') {
    const base = formatDistance(world, step);
    scoreBasis = singleFile
      ? `${fileSize} · ${base} ${formatMultiplier(rewardSteps)}`
      : `${added.length} files · ${base} ${formatMultiplier(rewardSteps)} combined`;
  }
  if (world === state.world) renderJourney();
  void playFilingSound(world).catch(() => {});
  const animated = playFilingScene({ added, world, steps, rewardSteps, gain, summary, scoreBasis, milestone });
  setTimeout(() => {
    const sizeHint = singleFile ? ` (${fileSize} ${formatMultiplier(rewardSteps)})` : '';
    const message = `${added.length === 1 ? 'Filed' : `Filed ${added.length} items`} · ${summary} · +${formatDistance(world, gain)}${sizeHint}`;
    toast(milestone ? `${message} · ${milestone}` : message, { icon: milestone ? 'sparkles' : 'check' });
  }, animated ? (milestone ? 1750 : 1400) : 0);
}

/* ---------------------------------------------------------------- *
 * Detail drawer
 * ---------------------------------------------------------------- */

function selectedItem() {
  return state.items.find((item) => item.id === state.selectedId) || null;
}

function openDrawer(id) {
  const item = state.items.find((entry) => entry.id === id);
  if (!item) return;
  state.selectedId = id;
  els.drawer.inert = false;
  els.drawer.classList.add('is-open');
  els.drawer.setAttribute('aria-hidden', 'false');
  els.drawerScrim.hidden = false;
  requestAnimationFrame(() => els.drawerScrim.classList.add('is-visible'));
  populateDrawer(item);
}

function closeDrawer() {
  state.selectedId = null;
  els.drawer.inert = true;
  els.drawer.classList.remove('is-open');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.drawerScrim.classList.remove('is-visible');
  setTimeout(() => {
    if (!els.drawer.classList.contains('is-open')) els.drawerScrim.hidden = true;
  }, 300);
}

function populateDrawer(item) {
  const cat = categoryOf(item.category);
  els.dCatChip.style.setProperty('--cat', `var(--c-${item.category})`);
  els.dCatChip.querySelector('use').setAttribute('href', `#i-${cat.icon}`);
  els.dCatLabel.textContent = cat.label;

  els.dFav.classList.toggle('is-active', Boolean(item.favorite));
  els.dFav.setAttribute('aria-pressed', String(Boolean(item.favorite)));

  els.dTitle.value = item.title || '';
  els.dMeta.innerHTML = detailMetaHTML(item);

  const manual = item.autoCategory && item.category !== item.autoCategory;
  const byModel = item.filedBy === 'model';
  els.dWhyText.textContent = manual
    ? `You re-filed this under ${cat.label}. Originally read as ${categoryOf(item.autoCategory).label}.`
    : byModel
      ? `Filed by ${item.aiModel || 'the model'} · ${item.reason || 'No strong match'}`
      : `Filed automatically · ${item.reason || 'No strong match'}`;

  els.dCategory.value = item.category;
  els.dNotes.value = item.notes || '';
  renderTagsEditor(item);
  els.dFacts.innerHTML = factsHTML(item);
  configureDetailActions(item);
  renderPreview(item);
}

function detailMetaHTML(item) {
  const kindLabel = item.kind === 'link' ? 'Link' : item.kind === 'text' ? 'Note' : (item.ext || 'File').toUpperCase() + ' file';
  const kindIcon = item.kind === 'link' ? 'link' : item.kind === 'text' ? 'pen' : 'file';
  const bits = [
    `<span>${ICON(kindIcon)}${esc(kindLabel)}</span>`,
    `<span>${ICON('clock')}${esc(timeAgo(item.createdAt))}</span>`,
  ];
  if (item.kind === 'link' && item.domain) bits.push(`<span>${ICON('external')}${esc(item.domain)}</span>`);
  if (item.kind === 'file') bits.push(`<span>${esc(formatScoringSize(Number(item.size) || 0))}</span>`);
  if (item.kind === 'text') bits.push(`<span>${wordCount(item.text || '')} words</span>`);
  const award = item.journeyAward;
  if (award && Object.hasOwn(WORLDS, award.world) && Number.isFinite(award.amount) && award.amount > 0) {
    const multiplier = item.kind === 'file' && Number.isFinite(award.multiplier) ? `${esc(formatMultiplier(award.multiplier))} → ` : '';
    const reward = formatDistance(award.world, award.amount);
    bits.push(`<span class="detail-journey-award" title="${WORLDS[award.world].metric}">${multiplier}+${esc(reward)}</span>`);
  }
  return bits.join('<span class="meta-sep">·</span>');
}

function factsHTML(item) {
  const rows = [['Added', new Date(item.createdAt).toLocaleString()]];
  if (item.kind === 'link') {
    rows.push(['Domain', item.domain || '—']);
    if (item.url) {
      try {
        const url = new URL(item.url);
        rows.push(['Path', decodeURIComponent(url.pathname) || '/']);
      } catch {}
    }
  }
  if (item.kind === 'file') {
    rows.push(['File', item.fileName || '—']);
    rows.push(['Type', item.mime || (item.ext ? `.${item.ext}` : 'Unknown')]);
    rows.push(['Size', formatScoringSize(Number(item.size) || 0)]);
  }
  if (item.kind === 'text') {
    rows.push(['Words', String(wordCount(item.text || ''))]);
    rows.push(['Characters', String((item.text || '').length)]);
  }
  rows.push(['Auto-file', item.reason || 'No strong match']);
  rows.push(['Filed by', item.filedBy === 'model'
    ? `${item.aiModel || 'Model'}${Number.isFinite(item.aiConfidence) ? ` · ${Math.round(item.aiConfidence * 100)}% confident` : ''}`
    : 'Local rules']);
  return `<dl>${rows.map(([label, value]) => `
    <div class="fact-row">
      <dt>${esc(label)}</dt>
      <dd title="${esc(value)}" class="${label === 'File' || label === 'Type' ? 'mono' : ''}">${esc(value)}</dd>
    </div>`).join('')}</dl>`;
}

function configureDetailActions(item) {
  const label = els.dOpen.querySelector('span');
  const use = els.dOpen.querySelector('use');
  if (item.kind === 'link') {
    label.textContent = 'Open link';
    use.setAttribute('href', '#i-external');
    els.dCopy.hidden = false;
    els.dCopy.querySelector('span').textContent = 'Copy link';
  } else if (item.kind === 'file') {
    label.textContent = 'Download';
    use.setAttribute('href', '#i-download');
    els.dCopy.hidden = false;
    els.dCopy.querySelector('span').textContent = 'Copy name';
  } else {
    label.textContent = 'Copy text';
    use.setAttribute('href', '#i-copy');
    els.dCopy.hidden = true;
  }
}

async function renderPreview(item) {
  const cat = categoryOf(item.category);
  const token = item.id;
  els.dPreview.style.setProperty('--cat', `var(--c-${item.category})`);
  els.dPreview.innerHTML = `<div class="preview-empty">Preparing preview…</div>`;

  if (item.kind === 'link') {
    els.dPreview.innerHTML = `
      <div class="preview-link">
        ${linkTile(item)}
        <div class="preview-link-host">${esc(item.domain || 'link')}</div>
        <div class="preview-link-url" title="${esc(item.url || '')}">${esc(item.url || '')}</div>
      </div>`;
    return;
  }

  if (item.kind === 'text') {
    els.dPreview.innerHTML = `<textarea class="note-body" spellcheck="true" aria-label="Note text">${esc(item.text || '')}</textarea>`;
    const editor = $('.note-body', els.dPreview);
    let timer = 0;
    editor?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        item.text = editor.value.slice(0, 200_000);
        item.preview = item.text.slice(0, 24_000);
        saveSoon(item, 500);
        updateCardText(item);
      }, 220);
    });
    editor?.addEventListener('blur', () => saveSoon(item, 0));
    return;
  }

  const blob = state.blobs.get(item.id) || await db.getBlob(item.id).catch(() => null);
  if (state.selectedId !== token) return;
  if (!blob) {
    els.dPreview.innerHTML = `<div class="preview-file">
      <div class="preview-file-icon">${ICON(cat.icon)}</div>
      <div class="preview-file-name">${esc(item.fileName || 'File')}</div>
      <div class="preview-file-ext">file contents not found</div>
    </div>`;
    return;
  }
  state.blobs.set(item.id, blob);
  const url = await getObjectUrl(item);
  if (state.selectedId !== token) return;

  if (isImageItem(item)) {
    els.dPreview.innerHTML = `<img class="preview-media preview-image" src="${url}" alt="${esc(item.title)}" />`;
    $('.preview-image', els.dPreview)?.addEventListener('click', () => window.open(url, '_blank', 'noopener'));
    return;
  }

  if (isVideoItem(item)) {
    els.dPreview.innerHTML = `<video class="preview-media preview-video" controls preload="metadata" src="${url}"></video>`;
    return;
  }

  if (isAudioItem(item)) {
    els.dPreview.innerHTML = `
      <div class="preview-audio">
        <div class="preview-audio-top">
          <div class="preview-audio-icon">${ICON('audio')}</div>
          <div class="preview-audio-name">${esc(item.fileName || item.title)}</div>
        </div>
        <audio controls src="${url}"></audio>
      </div>`;
    return;
  }

  if (item.ext === 'pdf' || item.mime === 'application/pdf') {
    els.dPreview.innerHTML = `<iframe class="preview-frame" src="${url}#toolbar=0&navpanes=0" title="${esc(item.title)}"></iframe>`;
    return;
  }

  if (item.preview && String(item.preview).trim()) {
    els.dPreview.innerHTML = `<pre class="preview-note">${esc(item.preview.slice(0, 24_000))}</pre>`;
    return;
  }

  els.dPreview.innerHTML = `
    <div class="preview-file">
      <div class="preview-file-icon">${ICON(cat.icon)}</div>
      <div class="preview-file-name">${esc(item.fileName || 'File')}</div>
      <div class="preview-file-ext">${esc((item.ext || '').toUpperCase() || 'FILE')} · ${esc(fmtBytes(item.size || 0))}</div>
    </div>`;
}

function updateCardText(item) {
  const card = els.catalog.querySelector(`.card[data-id="${CSS.escape(item.id)}"]`);
  const quote = card?.querySelector('.card-quote');
  if (quote) quote.textContent = (item.text || '').replace(/\s+/g, ' ').slice(0, 220);
}

function renderTagsEditor(item) {
  const tags = item.tags || [];
  els.dTags.innerHTML = `
    ${tags.map((tag) => `
      <span class="tag-chip">${esc(tag)}
        <button type="button" data-remove-tag="${esc(tag)}" aria-label="Remove ${esc(tag)} tag">${ICON('close')}</button>
      </span>`).join('')}
    <input id="d-tag-input" type="text" placeholder="${tags.length ? 'Add tag' : 'Add a tag'}" autocomplete="off" spellcheck="false" />`;

  const input = $('#d-tag-input', els.dTags);
  const add = (raw) => {
    const tagsToAdd = String(raw).split(',').map((part) => mergeTags([part])[0]).filter(Boolean);
    if (!tagsToAdd.length) return;
    let changed = false;
    for (const tag of tagsToAdd) {
      if (!item.tags.includes(tag)) { item.tags.push(tag); changed = true; }
    }
    if (!changed) { input.value = ''; return; }
    saveSoon(item, 150);
    renderTagsEditor(item);
    $('#d-tag-input', els.dTags)?.focus();
    render();
  };
  const remove = (tag) => {
    item.tags = item.tags.filter((entry) => entry !== tag);
    saveSoon(item, 150);
    renderTagsEditor(item);
    $('#d-tag-input', els.dTags)?.focus();
    render();
  };

  input?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(input.value);
    } else if (event.key === 'Backspace' && !input.value && tags.length) {
      event.preventDefault();
      remove(tags[tags.length - 1]);
    }
  });
  input?.addEventListener('blur', () => {
    if (input.value.trim()) add(input.value);
  });
  els.dTags.querySelectorAll('[data-remove-tag]').forEach((button) => {
    button.addEventListener('click', () => remove(button.dataset.removeTag));
  });
}

function buildCategorySelect() {
  els.dCategory.innerHTML = CATEGORY_ORDER
    .map((key) => `<option value="${key}">${CATEGORIES[key].label}</option>`)
    .join('');
}

function bindDrawerFields() {  els.dTitle.addEventListener('input', () => {
    const item = selectedItem();
    if (!item) return;
    item.title = els.dTitle.value;
    const card = els.catalog.querySelector(`.card[data-id="${CSS.escape(item.id)}"]`);
    const heading = card?.querySelector('.card-title');
    if (heading) {
      heading.textContent = item.title;
      heading.title = item.title;
      card.setAttribute('aria-label', item.title);
    }
    saveSoon(item, 300);
  });
  els.dTitle.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.dTitle.blur();
    }
  });
  els.dTitle.addEventListener('blur', () => {
    const item = selectedItem();
    if (!item) return;
    if (!item.title.trim()) {
      item.title = 'Untitled';
      els.dTitle.value = item.title;
    }
    saveNow(item);
    render();
  });

  els.dNotes.addEventListener('input', () => {
    const item = selectedItem();
    if (!item) return;
    item.notes = els.dNotes.value;
    saveSoon(item, 450);
  });
  els.dNotes.addEventListener('blur', () => {
    const item = selectedItem();
    if (item) saveSoon(item, 0);
  });

  els.dCategory.addEventListener('change', async () => {
    const item = selectedItem();
    if (!item) return;
    item.category = els.dCategory.value;
    if (!await saveNow(item)) return;
    populateDrawer(item);
    renderSidebar();
    render();
    toast(`Moved to ${categoryOf(item.category).label}`, { icon: categoryOf(item.category).icon });
  });
}

async function openSelected() {
  const item = selectedItem();
  if (!item) return;
  if (item.kind === 'link') {
    window.open(item.url, '_blank', 'noopener');
  } else if (item.kind === 'text') {
    copyText(item.text || '');
  } else {
    downloadItem(item);
  }
}

async function copySelected() {
  const item = selectedItem();
  if (!item) return;
  const text = item.kind === 'link' ? item.url : item.kind === 'text' ? item.text : item.fileName;
  copyText(text || '');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied to clipboard', { icon: 'copy' });
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    toast('Copied to clipboard', { icon: 'copy' });
  }
}

async function downloadItem(item) {
  try {
    const blob = state.blobs.get(item.id) || await db.getBlob(item.id);
    if (!blob) throw new Error('The file data is missing from storage.');
    downloadBlob(blob, item.fileName || 'trove-file');
  } catch (error) {
    toast(error.message || 'Could not download the file.', { icon: 'box' });
  }
}

async function removeItem(item) {
  if (deletingItems.has(item.id) || !state.items.some((entry) => entry.id === item.id)) return;
  deletingItems.add(item.id);
  clearTimeout(item._saveTimer);
  let blob;
  try {
    await pendingSaves.get(item.id)?.catch(() => {});
    if (item.kind === 'file') blob = state.blobs.get(item.id) || await db.getBlob(item.id);
    await db.deleteItem(item.id);
  } catch (error) {
    toast(error.message || 'Could not delete the item.', { icon: 'box' });
    return;
  } finally {
    deletingItems.delete(item.id);
  }
  closeDrawer();
  state.items = state.items.filter((entry) => entry.id !== item.id);
  state.blobs.delete(item.id);
  const url = state.blobUrls.get(item.id);
  if (url) URL.revokeObjectURL(url);
  state.blobUrls.delete(item.id);
  renderSidebar();
  render();

  toast(`Deleted “${clip(item.title, 42)}”`, {
    icon: 'trash',
    duration: 7500,
    action: {
      label: 'Undo',
      run: async () => {
        try {
          await db.fileNewItem(stripRuntime(item), { blob });
        } catch (error) {
          toast(error.message || 'Could not restore the item.', { icon: 'box' });
          return;
        }
        if (blob) state.blobs.set(item.id, blob);
        state.items.push(item);
        state.items.sort((a, b) => b.createdAt - a.createdAt);
        renderSidebar();
        render();
        toast('Put it back', { icon: 'undo' });
      },
    },
  });
}

function clip(text, length) {
  const value = String(text || '');
  return value.length > length ? value.slice(0, length - 1).trimEnd() + '…' : value;
}

/* ---------------------------------------------------------------- *
 * Add dialog + confirm dialog
 * ---------------------------------------------------------------- */

function openAddDialog(mode) {
  state.addMode = mode;
  const pasting = mode === 'paste';
  els.addTitle.textContent = mode === 'link' ? 'Add a link' : pasting ? 'Paste from clipboard' : 'New note';
  els.addSubmit.textContent = mode === 'link' ? 'File link' : pasting ? 'File paste' : 'File note';
  els.addError.hidden = true;
  els.addFields.innerHTML = mode === 'link'
    ? `<div class="field">
        <label for="add-link-input">URL</label>
        <input id="add-link-input" type="text" placeholder="https://example.com/interesting-thing" autocomplete="off" spellcheck="false" />
      </div>`
    : `<div class="field">
        <label for="add-note-text">${pasting ? 'Paste a link, note, or screenshot here' : 'Note'}</label>
        <textarea id="add-note-text" placeholder="${pasting ? 'Use your device’s Paste command' : 'Paste anything — a thought, a recipe, an address, some code…'}"></textarea>
      </div>`;
  els.addDialog.showModal();
  setTimeout(() => {
    const field = mode === 'link' ? $('#add-link-input') : $('#add-note-text');
    field?.focus();
  }, 30);
}

function bindAddDialog() {
  els.addForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const mode = state.addMode;
    if (mode === 'link') {
      const input = $('#add-link-input');
      const url = normalizeUrl(input?.value || '');
      if (!url) {
        showAddError('That doesn’t look like a web link. Try https://…');
        return;
      }
      els.addDialog.close();
      await ingestUrls([{ url: url.href }]);
      return;
    }
    const text = $('#add-note-text')?.value.trim();
    if (!text) {
      showAddError('Write something first — even a single line.');
      return;
    }
    els.addDialog.close();
    if (mode === 'paste') await ingestPastedText(text);
    else await ingestText(text);
  });

  els.addFields.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      els.addForm.requestSubmit();
    }
  });

  els.addDialog.addEventListener('close', () => {
    state.addMode = null;
    els.addError.hidden = true;
    els.addFields.innerHTML = '';
  });
}

function showAddError(message) {
  els.addError.textContent = message;
  els.addError.hidden = false;
}

let confirmResolve = null;

function askConfirm({ title, copy, label = 'Do it', danger = true }) {
  if (confirmResolve) {
    confirmResolve(false);
    confirmResolve = null;
  }
  els.confirmTitle.textContent = title;
  els.confirmCopy.textContent = copy;
  els.confirmOk.textContent = label;
  els.confirmOk.className = danger ? 'btn danger' : 'btn primary';
  els.confirmDialog.showModal();
  return new Promise((resolve) => { confirmResolve = resolve; });
}

function bindConfirmDialog() {
  els.confirmOk.addEventListener('click', () => {
    const resolve = confirmResolve;
    confirmResolve = null;
    els.confirmDialog.close();
    resolve?.(true);
  });
  els.confirmDialog.addEventListener('close', () => {
    if (confirmResolve) {
      const resolve = confirmResolve;
      confirmResolve = null;
      resolve(false);
    }
  });
  document.addEventListener('click', (event) => {
    const closer = event.target.closest('[data-close-dialog]');
    if (closer) closer.closest('dialog')?.close();
  });
}

/* ---------------------------------------------------------------- *
 * Filing model settings
 * ---------------------------------------------------------------- */

function updateAIUI() {
  const ai = state.ai;
  const on = Boolean(ai.configured);
  els.aiNote.classList.toggle('is-on', on);
  els.aiNoteText.textContent = on ? `Filed by ${ai.model || 'model'}` : 'Local rules only';

  els.aiStatus.classList.toggle('is-on', on);
  if (on) {
    let host = '';
    try { host = new URL(ai.baseUrl).host; } catch {}
    els.aiStatusText.textContent = `${ai.model}${host ? ` · ${host}` : ''}`;
  } else {
    els.aiStatusText.textContent = 'Not connected — local rules will file items';
  }
}

function showAIError(message) {
  els.aiError.textContent = message || '';
  els.aiError.hidden = !message;
}

function bindAIDialog() {
  els.aiBtn.addEventListener('click', openAIDialog);
  els.aiForm.addEventListener('submit', saveAISettings);
  els.aiTestBtn.addEventListener('click', testAISettings);
  els.aiClear.addEventListener('click', disconnectAI);
  for (const button of $$('[data-close-ai]')) {
    button.addEventListener('click', () => els.aiDialog.close());
  }
}

async function refreshModelSuggestions() {
  const datalist = $('#ai-models');
  if (!datalist) return;
  const models = await listModels();
  datalist.innerHTML = models.map((model) => `<option value="${esc(model)}"></option>`).join('');
}

async function openAIDialog() {
  state.ai = await loadAIConfig();
  els.aiBase.value = state.ai.baseUrl || '';
  els.aiModel.value = state.ai.model || '';
  refreshModelSuggestions();
  els.aiKey.value = '';
  els.aiKey.placeholder = state.ai.hasKey ? 'Saved — leave blank to keep it' : 'sk-…';
  els.aiTest.hidden = true;
  els.aiTest.classList.remove('is-error');
  showAIError('');
  updateAIUI();
  els.aiDialog.showModal();
  els.aiBase.focus();
}

async function applyAISettings() {
  const baseUrl = els.aiBase.value.trim();
  if (!baseUrl) {
    showAIError('An endpoint URL is required. Try https://api.openai.com/v1 or http://localhost:11434/v1.');
    els.aiBase.focus();
    return null;
  }
  const model = els.aiModel.value.trim();
  if (!model) {
    showAIError('A model name is required.');
    els.aiModel.focus();
    return null;
  }
  showAIError('');
  try {
    state.ai = await saveAIConfig({ baseUrl, model, apiKey: els.aiKey.value.trim() });
    els.aiKey.value = '';
    els.aiKey.placeholder = state.ai.hasKey ? 'Saved — leave blank to keep it' : 'sk-…';
    updateAIUI();
    refreshModelSuggestions();
    return state.ai;
  } catch (err) {
    showAIError(err.message || 'Could not save those settings.');
    return null;
  }
}

async function saveAISettings(event) {
  event.preventDefault();
  const ai = await applyAISettings();
  if (!ai) return;
  els.aiDialog.close();
  toast(`Filing with ${ai.model}`, { icon: 'check' });
}

async function testAISettings() {
  const ai = await applyAISettings();
  if (!ai) return;
  els.aiTestBtn.disabled = true;
  els.aiTestBtn.textContent = 'Testing…';
  els.aiTest.hidden = true;
  try {
    const result = await testAIConfig();
    const label = CATEGORIES[result.category]?.label || result.category;
    els.aiTest.classList.remove('is-error');
    els.aiTest.textContent = `Test note filed under ${label}${result.reason ? ` — ${result.reason}` : ''}`;
  } catch (err) {
    els.aiTest.classList.add('is-error');
    els.aiTest.textContent = err.message || 'The model did not answer.';
  } finally {
    els.aiTest.hidden = false;
    els.aiTestBtn.disabled = false;
    els.aiTestBtn.textContent = 'Test';
  }
}

async function disconnectAI() {
  try {
    state.ai = await clearAIConfig();
    els.aiBase.value = '';
    els.aiModel.value = '';
    els.aiKey.value = '';
    els.aiKey.placeholder = 'sk-…';
    els.aiTest.hidden = true;
    showAIError('');
    updateAIUI();
    toast('Filing model disconnected · using local rules', { icon: 'check' });
  } catch (err) {
    showAIError(err.message || 'Could not disconnect the model.');
  }
}

async function confirmClearCatalog() {
  if (!state.items.length) {
    toast('The sea is already empty.', { icon: 'box' });
    return;
  }
  const ok = await askConfirm({
    title: 'Clear your trove?',
    copy: state.storageMode === 'postgres'
      ? 'This removes all items and files from the shared PostgreSQL catalogue. Export a backup first if you’re unsure.'
      : `This removes all ${state.items.length} items and any stored files from this browser. There’s no undo — export a backup first if you’re unsure.`,
    label: 'Delete everything',
    danger: true,
  });
  if (!ok) return;
  try {
    for (const item of state.items) clearTimeout(item._saveTimer);
    await Promise.allSettled(pendingSaves.values());
    await db.clearAll();
    for (const url of state.blobUrls.values()) URL.revokeObjectURL(url);
    state.blobUrls.clear();
    state.blobs.clear();
    state.items = [];
    closeDrawer();
    renderSidebar();
    render();
    toast('Catalogue cleared', { icon: 'trash' });
  } catch (err) {
    console.error(err);
    toast('Could not clear storage.', { icon: 'box' });
  }
}

/* ---------------------------------------------------------------- *
 * Export / import
 * ---------------------------------------------------------------- */

function fileToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

async function exportCatalog() {
  if (!state.items.length) {
    toast('Nothing to export yet — add something first.', { icon: 'box' });
    return;
  }
  const fileBytes = state.items.reduce((sum, item) => sum + (item.kind === 'file' ? (item.size || 0) : 0), 0);
  if (fileBytes > 120 * 1024 * 1024) {
    const ok = await askConfirm({
      title: 'That’s a big trove',
      copy: `This export includes ${fmtBytes(fileBytes)} of files and may take a while or strain your browser. You can continue, or cancel and remove large files first.`,
      label: 'Export anyway',
      danger: false,
    });
    if (!ok) return;
  }

  toast('Preparing export…', { icon: 'download', duration: 2600 });
  const items = [];
  const files = {};
  for (const item of state.items) {
    items.push(stripRuntime(item));
    if (item.kind === 'file') {
      const blob = state.blobs.get(item.id) || await db.getBlob(item.id).catch(() => null);
      if (blob) files[item.id] = await fileToDataUrl(blob);
    }
  }
  const payload = {
    app: 'trove',
    version: 1,
    exportedAt: new Date().toISOString(),
    items,
    files,
  };
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(new Blob([JSON.stringify(payload)], { type: 'application/json' }), `trove-${stamp}.json`);
  toast(`Exported ${items.length} item${items.length === 1 ? '' : 's'}`, { icon: 'check' });
}

async function importCatalog(file) {
  let payload;
  try {
    const text = await file.text();
    payload = JSON.parse(text);
    if (!payload || !Array.isArray(payload.items)) throw new Error('Not a Trove export');
  } catch (err) {
    console.error(err);
    toast('That file doesn’t look like a Trove export.', { icon: 'box', duration: 6000 });
    return;
  }

  let imported = 0;
  try {
    for (const raw of payload.items) {
      if (!raw || typeof raw !== 'object') continue;
      const now = Date.now();
      const category = CATEGORIES[raw.category] ? raw.category : 'other';
      const item = {
        kind: 'file',
        favorite: false,
        notes: '',
        tags: [],
        preview: '',
        createdAt: raw.createdAt || now,
        updatedAt: now,
        ...raw,
        id: uid(),
        category,
        autoCategory: CATEGORIES[raw.autoCategory] ? raw.autoCategory : category,
        tags: mergeTags(raw.tags),
      };
      delete item._saveTimer;
      let blob;
      const dataUrl = payload.files?.[raw.id];
      if (raw.kind === 'file' && typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
        try {
          blob = await (await fetch(dataUrl)).blob();
        } catch (err) { console.error('Could not restore file', raw.fileName, err); }
      }
      await db.fileNewItem(item, { blob });
      state.items.push(item);
      imported += 1;
    }
    toast(`Imported ${imported} item${imported === 1 ? '' : 's'}`, { icon: 'check' });
  } catch (err) {
    console.error(err);
    toast(`Import stopped after ${imported} item${imported === 1 ? '' : 's'}. ${err.message || 'Could not save the next item.'}`, { icon: 'box', duration: 6000 });
  }
  state.items.sort((a, b) => b.createdAt - a.createdAt);
  renderSidebar();
  render();
}

/* ---------------------------------------------------------------- *
 * Example catalog
 * ---------------------------------------------------------------- */

async function loadDemoCatalog() {
  const loading = toast('Loading sample entries…', { icon: 'sparkles', duration: 3000 });
  const links = [
    { url: 'https://github.com/vercel/next.js', title: 'vercel/next.js' },
    { url: 'https://www.figma.com/community', title: 'Figma Community — UI kits' },
    { url: 'https://arxiv.org/abs/1706.03762', title: 'Attention Is All You Need' },
    { url: 'https://www.youtube.com/watch?v=aircAruvnKk', title: 'But what is a neural network?' },
    { url: 'https://www.allrecipes.com/recipe/10813/best-chocolate-chip-cookies/', title: 'Best Chocolate Chip Cookies' },
    { url: 'https://www.airbnb.com/', title: 'Kyoto — machiya stay' },
    { url: 'https://news.ycombinator.com/', title: 'Hacker News' },
    { url: 'https://www.amazon.com/', title: 'Wishlist — desk setup' },
  ];
  await ingestUrls(links, { notify: false });
  await ingestText(
    'Todo — ship Trove\n- tidy the empty state\n- test a drag from Finder\n- make the README less boring',
    'Ship Trove',
    { notify: false },
  );
  await ingestText(
    'Trip plan — Kyoto\nFlight: KIX, arrive Nov 12\nStay: machiya near Gion\nMust eat: tamago sando, kissaten breakfast\nDay trip: Nara deer park',
    'Kyoto, five days',
    { notify: false },
  );

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c8ff6a"/><stop offset=".5" stop-color="#38bdf8"/><stop offset="1" stop-color="#a78bfa"/>
      </linearGradient>
      <filter id="b"><feGaussianBlur stdDeviation="42"/></filter>
    </defs>
    <rect width="960" height="640" fill="#0b0f0b"/>
    <circle cx="250" cy="300" r="210" fill="#c8ff6a" opacity=".5" filter="url(#b)"/>
    <circle cx="720" cy="380" r="240" fill="#38bdf8" opacity=".42" filter="url(#b)"/>
    <circle cx="520" cy="110" r="150" fill="#a78bfa" opacity=".38" filter="url(#b)"/>
    <rect x="90" y="90" width="780" height="460" rx="28" fill="none" stroke="#ffffff" stroke-opacity=".16"/>
    <text x="120" y="158" font-family="ui-sans-serif, system-ui" font-size="19" fill="#e8f0e0" opacity=".65" letter-spacing="6">AURORA STUDY / 01</text>
    <text x="120" y="500" font-family="ui-sans-serif, system-ui" font-size="34" fill="#f4f8ee" opacity=".9" letter-spacing="-1">a little light, filed away</text>
  </svg>`;
  const image = new File([svg], 'aurora-moodboard.svg', { type: 'image/svg+xml' });
  await ingestFiles([image], { notify: false });

  renderSidebar();
  render();
  loading.dismiss();
  toast(`Loaded ${links.length + 3} sample entries`, { icon: 'sparkles', duration: 4500 });
}

/* ---------------------------------------------------------------- *
 * Toasts
 * ---------------------------------------------------------------- */

function toast(message, { icon = 'check', duration = 3800, action = null } = {}) {
  const element = document.createElement('div');
  element.className = 'toast';
  element.innerHTML = `
    <span class="toast-icon">${ICON(icon)}</span>
    <span class="toast-msg"></span>
    ${action ? '<button class="toast-action" type="button"></button>' : ''}`;
  element.querySelector('.toast-msg').textContent = message;

  let dismissed = false;
  let timer = 0;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(timer);
    element.classList.add('is-out');
    setTimeout(() => element.remove(), 220);
  };

  if (action) {
    const button = element.querySelector('.toast-action');
    button.textContent = action.label;
    button.addEventListener('click', () => {
      dismiss();
      action.run?.();
    });
  }

  els.toasts.append(element);
  while (els.toasts.children.length > 3) els.toasts.firstElementChild?.remove();
  timer = setTimeout(dismiss, duration);
  return { element, dismiss };
}

/* ---------------------------------------------------------------- *
 * Keyboard
 * ---------------------------------------------------------------- */

function onKeyDown(event) {
  if (document.querySelector('dialog[open]')) return;
  const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
  const mod = event.metaKey || event.ctrlKey;

  if (mod && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    els.search.focus();
    els.search.select();
    return;
  }

  if (event.key === 'Escape') {
    if (!els.worldPop.hidden) {
      event.preventDefault();
      setWorldPickerOpen(false, true);
      return;
    }
    if (els.drawer.classList.contains('is-open')) {
      closeDrawer();
      return;
    }
    if (els.sidebar.classList.contains('is-open')) {
      closeSidebar();
      return;
    }
    if (state.query) clearSearch();
    return;
  }

  if (typing || mod) return;

  if (event.key === '/') {
    event.preventDefault();
    els.search.focus();
    els.search.select();
  } else if (event.key.toLowerCase() === 'n') {
    event.preventDefault();
    openAddDialog('note');
  } else if (event.key.toLowerCase() === 'l') {
    event.preventDefault();
    openAddDialog('link');
  }
}

init();

