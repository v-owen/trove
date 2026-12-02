/* Client for the local model proxy. The API key never reaches this file. */

const state = {
  configured: false,
  baseUrl: '',
  model: '',
  source: 'none',
  hasKey: false,
  loaded: false,
};

function absorb(config) {
  Object.assign(state, config, { loaded: true });
  return getAIStatus();
}

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status}).`);
    error.status = response.status;
    error.code = data.code;
    throw error;
  }
  return data;
}

async function request(path, options = {}, timeout = 25_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(path, { ...options, signal: controller.signal });
    return await readJson(response);
  } finally {
    clearTimeout(timer);
  }
}

export function getAIStatus() {
  return {
    configured: state.configured,
    baseUrl: state.baseUrl,
    model: state.model,
    source: state.source,
    hasKey: state.hasKey,
  };
}

export async function loadAIConfig() {
  try {
    return absorb(await request('/api/config', { method: 'GET' }, 8000));
  } catch (err) {
    console.warn('Could not read filing model settings:', err.message);
    return absorb({ configured: false, baseUrl: '', model: '', source: 'none', hasKey: false });
  }
}

export async function saveAIConfig({ baseUrl, model, apiKey }) {
  const payload = { baseUrl, model };
  if (apiKey !== undefined && apiKey !== null && apiKey !== '') payload.apiKey = apiKey;
  return absorb(await request('/api/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }));
}

export async function clearAIConfig() {
  return absorb(await request('/api/config', { method: 'DELETE' }, 8000));
}

export async function listModels() {
  try {
    const data = await request('/api/models', { method: 'GET' }, 12_000);
    return Array.isArray(data.models) ? data.models : [];
  } catch (err) {
    console.warn('Could not list filing models:', err.message);
    return [];
  }
}

export async function classifyWithAI(input) {
  if (!state.configured) return null;
  try {
    return await request('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch (err) {
    console.warn('Filing model unavailable:', err.message);
    return null;
  }
}

export async function testAIConfig() {
  return request('/api/classify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: 'text',
      title: 'Sourdough starter',
      text: 'Feed the starter at 8am with 50g flour and 50g water. Bake a loaf on Sunday.',
    }),
  });
}
