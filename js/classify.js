/* Trove's very small, very offline filing brain. */

export const CATEGORIES = {
  code:      { label: 'The Shipyard',        icon: 'anchor',    blurb: 'Built things: repos, docs and snippets.' },
  design:    { label: 'The Coral Garden',    icon: 'coral',     blurb: 'Visual craft: mockups, palettes and inspiration.' },
  images:    { label: 'The Sunken Gallery',  icon: 'shell',   blurb: 'Pictures: screenshots, photos and artwork.' },
  video:     { label: 'The Abyss Theater',   icon: 'video',   blurb: 'Moving pictures: clips, streams, talks and films.' },
  audio:     { label: 'Whale Song',          icon: 'whale',   blurb: 'Sound: tracks, podcasts and voice notes.' },
  documents: { label: 'The Archive',         icon: 'chest',    blurb: 'Paperwork: PDFs, notes, contracts and files.' },
  data:      { label: 'The Pearl Vault',     icon: 'pearl',   blurb: 'Numbers: spreadsheets, datasets and dumps.' },
  reading:   { label: 'The Reading Reef',    icon: 'fish',    blurb: 'Long reads: articles, papers and essays.' },
  news:      { label: 'The Current',         icon: 'wave',    blurb: 'Headlines and current affairs.' },
  social:    { label: 'The Pod',             icon: 'school',   blurb: 'People: posts, profiles and conversations.' },
  shopping:  { label: 'The Treasure Bazaar', icon: 'crab',     blurb: 'Things to buy: products, orders and wishlists.' },
  travel:    { label: 'Open Water',          icon: 'sailboat',   blurb: 'Places: trips, stays and routes.' },
  food:      { label: 'The Galley',          icon: 'food',    blurb: 'Eating: recipes, menus and orders.' },
  tools:     { label: 'The Lighthouse',      icon: 'lighthouse', blurb: 'Handy apps, dashboards and services.' },
  other:     { label: 'The Deep',            icon: 'jelly',     blurb: 'Everything else, for now.' },
};

export const CATEGORY_ORDER = Object.keys(CATEGORIES);

const HOST_RULES = [
  {
    category: 'code',
    why: 'a code host',
    tags: ['dev'],
    hosts: [
      'github.com', 'gitlab.com', 'bitbucket.org', 'codeberg.org', 'gitea.com', 'sourcehut.org',
      'stackoverflow.com', 'stackexchange.com', 'superuser.com', 'serverfault.com',
      'npmjs.com', 'pypi.org', 'crates.io', 'rubygems.org', 'packagist.org', 'nuget.org',
      'pkg.go.dev', 'go.dev', 'developer.mozilla.org', 'devdocs.io', 'docs.python.org',
      'react.dev', 'nextjs.org', 'vitejs.dev', 'tailwindcss.com', 'nodejs.org', 'deno.com',
      'bun.sh', 'rust-lang.org', 'typescriptlang.org', 'codesandbox.io', 'stackblitz.com',
      'replit.com', 'codepen.io', 'jsfiddle.net', 'leetcode.com', 'roadmap.sh', 'exercism.org',
      'hackerrank.com', 'geeksforgeeks.org', 'w3schools.com', 'readme.io', 'postman.com',
    ],
  },
  {
    category: 'design',
    why: 'a design tool',
    tags: ['design'],
    hosts: [
      'figma.com', 'framer.com', 'dribbble.com', 'behance.net', 'canva.com', 'sketch.com',
      'penpot.app', 'invisionapp.com', 'coolors.co', 'fonts.google.com', 'fontshare.com',
      'typewolf.com', 'awwwards.com', 'mobbin.com', 'lottiefiles.com', 'pinterest.com',
    ],
  },
  {
    category: 'images',
    why: 'an image library',
    tags: ['image'],
    hosts: [
      'unsplash.com', 'pexels.com', 'pixabay.com', 'imgur.com', 'flickr.com', 'giphy.com',
      'tenor.com', '500px.com', 'artstation.com', 'deviantart.com', 'gettyimages.com',
      'shutterstock.com', 'freepik.com',
    ],
  },
  {
    category: 'video',
    why: 'a video platform',
    tags: ['video'],
    hosts: [
      'youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'dailymotion.com', 'netflix.com',
      'hulu.com', 'disneyplus.com', 'primevideo.com', 'max.com', 'streamable.com', 'rumble.com',
      'odysee.com', 'loom.com', 'ted.com', 'tiktok.com',
    ],
  },
  {
    category: 'audio',
    why: 'an audio platform',
    tags: ['audio'],
    hosts: [
      'soundcloud.com', 'spotify.com', 'music.apple.com', 'bandcamp.com', 'mixcloud.com',
      'audiomack.com', 'deezer.com', 'tidal.com', 'audible.com', 'podcasts.apple.com',
      'pocketcasts.com', 'overcast.fm',
    ],
  },
  {
    category: 'documents',
    why: 'a document workspace',
    tags: ['docs'],
    hosts: [
      'docs.google.com', 'notion.so', 'notion.site', 'coda.io', 'confluence.atlassian.com',
      'overleaf.com', 'gitbook.io', 'slite.com', 'evernote.com',
    ],
  },
  {
    category: 'data',
    why: 'a data workspace',
    tags: ['data'],
    hosts: ['airtable.com', 'kaggle.com', 'data.gov', 'data.world', 'ourworldindata.org'],
  },
  {
    category: 'reading',
    why: 'a reading site',
    tags: [],
    hosts: [
      'medium.com', 'substack.com', 'hashnode.dev', 'dev.to', 'ghost.io', 'wordpress.com',
      'blogger.com', 'readwise.io', 'getpocket.com', 'instapaper.com', 'goodreads.com',
      'archive.org', 'longreads.com', 'lithub.com', 'theconversation.com', 'aeon.co',
      'nautil.us', 'waitbutwhy.com', 'paulgraham.com',
    ],
  },
  {
    category: 'reading',
    why: 'a research library',
    tags: ['research', 'paper'],
    hosts: [
      'arxiv.org', 'biorxiv.org', 'medrxiv.org', 'nature.com', 'science.org', 'cell.com',
      'pubmed.ncbi.nlm.nih.gov', 'ncbi.nlm.nih.gov', 'scholar.google.com', 'semanticscholar.org',
      'researchgate.net', 'ssrn.com', 'jstor.org', 'dl.acm.org', 'ieeexplore.ieee.org',
      'sciencedirect.com', 'springer.com', 'wiley.com', 'tandfonline.com', 'frontiersin.org',
      'plos.org', 'elifesciences.org', 'openreview.net',
    ],
  },
  {
    category: 'news',
    why: 'a news publication',
    tags: ['news'],
    hosts: [
      'nytimes.com', 'bbc.com', 'bbc.co.uk', 'cnn.com', 'reuters.com', 'apnews.com',
      'theguardian.com', 'washingtonpost.com', 'wsj.com', 'bloomberg.com', 'ft.com', 'cnbc.com',
      'theverge.com', 'wired.com', 'arstechnica.com', 'techcrunch.com', 'engadget.com',
      'axios.com', 'politico.com', 'npr.org', 'aljazeera.com', 'scmp.com', 'straitstimes.com',
      'news.ycombinator.com', '9to5mac.com', 'macrumors.com', 'androidpolice.com',
      'xda-developers.com', 'tomshardware.com', 'ign.com',
    ],
  },
  {
    category: 'social',
    why: 'a social network',
    tags: ['social'],
    hosts: [
      'twitter.com', 'x.com', 'instagram.com', 'facebook.com', 'linkedin.com', 'reddit.com',
      'discord.com', 'threads.net', 'mastodon.social', 'bsky.app', 'tumblr.com', 'snapchat.com',
      'telegram.org', 'whatsapp.com', 'weibo.com',
    ],
  },
  {
    category: 'shopping',
    why: 'a shop',
    tags: ['shop'],
    hosts: [
      'amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.ca', 'amazon.com.au', 'amazon.co.jp',
      'amazon.in', 'ebay.com', 'ebay.co.uk', 'etsy.com', 'aliexpress.com', 'alibaba.com',
      'taobao.com', 'tmall.com', 'jd.com', 'temu.com', 'shein.com', 'target.com',
      'walmart.com', 'bestbuy.com', 'costco.com', 'ikea.com', 'wayfair.com', 'uniqlo.com',
      'zara.com', 'nike.com', 'adidas.com', 'apple.com',
    ],
  },
  {
    category: 'travel',
    why: 'a travel site',
    tags: ['travel'],
    hosts: [
      'airbnb.com', 'booking.com', 'expedia.com', 'hotels.com', 'tripadvisor.com', 'kayak.com',
      'skyscanner.com', 'agoda.com', 'hostelworld.com', 'rome2rio.com', 'citymapper.com',
      'trainline.com', 'uber.com', 'lyft.com', 'flightaware.com', 'delta.com', 'united.com',
      'emirates.com', 'qatarairways.com', 'marriott.com', 'hilton.com', 'hyatt.com',
    ],
  },
  {
    category: 'food',
    why: 'a food site',
    tags: ['food'],
    hosts: [
      'doordash.com', 'ubereats.com', 'grubhub.com', 'deliveroo.com', 'just-eat.com',
      'opentable.com', 'yelp.com', 'allrecipes.com', 'seriouseats.com', 'food52.com',
      'epicurious.com', 'bonappetit.com', 'tasty.co', 'bbcgoodfood.com', 'instacart.com',
      'hellofresh.com', 'blueapron.com',
    ],
  },
  {
    category: 'tools',
    why: 'a tool or dashboard',
    tags: ['tool'],
    hosts: [
      'vercel.com', 'netlify.com', 'cloudflare.com', 'aws.amazon.com', 'console.aws.amazon.com',
      'cloud.google.com', 'console.cloud.google.com', 'azure.microsoft.com', 'portal.azure.com',
      'supabase.com', 'railway.app', 'render.com', 'heroku.com', 'digitalocean.com', 'fly.io',
      'planetscale.com', 'neon.tech', 'mongodb.com', 'redis.io', 'upstash.com', 'stripe.com',
      'dashboard.stripe.com', 'paypal.com', 'wise.com', 'linear.app', 'jira.atlassian.com',
      'trello.com', 'asana.com', 'monday.com', 'clickup.com', 'slack.com', 'zoom.us',
      'calendly.com', 'zapier.com', 'make.com', 'n8n.io', 'mail.google.com',
      'calendar.google.com', 'drive.google.com', 'dropbox.com', '1password.com',
      'bitwarden.com', 'lastpass.com', 'sentry.io', 'datadog.com', 'grafana.com',
      'insomnia.rest', 'tableau.com', 'shopify.com',
    ],
  },
  {
    category: 'tools',
    why: 'an AI tool',
    tags: ['ai'],
    hosts: [
      'openai.com', 'chatgpt.com', 'claude.ai', 'anthropic.com', 'gemini.google.com',
      'perplexity.ai', 'midjourney.com', 'replicate.com', 'huggingface.co', 'civitai.com',
      'runwayml.com', 'elevenlabs.io',
    ],
  },
];

const PATH_OVERRIDES = [
  { host: 'docs.google.com', path: /^\/spreadsheets/, category: 'data', tags: ['sheet'] },
  { host: 'docs.google.com', path: /^\/presentation/, category: 'documents', tags: ['slides'] },
  { host: 'docs.google.com', path: /^\/forms/, category: 'tools', tags: ['form'] },
  { host: 'google.com', path: /^\/maps/, category: 'travel', tags: ['maps'] },
  { host: 'google.com', path: /^\/travel/, category: 'travel', tags: ['travel'] },
  { host: 'github.com', path: /\/(issues|pull)\//, category: 'code', tags: ['dev'] },
  { host: 'spotify.com', path: /^\/episode/, category: 'audio', tags: ['podcast'] },
  { host: 'youtube.com', path: /^\/playlist/, category: 'video', tags: ['playlist'] },
];

const HOST_PREFIX = {
  docs: { category: 'reading', tags: ['docs'] },
  developer: { category: 'code', tags: ['docs'] },
  dev: { category: 'code', tags: ['docs'] },
  blog: { category: 'reading', tags: [] },
  news: { category: 'news', tags: ['news'] },
  shop: { category: 'shopping', tags: ['shop'] },
  store: { category: 'shopping', tags: ['shop'] },
  mail: { category: 'tools', tags: ['tool'] },
  support: { category: 'tools', tags: ['tool'] },
  learn: { category: 'reading', tags: [] },
  wiki: { category: 'reading', tags: [] },
  podcast: { category: 'audio', tags: ['podcast'] },
};

const PATH_HINTS = [
  { test: /\/(blog|article|articles|story|stories|post|posts)\//i, category: 'reading', tags: [] },
  { test: /\/(news|press)\//i, category: 'news', tags: ['news'] },
  { test: /\/(recipe|recipes)\//i, category: 'food', tags: ['recipe'] },
  { test: /\/(shop|product|products|store|cart|checkout)\//i, category: 'shopping', tags: ['shop'] },
  { test: /\/(docs?|documentation|guide|tutorial|manual)\//i, category: 'reading', tags: ['docs'] },
  { test: /\/(watch|video|videos)\//i, category: 'video', tags: ['video'] },
  { test: /\/(podcast|episode|episodes)\//i, category: 'audio', tags: ['podcast'] },
  { test: /\/wiki\//i, category: 'reading', tags: [] },
  { test: /\.pdf$/i, category: 'documents', tags: [] },
  { test: /\.(png|jpe?g|gif|webp|svg|avif)$/i, category: 'images', tags: [] },
  { test: /\.(mp4|mov|webm|mkv)$/i, category: 'video', tags: [] },
  { test: /\.(mp3|wav|flac|m4a)$/i, category: 'audio', tags: [] },
];

const TAG_RULES = [
  ['finance', [/\binvoices?\b/i, /\breceipts?\b/i, /\bpayments?\b/i, /\bbudgets?\b/i, /\btaxes?\b/i, /\bsalary\b/i, /\bbank\b/i, /\bstatements?\b/i, /\bsubscriptions?\b/i]],
  ['career', [/\bresume\b/i, /\bcv\b/i, /\bcover letter\b/i, /\bjob\b/i, /\binterview\b/i, /\boffer letter\b/i]],
  ['research', [/\bpapers?\b/i, /\babstract\b/i, /\bcitations?\b/i, /\bstud(y|ies)\b/i, /\bjournals?\b/i]],
  ['ai', [/\bllms?\b/i, /\bgpt\b/i, /\bmachine learning\b/i, /\bneural\b/i, /\bprompts?\b/i, /\bopenai\b/i, /\bclaude\b/i]],
  ['dev', [/\bgithub\b/i, /\brepositor(y|ies)\b/i, /\bcommits?\b/i, /\bpull request\b/i, /\bapi\b/i, /\bsdk\b/i, /\bnpm\b/i, /\bdocker\b/i, /\bkubernetes\b/i]],
  ['design', [/\bfigma\b/i, /\bwireframes?\b/i, /\bpalettes?\b/i, /\btypography\b/i, /\bmockups?\b/i, /\blogos?\b/i]],
  ['recipe', [/\brecipes?\b/i, /\bingredients?\b/i, /\btablespoons?\b/i, /\bteaspoons?\b/i, /\bbake\b/i, /\boven\b/i]],
  ['travel', [/\bflights?\b/i, /\bhotels?\b/i, /\bbooking\b/i, /\bitinerar(y|ies)\b/i, /\bpassport\b/i, /\bboarding\b/i, /\btrip\b/i]],
  ['order', [/\border #/i, /\border number\b/i, /\bshipping\b/i, /\btracking\b/i, /\bdelivery\b/i, /\bcheckout\b/i]],
  ['todo', [/\btodos?\b/i, /\bto-do\b/i, /\btasks?\b/i, /\bdeadline\b/i, /\bchecklist\b/i]],
  ['screenshot', [/\bscreenshots?\b/i, /\bscreen shot\b/i, /\bscreen capture\b/i]],
  ['report', [/\breports?\b/i, /\banalysis\b/i, /\bsummary\b/i, /\bfindings\b/i]],
  ['meeting', [/\bmeetings?\b/i, /\bagenda\b/i, /\bminutes\b/i, /\bstandup\b/i]],
  ['idea', [/\bideas?\b/i, /\bconcepts?\b/i, /\bbrainstorm\b/i]],
];

const TEXT_RULES = [
  {
    category: 'code', tags: ['snippet'], why: 'spotted some code', min: 2,
    patterns: [
      /\b(function|def|class|const|let|var|import|export|async|await)\s+[\w$]+/,
      /=>|===|!==|::|<\/?[a-z][\w-]*(\s[^>]*)?>/i,
      /\b(SELECT|INSERT|UPDATE|DELETE)\b[\s\S]{0,80}\b(FROM|INTO|SET|WHERE)\b/i,
      /\b(console\.log|print\(|System\.out|printf\(|fmt\.Print)/,
      /\b(npm|yarn|pnpm|pip|docker|git)\s+(install|run|add|clone|commit|push|build)/,
      /^#include/m, /\bpackage\s+main\b/, /\bpublic\s+(static\s+)?(void|class)\b/,
      /[{};]\s*$/m,
    ],
  },
  {
    category: 'food', tags: ['recipe'], why: 'spotted a recipe', min: 2,
    patterns: [
      /\brecipes?\b/i, /\bingredients?\b/i,
      /\b(tablespoons?|teaspoons?|cups?|grams?|ounces?|cloves?)\b/i,
      /\b(preheat|bake|roast|simmer|saut[eé]|whisk|marinate|oven|skillet)\b/i,
      /\bserves?\s+\d+/i, /\b\d+\s*(min|minutes)\s+(cook|cooking|bake|baking)/i,
    ],
  },
  {
    category: 'travel', tags: ['travel'], why: 'looks like travel plans', min: 2,
    patterns: [
      /\bflights?\b/i, /\bhotels?\b/i, /\bairbnb\b/i, /\bbooking\b/i, /\bitinerar(y|ies)\b/i,
      /\bcheck[- ]?in\b/i, /\bboarding pass\b/i, /\bpassport\b/i, /\btrip to\b/i,
      /\b(depart|arrive|departure|arrival)\b/i,
    ],
  },
  {
    category: 'shopping', tags: ['order'], why: 'looks like an order', min: 2,
    patterns: [
      /\border\s*(#|number|no\.?)/i, /\bsubtotal\b/i, /\bcheckout\b/i, /\bcart\b/i,
      /\bshipping\b/i, /\bdelivery\b/i, /\btracking (number|#)/i, /[$€£]\s?\d/,
      /\b(qty|quantity)\b/i, /\bsize\b/i,
    ],
  },
  {
    category: 'documents', tags: [], why: 'looks like paperwork', min: 2,
    patterns: [
      /\binvoices?\b/i, /\breceipts?\b/i, /\bcontracts?\b/i, /\bagreements?\b/i,
      /\bproposals?\b/i, /\bmemo\b/i, /\breports?\b/i, /\bresume\b/i, /\bstatements?\b/i,
      /\b(dear|sincerely|regards|to whom it may concern)\b/i,
    ],
  },
  {
    category: 'news', tags: ['news'], why: 'reads like news', min: 2,
    patterns: [
      /\bbreaking\b/i, /\breported\b/i, /\baccording to\b/i, /\bpress release\b/i,
      /\bpublished\b/i, /\bjournalist\b/i, /\b(editor|editorial)\b/i, /\b(mon|tue|wed|thu|fri|sat|sun),?\s+\w+\s+\d/i,
    ],
  },
  {
    category: 'design', tags: ['design'], why: 'looks like design notes', min: 2,
    patterns: [
      /\bfigma\b/i, /\bwireframes?\b/i, /\btypography\b/i, /\bpalette\b/i, /\bmockups?\b/i,
      /\blogos?\b/i, /\b(ux|ui) design\b/i, /\b(typeface|font pairing|branding)\b/i,
    ],
  },
  {
    category: 'audio', tags: ['podcast'], why: 'looks like a listen', min: 2,
    patterns: [/\bpodcasts?\b/i, /\bepisodes?\b/i, /\bplaylist\b/i, /\balbums?\b/i, /\btracklist\b/i, /\blisten\b/i],
  },
  {
    category: 'video', tags: ['video'], why: 'looks like a video', min: 2,
    patterns: [/\bvideo\b/i, /\bwatch\b/i, /\byoutube\b/i, /\bvimeo\b/i, /\bchannel\b/i, /\bwebinar\b/i],
  },
];

const EXT_CATEGORY = {
  js: 'code', jsx: 'code', ts: 'code', tsx: 'code', mjs: 'code', cjs: 'code', py: 'code',
  rb: 'code', go: 'code', rs: 'code', java: 'code', kt: 'code', kts: 'code', swift: 'code',
  c: 'code', h: 'code', cpp: 'code', cc: 'code', hpp: 'code', cs: 'code', php: 'code',
  lua: 'code', r: 'code', scala: 'code', sh: 'code', bash: 'code', zsh: 'code', fish: 'code',
  ps1: 'code', sql: 'code', html: 'code', htm: 'code', css: 'code', scss: 'code', sass: 'code',
  less: 'code', vue: 'code', svelte: 'code', astro: 'code', json: 'code', jsonc: 'code',
  yml: 'code', yaml: 'code', toml: 'code', ini: 'code', env: 'code', ipynb: 'code',
  graphql: 'code', gql: 'code',

  fig: 'design', sketch: 'design', xd: 'design', psd: 'design', ai: 'design', indd: 'design',
  afdesign: 'design', afphoto: 'design', blend: 'design', obj: 'design', fbx: 'design',
  stl: 'design', ttf: 'design', otf: 'design', woff: 'design', woff2: 'design',

  png: 'images', jpg: 'images', jpeg: 'images', gif: 'images', webp: 'images', svg: 'images',
  avif: 'images', heic: 'images', heif: 'images', bmp: 'images', tif: 'images', tiff: 'images',
  ico: 'images', raw: 'images',

  mp4: 'video', mov: 'video', mkv: 'video', webm: 'video', avi: 'video', m4v: 'video',
  mpg: 'video', mpeg: 'video', wmv: 'video', flv: 'video',

  mp3: 'audio', wav: 'audio', flac: 'audio', aac: 'audio', ogg: 'audio', m4a: 'audio',
  opus: 'audio', aiff: 'audio', wma: 'audio',

  pdf: 'documents', doc: 'documents', docx: 'documents', txt: 'documents', rtf: 'documents',
  odt: 'documents', pages: 'documents', md: 'documents', markdown: 'documents',
  ppt: 'documents', pptx: 'documents', key: 'documents', odp: 'documents',
  epub: 'reading', mobi: 'reading', azw3: 'reading',

  csv: 'data', tsv: 'data', xls: 'data', xlsx: 'data', numbers: 'data', parquet: 'data',
  sqlite: 'data', sqlite3: 'data', db: 'data', xml: 'data', plist: 'data',
};

const MIME_CATEGORY = [
  [/^image\//, 'images'],
  [/^video\//, 'video'],
  [/^audio\//, 'audio'],
  [/^font\//, 'design'],
  [/^text\/html|text\/css|javascript|typescript|application\/json|application\/xml/, 'code'],
  [/^text\/plain|^text\/markdown/, 'documents'],
  [/pdf/, 'documents'],
  [/^application\/(zip|x-rar|x-7z|tar|gzip)/, 'other'],
];

const TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'json', 'jsonc', 'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs',
  'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'h', 'cpp', 'hpp', 'cs', 'php',
  'sh', 'bash', 'zsh', 'sql', 'html', 'htm', 'css', 'scss', 'sass', 'less', 'vue',
  'svelte', 'yml', 'yaml', 'toml', 'ini', 'env', 'xml', 'csv', 'tsv', 'svg', 'r',
  'lua', 'graphql', 'gql', 'log', 'rtf',
]);

export function extOf(name = '') {
  const clean = name.split(/[?#]/)[0];
  const parts = clean.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export function isTextLikeFile(file) {
  const ext = extOf(file.name);
  const mime = file.type || '';
  if (TEXT_EXTS.has(ext)) return true;
  return /^text\//.test(mime) || mime === 'application/json' || mime === 'application/xml';
}

function normalizeHost(host) {
  return host.toLowerCase().replace(/^www\./, '');
}

function hostMatches(host, base) {
  return host === base || host.endsWith('.' + base);
}

export function normalizeUrl(raw) {
  let value = String(raw || '').trim().replace(/^[<("']+|[>)"'.]+$/g, '');
  if (!value) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(value)) value = 'https://' + value;
    else return null;
  }
  let url;
  try { url = new URL(value); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$|igshid$|mc_cid$|mc_eid$|ref_$)/i.test(key)) url.searchParams.delete(key);
  }
  return url;
}

export function prettyWords(value = '') {
  const spaced = value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_+.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!spaced) return '';
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function titleFromUrl(raw) {
  let url;
  try { url = raw instanceof URL ? raw : new URL(raw); } catch { return 'Untitled link'; }
  const host = normalizeHost(url.hostname);
  const parts = url.pathname.split('/').filter(Boolean);

  if (host === 'github.com' || host === 'gitlab.com' || host === 'bitbucket.org') {
    if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
  }
  if (host === 'youtube.com' || host === 'youtu.be') return 'YouTube video';
  if (host === 'x.com' || host === 'twitter.com') return 'Post on X';

  let last = parts[parts.length - 1] || '';
  try { last = decodeURIComponent(last); } catch {}
  last = last.replace(/\.(html?|php|aspx?|jsp)$/i, '');
  if (!last || /^\d+$/.test(last) || last.length > 80) last = '';

  if (last && last !== 'index') return prettyWords(last);
  return prettyWords(host.replace(/^www\./, '').split('.')[0]) || host;
}

export function titleFromFileName(name = '') {
  const base = name.replace(/\.[^.]+$/, '');
  const pretty = prettyWords(base);
  return pretty || 'Untitled file';
}

export function deriveTags(...values) {
  const text = values.filter(Boolean).join(' \n ');
  if (!text) return [];
  const tags = [];
  for (const [tag, patterns] of TAG_RULES) {
    if (patterns.some((p) => p.test(text))) tags.push(tag);
    if (tags.length >= 5) break;
  }
  return tags;
}

export function mergeTags(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const tag of list || []) {
      const value = String(tag || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      if (!value || seen.has(value)) continue;
      seen.add(value);
      out.push(value);
      if (out.length >= 6) return out;
    }
  }
  return out;
}

function categoryForFile(file) {
  const ext = extOf(file.name);
  const mime = file.type || '';
  if (EXT_CATEGORY[ext]) return { category: EXT_CATEGORY[ext], ext };
  for (const [test, category] of MIME_CATEGORY) {
    if (test.test(mime)) return { category, ext };
  }
  return { category: 'other', ext };
}

function scoreText(text) {
  let best = null;
  for (const rule of TEXT_RULES) {
    let score = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) score += 1;
    }
    if (score >= rule.min && (!best || score > best.score)) {
      best = { category: rule.category, tags: rule.tags, why: rule.why, score };
    }
  }
  return best;
}

export function classifyText(text, { isNote = true } = {}) {
  const best = scoreText(String(text || ''));
  const tags = deriveTags(text);
  if (best) {
    return {
      category: best.category,
      tags: mergeTags(best.tags, tags),
      reason: `Spotted ${best.why}`,
    };
  }
  return {
    category: 'documents',
    tags: mergeTags(isNote ? ['note'] : [], tags),
    reason: isNote ? 'No stronger match — filed as a note' : 'No stronger match',
  };
}

export function classifyUrl(rawUrl, extraText = '') {
  let url;
  try { url = rawUrl instanceof URL ? rawUrl : new URL(rawUrl); } catch {
    return { category: 'other', tags: [], reason: 'No strong match — re-file it below' };
  }
  const host = normalizeHost(url.hostname);
  const path = url.pathname || '/';

  const override = PATH_OVERRIDES.find((rule) => hostMatches(host, rule.host) && rule.path.test(path));
  if (override) {
    const tags = mergeTags(override.tags, deriveTags(extraText, path));
    return { category: override.category, tags, reason: `Matched ${host}${path.split('/').slice(0, 2).join('/')}` };
  }

  for (const rule of HOST_RULES) {
    if (rule.hosts.some((base) => hostMatches(host, base))) {
      const tags = mergeTags(rule.tags, deriveTags(extraText, path));
      return { category: rule.category, tags, reason: `Matched ${host} · ${rule.why}` };
    }
  }

  const prefix = host.split('.')[0];
  if (HOST_PREFIX[prefix]) {
    const rule = HOST_PREFIX[prefix];
    return {
      category: rule.category,
      tags: mergeTags(rule.tags, deriveTags(extraText, path)),
      reason: `Guessed from the “${prefix}” subdomain`,
    };
  }

  const hint = PATH_HINTS.find((rule) => rule.test.test(path));
  if (hint) {
    return {
      category: hint.category,
      tags: mergeTags(hint.tags, deriveTags(extraText, path)),
      reason: `Guessed from the URL path`,
    };
  }

  const textGuess = scoreText(`${extraText} ${path.replace(/[/_-]+/g, ' ')}`);
  if (textGuess) {
    return {
      category: textGuess.category,
      tags: mergeTags(textGuess.tags, deriveTags(extraText, path)),
      reason: `Spotted ${textGuess.why} in the link`,
    };
  }

  return {
    category: 'other',
    tags: mergeTags(deriveTags(extraText, path)),
    reason: 'No strong match — re-file it below',
  };
}

export function classifyFile(file) {
  const { category, ext } = categoryForFile(file);
  const nameTags = deriveTags(file.name);
  let tags = mergeTags(nameTags);
  let reason = ext ? `Matched .${ext} files` : 'Guessed from the file type';

  if (category === 'other' && /^application\/(zip|x-rar|x-7z|tar|gzip)/.test(file.type || '')) {
    tags = mergeTags(['archive'], tags);
  }
  if (category === 'design' && /^(ttf|otf|woff2?|eot)$/.test(ext)) {
    tags = mergeTags(['font'], tags);
    reason = 'Matched a font file';
  }

  return { category, tags, reason, ext };
}
