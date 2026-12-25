(() => {
  const state = {
    user: null,
    authMode: 'login',
    notes: [],
    tags: [],
    activeFilter: 'all', // 'all' | 'pinned' | 'archived' | 'tag:<name>'
    search: '',
    sortBy: 'updated',
    selectMode: false,
    selectedIds: new Set(),
    editingNoteId: null,
    deletingNoteId: null,
  };

  // DOM elements
  const authView = document.getElementById('auth-view');
  const appView = document.getElementById('app-view');
  const toastEl = document.getElementById('toast');

  const tabLogin = document.getElementById('tab-login');
  const tabSignup = document.getElementById('tab-signup');
  const authForm = document.getElementById('auth-form');
  const nameField = document.getElementById('name-field');
  const authName = document.getElementById('auth-name');
  const authEmail = document.getElementById('auth-email');
  const authPassword = document.getElementById('auth-password');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  const authError = document.getElementById('auth-error');
  const authSubmit = document.getElementById('auth-submit');

  const userNameEl = document.getElementById('user-name');
  const accountBtn = document.getElementById('account-btn');
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFileInput = document.getElementById('import-file-input');
  const logoutBtn = document.getElementById('logout-btn');
  const searchInput = document.getElementById('search-input');
  const filterChips = document.getElementById('filter-chips');
  const clearArchivedBtn = document.getElementById('clear-archived-btn');
  const selectModeBtn = document.getElementById('select-mode-btn');
  const bulkBar = document.getElementById('bulk-bar');
  const bulkCount = document.getElementById('bulk-count');
  const bulkPinBtn = document.getElementById('bulk-pin-btn');
  const bulkArchiveBtn = document.getElementById('bulk-archive-btn');
  const bulkDeleteBtn = document.getElementById('bulk-delete-btn');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const densityToggleBtn = document.getElementById('density-toggle-btn');
  const sortSelect = document.getElementById('sort-select');
  const statsBar = document.getElementById('stats-bar');

  const pinnedSection = document.getElementById('pinned-section');
  const pinnedGrid = document.getElementById('pinned-grid');
  const otherSection = document.getElementById('other-section');
  const notesGrid = document.getElementById('notes-grid');
  const emptyState = document.getElementById('empty-state');
  const emptyTitle = document.getElementById('empty-title');
  const emptySubtitle = document.getElementById('empty-subtitle');

  const newNoteBtn = document.getElementById('new-note-btn');
  const shortcutsBtn = document.getElementById('shortcuts-btn');
  const shortcutsDialog = document.getElementById('shortcuts-dialog');
  const shortcutsClose = document.getElementById('shortcuts-close');
  const emptyNewBtn = document.getElementById('empty-new-btn');
  const mobileFab = document.getElementById('mobile-fab');

  const noteDialog = document.getElementById('note-dialog');
  const noteDialogTitle = document.getElementById('note-dialog-title');
  const noteDialogClose = document.getElementById('note-dialog-close');
  const noteCancelBtn = document.getElementById('note-cancel-btn');
  const noteForm = document.getElementById('note-form');
  const noteTitleInput = document.getElementById('note-title');
  const noteTitleCount = document.getElementById('note-title-count');
  const noteContentInput = document.getElementById('note-content');
  const noteContentStats = document.getElementById('note-content-stats');
  const insertChecklistBtn = document.getElementById('insert-checklist-btn');
  const notePreviewToggle = document.getElementById('note-preview-toggle');
  const notePreviewBox = document.getElementById('note-preview-box');
  const noteTagsInput = document.getElementById('note-tags');
  const noteTagSuggestions = document.getElementById('note-tag-suggestions');
  const noteColorPicker = document.getElementById('note-color-picker');
  const notePinnedInput = document.getElementById('note-pinned');
  const noteError = document.getElementById('note-error');

  const readerDialog = document.getElementById('reader-dialog');
  const readerTitle = document.getElementById('reader-title');
  const readerClose = document.getElementById('reader-close');
  const readerTags = document.getElementById('reader-tags');
  const readerBody = document.getElementById('reader-body');
  const readerCopyBtn = document.getElementById('reader-copy-btn');
  const readerPinBtn = document.getElementById('reader-pin-btn');
  const readerEditBtn = document.getElementById('reader-edit-btn');

  const deleteDialog = document.getElementById('delete-dialog');
  const deleteNoteName = document.getElementById('delete-note-name');
  const clearArchivedDialog = document.getElementById('clear-archived-dialog');
  const accountDialog = document.getElementById('account-dialog');
  const accountClose = document.getElementById('account-close');
  const profileForm = document.getElementById('profile-form');
  const profileNameInput = document.getElementById('profile-name');
  const profileError = document.getElementById('profile-error');
  const passwordForm = document.getElementById('password-form');
  const currentPasswordInput = document.getElementById('current-password');
  const newPasswordInput = document.getElementById('new-password');
  const passwordError = document.getElementById('password-error');

  let toastTimer = null;
  let searchTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Request failed.');
    }
    return data;
  }

  // Theme management following two-state color-scheme meta override
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  function getRenderedTheme() {
    let stored = null;
    try {
      stored = localStorage.getItem('color-scheme');
    } catch {
      stored = null;
    }
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    return darkMedia.matches ? 'dark' : 'light';
  }

  function applyTheme(value) {
    colorSchemeMeta.content = value || 'light dark';
  }

  function toggleTheme() {
    const current = getRenderedTheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const system = darkMedia.matches ? 'dark' : 'light';

    try {
      if (target === system) {
        localStorage.removeItem('color-scheme');
        applyTheme('light dark');
      } else {
        localStorage.setItem('color-scheme', target);
        applyTheme(target);
      }
    } catch {
      applyTheme(target);
    }
  }

  document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', toggleTheme);
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      applyTheme(e.newValue || 'light dark');
    }
  });

  // Fallback light-dismiss for browsers without <dialog closedby>
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          dialog.close();
        }
      });
    }
  }

  // Auth UI
  function setAuthMode(mode) {
    state.authMode = mode;
    const isSignup = mode === 'signup';
    tabLogin.classList.toggle('is-active', !isSignup);
    tabLogin.setAttribute('aria-selected', String(!isSignup));
    tabSignup.classList.toggle('is-active', isSignup);
    tabSignup.setAttribute('aria-selected', String(isSignup));
    nameField.hidden = !isSignup;
    authName.required = isSignup;
    authPassword.autocomplete = isSignup ? 'new-password' : 'current-password';
    authSubmit.textContent = isSignup ? 'Create Account' : 'Log In';
    authError.hidden = true;
  }

  tabLogin.addEventListener('click', () => setAuthMode('login'));
  tabSignup.addEventListener('click', () => setAuthMode('signup'));

  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
      const showing = authPassword.type === 'text';
      authPassword.type = showing ? 'password' : 'text';
      togglePasswordBtn.textContent = showing ? 'Show' : 'Hide';
      togglePasswordBtn.setAttribute('aria-pressed', String(!showing));
      togglePasswordBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.hidden = true;

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    if (state.authMode === 'signup' && name.length < 2) {
      authError.textContent = 'Please enter your name (at least 2 characters).';
      authError.hidden = false;
      return;
    }
    if (!email || !email.includes('@')) {
      authError.textContent = 'Please enter a valid email address.';
      authError.hidden = false;
      return;
    }
    if (password.length < 6) {
      authError.textContent = 'Password must be at least 6 characters.';
      authError.hidden = false;
      return;
    }

    authSubmit.disabled = true;
    try {
      const endpoint =
        state.authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        state.authMode === 'signup' ? { name, email, password } : { email, password };
      const data = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      state.user = data.user;
      authForm.reset();
      showAppView();
      await loadNotes();
      showToast(`Welcome, ${state.user.name}!`);
    } catch (err) {
      authError.textContent = err.message;
      authError.hidden = false;
    } finally {
      authSubmit.disabled = false;
    }
  });

  if (accountBtn && accountDialog) {
    accountBtn.addEventListener('click', () => {
      profileNameInput.value = state.user ? state.user.name : '';
      profileError.hidden = true;
      passwordError.hidden = true;
      passwordForm.reset();
      accountDialog.showModal();
    });

    accountClose.addEventListener('click', () => accountDialog.close());

    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      profileError.hidden = true;
      const name = profileNameInput.value.trim();
      if (name.length < 2) {
        profileError.textContent = 'Name must be at least 2 characters.';
        profileError.hidden = false;
        return;
      }
      try {
        const res = await api('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({ name }),
        });
        state.user = res.user;
        userNameEl.textContent = state.user.name;
        showToast('Display name updated.');
      } catch (err) {
        profileError.textContent = err.message;
        profileError.hidden = false;
      }
    });

    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      passwordError.hidden = true;
      const currentPassword = currentPasswordInput.value;
      const newPassword = newPasswordInput.value;
      if (!currentPassword || newPassword.length < 6) {
        passwordError.textContent = 'New password must be at least 6 characters.';
        passwordError.hidden = false;
        return;
      }
      try {
        await api('/api/auth/password', {
          method: 'PUT',
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        passwordForm.reset();
        showToast('Password changed.');
      } catch (err) {
        passwordError.textContent = err.message;
        passwordError.hidden = false;
      }
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      window.location.href = '/api/notes/export';
      showToast('Downloading notes export...');
    });
  }

  if (importBtn && importFileInput) {
    importBtn.addEventListener('click', () => importFileInput.click());
    importFileInput.addEventListener('change', async () => {
      const file = importFileInput.files && importFileInput.files[0];
      importFileInput.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const notes = Array.isArray(parsed) ? parsed : parsed.notes;
        const res = await api('/api/notes/import', {
          method: 'POST',
          body: JSON.stringify({ notes }),
        });
        await loadNotes();
        showToast(res.message || 'Notes imported.');
      } catch (err) {
        showToast(err.message || 'Failed to import JSON file.');
      }
    });
  }

  logoutBtn.addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear client state regardless
    }
    state.user = null;
    state.notes = [];
    state.tags = [];
    state.activeFilter = 'all';
    state.search = '';
    searchInput.value = '';
    showAuthView();
    showToast('Logged out.');
  });

  function showAuthView() {
    appView.hidden = true;
    authView.hidden = false;
  }

  function showAppView() {
    authView.hidden = true;
    appView.hidden = false;
    userNameEl.textContent = state.user ? state.user.name : '';
  }

  // Notes fetching & rendering
  async function loadNotes() {
    const params = new URLSearchParams();
    if (state.search.trim()) {
      params.set('search', state.search.trim());
    }
    if (state.activeFilter === 'pinned') {
      params.set('pinned', 'true');
    } else if (state.activeFilter === 'archived') {
      params.set('archived', 'true');
    } else if (state.activeFilter === 'untagged') {
      params.set('untagged', 'true');
    } else if (state.activeFilter.startsWith('tag:')) {
      params.set('tag', state.activeFilter.slice(4));
    }

    const query = params.toString();
    const [data, statsData] = await Promise.all([
      api(`/api/notes${query ? `?${query}` : ''}`),
      api('/api/notes/stats').catch(() => null),
    ]);
    state.notes = data.notes || [];
    state.tags = data.tags || [];
    renderStats(statsData && statsData.stats ? statsData.stats : null);
    renderFilterChips();
    renderNotes();
    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !state.search.trim() && state.activeFilter === 'all';
    }
    if (clearArchivedBtn) {
      clearArchivedBtn.hidden =
        state.activeFilter !== 'archived' || state.notes.length === 0;
    }
  }

  function renderStats(stats) {
    if (!statsBar) return;
    if (!stats) {
      statsBar.hidden = true;
      return;
    }
    statsBar.innerHTML = '';
    const items = [
      `${stats.active} Active`,
      `${stats.pinned} Pinned`,
      `${stats.archived} Archived`,
      `${stats.tagsCount} ${stats.tagsCount === 1 ? 'Tag' : 'Tags'}`,
    ];
    for (const label of items) {
      const span = document.createElement('span');
      span.className = 'stat-pill';
      span.textContent = label;
      statsBar.appendChild(span);
    }
    statsBar.hidden = false;
  }

  function renderFilterChips() {
    filterChips.innerHTML = '';

    const createChip = (label, filterKey) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip${state.activeFilter === filterKey ? ' is-active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        state.activeFilter = filterKey;
        loadNotes().catch((err) => showToast(err.message));
      });
      return btn;
    };

    filterChips.appendChild(createChip('All Notes', 'all'));
    filterChips.appendChild(createChip('Pinned', 'pinned'));
    filterChips.appendChild(createChip('Untagged', 'untagged'));
    filterChips.appendChild(createChip('Archived', 'archived'));

    for (const tag of state.tags) {
      filterChips.appendChild(createChip(`#${tag}`, `tag:${tag}`));
    }
  }

  function formatDate(iso) {
    try {
      const date = new Date(iso);
      const diffMs = Date.now() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin < 1) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return `${diffHr}h ago`;
      const diffDays = Math.floor(diffHr / 24);
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  }

  function createNoteCard(note) {
    const isSelected = state.selectMode && state.selectedIds.has(note._id);
    const card = document.createElement('article');
    card.className = `note-card${note.pinned ? ' is-pinned' : ''}${isSelected ? ' is-selected' : ''}`;
    if (note.color && note.color !== 'default') {
      card.dataset.color = note.color;
    }

    const head = document.createElement('div');
    head.className = 'note-card-head';

    if (state.selectMode) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'select-checkbox';
      cb.checked = isSelected;
      cb.setAttribute('aria-label', `Select ${note.title}`);
      cb.addEventListener('change', () => {
        if (cb.checked) state.selectedIds.add(note._id);
        else state.selectedIds.delete(note._id);
        card.classList.toggle('is-selected', cb.checked);
        updateBulkBar();
      });
      head.appendChild(cb);
    }

    const title = document.createElement('h3');
    title.className = 'note-title';
    title.textContent = note.title;
    title.addEventListener('click', () => openReaderDialog(note));

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = `pin-btn${note.pinned ? ' is-pinned' : ''}`;
    pinBtn.setAttribute('aria-label', note.pinned ? 'Unpin note' : 'Pin note');
    pinBtn.title = note.pinned ? 'Unpin note' : 'Pin note';
    pinBtn.textContent = note.pinned ? '★' : '☆';
    pinBtn.addEventListener('click', () => togglePin(note));

    head.append(title, pinBtn);
    card.appendChild(head);

    if (note.content) {
      const content = document.createElement('p');
      content.className = 'note-content';
      content.textContent = note.content;
      content.addEventListener('click', () => openReaderDialog(note));
      card.appendChild(content);
    }

    if (Array.isArray(note.tags) && note.tags.length > 0) {
      const tagsWrap = document.createElement('div');
      tagsWrap.className = 'note-tags';
      for (const tag of note.tags) {
        const tagBtn = document.createElement('button');
        tagBtn.type = 'button';
        tagBtn.className = 'tag-pill';
        tagBtn.textContent = `#${tag}`;
        tagBtn.addEventListener('click', () => {
          state.activeFilter = `tag:${tag}`;
          loadNotes().catch((err) => showToast(err.message));
        });
        tagsWrap.appendChild(tagBtn);
      }
      card.appendChild(tagsWrap);
    }

    const foot = document.createElement('div');
    foot.className = 'note-card-foot';

    const date = document.createElement('span');
    date.className = 'note-date';
    date.textContent = formatDate(note.updatedAt);
    if (note.updatedAt) {
      date.title = `Updated ${new Date(note.updatedAt).toLocaleString()}`;
    }

    const actions = document.createElement('div');
    actions.className = 'note-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => openNoteDialog(note));

    const copyTextBtn = document.createElement('button');
    copyTextBtn.type = 'button';
    copyTextBtn.className = 'btn btn-ghost btn-sm';
    copyTextBtn.textContent = 'Clipboard';
    copyTextBtn.title = 'Copy note text to clipboard';
    copyTextBtn.addEventListener('click', () => copyNoteToClipboard(note));

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'btn btn-ghost btn-sm';
    dupBtn.textContent = 'Duplicate';
    dupBtn.title = 'Duplicate note';
    dupBtn.addEventListener('click', () => duplicateNote(note));

    const arcBtn = document.createElement('button');
    arcBtn.type = 'button';
    arcBtn.className = 'btn btn-ghost btn-sm';
    arcBtn.textContent = note.archived ? 'Restore' : 'Archive';
    arcBtn.addEventListener('click', () => toggleArchive(note));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-ghost btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => openDeleteDialog(note));

    actions.append(editBtn, copyTextBtn, dupBtn, arcBtn, delBtn);
    foot.append(date, actions);
    card.appendChild(foot);

    return card;
  }

  function sortNoteList(list) {
    const copy = [...list];
    if (state.sortBy === 'title') {
      copy.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (state.sortBy === 'created') {
      copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else {
      copy.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }
    return copy;
  }

  function renderNotes() {
    pinnedGrid.innerHTML = '';
    notesGrid.innerHTML = '';

    const pinned = sortNoteList(state.notes.filter((n) => n.pinned));
    const regular = sortNoteList(state.notes.filter((n) => !n.pinned));

    for (const note of pinned) {
      pinnedGrid.appendChild(createNoteCard(note));
    }
    for (const note of regular) {
      notesGrid.appendChild(createNoteCard(note));
    }

    pinnedSection.hidden = pinned.length === 0;
    otherSection.hidden = regular.length === 0;

    const isEmpty = state.notes.length === 0;
    emptyState.hidden = !isEmpty;
    if (isEmpty) {
      const hasFilter = state.search.trim() || state.activeFilter !== 'all';
      emptyTitle.textContent = hasFilter ? 'No matching notes' : 'No notes yet';
      emptySubtitle.textContent = hasFilter
        ? 'Try clearing your search or switching tag filters.'
        : 'Create your first study note to get started.';
    }
  }

  async function copyNoteToClipboard(note) {
    const text = note.content ? `${note.title}\n\n${note.content}` : note.title;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied note text to clipboard.');
    } catch {
      showToast('Clipboard access unavailable.');
    }
  }

  async function duplicateNote(note) {
    try {
      await api(`/api/notes/${note._id}/duplicate`, { method: 'POST' });
      await loadNotes();
      showToast('Note duplicated.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function toggleArchive(note) {
    try {
      await api(`/api/notes/${note._id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: !note.archived }),
      });
      await loadNotes();
      showToast(note.archived ? 'Note restored.' : 'Note archived.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function togglePin(note) {
    try {
      await api(`/api/notes/${note._id}/pin`, {
        method: 'PATCH',
        body: JSON.stringify({ pinned: !note.pinned }),
      });
      await loadNotes();
      showToast(note.pinned ? 'Note unpinned.' : 'Note pinned.');
    } catch (err) {
      showToast(err.message);
    }
  }

  function updateTitleCounter() {
    if (noteTitleCount) {
      noteTitleCount.textContent = `${noteTitleInput.value.length} / 150`;
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineMarkdown(escaped) {
    return escaped
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }

  function renderMarkdownHtml(raw, interactiveChecklists = false) {
    const lines = (raw || '').split('\n');
    const out = [];
    let listType = null; // 'ul' | 'checklist'

    const closeList = () => {
      if (listType) {
        out.push('</ul>');
        listType = null;
      }
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      const checkMatch = trimmed.match(/^-\s+\[([ xX])\]\s*(.*)$/);
      if (checkMatch) {
        if (listType !== 'checklist') {
          closeList();
          out.push('<ul class="checklist">');
          listType = 'checklist';
        }
        const checked = checkMatch[1].toLowerCase() === 'x';
        const label = formatInlineMarkdown(escapeHtml(checkMatch[2]));
        const disabledAttr = interactiveChecklists ? '' : ' disabled';
        out.push(
          `<li class="checklist-item${checked ? ' is-done' : ''}"><input type="checkbox" data-line-index="${idx}"${checked ? ' checked' : ''}${disabledAttr}><span>${label}</span></li>`
        );
        return;
      }
      if (/^[-*]\s+/.test(trimmed)) {
        if (listType !== 'ul') {
          closeList();
          out.push('<ul>');
          listType = 'ul';
        }
        const item = formatInlineMarkdown(escapeHtml(trimmed.replace(/^[-*]\s+/, '')));
        out.push(`<li>${item}</li>`);
        return;
      }
      closeList();
      if (/^#{1,3}\s+/.test(trimmed)) {
        const level = Math.min(3, trimmed.match(/^#+/)[0].length);
        const text = formatInlineMarkdown(escapeHtml(trimmed.replace(/^#{1,3}\s+/, '')));
        out.push(`<h${level}>${text}</h${level}>`);
      } else if (trimmed === '') {
        out.push('<br>');
      } else {
        out.push(`<p>${formatInlineMarkdown(escapeHtml(line))}</p>`);
      }
    });
    closeList();
    return out.join('') || '<p class="field-hint">Nothing to preview yet.</p>';
  }

  let isPreviewMode = false;

  function setPreviewMode(enabled) {
    isPreviewMode = Boolean(enabled);
    if (!notePreviewBox || !notePreviewToggle) return;
    noteContentInput.hidden = isPreviewMode;
    notePreviewBox.hidden = !isPreviewMode;
    notePreviewToggle.textContent = isPreviewMode ? 'Edit' : 'Preview';
    if (isPreviewMode) {
      notePreviewBox.innerHTML = renderMarkdownHtml(noteContentInput.value);
    }
  }

  if (notePreviewToggle) {
    notePreviewToggle.addEventListener('click', () => {
      setPreviewMode(!isPreviewMode);
    });
  }

  if (insertChecklistBtn) {
    insertChecklistBtn.addEventListener('click', () => {
      if (isPreviewMode) setPreviewMode(false);
      const val = noteContentInput.value;
      const prefix = val && !val.endsWith('\n') ? '\n' : '';
      noteContentInput.value = `${val}${prefix}- [ ] `;
      noteContentInput.focus();
      updateContentStats();
    });
  }

  function updateContentStats() {
    if (!noteContentStats) return;
    const text = noteContentInput.value;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    noteContentStats.textContent = `${words} ${words === 1 ? 'word' : 'words'} · ${text.length} chars`;
  }

  noteTitleInput.addEventListener('input', updateTitleCounter);
  noteContentInput.addEventListener('input', updateContentStats);

  let selectedNoteColor = 'default';
  let initialNoteSnapshot = '';

  function getNoteSnapshot() {
    return JSON.stringify({
      title: noteTitleInput.value,
      content: noteContentInput.value,
      tags: noteTagsInput.value,
      pinned: notePinnedInput.checked,
      color: selectedNoteColor,
    });
  }

  function isNoteDirty() {
    return getNoteSnapshot() !== initialNoteSnapshot;
  }

  function tryCloseNoteDialog() {
    if (isNoteDirty()) {
      const ok = window.confirm('Discard unsaved changes to this note?');
      if (!ok) return false;
    }
    noteDialog.close();
    return true;
  }

  function setSelectedColor(color) {
    selectedNoteColor = color || 'default';
    if (!noteColorPicker) return;
    noteColorPicker.querySelectorAll('.color-swatch').forEach((btn) => {
      const isMatch = btn.dataset.color === selectedNoteColor;
      btn.classList.toggle('is-selected', isMatch);
      btn.setAttribute('aria-checked', String(isMatch));
    });
  }

  if (noteColorPicker) {
    noteColorPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.color-swatch');
      if (btn) {
        setSelectedColor(btn.dataset.color);
      }
    });
  }

  let activeReaderNote = null;

  function openReaderDialog(note) {
    if (!readerDialog) return;
    activeReaderNote = note;
    readerTitle.textContent = note.title;
    readerTags.innerHTML = '';
    if (Array.isArray(note.tags)) {
      for (const tag of note.tags) {
        const span = document.createElement('span');
        span.className = 'tag-pill';
        span.textContent = `#${tag}`;
        readerTags.appendChild(span);
      }
    }
    readerBody.innerHTML = renderMarkdownHtml(note.content || '', true);
    readerPinBtn.textContent = note.pinned ? 'Unpin' : 'Pin';
    readerDialog.showModal();
  }

  if (readerBody) {
    readerBody.addEventListener('change', async (e) => {
      const checkbox = e.target.closest('input[type="checkbox"][data-line-index]');
      if (!checkbox || !activeReaderNote) return;
      const idx = Number(checkbox.dataset.lineIndex);
      const lines = (activeReaderNote.content || '').split('\n');
      if (lines[idx] === undefined) return;
      lines[idx] = lines[idx].replace(
        /^(\s*-\s+\[)[ xX](\])/,
        `$1${checkbox.checked ? 'x' : ' '}$2`
      );
      const updatedContent = lines.join('\n');
      try {
        const res = await api(`/api/notes/${activeReaderNote._id}`, {
          method: 'PUT',
          body: JSON.stringify({ content: updatedContent }),
        });
        activeReaderNote = res.note;
        readerBody.innerHTML = renderMarkdownHtml(activeReaderNote.content || '', true);
        await loadNotes();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  if (readerClose) {
    readerClose.addEventListener('click', () => readerDialog.close());
  }
  if (readerCopyBtn) {
    readerCopyBtn.addEventListener('click', () => {
      if (activeReaderNote) copyNoteToClipboard(activeReaderNote);
    });
  }
  if (readerPinBtn) {
    readerPinBtn.addEventListener('click', async () => {
      if (!activeReaderNote) return;
      await togglePin(activeReaderNote);
      readerDialog.close();
    });
  }
  if (readerEditBtn) {
    readerEditBtn.addEventListener('click', () => {
      const note = activeReaderNote;
      readerDialog.close();
      if (note) openNoteDialog(note);
    });
  }

  function renderTagSuggestions() {
    if (!noteTagSuggestions) return;
    noteTagSuggestions.innerHTML = '';
    const current = new Set(
      noteTagsInput.value
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
    );
    const suggestions = state.tags.filter((t) => !current.has(t)).slice(0, 8);
    for (const tag of suggestions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill';
      btn.textContent = `+ #${tag}`;
      btn.addEventListener('click', () => {
        const existing = noteTagsInput.value
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        existing.push(tag);
        noteTagsInput.value = existing.join(', ');
        renderTagSuggestions();
      });
      noteTagSuggestions.appendChild(btn);
    }
  }

  noteTagsInput.addEventListener('input', renderTagSuggestions);

  // Note modal
  function openNoteDialog(note = null) {
    state.editingNoteId = note ? note._id : null;
    noteDialogTitle.textContent = note ? 'Edit Note' : 'New Note';
    noteTitleInput.value = note ? note.title : '';
    updateTitleCounter();
    noteContentInput.value = note ? note.content || '' : '';
    updateContentStats();
    setPreviewMode(false);
    noteTagsInput.value =
      note && Array.isArray(note.tags) ? note.tags.join(', ') : '';
    renderTagSuggestions();
    setSelectedColor(note && note.color ? note.color : 'default');
    notePinnedInput.checked = Boolean(note && note.pinned);
    noteError.hidden = true;
    initialNoteSnapshot = getNoteSnapshot();
    noteDialog.showModal();
  }

  newNoteBtn.addEventListener('click', () => openNoteDialog());
  emptyNewBtn.addEventListener('click', () => openNoteDialog());
  mobileFab.addEventListener('click', () => openNoteDialog());
  noteDialogClose.addEventListener('click', tryCloseNoteDialog);
  noteCancelBtn.addEventListener('click', tryCloseNoteDialog);

  noteDialog.addEventListener('cancel', (e) => {
    if (isNoteDirty() && !window.confirm('Discard unsaved changes to this note?')) {
      e.preventDefault();
    }
  });

  noteForm.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      noteForm.requestSubmit();
    }
  });

  noteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    noteError.hidden = true;

    const title = noteTitleInput.value.trim();
    const content = noteContentInput.value.trim();
    const tags = noteTagsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const pinned = notePinnedInput.checked;

    if (!title) {
      noteError.textContent = 'Please enter a note title.';
      noteError.hidden = false;
      noteTitleInput.focus();
      return;
    }

    try {
      if (state.editingNoteId) {
        await api(`/api/notes/${state.editingNoteId}`, {
          method: 'PUT',
          body: JSON.stringify({ title, content, tags, pinned, color: selectedNoteColor }),
        });
        showToast('Note updated.');
      } else {
        await api('/api/notes', {
          method: 'POST',
          body: JSON.stringify({ title, content, tags, pinned, color: selectedNoteColor }),
        });
        showToast('Note created.');
      }
      noteDialog.close();
      await loadNotes();
    } catch (err) {
      noteError.textContent = err.message;
      noteError.hidden = false;
    }
  });

  // Delete modal
  function openDeleteDialog(note) {
    state.deletingNoteId = note._id;
    deleteNoteName.textContent = note.title;
    deleteDialog.showModal();
  }

  deleteDialog.addEventListener('close', async () => {
    const action = deleteDialog.returnValue;
    deleteDialog.returnValue = '';

    if (action === 'delete' && state.deletingNoteId) {
      const id = state.deletingNoteId;
      state.deletingNoteId = null;
      try {
        await api(`/api/notes/${id}`, { method: 'DELETE' });
        await loadNotes();
        showToast('Note deleted.');
      } catch (err) {
        showToast(err.message);
      }
    } else {
      state.deletingNoteId = null;
    }
  });

  // Search debounce
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value;
      loadNotes().catch((err) => showToast(err.message));
    }, 220);
  });

  function updateBulkBar() {
    if (!bulkBar || !bulkCount) return;
    bulkBar.hidden = !state.selectMode;
    bulkCount.textContent = `${state.selectedIds.size} selected`;
  }

  if (selectModeBtn) {
    selectModeBtn.addEventListener('click', () => {
      state.selectMode = !state.selectMode;
      state.selectedIds.clear();
      selectModeBtn.setAttribute('aria-pressed', String(state.selectMode));
      selectModeBtn.textContent = state.selectMode ? 'Done' : 'Select';
      updateBulkBar();
      renderNotes();
    });
  }

  async function runBulkAction(action) {
    const ids = Array.from(state.selectedIds);
    if (ids.length === 0) {
      showToast('Select at least one note first.');
      return;
    }
    if (action === 'delete' && !window.confirm(`Delete ${ids.length} selected note(s)?`)) {
      return;
    }
    try {
      await Promise.all(
        ids.map((id) => {
          if (action === 'pin') {
            return api(`/api/notes/${id}/pin`, {
              method: 'PATCH',
              body: JSON.stringify({ pinned: true }),
            });
          }
          if (action === 'archive') {
            return api(`/api/notes/${id}/archive`, {
              method: 'PATCH',
              body: JSON.stringify({ archived: true }),
            });
          }
          return api(`/api/notes/${id}`, { method: 'DELETE' });
        })
      );
      state.selectedIds.clear();
      state.selectMode = false;
      if (selectModeBtn) {
        selectModeBtn.setAttribute('aria-pressed', 'false');
        selectModeBtn.textContent = 'Select';
      }
      updateBulkBar();
      await loadNotes();
      showToast(`Updated ${ids.length} note(s).`);
    } catch (err) {
      showToast(err.message);
    }
  }

  if (bulkPinBtn) bulkPinBtn.addEventListener('click', () => runBulkAction('pin'));
  if (bulkArchiveBtn) bulkArchiveBtn.addEventListener('click', () => runBulkAction('archive'));
  if (bulkDeleteBtn) bulkDeleteBtn.addEventListener('click', () => runBulkAction('delete'));

  if (clearArchivedBtn && clearArchivedDialog) {
    clearArchivedBtn.addEventListener('click', () => {
      clearArchivedDialog.showModal();
    });

    clearArchivedDialog.addEventListener('close', async () => {
      const action = clearArchivedDialog.returnValue;
      clearArchivedDialog.returnValue = '';
      if (action === 'clear') {
        try {
          const res = await api('/api/notes/archived', { method: 'DELETE' });
          await loadNotes();
          showToast(res.message || 'Archived notes cleared.');
        } catch (err) {
          showToast(err.message);
        }
      }
    });
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      state.search = '';
      state.activeFilter = 'all';
      searchInput.value = '';
      loadNotes().catch((err) => showToast(err.message));
    });
  }

  if (densityToggleBtn) {
    const applyDensity = (compact) => {
      document.body.classList.toggle('is-compact', compact);
      densityToggleBtn.textContent = compact ? 'Comfortable' : 'Compact';
      densityToggleBtn.setAttribute('aria-pressed', String(compact));
    };
    let isCompact = false;
    try {
      isCompact = localStorage.getItem('notes-density') === 'compact';
    } catch {
      isCompact = false;
    }
    applyDensity(isCompact);
    densityToggleBtn.addEventListener('click', () => {
      isCompact = !isCompact;
      try {
        localStorage.setItem('notes-density', isCompact ? 'compact' : 'comfortable');
      } catch {
        // Ignore storage errors
      }
      applyDensity(isCompact);
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sortBy = sortSelect.value;
      renderNotes();
    });
  }

  if (shortcutsBtn && shortcutsDialog) {
    shortcutsBtn.addEventListener('click', () => shortcutsDialog.showModal());
    shortcutsClose.addEventListener('click', () => shortcutsDialog.close());
  }

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (!state.user) return;
    if (document.querySelector('dialog[open]')) return;
    const tag = (e.target && e.target.tagName) || '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      openNoteDialog();
    } else if (e.key === '/') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === '?' && shortcutsDialog) {
      e.preventDefault();
      shortcutsDialog.showModal();
    }
  });

  // Bootstrap session
  async function init() {
    try {
      const data = await api('/api/auth/me');
      state.user = data.user;
      showAppView();
      await loadNotes();
    } catch {
      showAuthView();
    }
  }

  init();
})();
