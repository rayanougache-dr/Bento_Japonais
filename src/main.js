import {
  CATEGORY_LABELS,
  DISPLAY_ORDER,
  buildDefaultSelection,
  countFilledSlots,
  createEmptySelection,
  filterCategoryGroups,
  formatPriceDa,
} from './lib/nutrition.js';
import { fetchBentoIngredients } from './services/ingredients.js';
import { el } from './ui/dom.js';
import {
  createArrowRightIcon,
  createCheckIcon,
  createCloseIcon,
  createPlusIcon,
  createResetIcon,
  createSearchIcon,
} from './ui/icons.js';

const state = {
  ingredients: [],
  selection: createEmptySelection(),
  activeCategory: 'legumes',
  isSearchOpen: false,
  searchQuery: '',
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
};

function renderTabs() {
  const tabs = DISPLAY_ORDER.map((slotKey) => {
    const isActive = state.activeCategory === slotKey;
    return el(
      'button',
      {
        type: 'button',
        role: 'tab',
        'aria-selected': String(isActive),
        className: isActive ? 'picker-tab picker-tab--active' : 'picker-tab',
        onClick: () => {
          state.activeCategory = slotKey;
          renderPicker();
        },
      },
      CATEGORY_LABELS[slotKey],
    );
  });

  const isAll = state.activeCategory === 'all';
  tabs.push(
    el(
      'button',
      {
        type: 'button',
        role: 'tab',
        'aria-selected': String(isAll),
        className: isAll ? 'picker-tab picker-tab--active' : 'picker-tab',
        onClick: () => {
          state.activeCategory = 'all';
          renderPicker();
        },
      },
      'Tout voir',
    ),
  );

  dom.pickerTabs.replaceChildren(...tabs);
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
            renderPicker();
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
            renderPicker();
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

function bindStaticUi() {
  dom.searchIconSlot.replaceChildren(createSearchIcon(15));
  dom.searchClearBtn.replaceChildren(createCloseIcon(14));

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
}

async function init() {
  bindStaticUi();

  try {
    const result = await fetchBentoIngredients();
    state.ingredients = result.ingredients;
    state.selection = buildDefaultSelection(result.ingredients);

    dom.loadingState.hidden = true;
    dom.main.hidden = false;
    renderPicker();
  } catch (err) {
    dom.loadingState.hidden = true;
    dom.errorState.hidden = false;
    dom.errorState.textContent =
      err instanceof Error ? err.message : 'Erreur lors du chargement.';
  }
}

init();
