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
const SELLER_DRAFT_DB_NAME = 'vylerealty-local-drafts';
const SELLER_DRAFT_STORE_NAME = 'seller-drafts';
const SELLER_DRAFT_RECORD_KEY = 'active';
const SELLER_DRAFT_FALLBACK_KEY = 'vylerealty.sellerDraft.v1';
const SELLER_PHOTO_LIMIT = 8;
const SELLER_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const DEFAULT_LOCATION = 'Nairobi';
const SQUARE_FEET_PER_SQUARE_METRE = 10.763910416709722;
const DEFAULT_AREA_CONVERTER_NOTE = 'Enter either value to convert. 1 m² ≈ 10.76 ft².';
const screenIds = ['home', 'results', 'detail', 'seller', 'about', 'contact', 'faq', 'data', 'insights', 'article'];
const insightArticles = [
  {
    id: 'finding-your-rhythm-in-westlands',
    category: 'Area guide',
    readTime: '5 min read',
    title: 'Finding your rhythm in Westlands',
    excerpt: 'A neighbourhood is more than a pin on a map. Use your routines, travel times and daily essentials to find the part that feels right.',
    image: './assets/hero.jpg',
    imageAlt: 'A calm, sunlit living room with leafy views',
    takeaways: [
      'Compare exact blocks and routes, not just area names.',
      'Check your commute at the hours you will actually travel.',
      'Ask what building services and monthly charges include.'
    ],
    sections: [
      { heading: 'Start with the week you actually live', paragraphs: [
        'Westlands covers a range of settings, from lively commercial streets to quieter residential pockets. A listing’s neighbourhood label is only a starting point; the particular road, building and route can shape your day just as much.',
        'Write down the places you visit most: work, school, family, shops or the gym. Try the likely routes at the times you would use them, and compare a few homes against that routine rather than relying on distance alone.'
      ] },
      { heading: 'Look beyond the front door', paragraphs: [
        'When viewing a building, ask about access, parking, security arrangements, maintenance and any shared facilities. Confirm which services are included in the rent or service charge and which are billed separately.',
        'If you can, speak with the property contact about how building issues are reported and handled. The answers help you understand the day-to-day experience—not just the finishes in the apartment.'
      ] },
      { heading: 'Give yourself a second visit', paragraphs: [
        'A quick visit at one time of day cannot tell you everything. Return during a typical commute or in the evening, listen for surrounding activity and check how natural light changes in the rooms you will use most.',
        'The right fit is personal. A small comparison of routes, recurring costs and the feel of each block can make a shortlist much clearer.'
      ] }
    ]
  },
  {
    id: 'questions-before-reserving-off-plan',
    category: 'Buying',
    readTime: '4 min read',
    title: 'Questions to ask before reserving off-plan',
    excerpt: 'Before making a commitment, get the details in writing, understand the timeline and have the documents reviewed independently.',
    image: './assets/apartment.jpg',
    imageAlt: 'A bright apartment interior with considered finishes',
    takeaways: [
      'Request the floor plan, specifications and inclusions in writing.',
      'Clarify payment milestones, handover timing and what happens if plans change.',
      'Ask an independent property professional or advocate to review the paperwork.'
    ],
    sections: [
      { heading: 'Make the promise specific', paragraphs: [
        'Marketing images can help you picture a home, but they are not a substitute for the written offer. Ask for the unit’s floor plan, finish schedule, shared-facility details and a clear list of what is included in the price.',
        'If a feature matters to you—storage, parking, a balcony or a particular finish—confirm how it is described in the agreement and what process applies if it changes.'
      ] },
      { heading: 'Understand the timeline and payments', paragraphs: [
        'Request a schedule showing each payment milestone, the expected completion and handover steps, and how updates will be communicated. Ask what the agreement says about delays, variations, cancellations and refunds.',
        'Make sure you understand the full amount due at each stage and any additional costs that may apply. Do not rely on verbal assurances where the written documents say something different.'
      ] },
      { heading: 'Do an independent review', paragraphs: [
        'Ask which project approvals and ownership documents are available and who is responsible for each part of the development. Consider visiting the site and looking at completed work by the same developer where possible.',
        'Before paying a reservation fee or signing, have an independent advocate or qualified property professional review the documents and explain any obligations you are unsure about.'
      ] }
    ]
  },
  {
    id: 'compare-rental-costs-clearly',
    category: 'Renting',
    readTime: '3 min read',
    title: 'A clearer way to compare rental costs',
    excerpt: 'The monthly rent is only one part of the picture. Compare recurring charges and move-in costs side by side before choosing.',
    image: './assets/house.jpg',
    imageAlt: 'A welcoming residential home surrounded by greenery',
    takeaways: [
      'Compare rent, service charges, utilities, parking and internet together.',
      'List deposits and one-off fees separately from monthly costs.',
      'Confirm notice periods, rent changes and repair responsibilities in writing.'
    ],
    sections: [
      { heading: 'Build the full monthly picture', paragraphs: [
        'For each home, write down the rent alongside service charges, utilities, internet, parking and any other recurring cost. Ask which amounts are included, how separate bills are calculated and whether any charge can change over time.',
        'Comparing the same set of costs across every option makes it easier to see which home fits your budget. If a figure is not known yet, mark it as a question rather than assuming it is covered.'
      ] },
      { heading: 'Separate move-in costs', paragraphs: [
        'Deposits, connection fees, moving costs and any agency or administration charges belong in a separate one-off column. Confirm which payments are refundable, what conditions apply and when they are due.',
        'Keep receipts and written explanations for payments, and make sure the agreement reflects what you were told before you commit.'
      ] },
      { heading: 'Read the terms as carefully as the price', paragraphs: [
        'Check the notice period, renewal process, any rent-review terms and who handles repairs. Ask how to report a maintenance issue and what the property contact expects from the tenant.',
        'A clear written agreement helps everyone start with the same expectations. If a clause is unclear, ask for an explanation before signing.'
      ] }
    ]
  }
];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function savedIdsFromStorage(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter(id => typeof id === 'string' && properties.some(property => property.id === id)));
  } catch {
    return new Set();
  }
}

function loadSavedIds() {
  try { return savedIdsFromStorage(window.localStorage.getItem(SAVED_STORAGE_KEY)); }
  catch { return new Set(); }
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
  galleryIndex: 0,
  sellerRole: 'Landlord',
  sellerStep: 1,
  sellerPhotos: [],
  sellerDraftExists: false,
  sellerDraftRevision: 0,
  insightCategory: 'All',
  insightQuery: '',
  activeArticleId: null
};

let modalReturnFocus = null;
let heroMotionQuery = null;
let sellerDraftDbPromise = null;
let sellerSaveChain = Promise.resolve();
let sellerSaveTimer = null;
let restoringSellerDraft = false;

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

function formatAreaNumber(value) {
  return new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 }).format(Number(value.toFixed(2)));
}

function updateAreaConverter(sourceId, targetId, multiplier, sourceUnit, targetUnit) {
  const source = $(`#${sourceId}`);
  const target = $(`#${targetId}`);
  const note = $('#area-converter-note');
  if (!source || !target) return;
  const rawValue = source.value.trim();
  if (!rawValue) {
    target.value = '';
    if (note) note.textContent = DEFAULT_AREA_CONVERTER_NOTE;
    return;
  }
  const value = Number(rawValue);
  const converted = value * multiplier;
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(converted)) {
    target.value = '';
    if (note) note.textContent = 'Enter a valid, non-negative area.';
    return;
  }
  target.value = String(Number(converted.toFixed(2)));
  if (note) note.textContent = `${formatAreaNumber(value)} ${sourceUnit} = ${formatAreaNumber(converted)} ${targetUnit}`;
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
  if (counter) {
    counter.textContent = String(count);
    counter.hidden = count === 0;
  }
  if (button) {
    button.setAttribute('aria-label', `Saved homes, ${count}`);
    button.classList.toggle('has-saved-homes', count > 0);
  }
}

function pulseSavedIcon() {
  const button = $('#saved-nav');
  const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!button || motionPreference?.matches) return;
  button.classList.remove('is-heartbeating');
  void button.offsetWidth;
  button.classList.add('is-heartbeating');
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
  const location = ($('#filter-location')?.value || '').trim().slice(0, 120) || DEFAULT_LOCATION;
  const type = $('#filter-type')?.value || 'Any property';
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

  state.location = location;
  state.type = type;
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

function animateHeroTagline() {
  const tagline = $('.hero-video-tagline');
  if (!tagline || heroMotionQuery?.matches) return;
  tagline.classList.remove('is-animated');
  void tagline.offsetWidth;
  tagline.classList.add('is-animated');
}

function listingImageList(property) {
  const supplied = Array.isArray(property.images)
    ? property.images.filter(image => image && typeof image.src === 'string' && image.src.trim())
    : [];
  if (supplied.length) return supplied;
  return property.image ? [{ src: property.image, alt: property.alt || property.title }] : [];
}

function propertyCard(property, horizontal = false, similarReasons = []) {
  const saved = state.saved.has(property.id);
  const image = listingImageList(property)[0];
  const src = image?.src || './assets/hero.jpg';
  const alt = image?.alt || property.alt || property.title;
  const id = escapeHtml(property.id);
  const title = escapeHtml(property.title);
  const beds = Number(property.beds) || 0;
  const baths = Number(property.baths) || 0;
  const facts = `<span>${beds} ${beds === 1 ? 'bed' : 'beds'}</span><span>${baths} ${baths === 1 ? 'bath' : 'baths'}</span><span>${escapeHtml(property.size || '')}</span>`;
  const similarNote = similarReasons.length
    ? `<p class="similar-note">${similarReasons.map(escapeHtml).join(' · ')}</p>`
    : '';
  return `<article class="property-card ${horizontal ? 'result-card' : ''}">
    <div class="property-photo-wrap">
      <img class="property-photo" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" />
      <span class="property-badge">${escapeHtml(property.status || '')}</span>
      <button class="save-button ${saved ? 'is-saved' : ''}" data-save="${id}" aria-label="${saved ? 'Remove' : 'Save'} ${title}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? '♥' : '♡'}</button>
    </div>
    <div class="property-card-copy result-card-copy">
      <p class="property-meta">${escapeHtml(property.type)} <span>·</span> ${escapeHtml(property.location)}, ${escapeHtml(property.county)}</p>
      ${similarNote}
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
  renderHomeInsights();
  syncSavedNavigation();
}

function updateNeighbourhoodPreview(button) {
  const image = $('#neighbourhood-feature-image');
  if (!image || !button?.dataset.previewImage) return;
  const list = $('.neighbourhood-list');
  const selectedLocation = button.querySelector('strong')?.textContent.trim() || button.dataset.location;
  const preview = {
    image: button.dataset.previewImage,
    alt: button.dataset.previewAlt || `${selectedLocation} home preview`,
    title: button.dataset.previewTitle || `${selectedLocation} home`,
    price: button.dataset.previewPrice || '',
    suffix: button.dataset.previewSuffix || '',
    beds: button.dataset.previewBeds || '',
    baths: button.dataset.previewBaths || '',
    size: button.dataset.previewSize || '',
    index: button.dataset.previewIndex || '01'
  };
  image.alt = preview.alt;
  if (image.getAttribute('src') !== preview.image) {
    image.src = preview.image;
    if (typeof image.animate === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      image.animate(
        [{ opacity: .68, transform: 'scale(1.02)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 320, easing: 'ease-out' }
      );
    }
  }
  const values = [
    ['#neighbourhood-feature-location', selectedLocation],
    ['#neighbourhood-feature-title', preview.title],
    ['#neighbourhood-feature-price', preview.price],
    ['#neighbourhood-feature-suffix', preview.suffix],
    ['#neighbourhood-feature-beds', preview.beds],
    ['#neighbourhood-feature-baths', preview.baths],
    ['#neighbourhood-feature-size', preview.size],
    ['#neighbourhood-feature-index', `${preview.index} / 04`]
  ];
  values.forEach(([selector, value]) => {
    const element = $(selector);
    if (element) element.textContent = value;
  });
  list?.querySelectorAll('[data-preview-image]').forEach(item => {
    item.classList.toggle('is-active', item === button);
  });
}

function insightCard(article) {
  return `<article class="insight-card">
    <button type="button" class="insight-card-button" data-open-article="${escapeHtml(article.id)}" aria-label="Read ${escapeHtml(article.title)}">
      <span class="insight-card-image"><img src="${escapeHtml(article.image)}" alt="" loading="lazy" /><span class="insight-image-category">${escapeHtml(article.category)}</span></span>
      <span class="insight-card-copy">
        <span class="insight-card-meta">${escapeHtml(article.readTime)}</span>
        <span class="insight-card-title">${escapeHtml(article.title)}</span>
        <span class="insight-card-excerpt">${escapeHtml(article.excerpt)}</span>
        <span class="insight-card-link">Read the guide <span aria-hidden="true">↗</span></span>
      </span>
    </button>
  </article>`;
}

function renderHomeInsights() {
  const grid = $('#home-insight-grid');
  if (grid) grid.innerHTML = insightArticles.slice(0, 3).map(insightCard).join('');
}

function renderInsights() {
  const grid = $('#insights-grid');
  if (!grid) return;
  const query = state.insightQuery.trim().toLowerCase();
  const visibleArticles = insightArticles.filter(article => {
    const matchesCategory = state.insightCategory === 'All' || article.category === state.insightCategory;
    const searchable = `${article.title} ${article.category} ${article.excerpt}`.toLowerCase();
    return matchesCategory && (!query || searchable.includes(query));
  });
  grid.innerHTML = visibleArticles.map(insightCard).join('');
  const count = $('#insights-count');
  if (count) count.textContent = `${visibleArticles.length} ${visibleArticles.length === 1 ? 'guide' : 'guides'}`;
  $('#insights-empty')?.classList.toggle('is-hidden', visibleArticles.length > 0);
  $$('.insight-filter').forEach(button => {
    const active = button.dataset.insightFilter === state.insightCategory;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function renderArticlePage() {
  const article = insightArticles.find(item => item.id === state.activeArticleId);
  if (!article) return null;
  $('#article-breadcrumb').textContent = article.title;
  $('#article-category').textContent = article.category;
  $('#article-read-time').textContent = article.readTime;
  $('#article-title').textContent = article.title;
  $('#article-deck').textContent = article.excerpt;
  const image = $('#article-image');
  image.src = article.image;
  image.alt = article.imageAlt;
  $('#article-takeaways').innerHTML = article.takeaways.map(item => `<li>${escapeHtml(item)}</li>`).join('');
  $('#article-body').innerHTML = article.sections.map(section => `
    <section class="journal-section"><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}</section>
  `).join('');
  $('#related-insights-grid').innerHTML = insightArticles.filter(item => item.id !== article.id).slice(0, 2).map(insightCard).join('');
  return article;
}

function openArticle(id, options = {}) {
  if (!insightArticles.some(article => article.id === id)) return;
  state.activeArticleId = id;
  showScreen('article', options);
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

function similarityReasons(candidate, selected) {
  const reasons = [];
  const sameLocation = candidate.location?.toLowerCase() === selected.location?.toLowerCase();
  if (sameLocation) reasons.push('Same neighbourhood');
  if (candidate.type === selected.type) reasons.push('Same property type');
  else if ([candidate.type, selected.type].every(type => ['Apartment', 'Development'].includes(type))) reasons.push('Apartment-style living');
  const bedroomDifference = Math.abs(Number(candidate.beds || 0) - Number(selected.beds || 0));
  if (bedroomDifference === 0) reasons.push('Same bedroom count');
  else if (bedroomDifference === 1) reasons.push('Similar room count');
  const firstPrice = Number(candidate.priceValue) || 0;
  const secondPrice = Number(selected.priceValue) || 0;
  if (firstPrice && secondPrice) {
    const difference = Math.abs(firstPrice - secondPrice) / Math.max(firstPrice, secondPrice);
    if (difference <= 0.2) reasons.push('Similar price');
    else if (difference <= 0.45) reasons.push('Nearby price range');
  }
  if (!reasons.length && candidate.county?.toLowerCase() === selected.county?.toLowerCase()) reasons.push('Same county');
  if (!reasons.length) reasons.push(candidate.purpose === 'rent' ? 'Another rental' : 'Another home for sale');
  return reasons.slice(0, 2);
}

function renderSimilarCards() {
  const grid = $('#similar-grid');
  if (!grid) return;
  const selected = state.selectedListing;
  if (!selected) { grid.innerHTML = ''; return; }
  const candidates = properties
    .filter(property => property.id !== selected.id && property.purpose === selected.purpose)
    .map(property => ({ property, score: scoreSimilar(property, selected), reasons: similarityReasons(property, selected) }))
    .sort((a, b) => b.score - a.score || Math.abs((a.property.priceValue || 0) - (selected.priceValue || 0)) - Math.abs((b.property.priceValue || 0) - (selected.priceValue || 0)))
    .slice(0, 3);
  grid.innerHTML = candidates.map(({ property, reasons }) => propertyCard(property, false, reasons)).join('');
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
    ? 'A shortlist saved on this device. Accounts and cross-device sync are not available in this prototype.'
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
      ? `<div class="empty-state"><span class="empty-mark">♡</span><h2>Your shortlist is waiting.</h2><p>Save a home to keep it here. Your list stays in this browser.</p><button class="button button-light" id="empty-browse">Explore homes</button></div>`
      : `<div class="empty-state"><span class="empty-mark">⌖</span><h2>No homes found for ${escapeHtml(displayLocation)}.</h2><p>Try widening the location, price or room filters.</p><button class="button button-light" id="empty-clear">Clear filters</button></div>`;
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
  } else if (screen === 'article' && state.activeArticleId) {
    url.searchParams.set('article', state.activeArticleId);
  } else if (screen === 'insights') {
    url.searchParams.set('view', 'insights');
  } else if (screen === 'about') {
    url.searchParams.set('view', 'about');
  } else if (screen === 'contact' || screen === 'faq' || screen === 'data') {
    url.searchParams.set('view', screen);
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

function syncPrimaryNavigation(screen) {
  const primaryScreen = screen === 'article' ? 'insights' : screen;
  $$('.main-nav button').forEach(button => {
    let active = false;
    if (button.dataset.intentNav) {
      active = primaryScreen === 'results' && !state.savedOnly && button.dataset.intentNav === state.intent;
    } else if (button.dataset.screen) {
      active = button.dataset.screen === primaryScreen && (!button.dataset.type || button.dataset.type === state.type);
    }
    button.classList.toggle('is-current', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function showScreen(screen, options = {}) {
  if (!screenIds.includes(screen)) return;
  if (screen === 'article' && !insightArticles.some(article => article.id === state.activeArticleId)) return;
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
  if (screen === 'home') {
    renderHomeCards();
    animateHeroTagline();
  }
  if (screen === 'insights') renderInsights();
  const currentArticle = screen === 'article' ? renderArticlePage() : null;
  if (screen === 'article' && !currentArticle) return;
  $$('.screen').forEach(element => element.classList.toggle('is-active', element.id === `${screen}-screen`));
  syncPrimaryNavigation(screen);
  syncHeroVideo();
  if (screen === 'detail' && state.selectedListing) {
    setMeta(`${state.selectedListing.title} | vylerealty`, `${state.selectedListing.location}, Nairobi. ${state.selectedListing.description.slice(0, 130)}`);
  } else if (screen === 'results') {
    setMeta(`${state.savedOnly ? 'Saved homes' : state.intent === 'rent' ? 'Homes to rent' : 'Homes for sale'} | vylerealty`, 'Explore considered homes in Nairobi and refine a search by neighbourhood, budget, rooms and size.');
  } else if (screen === 'seller') {
    setMeta('Start a listing | vylerealty', 'Prepare a private property listing draft for Nairobi. Drafts and photos stay in this browser and are not submitted or published.');
  } else if (screen === 'about') {
    setMeta('About Vylerealty | Nairobi property discovery', 'Learn about Vylerealty’s Nairobi-first approach to thoughtful property discovery, local context and a clearer home search.');
  } else if (screen === 'contact') {
    setMeta('Contact Vylerealty | Help with your next move', 'Find the available property, seller and support routes in the Vylerealty frontend prototype. Direct contact channels are not connected yet.');
  } else if (screen === 'faq') {
    setMeta('FAQs | Vylerealty', 'Answers about sample listings, saved homes, enquiry previews, seller drafts and data use in the Vylerealty prototype.');
  } else if (screen === 'data') {
    setMeta('Prototype & data | Vylerealty', 'Understand what this Vylerealty browser prototype stores locally and what it does not send or publish.');
  } else if (screen === 'insights') {
    setMeta('Insights | vylerealty', 'Neighbourhood notes, buying questions and practical rental advice for your next move.');
  } else if (screen === 'article' && currentArticle) {
    setMeta(`${currentArticle.title} | vylerealty`, currentArticle.excerpt);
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
  const articleId = params.get('article');
  if (articleId) {
    if (insightArticles.some(article => article.id === articleId)) {
      state.activeArticleId = articleId;
      showScreen('article', { writeUrl: false, scroll: false });
    } else {
      showScreen('insights', { writeUrl: false, scroll: false });
    }
    return;
  }
  if (params.get('view') === 'insights') {
    showScreen('insights', { writeUrl: false, scroll: false });
    return;
  }
  if (params.get('view') === 'about') {
    showScreen('about', { writeUrl: false, scroll: false });
    return;
  }
  if (['contact', 'faq', 'data'].includes(params.get('view'))) {
    showScreen(params.get('view'), { writeUrl: false, scroll: false });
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
  const location = (params.get('location') || DEFAULT_LOCATION).slice(0, 120);
  resetSearchFilters(intent, location);
  const supportedTypes = ['Any property', 'Apartment', 'House', 'Development'];
  state.type = supportedTypes.includes(params.get('type')) ? params.get('type') : 'Any property';
  const parseBound = value => {
    if (value === null || value.trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };
  const min = parseBound(params.get('min'));
  const max = parseBound(params.get('max'));
  state.minPrice = min ?? 0;
  state.maxPrice = max ?? Number.POSITIVE_INFINITY;
  if (state.maxPrice < state.minPrice) {
    state.minPrice = 0;
    state.maxPrice = Number.POSITIVE_INFINITY;
  }
  state.minBeds = ['1', '2', '3', '4'].includes(params.get('beds')) ? params.get('beds') : 'Any';
  state.minBaths = ['1', '2', '3', '4'].includes(params.get('baths')) ? params.get('baths') : 'Any';
  const area = parseBound(params.get('area'));
  state.minArea = area && area > 0 ? area : 0;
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

function syncSavedButtons() {
  $$('[data-save]').forEach(button => {
    const property = properties.find(item => item.id === button.dataset.save);
    if (!property) return;
    const saved = state.saved.has(property.id);
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', saved ? 'true' : 'false');
    button.setAttribute('aria-label', button.id === 'detail-save'
      ? (saved ? 'Remove this home from saved homes' : 'Save this home')
      : `${saved ? 'Remove' : 'Save'} ${property.title}`);
    button.textContent = saved ? '♥' : '♡';
  });
  syncSavedNavigation();
  if (state.savedOnly) renderResults();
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
  const highlights = Array.isArray(property.highlights)
    ? [...new Set(property.highlights.filter(highlight => typeof highlight === 'string' && highlight.trim()).map(highlight => highlight.trim()))].slice(0, 6)
    : [];
  $('#detail-highlights').innerHTML = highlights.map(highlight => `<span>${escapeHtml(highlight)}</span>`).join('');
  $('#detail-highlights').closest('.highlights-block')?.classList.toggle('is-hidden', highlights.length === 0);
  $('#detail-description').textContent = property.description;
  $('#detail-description').classList.add('is-collapsed');
  state.descriptionExpanded = false;
  $('#read-more').setAttribute('aria-expanded', 'false');
  $('#read-more').innerHTML = 'Read full description <span>↓</span>';
  $('#detail-seller-name').textContent = property.seller;
  $('#modal-property-name').textContent = `Your message about “${property.title}” is a local preview only; it will not be sent.`;
  renderGalleryImage();
  renderDetailSave();
  const whatsapp = $('#whatsapp-button');
  if (whatsapp) {
    const message = `A place to explore: ${property.title} in ${property.location}. See this Vylerealty property: ${listingUrl(property)}`;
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
    $('#enquiry-preview-summary').classList.add('is-hidden');
    $('#enquiry-preview-summary').innerHTML = '';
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

function formatViewingDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return 'Date to be arranged';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'Date to be arranged';
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'full' }).format(date);
}

function renderEnquiryPreview(viewing) {
  const property = state.selectedListing;
  const propertyLabel = property ? `${property.title} · ${property.location}, ${property.county}` : 'Selected Nairobi property';
  const rows = [
    { label: 'Property', value: propertyLabel },
    { label: 'Request', value: viewing ? 'Arrange a viewing' : 'Ask a question' }
  ];
  if (viewing) {
    const times = { '': 'Flexible', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' };
    rows.push({ label: 'Preferred date', value: formatViewingDate($('#viewing-date')?.value || '') });
    rows.push({ label: 'Preferred time', value: times[$('#viewing-time')?.value || ''] || 'Flexible' });
  }
  rows.push({ label: 'Name', value: $('#enquiry-name')?.value.trim() || 'Not provided' });
  rows.push({ label: 'Contact preference', value: $('#enquiry-contact')?.value.trim() || 'Not provided' });
  const message = $('#enquiry-message')?.value.trim();
  if (message) rows.push({ label: 'Message', value: message });
  const summary = $('#enquiry-preview-summary');
  if (summary) {
    summary.innerHTML = rows.map(row => `<p><strong>${escapeHtml(row.label)}</strong><span>${escapeHtml(row.value)}</span></p>`).join('');
    summary.classList.remove('is-hidden');
  }
}

function closeMenu() {
  $('.main-nav')?.classList.remove('is-open');
  const toggle = $('.menu-toggle');
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', 'Open menu');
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

function openSellerDraftDatabase() {
  if (!window.indexedDB) return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  if (!sellerDraftDbPromise) {
    sellerDraftDbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(SELLER_DRAFT_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(SELLER_DRAFT_STORE_NAME)) {
          database.createObjectStore(SELLER_DRAFT_STORE_NAME);
        }
      };
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () => reject(request.error || new Error('Could not open local draft storage.'));
      request.onblocked = () => reject(new Error('Local draft storage is blocked by another tab.'));
    });
  }
  return sellerDraftDbPromise;
}

async function readSellerDraftFromDatabase() {
  const database = await openSellerDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SELLER_DRAFT_STORE_NAME, 'readonly');
    const request = transaction.objectStore(SELLER_DRAFT_STORE_NAME).get(SELLER_DRAFT_RECORD_KEY);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error('Could not read the local draft.'));
    transaction.onabort = () => reject(transaction.error || new Error('Could not read the local draft.'));
  });
}

async function writeSellerDraftToDatabase(record) {
  const database = await openSellerDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SELLER_DRAFT_STORE_NAME, 'readwrite');
    transaction.objectStore(SELLER_DRAFT_STORE_NAME).put(record, SELLER_DRAFT_RECORD_KEY);
    transaction.oncomplete = () => resolve('indexeddb');
    transaction.onerror = () => reject(transaction.error || new Error('Could not save the local draft.'));
    transaction.onabort = () => reject(transaction.error || new Error('Could not save the local draft.'));
  });
}

async function deleteSellerDraftFromDatabase() {
  const database = await openSellerDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(SELLER_DRAFT_STORE_NAME, 'readwrite');
    transaction.objectStore(SELLER_DRAFT_STORE_NAME).delete(SELLER_DRAFT_RECORD_KEY);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('Could not clear the local draft.'));
    transaction.onabort = () => reject(transaction.error || new Error('Could not clear the local draft.'));
  });
}

function sellerFieldValue(id) {
  return $(`#${id}`)?.value?.trim() || '';
}

function sellerNumberValue(id) {
  const value = sellerFieldValue(id);
  return value === '' ? null : Number(value);
}

function sellerDraftHasContent(record = null) {
  const draft = record || {
    profile: {
      name: sellerFieldValue('seller-name'),
      phone: sellerFieldValue('seller-phone'),
      email: sellerFieldValue('seller-email')
    },
    property: {
      title: sellerFieldValue('seller-title'),
      location: sellerFieldValue('seller-location'),
      priceKes: sellerFieldValue('seller-price')
    },
    photos: state.sellerPhotos
  };
  return Boolean(
    draft.profile?.name || draft.profile?.phone || draft.profile?.email ||
    draft.property?.title || draft.property?.location || draft.property?.priceKes ||
    draft.photos?.length
  );
}

async function createSellerDraftRecord() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    currentStep: state.sellerStep,
    role: state.sellerRole,
    profile: {
      name: sellerFieldValue('seller-name'),
      phone: sellerFieldValue('seller-phone'),
      email: sellerFieldValue('seller-email'),
      publicName: sellerFieldValue('public-name'),
      demoAcknowledged: $('#seller-demo-ack')?.checked || false
    },
    property: {
      title: sellerFieldValue('seller-title'),
      purpose: $('#seller-purpose')?.value || 'sale',
      type: $('#seller-type')?.value || 'Apartment',
      county: sellerFieldValue('seller-county'),
      location: sellerFieldValue('seller-location'),
      priceKes: sellerNumberValue('seller-price'),
      beds: sellerNumberValue('seller-beds'),
      baths: sellerNumberValue('seller-baths'),
      areaSqm: sellerNumberValue('seller-area'),
      availability: $('#seller-availability')?.value || 'ready',
      description: sellerFieldValue('seller-description')
    },
    photos: await Promise.all(state.sellerPhotos.map(async ({ file }) => ({
      name: file.name,
      type: file.type,
      lastModified: file.lastModified,
      data: await file.arrayBuffer()
    })))
  };
}

async function persistSellerDraft(record) {
  try {
    const storage = await writeSellerDraftToDatabase(record);
    try { window.localStorage.removeItem(SELLER_DRAFT_FALLBACK_KEY); } catch { /* IndexedDB remains the source of truth. */ }
    return storage;
  } catch (databaseError) {
    try {
      const textOnlyRecord = { ...record, photos: [], photosWereSelected: record.photos.length > 0 };
      window.localStorage.setItem(SELLER_DRAFT_FALLBACK_KEY, JSON.stringify(textOnlyRecord));
      return 'localstorage';
    } catch {
      throw databaseError;
    }
  }
}

async function loadSellerDraft() {
  let databaseRecord = null;
  let fallbackRecord = null;
  try {
    const record = await readSellerDraftFromDatabase();
    if (record?.version === 1) databaseRecord = record;
  } catch { /* Try text-only local storage below. */ }
  try {
    const record = JSON.parse(window.localStorage.getItem(SELLER_DRAFT_FALLBACK_KEY) || 'null');
    if (record?.version === 1) fallbackRecord = record;
  } catch { /* Browser storage is optional. */ }
  const databaseTimestamp = Date.parse(databaseRecord?.updatedAt || '') || 0;
  const fallbackTimestamp = Date.parse(fallbackRecord?.updatedAt || '') || 0;
  if (fallbackRecord && fallbackTimestamp > databaseTimestamp) return { record: fallbackRecord, storage: 'localstorage' };
  if (databaseRecord) return { record: databaseRecord, storage: 'indexeddb' };
  if (fallbackRecord) return { record: fallbackRecord, storage: 'localstorage' };
  return null;
}

function setSellerDraftStatus(message, kind = 'info') {
  const status = $('#seller-draft-status');
  if (status) {
    status.textContent = message;
    status.dataset.state = kind;
  }
  const clearButton = $('#clear-seller-draft');
  if (clearButton) clearButton.hidden = !state.sellerDraftExists;
}

function formatSellerSavedAt(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function updateSellerPriceLabel() {
  const label = $('#seller-price-label');
  if (label) label.textContent = $('#seller-purpose')?.value === 'rent' ? 'Monthly rent (KES)' : 'Asking price (KES)';
}

function setSellerRole(role, shouldSave = true) {
  const supportedRoles = ['Landlord', 'Agent', 'Developer'];
  state.sellerRole = supportedRoles.includes(role) ? role : 'Landlord';
  $$('.role-option').forEach(button => {
    const selected = button.dataset.sellerRole === state.sellerRole;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
  if (shouldSave) scheduleSellerDraftSave();
}

function showSellerStep(step, { focus = true, shouldSave = true } = {}) {
  const nextStep = Math.max(1, Math.min(3, Number(step) || 1));
  state.sellerStep = nextStep;
  $$('.seller-step').forEach((section, index) => section.classList.toggle('is-hidden', index + 1 !== nextStep));
  $$('.seller-step-number').forEach((marker, index) => {
    const markerStep = index + 1;
    marker.classList.toggle('step-active', markerStep === nextStep);
    marker.classList.toggle('step-complete', markerStep < nextStep);
    if (markerStep === nextStep) marker.setAttribute('aria-current', 'step');
    else marker.removeAttribute('aria-current');
  });
  if (nextStep === 3) renderSellerReview();
  if (focus) $(`#seller-step-${nextStep} h2`)?.focus({ preventScroll: true });
  if (shouldSave) scheduleSellerDraftSave();
}

function formatSellerPhotoSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderSellerPhotos() {
  const list = $('#seller-photo-list');
  if (!list) return;
  if (!state.sellerPhotos.length) {
    list.innerHTML = '<p class="seller-photo-empty">No photos selected yet. You can add them later.</p>';
    renderSellerReview();
    return;
  }
  list.innerHTML = state.sellerPhotos.map(({ file, url }, index) => `
    <article class="seller-photo-item">
      <img src="${escapeHtml(url)}" alt="Preview of ${escapeHtml(file.name)}" />
      <span class="seller-photo-file"><strong>${escapeHtml(file.name)}</strong><small>${formatSellerPhotoSize(file.size)}</small></span>
      <button type="button" data-remove-seller-photo="${index}" aria-label="Remove ${escapeHtml(file.name)}">×</button>
    </article>`).join('');
  renderSellerReview();
}

function renderSellerReview() {
  const profileName = sellerFieldValue('public-name') || sellerFieldValue('seller-name') || 'Seller name not added';
  const phone = sellerFieldValue('seller-phone');
  const email = sellerFieldValue('seller-email');
  const profileNameNode = $('#seller-review-name');
  const profileContactNode = $('#seller-review-contact');
  if (profileNameNode) profileNameNode.textContent = `${profileName} · ${state.sellerRole}`;
  if (profileContactNode) profileContactNode.textContent = [phone, email].filter(Boolean).join(' · ') || 'Contact details not added';

  const title = sellerFieldValue('seller-title') || 'Your property title';
  const purpose = $('#seller-purpose')?.value === 'rent' ? 'For rent' : 'For sale';
  const type = $('#seller-type')?.value || 'Apartment';
  const county = sellerFieldValue('seller-county') || 'Nairobi';
  const location = sellerFieldValue('seller-location') || 'Neighbourhood not added';
  const priceValue = sellerNumberValue('seller-price');
  const price = Number.isFinite(priceValue) && priceValue > 0
    ? `${formatKes(priceValue)}${purpose === 'For rent' ? ' / month' : ''}`
    : 'Price not added';
  const beds = sellerNumberValue('seller-beds');
  const baths = sellerNumberValue('seller-baths');
  const area = sellerNumberValue('seller-area');
  const availability = $('#seller-availability')?.value === 'offplan' ? 'Off-plan / ongoing' : 'Ready to move in';
  const facts = [
    beds === null ? 'Bedrooms not added' : beds === 0 ? 'Studio' : `${beds} ${beds === 1 ? 'bedroom' : 'bedrooms'}`,
    baths === null ? 'Bathrooms not added' : `${baths} ${baths === 1 ? 'bathroom' : 'bathrooms'}`,
    Number.isFinite(area) && area > 0 ? `${new Intl.NumberFormat('en-KE', { maximumFractionDigits: 1 }).format(area)} m²` : 'Floor area not added',
    availability
  ];
  const setText = (id, value) => { const node = $(`#${id}`); if (node) node.textContent = value; };
  setText('seller-review-type', `${type} · ${purpose}`);
  setText('seller-review-title', title);
  setText('seller-review-location', `${location}, ${county}`);
  setText('seller-review-price', price);
  setText('seller-review-description', sellerFieldValue('seller-description') || 'No description added yet.');
  const factsNode = $('#seller-review-facts');
  if (factsNode) factsNode.innerHTML = facts.map(fact => `<span>${escapeHtml(fact)}</span>`).join('');

  const photosNode = $('#seller-review-photos');
  if (photosNode) {
    photosNode.innerHTML = state.sellerPhotos.length
      ? state.sellerPhotos.map(({ file, url }) => `<img src="${escapeHtml(url)}" alt="${escapeHtml(file.name)}" />`).join('')
      : '<div class="seller-review-photo-empty">Property photos will appear here</div>';
  }
}

function setDraftField(id, value) {
  const field = $(`#${id}`);
  if (!field) return;
  if (field.type === 'checkbox') field.checked = Boolean(value);
  else field.value = value === null || value === undefined ? '' : String(value);
}

async function restoreSellerDraft() {
  restoringSellerDraft = true;
  try {
    const loaded = await loadSellerDraft();
    if (!loaded) {
      setSellerDraftStatus('Drafts save only in this browser; nothing is sent or published.', 'info');
      return;
    }
    const { record, storage } = loaded;
    const profile = record.profile || {};
    const property = record.property || {};
    state.sellerDraftExists = true;
    state.sellerRole = ['Landlord', 'Agent', 'Developer'].includes(record.role) ? record.role : 'Landlord';
    setDraftField('seller-name', profile.name);
    setDraftField('seller-phone', profile.phone);
    setDraftField('seller-email', profile.email);
    setDraftField('public-name', profile.publicName);
    setDraftField('seller-demo-ack', profile.demoAcknowledged);
    setDraftField('seller-title', property.title);
    setDraftField('seller-purpose', property.purpose === 'rent' ? 'rent' : 'sale');
    setDraftField('seller-type', property.type || 'Apartment');
    setDraftField('seller-county', property.county || 'Nairobi');
    setDraftField('seller-location', property.location);
    setDraftField('seller-price', property.priceKes);
    setDraftField('seller-beds', property.beds ?? 2);
    setDraftField('seller-baths', property.baths ?? 1);
    setDraftField('seller-area', property.areaSqm);
    setDraftField('seller-availability', property.availability === 'offplan' ? 'offplan' : 'ready');
    setDraftField('seller-description', property.description);
    state.sellerStep = [1, 2, 3].includes(Number(record.currentStep)) ? Number(record.currentStep) : 1;
    state.sellerPhotos = [];
    if (storage === 'indexeddb' && typeof File !== 'undefined' && Array.isArray(record.photos)) {
      state.sellerPhotos = record.photos.map(photo => {
        const data = photo?.data ?? photo?.blob;
        const objectType = Object.prototype.toString.call(data);
        const isBlob = objectType === '[object Blob]' && typeof data.slice === 'function';
        const isBinary = objectType === '[object ArrayBuffer]' || ArrayBuffer.isView(data) || isBlob;
        if (!isBinary) return null;
        const file = new File([data], photo.name || 'property-photo', {
          type: photo.type || (isBlob ? data.type : '') || 'image/jpeg',
          lastModified: Number(photo.lastModified) || Date.now()
        });
        return { file, url: URL.createObjectURL(file) };
      }).filter(Boolean).slice(0, SELLER_PHOTO_LIMIT);
    }
    setSellerRole(state.sellerRole, false);
    updateSellerPriceLabel();
    renderSellerPhotos();
    showSellerStep(state.sellerStep, { focus: false, shouldSave: false });
    const savedAt = formatSellerSavedAt(record.updatedAt);
    const photoCount = state.sellerPhotos.length;
    const storageNote = storage === 'localstorage' && record.photosWereSelected
      ? ' · photos need to be selected again'
      : '';
    setSellerDraftStatus(`Draft restored on this device${savedAt ? ` · ${savedAt}` : ''}${photoCount ? ` · ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}` : ''}${storageNote}.`, 'saved');
  } catch (error) {
    console.warn('Could not restore the local seller draft.', error);
    setSellerDraftStatus('Could not restore the saved draft. You can still start a new listing.', 'error');
  } finally {
    restoringSellerDraft = false;
  }
}

function scheduleSellerDraftSave() {
  if (restoringSellerDraft) return;
  state.sellerDraftRevision += 1;
  clearTimeout(sellerSaveTimer);
  if (!sellerDraftHasContent() && !state.sellerDraftExists) {
    setSellerDraftStatus('Drafts save only in this browser; nothing is sent or published.', 'info');
    return;
  }
  setSellerDraftStatus('Unsaved changes · saving on this device…', 'pending');
  if (state.sellerStep === 3) renderSellerReview();
  const revision = state.sellerDraftRevision;
  sellerSaveTimer = setTimeout(() => { void saveSellerDraft({ revision }); }, 550);
}

async function saveSellerDraft({ announce = false, exit = false, revision = null } = {}) {
  clearTimeout(sellerSaveTimer);
  sellerSaveTimer = null;
  if (!sellerDraftHasContent() && !state.sellerDraftExists) {
    setSellerDraftStatus('Add some details before saving a draft.', 'info');
    if (announce) toast('Add a few details to start your draft.');
    return false;
  }
  const saveRevision = revision === null ? ++state.sellerDraftRevision : revision;
  const pendingSave = sellerSaveChain.then(async () => {
    const record = await createSellerDraftRecord();
    const storage = await persistSellerDraft(record);
    return { record, storage };
  });
  sellerSaveChain = pendingSave.then(() => undefined, () => undefined);
  try {
    const { record, storage } = await pendingSave;
    state.sellerDraftExists = true;
    const clearButton = $('#clear-seller-draft');
    if (clearButton) clearButton.hidden = false;
    if (saveRevision === state.sellerDraftRevision) {
      const photoCount = record.photos.length;
      const photoNote = photoCount ? ` · ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}` : '';
      const fallbackNote = storage === 'localstorage' && photoCount ? ' · photos only last for this session' : '';
      setSellerDraftStatus(`Draft saved on this device${photoNote}${fallbackNote}.`, storage === 'localstorage' && photoCount ? 'warning' : 'saved');
    }
    if (announce) {
      toast(storage === 'localstorage' && record.photos.length
        ? 'Draft details saved. Photos will need to be selected again next time.'
        : 'Draft saved on this device.');
    }
    if (exit && saveRevision === state.sellerDraftRevision) showScreen('home');
    return true;
  } catch (error) {
    console.error('Could not save the local seller draft.', error);
    if (saveRevision === state.sellerDraftRevision) setSellerDraftStatus('Draft could not be saved. Keep this page open and try again.', 'error');
    if (announce) toast('This browser could not save the draft. Keep this page open and try again.');
    return false;
  }
}

function validateSellerStep(step) {
  const section = $(`#seller-step-${step}`);
  if (!section) return false;
  if (step === 1) {
    const phone = $('#seller-phone');
    const digits = phone.value.replace(/\D/g, '');
    phone.setCustomValidity(phone.value.trim() && (digits.length < 9 || digits.length > 15)
      ? 'Enter a phone number with 9 to 15 digits.'
      : '');
  }
  const invalid = $$('input, select, textarea', section).find(field => !field.checkValidity());
  if (invalid) {
    invalid.reportValidity();
    invalid.focus();
    return false;
  }
  return true;
}

function revokeSellerPhotoPreviews() {
  state.sellerPhotos.forEach(photo => URL.revokeObjectURL(photo.url));
}

async function clearSellerDraft() {
  if (state.sellerDraftExists && !window.confirm('Clear the saved profile, listing details and photos from this browser?')) return;
  clearTimeout(sellerSaveTimer);
  sellerSaveTimer = null;
  await sellerSaveChain.catch(() => {});
  let removed = false;
  try { await deleteSellerDraftFromDatabase(); removed = true; } catch { /* Try the text-only fallback below. */ }
  try { window.localStorage.removeItem(SELLER_DRAFT_FALLBACK_KEY); removed = true; } catch { /* Storage may be unavailable. */ }
  revokeSellerPhotoPreviews();
  state.sellerPhotos = [];
  state.sellerDraftExists = false;
  state.sellerDraftRevision += 1;
  state.sellerRole = 'Landlord';
  state.sellerStep = 1;
  [
    'seller-name', 'seller-phone', 'seller-email', 'public-name', 'seller-title',
    'seller-location', 'seller-price', 'seller-area', 'seller-description'
  ].forEach(id => setDraftField(id, ''));
  setDraftField('seller-demo-ack', false);
  setDraftField('seller-purpose', 'sale');
  setDraftField('seller-type', 'Apartment');
  setDraftField('seller-county', 'Nairobi');
  setDraftField('seller-beds', 2);
  setDraftField('seller-baths', 1);
  setDraftField('seller-availability', 'ready');
  const photoInput = $('#seller-photos');
  if (photoInput) photoInput.value = '';
  setSellerRole('Landlord', false);
  updateSellerPriceLabel();
  renderSellerPhotos();
  showSellerStep(1, { focus: false, shouldSave: false });
  setSellerDraftStatus('Draft cleared from this browser. Nothing was submitted.', removed ? 'info' : 'warning');
  toast(removed ? 'Local draft cleared.' : 'The form was reset, but browser storage could not be confirmed as cleared.');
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
updateSellerPriceLabel();
await restoreSellerDraft();
readUrlState();

window.addEventListener('popstate', readUrlState);
$('.neighbourhood-list')?.addEventListener('pointerover', event => {
  const button = event.target.closest('[data-preview-image]');
  if (button) updateNeighbourhoodPreview(button);
});
$('.neighbourhood-list')?.addEventListener('focusin', event => {
  const button = event.target.closest('[data-preview-image]');
  if (button) updateNeighbourhoodPreview(button);
});
window.addEventListener('storage', event => {
  if (event.key !== SAVED_STORAGE_KEY && event.key !== null) return;
  const previousSaved = state.saved;
  const nextSaved = event.key === null ? new Set() : savedIdsFromStorage(event.newValue);
  const addedHome = [...nextSaved].some(id => !previousSaved.has(id));
  state.saved = nextSaved;
  syncSavedButtons();
  if (addedHome) pulseSavedIcon();
});

document.addEventListener('click', event => {
  const intentNav = event.target.closest('[data-intent-nav]');
  if (intentNav) {
    showScreen('results', { intent: intentNav.dataset.intentNav, resetFilters: true, savedOnly: false });
    return;
  }

  const openCard = event.target.closest('[data-open-listing]');
  if (openCard) { event.preventDefault(); openListing(openCard.dataset.openListing); return; }

  const openArticleButton = event.target.closest('[data-open-article]');
  if (openArticleButton) { event.preventDefault(); openArticle(openArticleButton.dataset.openArticle); return; }

  const insightFilter = event.target.closest('[data-insight-filter]');
  if (insightFilter) {
    state.insightCategory = insightFilter.dataset.insightFilter;
    renderInsights();
    return;
  }

  const save = event.target.closest('[data-save]');
  if (save) {
    event.preventDefault();
    const id = save.dataset.save;
    if (!properties.some(property => property.id === id)) return;
    const addingHome = !state.saved.has(id);
    if (addingHome) state.saved.add(id); else state.saved.delete(id);
    persistSaved();
    syncSavedButtons();
    if (addingHome) pulseSavedIcon();
    toast(addingHome ? 'Saved on this device.' : 'Removed from saved homes.');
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
$('#insights-search')?.addEventListener('input', event => {
  state.insightQuery = event.target.value;
  renderInsights();
});
$('#area-sqft')?.addEventListener('input', () => updateAreaConverter('area-sqft', 'area-sqm', 1 / SQUARE_FEET_PER_SQUARE_METRE, 'ft²', 'm²'));
$('#area-sqm')?.addEventListener('input', () => updateAreaConverter('area-sqm', 'area-sqft', SQUARE_FEET_PER_SQUARE_METRE, 'm²', 'ft²'));

$('#home-search').addEventListener('submit', event => {
  event.preventDefault();
  const location = $('#home-location').value.trim() || DEFAULT_LOCATION;
  resetSearchFilters(state.intent, location);
  state.type = $('#home-type').value || 'Any property';
  setBudgetFromHome($('#home-budget').value);
  syncFilterControls();
  showScreen('results', { intent: state.intent, location, type: state.type, savedOnly: false });
});

$('#toggle-filters')?.addEventListener('click', event => {
  const panel = $('.filters-panel');
  if (!panel) return;
  const expanded = panel.classList.toggle('is-expanded');
  event.currentTarget.setAttribute('aria-expanded', String(expanded));
});

$('#apply-filters').addEventListener('click', () => {
  if (!readFiltersFromForm()) return;
  renderResults();
  writeUrl('results');
  if (window.matchMedia?.('(max-width: 760px)').matches) {
    $('.filters-panel')?.classList.remove('is-expanded');
    const filterToggle = $('#toggle-filters');
    filterToggle?.setAttribute('aria-expanded', 'false');
    filterToggle?.focus({ preventScroll: true });
    const resultsStart = $('.results-count-row');
    if (typeof resultsStart?.scrollIntoView === 'function') {
      resultsStart.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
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
  const propertyTitle = state.selectedListing?.title || 'this property';
  $('#enquiry-form').classList.add('is-hidden');
  $('#enquiry-success-title').textContent = viewing ? 'Viewing request preview ready.' : 'Enquiry preview ready.';
  $('#enquiry-success-copy').textContent = viewing
    ? `A viewing request for “${propertyTitle}” is ready to review. Nothing was sent or saved.`
    : `Your question about “${propertyTitle}” is ready to review. Nothing was sent or saved.`;
  renderEnquiryPreview(viewing);
  $('#enquiry-success').classList.remove('is-hidden');
  $('#enquiry-success button')?.focus();
});

$('#seller-next').addEventListener('click', () => {
  if (validateSellerStep(1)) showSellerStep(2);
});

$('#seller-back').addEventListener('click', () => showSellerStep(1));
$('#seller-details-next').addEventListener('click', () => {
  if (!validateSellerStep(2)) return;
  renderSellerReview();
  showSellerStep(3);
});
$('#seller-review-back').addEventListener('click', () => showSellerStep(2));

$$('.role-option').forEach(button => button.addEventListener('click', () => setSellerRole(button.dataset.sellerRole)));
$$('[data-save-seller-draft]').forEach(button => button.addEventListener('click', () => {
  void saveSellerDraft({ announce: true, exit: true });
}));
$$('[data-edit-seller-step]').forEach(button => button.addEventListener('click', () => {
  showSellerStep(Number(button.dataset.editSellerStep));
}));
$('#clear-seller-draft').addEventListener('click', () => { void clearSellerDraft(); });
$('#seller-submit').addEventListener('click', () => { void saveSellerDraft({ announce: true, exit: true }); });
$('#seller-phone').addEventListener('input', event => event.currentTarget.setCustomValidity(''));
$('#seller-purpose').addEventListener('change', updateSellerPriceLabel);

$$('#seller-screen input:not([type="file"]), #seller-screen select, #seller-screen textarea').forEach(field => {
  field.addEventListener('input', scheduleSellerDraftSave);
  field.addEventListener('change', scheduleSellerDraftSave);
});

$('#seller-photos').addEventListener('change', event => {
  const input = event.currentTarget;
  const selectedFiles = [...(input.files || [])];
  const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'webp']);
  const skipped = [];
  let added = 0;

  selectedFiles.forEach(file => {
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    const validImage = allowedMimeTypes.has(file.type.toLowerCase()) || (!file.type && allowedExtensions.has(extension));
    if (!validImage) { skipped.push(`${file.name}: use a JPG, PNG or WebP image`); return; }
    if (file.size <= 0 || file.size > SELLER_PHOTO_MAX_BYTES) { skipped.push(`${file.name}: each photo must be 5 MB or smaller`); return; }
    if (state.sellerPhotos.some(photo => photo.file.name === file.name && photo.file.size === file.size && photo.file.lastModified === file.lastModified)) {
      skipped.push(`${file.name}: already added`);
      return;
    }
    if (state.sellerPhotos.length >= SELLER_PHOTO_LIMIT) { skipped.push('You can add up to 8 photos'); return; }
    state.sellerPhotos.push({ file, url: URL.createObjectURL(file) });
    added += 1;
  });

  input.value = '';
  renderSellerPhotos();
  if (added || skipped.length) scheduleSellerDraftSave();
  if (skipped.length) toast(skipped.length === 1 ? skipped[0] : `${added} added · ${skipped.length} skipped. ${skipped[0]}`);
});

$('#seller-photo-list').addEventListener('click', event => {
  const removeButton = event.target.closest('[data-remove-seller-photo]');
  if (!removeButton) return;
  const index = Number(removeButton.dataset.removeSellerPhoto);
  if (!Number.isInteger(index) || index < 0 || index >= state.sellerPhotos.length) return;
  const [removed] = state.sellerPhotos.splice(index, 1);
  URL.revokeObjectURL(removed.url);
  renderSellerPhotos();
  scheduleSellerDraftSave();
});
$('#read-more').addEventListener('click', () => {
  state.descriptionExpanded = !state.descriptionExpanded;
  $('#detail-description').classList.toggle('is-collapsed', !state.descriptionExpanded);
  $('#read-more').setAttribute('aria-expanded', state.descriptionExpanded ? 'true' : 'false');
  $('#read-more').innerHTML = state.descriptionExpanded ? 'Show less <span>↑</span>' : 'Read full description <span>↓</span>';
});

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
  event.currentTarget.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
