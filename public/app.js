(() => {
  const STATUS_LABELS = {
    baca: 'Sedang Baca',
    selesai: 'Selesai',
    wishlist: 'Wishlist',
  };

  const RATING_TEXT = {
    1: '1/5 · Kurang cocok',
    2: '2/5 · Lumayan',
    3: '3/5 · Cukup baik',
    4: '4/5 · Bagus sekali',
    5: '5/5 · Favorit!',
  };

  const state = {
    user: null,
    items: [],
    summary: {
      total: 0,
      statusCounts: { baca: 0, selesai: 0, wishlist: 0 },
      avgRating: null,
      ratedCount: 0,
      categories: [],
    },
    filters: {
      search: '',
      kategori: '',
      status: '',
      sort: 'terbaru',
    },
    modalRating: null,
    deleteTarget: null,
    searchTimer: null,
  };

  const el = {
    loadingScreen: document.getElementById('loading-screen'),
    loadingSpinner: document.getElementById('loading-spinner'),
    loadingMessage: document.getElementById('loading-message'),
    btnRetryLoad: document.getElementById('btn-retry-load'),
    appView: document.getElementById('app-view'),

    btnAddItem: document.getElementById('btn-add-item'),

    statTotal: document.getElementById('stat-total'),
    statBaca: document.getElementById('stat-baca'),
    statSelesai: document.getElementById('stat-selesai'),
    statWishlist: document.getElementById('stat-wishlist'),
    statAvgRating: document.getElementById('stat-avg-rating'),
    statRatedCount: document.getElementById('stat-rated-count'),

    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    filterCategory: document.getElementById('filter-category'),
    filterSort: document.getElementById('filter-sort'),
    statusTabs: document.getElementById('status-tabs'),
    countAll: document.getElementById('count-all'),
    countBaca: document.getElementById('count-baca'),
    countSelesai: document.getElementById('count-selesai'),
    countWishlist: document.getElementById('count-wishlist'),
    resultCount: document.getElementById('result-count'),
    btnResetFilters: document.getElementById('btn-reset-filters'),

    itemsGrid: document.getElementById('items-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-desc'),
    emptyAction: document.getElementById('empty-action'),

    itemModal: document.getElementById('item-modal'),
    itemModalTitle: document.getElementById('item-modal-title'),
    itemFormError: document.getElementById('item-form-error'),
    itemForm: document.getElementById('item-form'),
    itemId: document.getElementById('item-id'),
    itemJudul: document.getElementById('item-judul'),
    itemKreator: document.getElementById('item-kreator'),
    itemKategori: document.getElementById('item-kategori'),
    itemCatatan: document.getElementById('item-catatan'),
    catatanCounter: document.getElementById('catatan-counter'),
    modalStars: document.getElementById('modal-stars'),
    modalRatingLabel: document.getElementById('modal-rating-label'),
    btnClearRating: document.getElementById('btn-clear-rating'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCancelModal: document.getElementById('btn-cancel-modal'),
    btnSaveItem: document.getElementById('btn-save-item'),

    deleteModal: document.getElementById('delete-modal'),
    deleteItemTitle: document.getElementById('delete-item-title'),
    btnCloseDelete: document.getElementById('btn-close-delete'),
    btnCancelDelete: document.getElementById('btn-cancel-delete'),
    btnConfirmDelete: document.getElementById('btn-confirm-delete'),

    toastContainer: document.getElementById('toast-container'),
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function showToast(message, type = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  const STORAGE_KEY = 'pustaka_koleksi_v1';

  function readStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { nextId: 1, items: [] };
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) {
        return { nextId: 1, items: [] };
      }
      const maxId = parsed.items.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0);
      return {
        nextId: Math.max(Number(parsed.nextId) || 1, maxId + 1),
        items: parsed.items,
      };
    } catch {
      return { nextId: 1, items: [] };
    }
  }

  function writeStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      throw new Error('Penyimpanan browser penuh atau tidak tersedia.');
    }
  }

  function computeSummary(allItems) {
    const statusCounts = { baca: 0, selesai: 0, wishlist: 0 };
    const categorySet = new Set();
    let ratingSum = 0;
    let ratedCount = 0;

    for (const item of allItems) {
      if (statusCounts[item.status] !== undefined) {
        statusCounts[item.status] += 1;
      }
      if (item.kategori) {
        categorySet.add(item.kategori);
      }
      if (typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 5) {
        ratingSum += item.rating;
        ratedCount += 1;
      }
    }

    const total = statusCounts.baca + statusCounts.selesai + statusCounts.wishlist;
    const avgRating = ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(1)) : null;
    const categories = Array.from(categorySet).sort((a, b) =>
      a.localeCompare(b, 'id', { sensitivity: 'base' }),
    );

    return { total, statusCounts, avgRating, ratedCount, categories };
  }

  function queryStoreItems(allItems, filters) {
    const search = (filters.search || '').trim().toLowerCase();
    const kategori = filters.kategori || '';
    const status = filters.status || '';

    const filtered = allItems.filter((item) => {
      if (status && item.status !== status) return false;
      if (kategori && item.kategori !== kategori) return false;
      if (search) {
        const hayJudul = (item.judul || '').toLowerCase();
        const hayKreator = (item.kreator || '').toLowerCase();
        if (!hayJudul.includes(search) && !hayKreator.includes(search)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered];
    switch (filters.sort) {
      case 'terlama':
        sorted.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '') || a.id - b.id);
        break;
      case 'judul_asc':
        sorted.sort((a, b) => (a.judul || '').localeCompare(b.judul || '', 'id', { sensitivity: 'base' }));
        break;
      case 'judul_desc':
        sorted.sort((a, b) => (b.judul || '').localeCompare(a.judul || '', 'id', { sensitivity: 'base' }));
        break;
      case 'rating_desc':
        sorted.sort((a, b) => {
          const ra = typeof a.rating === 'number' ? a.rating : -1;
          const rb = typeof b.rating === 'number' ? b.rating : -1;
          if (rb !== ra) return rb - ra;
          return (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.id - a.id;
        });
        break;
      default:
        sorted.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.id - a.id);
        break;
    }

    return sorted;
  }

  function createItemLocal(payload) {
    const store = readStore();
    const now = new Date().toISOString();
    const item = {
      id: store.nextId++,
      judul: payload.judul,
      kreator: payload.kreator,
      kategori: payload.kategori,
      status: ['baca', 'selesai', 'wishlist'].includes(payload.status) ? payload.status : 'wishlist',
      rating: typeof payload.rating === 'number' && payload.rating >= 1 && payload.rating <= 5 ? payload.rating : null,
      catatan: payload.catatan || null,
      createdAt: now,
      updatedAt: now,
    };
    store.items.push(item);
    writeStore(store);
    return item;
  }

  function updateItemLocal(id, patch) {
    const store = readStore();
    const idx = store.items.findIndex((row) => row.id === id);
    if (idx === -1) throw new Error('Item tidak ditemukan.');
    const existing = store.items[idx];
    const updated = {
      ...existing,
      ...(patch.judul !== undefined ? { judul: patch.judul } : {}),
      ...(patch.kreator !== undefined ? { kreator: patch.kreator } : {}),
      ...(patch.kategori !== undefined ? { kategori: patch.kategori } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
      ...(patch.catatan !== undefined ? { catatan: patch.catatan } : {}),
      updatedAt: new Date().toISOString(),
    };
    store.items[idx] = updated;
    writeStore(store);
    return updated;
  }

  function deleteItemLocal(id) {
    const store = readStore();
    const idx = store.items.findIndex((row) => row.id === id);
    if (idx === -1) throw new Error('Item tidak ditemukan.');
    store.items.splice(idx, 1);
    writeStore(store);
  }

  function showApp() {
    el.loadingScreen.classList.add('hidden');
    el.appView.classList.remove('hidden');
  }

  function showLoadError(message) {
    el.loadingSpinner.classList.add('hidden');
    el.loadingMessage.textContent = message;
    el.loadingMessage.classList.add('loading-error');
    el.btnRetryLoad.classList.remove('hidden');
  }

  function showLoading() {
    el.loadingSpinner.classList.remove('hidden');
    el.loadingMessage.textContent = 'Memuat katalog pustaka...';
    el.loadingMessage.classList.remove('loading-error');
    el.btnRetryLoad.classList.add('hidden');
    el.loadingScreen.classList.remove('hidden');
    el.appView.classList.add('hidden');
  }

  function renderSummary() {
    const { total, statusCounts, avgRating, ratedCount, categories } = state.summary;
    el.statTotal.textContent = total;
    el.statBaca.textContent = statusCounts.baca;
    el.statSelesai.textContent = statusCounts.selesai;
    el.statWishlist.textContent = statusCounts.wishlist;
    el.statAvgRating.textContent = avgRating !== null ? `★ ${avgRating}` : '—';
    el.statRatedCount.textContent =
      ratedCount > 0 ? `Dari ${ratedCount} buku berating` : 'Belum ada rating';

    el.countAll.textContent = total;
    el.countBaca.textContent = statusCounts.baca;
    el.countSelesai.textContent = statusCounts.selesai;
    el.countWishlist.textContent = statusCounts.wishlist;

    const currentCat = state.filters.kategori;
    el.filterCategory.innerHTML =
      '<option value="">Semua Kategori</option>' +
      categories
        .map(
          (cat) =>
            `<option value="${escapeHtml(cat)}"${
              cat === currentCat ? ' selected' : ''
            }>${escapeHtml(cat)}</option>`,
        )
        .join('');
  }

  function hasActiveFilter() {
    return Boolean(
      state.filters.search || state.filters.kategori || state.filters.status,
    );
  }

  function renderItems() {
    const items = state.items;
    el.resultCount.textContent = `Menampilkan ${items.length} item`;
    el.btnResetFilters.classList.toggle('hidden', !hasActiveFilter());
    el.btnClearSearch.classList.toggle('hidden', !state.filters.search);

    if (items.length === 0) {
      el.itemsGrid.innerHTML = '';
      el.emptyState.classList.remove('hidden');

      if (hasActiveFilter()) {
        el.emptyTitle.textContent = 'Tidak ada buku yang cocok';
        el.emptyDesc.textContent =
          'Coba ubah kata kunci pencarian atau reset filter kategori dan status.';
        el.emptyAction.textContent = 'Reset Filter';
        el.emptyAction.dataset.action = 'reset';
      } else {
        el.emptyTitle.textContent = 'Koleksi masih kosong';
        el.emptyDesc.textContent =
          'Tambahkan buku pertama Anda untuk mulai melacak bacaan, rating, dan catatan pribadi.';
        el.emptyAction.textContent = 'Tambah Buku Pertama';
        el.emptyAction.dataset.action = 'add';
      }
      return;
    }

    el.emptyState.classList.add('hidden');
    el.itemsGrid.innerHTML = items
      .map((item) => {
        const currentRating = item.rating || 0;
        const starsHtml = [1, 2, 3, 4, 5]
          .map(
            (n) =>
              `<button type="button" class="star-btn${
                n <= currentRating ? ' filled' : ''
              }" data-action="rate" data-id="${item.id}" data-rating="${n}" aria-label="Beri rating ${n} bintang" title="Beri rating ${n}/5">★</button>`,
          )
          .join('');

        const noteHtml = item.catatan
          ? `<p class="book-note">${escapeHtml(item.catatan)}</p>`
          : '';

        return `
          <article class="book-card status-${escapeHtml(item.status)}" data-id="${item.id}">
            <div class="card-top">
              <span class="category-badge" title="${escapeHtml(item.kategori)}">${escapeHtml(item.kategori)}</span>
              <select
                class="status-select status-${escapeHtml(item.status)}"
                data-action="status"
                data-id="${item.id}"
                aria-label="Ubah status baca ${escapeHtml(item.judul)}"
              >
                <option value="wishlist"${item.status === 'wishlist' ? ' selected' : ''}>Wishlist</option>
                <option value="baca"${item.status === 'baca' ? ' selected' : ''}>Sedang Baca</option>
                <option value="selesai"${item.status === 'selesai' ? ' selected' : ''}>Selesai</option>
              </select>
            </div>

            <div class="card-body">
              <h3 class="book-title">${escapeHtml(item.judul)}</h3>
              <p class="book-creator">${escapeHtml(item.kreator)}</p>
              ${noteHtml}
            </div>

            <div class="card-rating">
              <div class="star-row">${starsHtml}</div>
              <span class="rating-text">${currentRating ? `${currentRating}/5` : 'Belum dirating'}</span>
            </div>

            <div class="card-footer">
              <button type="button" class="card-action-btn" data-action="edit" data-id="${item.id}">
                Edit
              </button>
              <button type="button" class="card-action-btn delete" data-action="delete" data-id="${item.id}">
                Hapus
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function refreshSummary() {
    const { items } = readStore();
    state.summary = computeSummary(items);
    renderSummary();
  }

  async function refreshItems() {
    const { items } = readStore();
    state.items = queryStoreItems(items, state.filters);
    renderItems();
  }

  async function refreshAll() {
    const { items } = readStore();
    state.summary = computeSummary(items);
    state.items = queryStoreItems(items, state.filters);
    renderSummary();
    renderItems();
  }

  function renderModalStars() {
    const val = state.modalRating || 0;
    el.modalStars.innerHTML = [1, 2, 3, 4, 5]
      .map(
        (n) =>
          `<button type="button" class="star-btn${
            n <= val ? ' filled' : ''
          }" data-modal-star="${n}" aria-label="${n} bintang">★</button>`,
      )
      .join('');
    el.modalRatingLabel.textContent = val ? RATING_TEXT[val] : 'Belum diberi rating';
    el.btnClearRating.classList.toggle('hidden', !val);
  }

  function updateCatatanCounter() {
    el.catatanCounter.textContent = `${el.itemCatatan.value.length} / 500`;
  }

  function openItemModal(item = null) {
    el.itemFormError.classList.add('hidden');
    if (item) {
      el.itemModalTitle.textContent = 'Edit Item';
      el.btnSaveItem.textContent = 'Simpan Perubahan';
      el.itemId.value = item.id;
      el.itemJudul.value = item.judul;
      el.itemKreator.value = item.kreator;
      el.itemKategori.value = item.kategori;
      el.itemCatatan.value = item.catatan || '';
      const radio = el.itemForm.querySelector(
        `input[name="item-status"][value="${item.status}"]`,
      );
      if (radio) radio.checked = true;
      state.modalRating = item.rating ?? null;
    } else {
      el.itemModalTitle.textContent = 'Tambah Item Baru';
      el.btnSaveItem.textContent = 'Simpan Item';
      el.itemForm.reset();
      el.itemId.value = '';
      const defaultStatus = state.filters.status || 'wishlist';
      const radio = el.itemForm.querySelector(
        `input[name="item-status"][value="${defaultStatus}"]`,
      );
      if (radio) radio.checked = true;
      state.modalRating = null;
    }

    renderModalStars();
    updateCatatanCounter();
    el.itemModal.classList.remove('hidden');
    setTimeout(() => el.itemJudul.focus(), 40);
  }

  function closeItemModal() {
    el.itemModal.classList.add('hidden');
  }

  function openDeleteModal(item) {
    state.deleteTarget = item;
    el.deleteItemTitle.textContent = `"${item.judul}"`;
    el.deleteModal.classList.remove('hidden');
  }

  function closeDeleteModal() {
    state.deleteTarget = null;
    el.deleteModal.classList.add('hidden');
  }

  function resetFilters() {
    state.filters.search = '';
    state.filters.kategori = '';
    state.filters.status = '';
    el.searchInput.value = '';
    el.filterCategory.value = '';
    el.statusTabs.querySelectorAll('.status-tab').forEach((btn) => {
      const active = btn.dataset.status === '';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    refreshItems().catch((err) => showToast(err.message, 'error'));
  }

  function bindEvents() {
    el.btnRetryLoad.addEventListener('click', () => {
      bootstrapSession();
    });

    el.btnAddItem.addEventListener('click', () => openItemModal(null));
    el.btnCloseModal.addEventListener('click', closeItemModal);
    el.btnCancelModal.addEventListener('click', closeItemModal);
    el.itemModal.addEventListener('click', (e) => {
      if (e.target === el.itemModal) closeItemModal();
    });

    el.btnCloseDelete.addEventListener('click', closeDeleteModal);
    el.btnCancelDelete.addEventListener('click', closeDeleteModal);
    el.deleteModal.addEventListener('click', (e) => {
      if (e.target === el.deleteModal) closeDeleteModal();
    });

    el.itemCatatan.addEventListener('input', updateCatatanCounter);

    el.modalStars.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-modal-star]');
      if (!btn) return;
      const val = Number(btn.dataset.modalStar);
      state.modalRating = state.modalRating === val ? null : val;
      renderModalStars();
    });

    el.btnClearRating.addEventListener('click', () => {
      state.modalRating = null;
      renderModalStars();
    });

    el.itemForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      el.itemFormError.classList.add('hidden');

      const judul = el.itemJudul.value.trim();
      const kreator = el.itemKreator.value.trim();
      const kategori = el.itemKategori.value.trim();
      const statusInput = el.itemForm.querySelector('input[name="item-status"]:checked');
      const status = statusInput ? statusInput.value : 'wishlist';
      const catatan = el.itemCatatan.value.trim() || null;

      if (!judul || !kreator || !kategori) {
        el.itemFormError.textContent = 'Judul, kreator, dan kategori wajib diisi.';
        el.itemFormError.classList.remove('hidden');
        return;
      }

      const id = el.itemId.value;
      const payload = {
        judul,
        kreator,
        kategori,
        status,
        rating: state.modalRating,
        catatan,
      };

      el.btnSaveItem.disabled = true;
      try {
        if (id) {
          updateItemLocal(Number(id), payload);
          showToast('Perubahan buku berhasil disimpan.', 'success');
        } else {
          createItemLocal(payload);
          showToast('Buku baru ditambahkan ke koleksi.', 'success');
        }
        closeItemModal();
        await refreshAll();
      } catch (err) {
        el.itemFormError.textContent = err.message;
        el.itemFormError.classList.remove('hidden');
      } finally {
        el.btnSaveItem.disabled = false;
      }
    });

    el.btnConfirmDelete.addEventListener('click', async () => {
      if (!state.deleteTarget) return;
      const target = state.deleteTarget;
      el.btnConfirmDelete.disabled = true;
      try {
        deleteItemLocal(target.id);
        closeDeleteModal();
        await refreshAll();
        showToast(`"${target.judul}" dihapus dari koleksi.`);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        el.btnConfirmDelete.disabled = false;
      }
    });

    el.searchInput.addEventListener('input', () => {
      const value = el.searchInput.value.trim();
      el.btnClearSearch.classList.toggle('hidden', !value);
      clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(() => {
        state.filters.search = value;
        refreshItems().catch((err) => showToast(err.message, 'error'));
      }, 220);
    });

    el.btnClearSearch.addEventListener('click', () => {
      el.searchInput.value = '';
      state.filters.search = '';
      el.btnClearSearch.classList.add('hidden');
      el.searchInput.focus();
      refreshItems().catch((err) => showToast(err.message, 'error'));
    });

    el.filterCategory.addEventListener('change', () => {
      state.filters.kategori = el.filterCategory.value;
      refreshItems().catch((err) => showToast(err.message, 'error'));
    });

    el.filterSort.addEventListener('change', () => {
      state.filters.sort = el.filterSort.value;
      refreshItems().catch((err) => showToast(err.message, 'error'));
    });

    el.statusTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.status-tab');
      if (!btn) return;
      const status = btn.dataset.status || '';
      state.filters.status = status;
      el.statusTabs.querySelectorAll('.status-tab').forEach((tab) => {
        const active = tab === btn;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      refreshItems().catch((err) => showToast(err.message, 'error'));
    });

    el.btnResetFilters.addEventListener('click', resetFilters);

    el.emptyAction.addEventListener('click', () => {
      if (el.emptyAction.dataset.action === 'reset') {
        resetFilters();
      } else {
        openItemModal(null);
      }
    });

    el.itemsGrid.addEventListener('click', async (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const id = Number(target.dataset.id);
      const item = state.items.find((row) => row.id === id);
      if (!item) return;

      if (action === 'edit') {
        openItemModal(item);
      } else if (action === 'delete') {
        openDeleteModal(item);
      } else if (action === 'rate') {
        const clickedRating = Number(target.dataset.rating);
        const nextRating = item.rating === clickedRating ? null : clickedRating;
        try {
          updateItemLocal(id, { rating: nextRating });
          await refreshAll();
          showToast(
            nextRating ? `Rating diperbarui: ${nextRating}/5.` : 'Rating dihapus.',
            'success',
          );
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    });

    el.itemsGrid.addEventListener('change', async (e) => {
      const select = e.target.closest('select[data-action="status"]');
      if (!select) return;
      const id = Number(select.dataset.id);
      const nextStatus = select.value;
      try {
        updateItemLocal(id, { status: nextStatus });
        await refreshAll();
        showToast(`Status diubah ke ${STATUS_LABELS[nextStatus]}.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.itemModal.classList.contains('hidden')) closeItemModal();
        if (!el.deleteModal.classList.contains('hidden')) closeDeleteModal();
      } else if (
        e.key === '/' &&
        el.appView &&
        !el.appView.classList.contains('hidden') &&
        el.itemModal.classList.contains('hidden') &&
        el.deleteModal.classList.contains('hidden') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        e.preventDefault();
        el.searchInput.focus();
      }
    });
  }

  async function bootstrapSession() {
    showLoading();
    try {
      await refreshAll();
      showApp();
    } catch (err) {
      showLoadError(
        err.message ||
          'Penyimpanan browser tidak tersedia. Coba buka di mode browser normal.',
      );
    }
  }

  function init() {
    bindEvents();
    bootstrapSession();
  }

  init();
})();
