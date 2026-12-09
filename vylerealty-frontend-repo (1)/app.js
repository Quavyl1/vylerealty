async function loadProperties() {
  const url = new URL('./data/properties.json', import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new Error('Property data request failed: ' + response.status);
  const records = await response.json();
  if (!Array.isArray(records)) throw new TypeError('Property data must be a JSON array.');
  return records;
}

let properties = [];
try {
  properties = await loadProperties();
} catch (error) {
  console.error('Could not load sample property data. Serve this repository over HTTP to run it.', error);
}

const SAVED_STORAGE_KEY = 'vylerealty.savedListings.v1';
const DEFAULT_LOCATION = 'Nairobi';
const screenIds = ['home', 'results', 'detail', 'seller'];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function loadSavedIds() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter(id => typeof id === 'string' && properties.some(property => property.id === id)));
  } catch {
    return new Set();
  }
}

const state = {
  intent: 'sale',
  location: DEFAULT_LOCATION,
  type: 'Any property',
  selectedListing: properties.find(property => property.id === 'karen') || properties[1] || null,
  descriptionExpanded: false,
  minPrice: 0,
  maxPrice: Number.POSITIVE_INFINITY,
  minBeds: 'Any',
  minBaths: 'Any',
  minArea: 0,
  readySelected: true,
  offplanSelected: true,
  sort: 'Recommended',
  saved: loadSavedIds(),
  savedOnly: false,
  galleryImages: [],
  galleryIndex: 0
};

let modalReturnFocus = null;
let heroMotionQuery = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatPrice(property) {
  const price = escapeHtml(property.price);
  const suffix = property.suffix ? ` <span class="price-suffix">${escapeHtml(property.suffix)}</span>` : '';
  return `${price}${suffix}`;
}

function formatKes(value) {
  return `KES ${new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(value)}`;
}

function formatPriceBounds() {
  const hasMin = state.minPrice > 0;
  const hasMax = Number.isFinite(state.maxPrice);
  if (!hasMin && !hasMax) return '';
  const lower = hasMin ? formatKes(state.minPrice) : 'Any';
  const upper = hasMax ? formatKes(state.maxPrice) : 'No limit';
  const range = hasMin && hasMax ? `${lower}–${upper}` : hasMin ? `From ${lower}` : `Up to ${upper}`;
  return state.intent === 'rent' ? `${range} / month` : range;
}

function setMeta(title, description) {
  document.title = title;
  const meta = $('meta[name="description"]');
  if (meta) meta.content = description;
}

function updateHomeBudgetOptions() {
  const budget = $('#home-budget');
  if (!budget) return;
  const labels = state.intent === 'rent'
    ? ['Any budget', 'Under KES 150K / month', 'KES 150K–300K / month', 'Over KES 300K / month']
    : ['Any budget', 'Under KES 10M', 'KES 10M–30M', 'Over KES 30M'];
  [...budget.options].forEach((option, index) => { option.textContent = labels[index] || option.textContent; });
  const hint = $('#price-hint');
  if (hint) hint.textContent = state.intent === 'rent' ? 'Monthly rent · in KES' : 'Asking price · in KES';
}

function syncSavedNavigation() {
  const count = state.saved.size;
  const counter = $('#saved-count');
  const button = $('#saved-nav');
  if (counter) counter.textContent = String(count);
  if (button) button.setAttribute('aria-label', `Saved homes, ${count}`);
}

function persistSaved() {
  try { window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...state.saved])); } catch { /* local persistence is optional */ }
  syncSavedNavigation();
}

function syncFilterControls() {
  const location = $('#filter-location');
  const homeLocation = $('#home-location');
  const type = $('#filter-type');
  const homeType = $('#home-type');
  if (location) location.value = state.location || DEFAULT_LOCATION;
  if (homeLocation) homeLocation.value = state.location || DEFAULT_LOCATION;
  if (type) type.value = state.type;
  if (homeType) homeType.value = state.type;
  const min = $('#filter-min-price');
  const max = $('#filter-max-price');
  if (min) min.value = state.minPrice > 0 ? String(state.minPrice) : '';
  if (max) max.value = Number.isFinite(state.maxPrice) ? String(state.maxPrice) : '';
  const baths = $('#filter-baths');
  const area = $('#filter-min-area');
  const sort = $('#sort-select');
  if (baths) baths.value = String(state.minBaths);
  if (area) area.value = String(state.minArea);
  if (sort) sort.value = state.sort;
  const ready = $('#ready-filter');
  const offplan = $('#offplan-filter');
  if (ready) ready.checked = state.readySelected;
  if (offplan) offplan.checked = state.offplanSelected;
  $$('.choice').forEach(button => {
    const selected = button.dataset.beds === String(state.minBeds);
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

function setIntent(intent) {
  const nextIntent = intent === 'rent' ? 'rent' : 'sale';
  if (nextIntent !== state.intent) {
    state.minPrice = 0;
    state.maxPrice = Number.POSITIVE_INFINITY;
    const budget = $('#home-budget');
    if (budget) budget.value = '';
    syncFilterControls();
  }
  state.intent = nextIntent;
  updateHomeBudgetOptions();
  $$('.search-tab').forEach(tab => {
    const active = tab.dataset.intent === state.intent;
    tab.classList.toggle('is-selected', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

function resetSearchFilters(intent = state.intent, location = DEFAULT_LOCATION) {
  state.intent = intent === 'rent' ? 'rent' : 'sale';
  state.location = location || DEFAULT_LOCATION;
  state.type = 'Any property';
  state.minPrice = 0;
  state.maxPrice = Number.POSITIVE_INFINITY;
  state.minBeds = 'Any';
  state.minBaths = 'Any';
  state.minArea = 0;
  state.readySelected = true;
  state.offplanSelected = true;
  state.sort = 'Recommended';
  state.savedOnly = false;
  const budget = $('#home-budget');
  if (budget) budget.value = '';
  updateHomeBudgetOptions();
  setIntent(state.intent);
  syncFilterControls();
}

function readFiltersFromForm() {
  state.location = ($('#filter-location')?.value || '').trim() || DEFAULT_LOCATION;
  state.type = $('#filter-type')?.value || 'Any property';
  const minRaw = ($('#filter-min-price')?.value || '').trim();
  const maxRaw = ($('#filter-max-price')?.value || '').trim();
  const min = minRaw === '' ? 0 : Number(minRaw);
  const max = maxRaw === '' ? Number.POSITIVE_INFINITY : Number(maxRaw);
  if (!Number.isFinite(min) || min < 0 || (maxRaw !== '' && (!Number.isFinite(max) || max < 0))) {
    toast('Enter a valid KES price range.');
    return false;
  }
  if (max < min) {
    toast('The maximum price should be higher than the minimum.');
    return false;
  }
  state.minPrice = min;
  state.maxPrice = max;
  state.minBeds = $('.choice.is-selected')?.dataset.beds || 'Any';
  state.minBaths = $('#filter-baths')?.value || 'Any';
  state.minArea = Number($('#filter-min-area')?.value || 0);
  state.readySelected = $('#ready-filter')?.checked ?? true;
  state.offplanSelected = $('#offplan-filter')?.checked ?? true;
  state.sort = $('#sort-select')?.value || 'Recommended';
  return true;
}

function syncHeroVideo() {
  const video = $('#hero-video');
  if (!video || !heroMotionQuery) return;
  const reduceMotion = heroMotionQuery.matches;
  const homeVisible = $('#home-screen')?.classList.contains('is-active');
  if (reduceMotion || !homeVisible) {
    video.pause();
    if (reduceMotion && video.readyState > 0) video.currentTime = 0;
    return;
  }
  const playRequest = video.play();
  if (playRequest && typeof playRequest.catch === 'function') playRequest.catch(() => {});
}

function initHeroVideo() {
  if (!$('#hero-video')) return;
  heroMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  syncHeroVideo();
  const update = () => syncHeroVideo();
  if (typeof heroMotionQuery.addEventListener === 'function') heroMotionQuery.addEventListener('change', update);
  else if (typeof heroMotionQuery.addListener === 'function') heroMotionQuery.addListener(update);
}

function listingImageList(property) {
  const supplied = Array.isArray(property.images)
    ? property.images.filter(image => image && typeof image.src === 'string' && image.src.trim())
    : [];
  if (supplied.length) return supplied;
  return property.image ? [{ src: property.image, alt: property.alt || property.title }] : [];
}

function propertyCard(property, horizontal = false) {
  const saved = state.saved.has(property.id);
  const image = listingImageList(property)[0];
  const src = image?.src || './assets/hero.jpg';
  const alt = image?.alt || property.alt || property.title;
  const id = escapeHtml(property.id);
  const title = escapeHtml(property.title);
  const beds = Number(property.beds) || 0;
  const baths = Number(property.baths) || 0;
  const facts = `<span>${beds} ${beds === 1 ? 'bed' : 'beds'}</span><span>${baths} ${baths === 1 ? 'bath' : 'baths'}</span><span>${escapeHtml(property.size || '')}</span>`;
  return `<article class="property-card ${horizontal ? 'result-card' : ''}">
    <div class="property-photo-wrap">
      <img class="property-photo" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />
      <span class="property-badge">${escapeHtml(property.status || '')}</span>
      <button class="save-button ${saved ? 'is-saved' : ''}" data-save="${id}" aria-label="${saved ? 'Remove' : 'Save'} ${title}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '♥' : '♡'}</button>
    </div>
    <div class="property-card-copy result-card-copy">
      <p class="property-meta">${escapeHtml(property.type)} <span>·</span> ${escapeHtml(property.location)}, ${escapeHtml(property.county)}</p>
      <button class="property-title card-open" data-open-listing="${id}">${title}</button>
      <p class="property-facts">${facts}</p>
      <div class="property-price-row"><div class="property-price">${formatPrice(property)}</div><button class="property-arrow card-open" data-open-listing="${id}" aria-label="View ${title}">↗</button></div>
    </div>
  </article>`;
}

function renderHomeCards() {
  const grid = $('#featured-grid');
  if (grid) grid.innerHTML = properties.slice(0, 3).map(property => propertyCard(property)).join('');
  renderSimilarCards();
  syncSavedNavigation();
}

function scoreSimilar(candidate, selected) {
  let score = 0;
  if (candidate.purpose === selected.purpose) score += 8;
  if (candidate.location?.toLowerCase() === selected.location?.toLowerCase()) score += 5;
  if (candidate.county?.toLowerCase() === selected.county?.toLowerCase()) score += 2;
  if (candidate.type === selected.type) score += 3;
  if (Number(candidate.beds) === Number(selected.beds)) score += 2;
  else if (Math.abs(Number(candidate.beds || 0) - Number(selected.beds || 0)) === 1) score += 1;
  const a = Number(candidate.priceValue) || 0;
  const b = Number(selected.priceValue) || 0;
  if (a && b) {
    const relativeDifference = Math.abs(a - b) / Math.max(a, b);
    if (relativeDifference <= 0.2) score += 3;
    else if (relativeDifference <= 0.45) score += 1;
  }
  return score;
}

function renderSimilarCards() {
  const grid = $('#similar-grid');
  if (!grid) return;
  const selected = state.selectedListing;
  if (!selected) { grid.innerHTML = ''; return; }
  const candidates = properties
    .filter(property => property.id !== selected.id && property.purpose === selected.purpose)
    .map(property => ({ property, score: scoreSimilar(property, selected) }))
    .sort((a, b) => b.score - a.score || Math.abs((a.property.priceValue || 0) - (selected.priceValue || 0)) - Math.abs((b.property.priceValue || 0) - (selected.priceValue || 0)))
    .slice(0, 3)
    .map(item => item.property);
  grid.innerHTML = candidates.map(property => propertyCard(property)).join('');
  const section = grid.closest('.similar-section');
  if (section) section.classList.toggle('is-hidden', candidates.length === 0);
}

function renderActiveFilterChips() {
  const container = $('#active-filter-chips');
  if (!container) return;
  const chips = [{ key: 'intent', label: state.intent === 'rent' ? 'For rent' : 'For sale', removable: false }];
  if (state.savedOnly) chips[0] = { key: 'saved', label: 'Saved homes', removable: true };
  if (state.location && state.location.toLowerCase() !== DEFAULT_LOCATION.toLowerCase()) chips.push({ key: 'location', label: state.location });
  if (state.type !== 'Any property') chips.push({ key: 'type', label: state.type });
  const priceBounds = formatPriceBounds();
  if (priceBounds) chips.push({ key: 'price', label: priceBounds });
  if (state.minBeds !== 'Any') chips.push({ key: 'beds', label: `${state.minBeds}+ bedrooms` });
  if (state.minBaths !== 'Any') chips.push({ key: 'baths', label: `${state.minBaths}+ bathrooms` });
  if (state.minArea > 0) chips.push({ key: 'area', label: `${state.minArea} m²+` });
  if (!state.readySelected || !state.offplanSelected) {
    const label = state.readySelected ? 'Ready to move in' : state.offplanSelected ? 'Off-plan / ongoing' : 'No availability selected';
    chips.push({ key: 'availability', label });
  }
  container.innerHTML = chips.map(chip => chip.removable === false
    ? `<span class="filter-chip filter-chip-context">${escapeHtml(chip.label)}</span>`
    : `<button class="filter-chip" type="button" data-remove-filter="${escapeHtml(chip.key)}"><span>${escapeHtml(chip.label)}</span><span aria-hidden="true">×</span></button>`).join('');
  container.classList.toggle('is-empty', chips.length === 0);
}

function normalizedLocation(value) {
  return String(value || '').toLowerCase().replace(/,?\s*kenya$/i, '').replace(/\s+/g, ' ').trim();
}

function displayLocationName(value) {
  const clean = String(value || DEFAULT_LOCATION).replace(/,?\s*Kenya$/i, '').trim();
  if (!clean || clean.toLowerCase() === 'nairobi') return 'Nairobi';
  return clean.replace(/\b[a-z]/g, character => character.toUpperCase());
}

function renderResults() {
  const query = normalizedLocation(state.location);
  let filtered = properties.filter(property => {
    const purposeMatch = state.savedOnly || property.purpose === state.intent;
    const propertyLocation = normalizedLocation(property.location);
    const county = normalizedLocation(property.county);
    const locationMatch = !query || query === 'nairobi' || propertyLocation.includes(query) || county.includes(query);
    const typeMatch = state.type === 'Any property' || property.type === state.type || (state.type === 'Apartment' && property.type === 'Development');
    const price = Number(property.priceValue) || 0;
    const priceMatch = price >= state.minPrice && price <= state.maxPrice;
    const bedsMatch = state.minBeds === 'Any' || Number(property.beds || 0) >= Number(state.minBeds);
    const bathsMatch = state.minBaths === 'Any' || Number(property.baths || 0) >= Number(state.minBaths);
    const areaMatch = state.minArea === 0 || Number(property.areaSqm || 0) >= state.minArea;
    const availabilityMatch = property.availability === 'ready' ? state.readySelected : state.offplanSelected;
    const savedMatch = !state.savedOnly || state.saved.has(property.id);
    return purposeMatch && locationMatch && typeMatch && priceMatch && bedsMatch && bathsMatch && areaMatch && availabilityMatch && savedMatch;
  });

  if (state.sort === 'Price: low to high') filtered.sort((a, b) => a.priceValue - b.priceValue);
  if (state.sort === 'Price: high to low') filtered.sort((a, b) => b.priceValue - a.priceValue);
  if (state.sort === 'Newest first') filtered.sort((a, b) => Date.parse(b.listedAt || 0) - Date.parse(a.listedAt || 0));

  const displayLocation = displayLocationName(state.location);
  const title = state.savedOnly
    ? 'Saved homes'
    : state.intent === 'rent' ? `Homes to rent in ${displayLocation}` : `Homes for sale in ${displayLocation}`;
  const subtitle = state.savedOnly
    ? 'A shortlist saved on this device. Sign-in and cross-device sync are not connected yet.'
    : state.intent === 'rent' ? 'Long-term rentals, with the details made clear.' : 'A thoughtful selection, from neighbourhood homes to new developments.';
  $('#results-title').textContent = title;
  $('#results-subtitle').textContent = subtitle;
  const shareSearchButton = $('#share-search');
  if (shareSearchButton) shareSearchButton.hidden = state.savedOnly;
  $('#result-count').textContent = String(filtered.length);
  $('#result-count-label').textContent = state.savedOnly
    ? (filtered.length === 1 ? 'home in your shortlist' : 'homes in your shortlist')
    : (filtered.length === 1 ? 'home to explore' : 'homes to explore');

  renderActiveFilterChips();
  if (!filtered.length) {
    const empty = state.savedOnly
      ? `<div class="empty-state"><span class="empty-mark">♡</span><h2>Your shortlist is waiting.</h2><p>Save a home to keep it here. Your saved list stays in this browser for the Nairobi pilot.</p><button class="button button-light" id="empty-browse">Explore homes</button></div>`
      : `<div class="empty-state"><span class="empty-mark">⌖</span><h2>No homes found for ${escapeHtml(displayLocation)}.</h2><p>Try widening the location, price or room filters. This is a small, illustrative Nairobi pilot set.</p><button class="button button-light" id="empty-clear">Clear filters</button></div>`;
    $('#results-grid').innerHTML = empty;
  } else {
    $('#results-grid').innerHTML = filtered.map(property => propertyCard(property, true)).join('');
  }
}

function writeUrl(screen, replace = false) {
  if (!window.history?.pushState) return;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (screen === 'detail' && state.selectedListing) {
    url.searchParams.set('property', state.selectedListing.id);
  } else if (screen === 'results') {
    url.searchParams.set('view', state.savedOnly ? 'saved' : 'results');
    if (!state.savedOnly) {
      url.searchParams.set('purpose', state.intent);
      if (state.location && state.location !== DEFAULT_LOCATION) url.searchParams.set('location', state.location);
      if (state.type !== 'Any property') url.searchParams.set('type', state.type);
      if (state.minPrice > 0) url.searchParams.set('min', String(state.minPrice));
      if (Number.isFinite(state.maxPrice)) url.searchParams.set('max', String(state.maxPrice));
      if (state.minBeds !== 'Any') url.searchParams.set('beds', String(state.minBeds));
      if (state.minBaths !== 'Any') url.searchParams.set('baths', String(state.minBaths));
      if (state.minArea > 0) url.searchParams.set('area', String(state.minArea));
      if (!state.readySelected) url.searchParams.set('ready', '0');
      if (!state.offplanSelected) url.searchParams.set('offplan', '0');
      if (state.sort !== 'Recommended') url.searchParams.set('sort', state.sort);
    }
  } else if (screen === 'seller') {
    url.searchParams.set('view', 'seller');
  }
  if (url.href === window.location.href) return;
  const method = replace ? 'replaceState' : 'pushState';
  window.history[method]({ screen }, '', url);
}

function showScreen(screen, options = {}) {
  if (!screenIds.includes(screen)) return;
  if (screen === 'results') {
    if (options.resetFilters) resetSearchFilters(options.intent || state.intent, options.location || DEFAULT_LOCATION);
    if (options.intent) setIntent(options.intent);
    if (options.location) state.location = options.location;
    if (options.type) state.type = options.type;
    if (options.savedOnly !== undefined) state.savedOnly = Boolean(options.savedOnly);
    else if (options.resetFilters) state.savedOnly = false;
    syncFilterControls();
    renderResults();
  }
  if (screen === 'home') renderHomeCards();
  $$('.screen').forEach(element => element.classList.toggle('is-active', element.id === `${screen}-screen`));
  $$('.prototype-dock button').forEach(button => button.classList.toggle('is-active', button.dataset.screen === screen));
  syncHeroVideo();
  if (screen === 'detail' && state.selectedListing) {
    setMeta(`${state.selectedListing.title} | vylerealty`, `${state.selectedListing.location}, Nairobi. ${state.selectedListing.description.slice(0, 130)}`);
  } else if (screen === 'results') {
    setMeta(`${state.savedOnly ? 'Saved homes' : state.intent === 'rent' ? 'Homes to rent' : 'Homes for sale'} | vylerealty`, 'Explore considered homes in Nairobi and refine a search by neighbourhood, budget, rooms and size.');
  } else if (screen === 'seller') {
    setMeta('List a property | vylerealty', 'Preview the Vylerealty seller listing flow for landlords, agents and developers in Nairobi.');
  } else {
    setMeta('vylerealty — Find a place to belong', 'Thoughtfully presented homes, apartments and new developments across Nairobi.');
  }
  if (options.writeUrl !== false) writeUrl(screen, options.replaceUrl === true);
  if (options.scroll !== false) window.scrollTo({ top: 0, behavior: 'smooth' });
  closeMenu();
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const propertyId = params.get('property');
  if (propertyId) {
    openListing(propertyId, { writeUrl: false, scroll: false });
    return;
  }
  if (params.get('view') === 'seller') {
    showScreen('seller', { writeUrl: false, scroll: false });
    return;
  }
  const hasSearch = params.get('view') === 'results' || params.get('view') === 'saved' || ['purpose', 'location', 'type', 'min', 'max', 'beds', 'baths', 'area'].some(key => params.has(key));
  if (!hasSearch) {
    showScreen('home', { writeUrl: false, scroll: false });
    return;
  }
  const intent = params.get('purpose') === 'rent' ? 'rent' : 'sale';
  resetSearchFilters(intent, params.get('location') || DEFAULT_LOCATION);
  state.type = params.get('type') || 'Any property';
  const min = Number(params.get('min'));
  const max = Number(params.get('max'));
  state.minPrice = Number.isFinite(min) && min > 0 ? min : 0;
  state.maxPrice = Number.isFinite(max) && params.has('max') ? max : Number.POSITIVE_INFINITY;
  state.minBeds = ['1', '2', '3', '4'].includes(params.get('beds')) ? params.get('beds') : 'Any';
  state.minBaths = ['1', '2', '3', '4'].includes(params.get('baths')) ? params.get('baths') : 'Any';
  const area = Number(params.get('area'));
  state.minArea = Number.isFinite(area) && area > 0 ? area : 0;
  state.readySelected = params.get('ready') !== '0';
  state.offplanSelected = params.get('offplan') !== '0';
  state.sort = ['Recommended', 'Price: low to high', 'Price: high to low', 'Newest first'].includes(params.get('sort')) ? params.get('sort') : 'Recommended';
  syncFilterControls();
  showScreen('results', { intent, location: state.location, type: state.type, savedOnly: params.get('view') === 'saved', writeUrl: false, scroll: false });
}

function listingUrl(property) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('property', property.id);
  return url.href;
}

function shareUrl(title, text) {
  const url = window.location.href;
  if (typeof navigator.share === 'function') {
    navigator.share({ title, text, url }).catch(error => {
      if (error?.name !== 'AbortError') toast('This browser could not open the share sheet.');
    });
    return;
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).then(() => toast('A shareable Vylerealty link was copied.')).catch(() => window.prompt('Copy this Vylerealty link:', url));
    return;
  }
  window.prompt('Copy this Vylerealty link:', url);
}

function renderGalleryImage() {
  const image = state.galleryImages[state.galleryIndex];
  if (!image) return;
  const main = $('#detail-main-image');
  if (main) {
    main.src = image.src;
    main.alt = image.alt || state.selectedListing?.title || 'Property photograph';
  }
  const counter = $('#gallery-count');
  if (counter) counter.textContent = `${String(state.galleryIndex + 1).padStart(2, '0')} / ${String(state.galleryImages.length).padStart(2, '0')}`;
  const hasMultiple = state.galleryImages.length > 1;
  $$('.gallery-nav').forEach(button => { button.hidden = !hasMultiple; });
  const title = $('#gallery-title');
  const copy = $('#gallery-copy');
  if (title) title.textContent = hasMultiple ? 'Listing photographs' : 'Sample photograph';
  if (copy) copy.textContent = hasMultiple
    ? `${state.galleryImages.length} photographs in this listing gallery.`
    : 'This is an illustrative sample image. Listing galleries can be added when seller-provided photographs are reviewed.';
}

function renderDetailSave() {
  const button = $('#detail-save');
  const property = state.selectedListing;
  if (!button || !property) return;
  const saved = state.saved.has(property.id);
  button.dataset.save = property.id;
  button.classList.toggle('is-saved', saved);
  button.textContent = saved ? '♥' : '♡';
  button.setAttribute('aria-pressed', saved ? 'true' : 'false');
  button.setAttribute('aria-label', saved ? 'Remove this home from saved homes' : 'Save this home');
}

function openListing(id, options = {}) {
  const property = properties.find(item => item.id === id);
  if (!property) {
    toast('That sample listing is no longer available.');
    return;
  }
  state.selectedListing = property;
  setIntent(property.purpose);
  state.galleryImages = listingImageList(property);
  state.galleryIndex = 0;
  $('#detail-kicker').textContent = `${String(property.status || '').toUpperCase()} · ${String(property.type || '').toUpperCase()}`;
  $('#detail-title').textContent = property.title;
  $('#detail-breadcrumb').textContent = property.location;
  const backToResults = $('#detail-back-results');
  backToResults.dataset.location = property.location;
  backToResults.dataset.intent = property.purpose;
  $('#detail-location').textContent = `${property.location}, ${property.county}`;
  $('#detail-beds').textContent = String(property.beds);
  $('#detail-baths').textContent = String(property.baths);
  $('#detail-size').textContent = property.size;
  $('#detail-price').textContent = property.type === 'Development' ? `From ${property.price}` : property.price;
  $('#price-note').textContent = property.purpose === 'rent' ? `Rent · ${property.suffix}` : property.type === 'Development' ? 'Selected units · price in KES' : 'Asking price · KES';
  $('#detail-purpose').textContent = property.purpose === 'rent' ? 'FOR RENT' : 'FOR SALE';
  $('#detail-availability').textContent = property.availability === 'ready' ? 'Ready' : 'Off-plan';
  $('#detail-heading').textContent = property.tagline || 'A little more room to live.';
  const highlights = Array.isArray(property.highlights) ? property.highlights.filter(Boolean).slice(0, 6) : [];
  $('#detail-highlights').innerHTML = highlights.map(highlight => `<span>${escapeHtml(highlight)}</span>`).join('');
  $('#detail-description').textContent = property.description;
  $('#detail-description').classList.add('is-collapsed');
  state.descriptionExpanded = false;
  $('#read-more').setAttribute('aria-expanded', 'false');
  $('#read-more').innerHTML = 'Read full description <span>↓</span>';
  $('#seller-name').textContent = property.seller;
  $('#modal-property-name').textContent = `Your message about “${property.title}” is a local preview only; it will not be sent.`;
  renderGalleryImage();
  renderDetailSave();
  const whatsapp = $('#whatsapp-button');
  if (whatsapp) {
    const message = `A place to explore: ${property.title} in ${property.location}. See this Vylerealty Nairobi pilot preview: ${listingUrl(property)}`;
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
  renderSimilarCards();
  showScreen('detail', { writeUrl: options.writeUrl !== false, scroll: options.scroll !== false });
}

function showModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modalReturnFocus = document.activeElement;
  if (id === 'enquiry-modal') {
    $('#enquiry-form').reset();
    $('#enquiry-form').classList.remove('is-hidden');
    $('#enquiry-success').classList.add('is-hidden');
    $('#viewing-preferences').classList.add('is-hidden');
    const localNow = new Date();
    $('#viewing-date').min = new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    syncEnquiryFields();
  }
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  const initialFocus = $('input,textarea,select', modal) || $('.modal-close', modal);
  if (initialFocus) initialFocus.focus();
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  const returnFocus = modalReturnFocus;
  modalReturnFocus = null;
  if (returnFocus && document.contains(returnFocus) && typeof returnFocus.focus === 'function') returnFocus.focus();
}

function syncEnquiryFields() {
  const viewing = $('#enquiry-kind')?.value === 'viewing';
  $('#viewing-preferences')?.classList.toggle('is-hidden', !viewing);
  const submit = $('#enquiry-submit');
  if (submit) submit.innerHTML = viewing ? 'Preview viewing request <span>↗</span>' : 'Preview enquiry <span>↗</span>';
}

function closeMenu() {
  $('.main-nav')?.classList.remove('is-open');
  $('.menu-toggle')?.setAttribute('aria-expanded', 'false');
}

function toast(message) {
  let element = $('#toast');
  if (!element) {
    element = document.createElement('div');
    element.id = 'toast';
    element.className = 'toast';
    element.setAttribute('role', 'status');
    document.body.appendChild(element);
  }
  element.textContent = message;
  element.classList.add('is-visible');
  clearTimeout(window.vyleToastTimer);
  window.vyleToastTimer = setTimeout(() => element.classList.remove('is-visible'), 2800);
}

function setBudgetFromHome(value) {
  if (state.intent === 'rent') {
    if (value === 'low') { state.minPrice = 0; state.maxPrice = 150000; }
    else if (value === 'mid') { state.minPrice = 150000; state.maxPrice = 300000; }
    else if (value === 'high') { state.minPrice = 300000; state.maxPrice = Number.POSITIVE_INFINITY; }
    else { state.minPrice = 0; state.maxPrice = Number.POSITIVE_INFINITY; }
  } else if (value === 'low') {
    state.minPrice = 0; state.maxPrice = 10000000;
  } else if (value === 'mid') {
    state.minPrice = 10000000; state.maxPrice = 30000000;
  } else if (value === 'high') {
    state.minPrice = 30000000; state.maxPrice = Number.POSITIVE_INFINITY;
  } else {
    state.minPrice = 0; state.maxPrice = Number.POSITIVE_INFINITY;
  }
}

function resetOneFilter(key) {
  switch (key) {
    case 'saved': state.savedOnly = false; break;
    case 'location': state.location = DEFAULT_LOCATION; break;
    case 'type': state.type = 'Any property'; break;
    case 'price': state.minPrice = 0; state.maxPrice = Number.POSITIVE_INFINITY; break;
    case 'beds': state.minBeds = 'Any'; break;
    case 'baths': state.minBaths = 'Any'; break;
    case 'area': state.minArea = 0; break;
    case 'availability': state.readySelected = true; state.offplanSelected = true; break;
  }
  syncFilterControls();
  renderResults();
  writeUrl('results', true);
}

function handleShareSearch() {
  if (!readFiltersFromForm()) return;
  renderResults();
  writeUrl('results', true);
  shareUrl('Vylerealty search', 'A considered search for homes in Nairobi.');
}

renderHomeCards();
resetSearchFilters('sale', DEFAULT_LOCATION);
renderResults();
initHeroVideo();
syncSavedNavigation();
readUrlState();

window.addEventListener('popstate', readUrlState);

document.addEventListener('click', event => {
  const intentNav = event.target.closest('[data-intent-nav]');
  if (intentNav) {
    showScreen('results', { intent: intentNav.dataset.intentNav, resetFilters: true, savedOnly: false });
    return;
  }

  const openCard = event.target.closest('[data-open-listing]');
  if (openCard) { event.preventDefault(); openListing(openCard.dataset.openListing); return; }

  const save = event.target.closest('[data-save]');
  if (save) {
    event.preventDefault();
    const id = save.dataset.save;
    if (!properties.some(property => property.id === id)) return;
    if (state.saved.has(id)) state.saved.delete(id); else state.saved.add(id);
    persistSaved();
    $$(`[data-save="${CSS.escape(id)}"]`).forEach(button => {
      const saved = state.saved.has(id);
      button.classList.toggle('is-saved', saved);
      button.setAttribute('aria-pressed', saved ? 'true' : 'false');
      button.setAttribute('aria-label', `${saved ? 'Remove' : 'Save'} ${properties.find(property => property.id === id)?.title || 'home'}`);
      button.textContent = saved ? '♥' : '♡';
    });
    if (state.savedOnly) renderResults();
    toast(state.saved.has(id) ? 'Saved on this device.' : 'Removed from saved homes.');
    return;
  }

  const galleryStep = event.target.closest('[data-gallery-step]');
  if (galleryStep && state.galleryImages.length > 1) {
    const step = Number(galleryStep.dataset.galleryStep) || 1;
    state.galleryIndex = (state.galleryIndex + step + state.galleryImages.length) % state.galleryImages.length;
    renderGalleryImage();
    return;
  }

  const removeFilter = event.target.closest('[data-remove-filter]');
  if (removeFilter) { resetOneFilter(removeFilter.dataset.removeFilter); return; }

  const close = event.target.closest('[data-close-modal]');
  if (close) { closeModal(close.closest('.modal')); return; }

  const openModal = event.target.closest('[data-open-modal]');
  if (openModal) { showModal(openModal.dataset.openModal); return; }

  const emptyClear = event.target.closest('#empty-clear');
  if (emptyClear) { $('#clear-filters').click(); return; }

  const emptyBrowse = event.target.closest('#empty-browse');
  if (emptyBrowse) { showScreen('results', { resetFilters: true, savedOnly: false }); return; }

  const loc = event.target.closest('[data-location]');
  if (loc) { showScreen('results', { location: loc.dataset.location, intent: loc.dataset.intent, resetFilters: true }); return; }

  const target = event.target.closest('[data-target]');
  if (target) {
    const id = target.dataset.target;
    if (id === 'insights' || id === 'how-it-works') {
      showScreen('home');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 90);
    }
    return;
  }

  const screenButton = event.target.closest('[data-screen]');
  if (screenButton) {
    const intent = screenButton.dataset.intent;
    const location = screenButton.dataset.location;
    const type = screenButton.dataset.type;
    if (screenButton.dataset.listing) { openListing(screenButton.dataset.listing); return; }
    const isSavedView = screenButton.dataset.saved === 'true';
    showScreen(screenButton.dataset.screen, {
      intent,
      location,
      type,
      resetFilters: screenButton.dataset.screen === 'results',
      savedOnly: isSavedView
    });
  }
});

$$('.search-tab').forEach(tab => tab.addEventListener('click', () => setIntent(tab.dataset.intent)));

$('#home-search').addEventListener('submit', event => {
  event.preventDefault();
  const location = $('#home-location').value.trim() || DEFAULT_LOCATION;
  resetSearchFilters(state.intent, location);
  state.type = $('#home-type').value || 'Any property';
  setBudgetFromHome($('#home-budget').value);
  syncFilterControls();
  showScreen('results', { intent: state.intent, location, type: state.type, savedOnly: false });
});

$('#apply-filters').addEventListener('click', () => {
  if (!readFiltersFromForm()) return;
  renderResults();
  writeUrl('results');
});

$('#clear-filters').addEventListener('click', () => {
  resetSearchFilters(state.intent, DEFAULT_LOCATION);
  renderResults();
  writeUrl('results', true);
});

$('#sort-select').addEventListener('change', () => {
  if (!readFiltersFromForm()) return;
  renderResults();
  writeUrl('results', true);
});

$$('.choice').forEach(button => button.addEventListener('click', () => {
  state.minBeds = button.dataset.beds;
  $$('.choice').forEach(item => {
    const selected = item === button;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}));

$('#share-search').addEventListener('click', handleShareSearch);
$('#share-property').addEventListener('click', () => {
  if (!state.selectedListing) return;
  writeUrl('detail', true);
  shareUrl(`${state.selectedListing.title} | vylerealty`, `A sample home in ${state.selectedListing.location}, Nairobi.`);
});

$('#enquiry-kind').addEventListener('change', syncEnquiryFields);
$('#enquiry-form').addEventListener('submit', event => {
  event.preventDefault();
  const viewing = $('#enquiry-kind').value === 'viewing';
  $('#enquiry-form').classList.add('is-hidden');
  $('#enquiry-success-title').textContent = viewing ? 'Viewing request preview ready.' : 'Enquiry preview ready.';
  $('#enquiry-success-copy').textContent = 'Nothing was sent or stored. This is a preview of Vylerealty’s future private enquiry flow.';
  $('#enquiry-success').classList.remove('is-hidden');
  $('#enquiry-success button')?.focus();
});

$('#seller-next').addEventListener('click', () => {
  $('#seller-step-one').classList.add('is-hidden');
  $('#seller-step-two').classList.remove('is-hidden');
  const active = $('.form-progress .step-active');
  if (active) { active.classList.remove('step-active'); active.nextElementSibling?.nextElementSibling?.classList.add('step-active'); }
});

$('#seller-back').addEventListener('click', () => {
  $('#seller-step-two').classList.add('is-hidden');
  $('#seller-step-one').classList.remove('is-hidden');
  $$('.form-progress span').forEach((span, index) => span.classList.toggle('step-active', index === 0));
});

$$('.role-option').forEach(button => button.addEventListener('click', () => {
  $$('.role-option').forEach(item => {
    const selected = item === button;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}));

$('#seller-submit').addEventListener('click', () => { toast('Prototype only — no draft was stored.'); showScreen('home'); });
$('#login-submit').addEventListener('click', () => {
  closeModal($('#login-modal'));
  toast('Sign-in is not connected; no account was created.');
});
$('#read-more').addEventListener('click', () => {
  state.descriptionExpanded = !state.descriptionExpanded;
  $('#detail-description').classList.toggle('is-collapsed', !state.descriptionExpanded);
  $('#read-more').setAttribute('aria-expanded', state.descriptionExpanded ? 'true' : 'false');
  $('#read-more').innerHTML = state.descriptionExpanded ? 'Show less <span>↑</span>' : 'Read full description <span>↓</span>';
});
$('#seller-profile-preview')?.addEventListener('click', () => toast('Public seller profile pages are planned for a later release.'));
$$('[data-article-preview]').forEach(button => button.addEventListener('click', () => toast('Journal previews are not connected in this prototype.')));

$$('.modal').forEach(modal => modal.addEventListener('click', event => {
  if (event.target === modal) closeModal(modal);
}));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    $$('.modal.is-open').forEach(closeModal);
    closeMenu();
  }
  if (event.key === 'Tab') {
    const modal = $('.modal.is-open');
    if (!modal) return;
    const focusable = $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', modal)
      .filter(element => element.offsetParent !== null);
    if (!focusable.length) { event.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }
});

$('.menu-toggle').addEventListener('click', event => {
  const open = $('.main-nav').classList.toggle('is-open');
  event.currentTarget.setAttribute('aria-expanded', open ? 'true' : 'false');
});
