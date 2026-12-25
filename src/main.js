import {
  BENTO_SLOTS,
  CATEGORY_LABELS,
  DISPLAY_ORDER,
  buildDefaultSelection,
  buildOrderItem,
  computeTotals,
  countFilledSlots,
  createEmptySelection,
  filterCategoryGroups,
  formatPriceDa,
  getSelectedList,
} from './lib/nutrition.js';
import { fetchBentoIngredients } from './services/ingredients.js';
import { el } from './ui/dom.js';
import {
  createArrowRightIcon,
  createCartIcon,
  createCheckIcon,
  createCloseIcon,
  createCopyIcon,
  createPlusIcon,
  createResetIcon,
  createSearchIcon,
  createTrashIcon,
} from './ui/icons.js';

const SLOT_CLASS = {
  proteines: 'bento-slot-proteines',
  feculents: 'bento-slot-feculents',
  legumes: 'bento-slot-legumes',
  petits_ing: 'bento-slot-petits-ing',
  extras: 'bento-slot-extras',
};

const state = {
  ingredients: [],
  selection: createEmptySelection(),
  activeCategory: 'legumes',
  isSearchOpen: false,
  searchQuery: '',
  cart: [],
  isCartOpen: false,
  copiedId: null,
  lastFocusedElement: null,
};

const dom = {
  loadingState: document.getElementById('loading-state'),
  errorState: document.getElementById('error-state'),
  main: document.getElementById('bento-main'),
  pickerTabs: document.getElementById('picker-tabs'),
  pickerActions: document.getElementById('picker-actions'),
  searchBox: document.getElementById('search-box'),
  searchIconSlot: document.getElementById('search-icon-slot'),
  searchInput: /** @type {HTMLInputElement} */ (document.getElementById('search-input')),
  searchClearBtn: document.getElementById('search-clear-btn'),
  pickerResults: document.getElementById('picker-results'),
  bentoTray: document.getElementById('bento-tray'),
  summaryComposition: document.getElementById('summary-composition'),
  summaryPrice: document.getElementById('summary-price'),
  summaryKcal: document.getElementById('summary-kcal'),
  nutritionGrid: document.getElementById('nutrition-grid'),
  desktopAddBtn: /** @type {HTMLButtonElement} */ (document.getElementById('desktop-add-btn')),
  mobileBar: document.getElementById('mobile-bar'),
  mobilePreviewBtn: document.getElementById('mobile-preview-btn'),
  mobileBarPrice: document.getElementById('mobile-bar-price'),
  mobileBarMeta: document.getElementById('mobile-bar-meta'),
  mobileAddBtn: /** @type {HTMLButtonElement} */ (document.getElementById('mobile-add-btn')),
  cartModalBackdrop: document.getElementById('cart-modal-backdrop'),
  cartModalDialog: document.getElementById('cart-modal-dialog'),
  cartModalSubtitle: document.getElementById('cart-modal-subtitle'),
  cartCloseBtn: document.getElementById('cart-close-btn'),
  cartModalList: document.getElementById('cart-modal-list'),
  cartContinueBtn: document.getElementById('cart-continue-btn'),
  cartOrderBtn: /** @type {HTMLButtonElement} */ (document.getElementById('cart-order-btn')),
};

function renderTabs(focusActive = false) {
  const tabKeys = [...DISPLAY_ORDER, 'all'];
  const tabs = tabKeys.map((slotKey) => {
    const isActive = state.activeCategory === slotKey;
    const label = slotKey === 'all' ? 'Tout voir' : CATEGORY_LABELS[slotKey];

    return el(
      'button',
      {
        type: 'button',
        role: 'tab',
        tabindex: isActive ? '0' : '-1',
        'aria-selected': String(isActive),
        'aria-controls': 'picker-results',
        className: isActive ? 'picker-tab picker-tab--active' : 'picker-tab',
        onClick: () => {
          state.activeCategory = slotKey;
          renderPicker();
        },
        onKeyDown: (event) => {
          const currentIndex = tabKeys.indexOf(slotKey);
          let nextIndex = -1;
          if (event.key === 'ArrowRight') {
            nextIndex = (currentIndex + 1) % tabKeys.length;
          } else if (event.key === 'ArrowLeft') {
            nextIndex = (currentIndex - 1 + tabKeys.length) % tabKeys.length;
          } else if (event.key === 'Home') {
            nextIndex = 0;
          } else if (event.key === 'End') {
            nextIndex = tabKeys.length - 1;
          }
          if (nextIndex === -1) return;

          event.preventDefault();
          state.activeCategory = tabKeys[nextIndex];
          renderTabs(true);
          renderPickerResults();
        },
      },
      label,
    );
  });

  dom.pickerTabs.replaceChildren(...tabs);

  if (focusActive) {
    const activeTab = /** @type {HTMLButtonElement | null} */ (
      dom.pickerTabs.querySelector('[aria-selected="true"]')
    );
    activeTab?.focus();
  }
}

function renderPickerActions() {
  const filledCount = countFilledSlots(state.selection);
  const actions = [
    el(
      'button',
      {
        type: 'button',
        'aria-label': 'Rechercher un ingrédient',
        'aria-expanded': String(state.isSearchOpen),
        'aria-controls': 'search-box',
        className: 'icon-btn',
        onClick: () => {
          state.isSearchOpen = !state.isSearchOpen;
          renderPickerActions();
          renderSearchControls();
          if (state.isSearchOpen) {
            dom.searchInput.focus();
          }
        },
      },
      createSearchIcon(15),
    ),
  ];

  if (filledCount > 0) {
    actions.push(
      el(
        'button',
        {
          type: 'button',
          title: 'Réinitialiser la sélection',
          'aria-label': 'Réinitialiser',
          className: 'icon-btn',
          onClick: () => {
            state.selection = createEmptySelection();
            renderAll();
          },
        },
        createResetIcon(14),
      ),
    );
  }

  dom.pickerActions.replaceChildren(...actions);
}

function renderSearchControls() {
  const visible = state.isSearchOpen || state.searchQuery.length > 0;
  dom.searchBox.hidden = !visible;
  dom.searchClearBtn.hidden = state.searchQuery.length === 0;
  if (dom.searchInput.value !== state.searchQuery) {
    dom.searchInput.value = state.searchQuery;
  }
}

function renderPickerResults() {
  const grouped = filterCategoryGroups(
    state.ingredients,
    state.activeCategory,
    state.searchQuery,
  );

  if (grouped.length === 0) {
    dom.pickerResults.replaceChildren(
      el(
        'div',
        { className: 'picker-empty' },
        `Aucun ingrédient trouvé pour «\u00a0${state.searchQuery}\u00a0».`,
      ),
    );
    return;
  }

  const groupNodes = grouped.map(({ slotMeta, items }) => {
    const selectedItem = state.selection[slotMeta.key];

    const toggleButton =
      state.activeCategory === 'all'
        ? el(
            'button',
            {
              type: 'button',
              className: 'category-toggle',
              onClick: () => {
                state.activeCategory = slotMeta.key;
                renderPicker();
              },
            },
            'Afficher uniquement',
          )
        : el(
            'button',
            {
              type: 'button',
              className: 'category-toggle',
              onClick: () => {
                state.activeCategory = 'all';
                renderPicker();
              },
            },
            'Voir tout',
            createArrowRightIcon(14),
          );

    const cardNodes = items.map((item) => {
      const isSelected = selectedItem?.id === item.id;

      return el(
        'button',
        {
          type: 'button',
          'aria-pressed': String(isSelected),
          className: isSelected
            ? 'ingredient-card ingredient-card--selected'
            : 'ingredient-card',
          onClick: () => {
            state.selection = {
              ...state.selection,
              [item.slot]: state.selection[item.slot]?.id === item.id ? null : item,
            };
            renderAll();
          },
        },
        el(
          'div',
          { className: 'ingredient-card-media' },
          el(
            'div',
            { className: 'ingredient-card-zoom' },
            el('img', {
              loading: 'lazy',
              src: item.card_image_url,
              alt: item.name,
              className: 'ingredient-card-img',
            }),
          ),
        ),
        el(
          'div',
          { className: 'ingredient-card-body' },
          el(
            'div',
            { className: 'ingredient-card-info' },
            el('p', { className: 'ingredient-card-name' }, item.name),
            el('p', { className: 'ingredient-card-desc' }, item.description),
            el(
              'p',
              { className: 'ingredient-card-meta' },
              `+${formatPriceDa(item.price_da)} `,
              el('span', { className: 'ingredient-card-kcal' }, `· ${item.calories} kcal`),
            ),
          ),
          el(
            'span',
            {
              'aria-hidden': 'true',
              className: isSelected
                ? 'ingredient-card-action ingredient-card-action--selected'
                : 'ingredient-card-action',
            },
            isSelected ? createCheckIcon(13, 2.3) : createPlusIcon(14),
          ),
        ),
      );
    });

    return el(
      'div',
      { id: `picker-slot-${slotMeta.key}`, className: 'category-group' },
      el(
        'div',
        { className: 'category-header' },
        el('h2', { className: 'category-title' }, slotMeta.displayLabel),
        toggleButton,
      ),
      el('div', { className: 'ingredient-grid' }, ...cardNodes),
    );
  });

  dom.pickerResults.replaceChildren(el('div', { className: 'category-list' }, ...groupNodes));
}

function renderPicker() {
  renderTabs();
  renderPickerActions();
  renderSearchControls();
  renderPickerResults();
}

function renderBentoPreview() {
  const filledCount = countFilledSlots(state.selection);
  const selectedList = getSelectedList(state.selection);
  const totals = computeTotals(state.selection);

  const trayChildren = [];

  if (filledCount === 0) {
    trayChildren.push(
      el(
        'div',
        { className: 'bento-empty-overlay' },
        el(
          'p',
          { className: 'bento-empty-pill' },
          'Sélectionnez un ingrédient pour composer votre bento',
        ),
      ),
    );
  }

  for (const slotMeta of BENTO_SLOTS) {
    const item = state.selection[slotMeta.key];
    if (!item) continue;

    trayChildren.push(
      el(
        'button',
        {
          type: 'button',
          title: `Retirer : ${item.name}`,
          'aria-label': `Retirer ${item.name}`,
          className: `bento-slot ${SLOT_CLASS[slotMeta.key]}`,
          onClick: () => {
            state.selection = { ...state.selection, [slotMeta.key]: null };
            renderAll();
          },
        },
        el('img', {
          src: item.image_url,
          alt: item.name,
          draggable: 'false',
        }),
      ),
    );
  }

  dom.bentoTray.replaceChildren(...trayChildren);

  dom.summaryComposition.textContent =
    selectedList.length > 0
      ? selectedList.map((item) => item.name).join(', ')
      : 'Aucun ingrédient sélectionné';
  dom.summaryPrice.textContent = formatPriceDa(totals.price_da);
  dom.summaryKcal.textContent = `${totals.calories} kcal`;

  const metrics = [
    { label: 'Calories', value: `${totals.calories} kcal` },
    { label: 'Protéines', value: `${totals.protein.toFixed(1)} g` },
    { label: 'Glucides', value: `${totals.carbs.toFixed(1)} g` },
    { label: 'Lipides', value: `${totals.fat.toFixed(1)} g` },
  ];

  dom.nutritionGrid.replaceChildren(
    ...metrics.map((metric) =>
      el(
        'div',
        { className: 'nutrition-cell' },
        el('div', { className: 'nutrition-label' }, metric.label),
        el('div', { className: 'nutrition-value' }, metric.value),
      ),
    ),
  );

  dom.desktopAddBtn.disabled = filledCount === 0;
  dom.mobileBarPrice.textContent = formatPriceDa(totals.price_da);
  dom.mobileBarMeta.textContent = `${filledCount} / 5 · ${totals.calories} kcal · Voir l'aperçu`;
  dom.mobileAddBtn.disabled = filledCount === 0;
}

function renderCartModal() {
  dom.cartModalBackdrop.hidden = !state.isCartOpen;
  if (!state.isCartOpen) return;

  const cartTotalDa = state.cart.reduce(
    (sum, entry) => sum + entry.payload.unit_price_da,
    0,
  );
  const countLabel = state.cart.length > 1 ? 'bentos' : 'bento';

  dom.cartModalSubtitle.textContent = `${state.cart.length} ${countLabel} · ${formatPriceDa(cartTotalDa)}`;
  dom.cartOrderBtn.disabled = state.cart.length === 0;
  dom.cartOrderBtn.textContent = `Commander · ${formatPriceDa(cartTotalDa)}`;

  if (state.cart.length === 0) {
    dom.cartModalList.replaceChildren(
      el('div', { className: 'modal-empty' }, 'Votre panier est vide.'),
    );
    return;
  }

  const entryNodes = state.cart.map((entry, idx) => {
    const isCopied = state.copiedId === entry.id;
    return el(
      'div',
      { className: 'cart-item' },
      el(
        'div',
        { className: 'cart-item-top' },
        el(
          'div',
          null,
          el('p', { className: 'cart-item-title' }, `Bento personnalisé #${idx + 1}`),
          el(
            'p',
            { className: 'cart-item-desc' },
            entry.payload.details.ingredients.map((item) => item.name).join(', '),
          ),
        ),
        el(
          'div',
          { className: 'cart-item-price-box' },
          el(
            'p',
            { className: 'cart-item-price' },
            formatPriceDa(entry.payload.unit_price_da),
          ),
          el('p', { className: 'cart-item-kcal' }, `${entry.calories} kcal`),
        ),
      ),
      el(
        'div',
        { className: 'cart-item-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'ghost-link-btn',
            onClick: async () => {
              try {
                await navigator.clipboard.writeText(JSON.stringify(entry.payload, null, 2));
                state.copiedId = entry.id;
                renderCartModal();
                setTimeout(() => {
                  if (state.copiedId === entry.id) {
                    state.copiedId = null;
                    renderCartModal();
                  }
                }, 1800);
              } catch {
                // Clipboard API peut être indisponible hors HTTPS / permissions refusées
              }
            },
          },
          isCopied ? createCheckIcon(14, 2) : createCopyIcon(14),
          isCopied ? 'JSON copié' : 'Copier JSON',
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'ghost-link-btn',
            onClick: () => {
              state.cart = state.cart.filter((item) => item.id !== entry.id);
              renderCartModal();
            },
          },
          createTrashIcon(14),
          'Retirer',
        ),
      ),
    );
  });

  dom.cartModalList.replaceChildren(...entryNodes);
}

function renderAll() {
  renderPicker();
  renderBentoPreview();
  renderCartModal();
}

function handleAddToCart() {
  const filledCount = countFilledSlots(state.selection);
  if (filledCount === 0) return;

  const totals = computeTotals(state.selection);
  state.cart = [
    ...state.cart,
    {
      id: Date.now(),
      payload: buildOrderItem(state.selection, 1),
      calories: totals.calories,
    },
  ];
  state.lastFocusedElement =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.isCartOpen = true;
  renderCartModal();
  dom.cartCloseBtn.focus();
}

function bindStaticUi() {
  dom.searchIconSlot.replaceChildren(createSearchIcon(15));
  dom.searchClearBtn.replaceChildren(createCloseIcon(14));
  dom.desktopAddBtn.replaceChildren(createCartIcon(16), 'Ajouter au panier');
  dom.cartCloseBtn.replaceChildren(createCloseIcon(16));

  dom.searchInput.addEventListener('input', (event) => {
    const target = /** @type {HTMLInputElement} */ (event.target);
    state.searchQuery = target.value;
    dom.searchClearBtn.hidden = state.searchQuery.length === 0;
    renderPickerResults();
  });

  dom.searchClearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClearBtn.hidden = true;
    renderPickerResults();
    dom.searchInput.focus();
  });

  dom.desktopAddBtn.addEventListener('click', handleAddToCart);
  dom.mobileAddBtn.addEventListener('click', handleAddToCart);

  dom.mobilePreviewBtn.addEventListener('click', () => {
    document.getElementById('live-bento-preview')?.scrollIntoView({ behavior: 'smooth' });
  });

  const closeCart = () => {
    state.isCartOpen = false;
    renderCartModal();
    state.lastFocusedElement?.focus();
    state.lastFocusedElement = null;
  };

  dom.cartModalBackdrop.addEventListener('click', closeCart);
  dom.cartModalDialog.addEventListener('click', (event) => event.stopPropagation());
  dom.cartCloseBtn.addEventListener('click', closeCart);
  dom.cartContinueBtn.addEventListener('click', closeCart);
  dom.cartOrderBtn.addEventListener('click', closeCart);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.isCartOpen) {
        closeCart();
        return;
      }
      if (state.isSearchOpen || state.searchQuery.length > 0) {
        state.isSearchOpen = false;
        state.searchQuery = '';
        renderPickerActions();
        renderSearchControls();
        renderPickerResults();
      }
      return;
    }

    if (event.key === 'Tab' && state.isCartOpen) {
      const focusable = Array.from(
        dom.cartModalDialog.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => node instanceof HTMLElement);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

async function init() {
  bindStaticUi();

  try {
    const result = await fetchBentoIngredients();
    state.ingredients = result.ingredients;
    state.selection = buildDefaultSelection(result.ingredients);

    dom.loadingState.hidden = true;
    dom.main.hidden = false;
    dom.mobileBar.hidden = false;
    renderAll();
  } catch (err) {
    dom.loadingState.hidden = true;
    dom.errorState.hidden = false;
    dom.errorState.textContent =
      err instanceof Error ? err.message : 'Erreur lors du chargement.';
  }
}

init();
