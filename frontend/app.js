(() => {
  const {
    PROJECTION_NOTES,
    escapeHtml,
    formatDate,
    retriggerAnimation,
    showMessage,
    apiRequest,
    syncCurrentUser,
    getCurrentUser,
    setDrawerOpen,
    initAuthUI,
    initScrollEffects,
    initEditorialQuotesAndFacts,
    attachTiltAndSpotlight,
  } = window.CiniCore;

  let movies = [];
  let shows = [];
  let bookings = [];
  let selectedGenre = null;
  let selectedMovieId = null;
  let selectedShowId = null;
  let lastPreviewShowId = null;
  let lastTotalText = 'INR 0.00';
  let isTerminalInView = false;
  let appliedInitialQueryParam = false;

  // DOM elements
  const statsBadge = document.getElementById('stats-badge');
  const heroLiveText = document.getElementById('hero-live-text');
  const manageDrawer = document.getElementById('manage-drawer');
  const toggleManageBtn = document.getElementById('toggle-manage-btn');
  const showAllMoviesBtn = document.getElementById('show-all-movies-btn');

  const genreFilterBar = document.getElementById('genre-filter-bar');
  const moviesGrid = document.getElementById('movies-grid');
  const showsList = document.getElementById('shows-list');
  const bookingsList = document.getElementById('bookings-list');
  const showsCountLabel = document.getElementById('shows-count-label');
  const bookingsCountLabel = document.getElementById('bookings-count-label');

  const showMovieSelect = document.getElementById('show-movie');
  const ticketAside = document.getElementById('ticket-aside');
  const ticketTerminal = document.getElementById('ticket-terminal');
  const selectedShowPreview = document.getElementById('selected-show-preview');
  const terminalCuratorNote = document.getElementById('terminal-curator-note');
  const terminalNoteText = document.getElementById('terminal-note-text');
  const seatsInput = document.getElementById('seats-booked');
  const totalPriceEl = document.getElementById('total-price');
  const bookSubmitBtn = document.getElementById('book-submit-btn');

  const mobileReserveDock = document.getElementById('mobile-reserve-dock');
  const dockTitle = document.getElementById('dock-title');
  const dockSub = document.getElementById('dock-sub');

  const authUI = initAuthUI({
    onAuthChange: async (user) => {
      renderManageAccess(user);
      if (user) {
        await loadAllData();
      } else {
        bookings = [];
        renderStats();
        renderBookings();
      }
    },
  });

  function renderManageAccess(user) {
    const isLoggedIn = Boolean(user);
    toggleManageBtn?.classList.toggle('hidden', !isLoggedIn);
    if (!isLoggedIn) {
      setDrawerOpen(manageDrawer, toggleManageBtn, false);
    }
  }

  function getMovieById(id) {
    return movies.find((m) => m.id === id);
  }

  function getShowById(id) {
    return shows.find((s) => s.id === id);
  }

  function renderStats() {
    const user = getCurrentUser();
    if (statsBadge) {
      statsBadge.textContent = user
        ? `${movies.length} FILMS · ${shows.length} SHOWS · ${bookings.length} BOOKINGS`
        : `${movies.length} FILMS · ${shows.length} SHOWS`;
    }
    if (heroLiveText) {
      heroLiveText.textContent =
        shows.length > 0
          ? `${shows.length} LIVE SCREENING${shows.length === 1 ? '' : 'S'}`
          : 'NOW CURATING';
    }
  }

  function renderMovieSelect() {
    if (!showMovieSelect) return;
    if (movies.length === 0) {
      showMovieSelect.innerHTML = '<option value="">Add a film first</option>';
      return;
    }
    showMovieSelect.innerHTML = movies
      .map((m) => `<option value="${m.id}">${escapeHtml(m.title)}</option>`)
      .join('');
  }

  function renderGenreBar() {
    if (!genreFilterBar) return;
    const genres = [...new Set(movies.map((m) => m.genre).filter(Boolean))];
    if (genres.length <= 1) {
      genreFilterBar.innerHTML = '';
      genreFilterBar.classList.add('hidden');
      return;
    }

    genreFilterBar.classList.remove('hidden');
    const pills = ['ALL', ...genres];
    genreFilterBar.innerHTML = pills
      .map((genre) => {
        const isAll = genre === 'ALL';
        const isActive = isAll ? selectedGenre === null : selectedGenre === genre;
        return `
          <button class="genre-pill ${isActive ? 'is-active' : ''}" type="button" data-genre="${isAll ? '' : escapeHtml(genre)}">
            ${escapeHtml(genre)}
          </button>
        `;
      })
      .join('');
  }

  function getVisibleMovies() {
    return selectedGenre ? movies.filter((m) => m.genre === selectedGenre) : movies;
  }

  function renderMovies(animate = true) {
    const visibleMovies = getVisibleMovies();
    showAllMoviesBtn?.classList.toggle(
      'hidden',
      selectedMovieId === null && selectedGenre === null
    );

    if (visibleMovies.length === 0) {
      moviesGrid.innerHTML =
        '<div class="empty-state">No films curated yet. Sign in and select Manage Catalog above.</div>';
      return;
    }

    moviesGrid.innerHTML = visibleMovies
      .map((movie, index) => {
        const isActive = movie.id === selectedMovieId;
        return `
          <article class="movie-card ${isActive ? 'active' : ''} ${animate ? '' : 'no-entrance'}" data-movie-id="${movie.id}" style="--i: ${Math.min(index, 8)}">
            <div class="movie-card-top">
              <div class="movie-title">${escapeHtml(movie.title)}</div>
              <span class="movie-arrow" aria-hidden="true">&rarr;</span>
            </div>
            <div class="tag-row">
              <span>${escapeHtml(movie.genre)}</span>
              <span class="tag-sep">/</span>
              <span>${escapeHtml(movie.language)}</span>
              <span class="tag-sep">/</span>
              <span>${movie.duration_minutes} MIN</span>
            </div>
            ${movie.description ? `<p class="muted">${escapeHtml(movie.description)}</p>` : ''}
          </article>
        `;
      })
      .join('');
  }

  function updateActiveMovieCards() {
    showAllMoviesBtn?.classList.toggle(
      'hidden',
      selectedMovieId === null && selectedGenre === null
    );
    moviesGrid.querySelectorAll('.movie-card').forEach((card) => {
      const id = Number(card.dataset.movieId);
      card.classList.toggle('active', id === selectedMovieId);
    });
  }

  function renderShows(animate = true) {
    let filteredShows = shows;
    if (selectedMovieId) {
      filteredShows = shows.filter((s) => s.movie === selectedMovieId);
    } else if (selectedGenre) {
      const genreMovieIds = new Set(getVisibleMovies().map((m) => m.id));
      filteredShows = shows.filter((s) => genreMovieIds.has(s.movie));
    }

    if (showsCountLabel) {
      showsCountLabel.textContent = `${filteredShows.length} AVAILABLE`;
    }

    if (filteredShows.length === 0) {
      showsList.innerHTML =
        '<div class="empty-state">No screenings available for this selection.</div>';
      return;
    }

    showsList.innerHTML = filteredShows
      .map((show, index) => {
        const movie = getMovieById(show.movie);
        const isActive = show.id === selectedShowId;
        const soldOut = show.available_seats <= 0;
        return `
          <article class="show-card ${isActive ? 'active' : ''} ${soldOut ? 'sold-out' : ''} ${animate ? '' : 'no-entrance'}" data-show-id="${show.id}" style="--i: ${Math.min(index, 10)}">
            <div class="show-meta">
              <span class="show-movie">${escapeHtml(movie ? movie.title : `Film #${show.movie}`)}</span>
              <span class="muted">${escapeHtml(show.theatre_name)} &middot; ${formatDate(show.show_time)}</span>
            </div>
            <div class="show-right">
              <div class="show-price">INR ${Number(show.price).toFixed(2)}</div>
              <div class="show-seats">${soldOut ? 'SOLD OUT' : `${show.available_seats} / ${show.total_seats} SEATS`}</div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function updateActiveShowCards() {
    showsList.querySelectorAll('.show-card').forEach((card) => {
      const id = Number(card.dataset.showId);
      card.classList.toggle('active', id === selectedShowId);
    });
  }

  function updateMobileDock() {
    if (!mobileReserveDock) return;
    const show = getShowById(selectedShowId);
    const shouldShow = Boolean(show) && show.available_seats > 0 && !isTerminalInView;
    mobileReserveDock.classList.toggle('is-visible', shouldShow);
    if (show) {
      const movie = getMovieById(show.movie);
      dockTitle.textContent = movie ? movie.title : `Film #${show.movie}`;
      dockSub.textContent = `${show.theatre_name} · ${totalPriceEl.textContent}`;
    }
  }

  function updateTerminalCuratorNote(movie) {
    if (!terminalCuratorNote || !terminalNoteText) return;
    const note = movie
      ? PROJECTION_NOTES[(movie.id || movie.title.length) % PROJECTION_NOTES.length]
      : PROJECTION_NOTES[0];
    if (terminalNoteText.textContent === note) return;
    terminalCuratorNote.classList.add('is-swapping');
    setTimeout(() => {
      terminalNoteText.textContent = note;
      terminalCuratorNote.classList.remove('is-swapping');
    }, 180);
  }

  function renderTerminal() {
    const show = getShowById(selectedShowId);
    if (!show) {
      selectedShowPreview.innerHTML =
        '<p class="muted">Select a screening from step 02 to begin.</p>';
      totalPriceEl.textContent = 'INR 0.00';
      lastPreviewShowId = null;
      lastTotalText = 'INR 0.00';
      bookSubmitBtn.disabled = true;
      updateTerminalCuratorNote(null);
      updateMobileDock();
      return;
    }

    const movie = getMovieById(show.movie);
    const seats = Math.max(1, Number(seatsInput.value) || 1);
    const total = seats * Number(show.price);
    const totalText = `INR ${total.toFixed(2)}`;
    const occupancyPct =
      show.total_seats > 0
        ? Math.max(0, Math.min(100, (show.available_seats / show.total_seats) * 100))
        : 0;

    selectedShowPreview.innerHTML = `
      <strong>${escapeHtml(movie ? movie.title : `Film #${show.movie}`)}</strong>
      <span>${escapeHtml(show.theatre_name)} &middot; ${formatDate(show.show_time)}</span><br />
      <span class="muted">${show.available_seats} of ${show.total_seats} seats open &middot; INR ${Number(show.price).toFixed(2)}</span>
      <div class="seat-meter" aria-hidden="true">
        <div class="seat-meter-fill" style="width: ${occupancyPct.toFixed(1)}%"></div>
      </div>
    `;

    if (lastPreviewShowId !== show.id) {
      retriggerAnimation(selectedShowPreview, 'is-updated');
      lastPreviewShowId = show.id;
    }

    totalPriceEl.textContent = totalText;
    if (lastTotalText !== totalText) {
      retriggerAnimation(totalPriceEl, 'is-pulsing');
      lastTotalText = totalText;
    }

    bookSubmitBtn.disabled = show.available_seats <= 0;
    updateTerminalCuratorNote(movie);
    updateMobileDock();
  }

  function renderBookings() {
    const user = getCurrentUser();
    if (!user) {
      if (bookingsCountLabel) bookingsCountLabel.textContent = 'LOCKED';
      bookingsList.innerHTML =
        '<div class="empty-state">Sign in above to view and manage your reservations.</div>';
      return;
    }

    if (bookingsCountLabel) bookingsCountLabel.textContent = `${bookings.length} ACTIVE`;

    if (bookings.length === 0) {
      bookingsList.innerHTML = '<div class="empty-state">No reservations recorded yet.</div>';
      return;
    }

    bookingsList.innerHTML = bookings
      .slice()
      .reverse()
      .map((booking, index) => {
        const show = getShowById(booking.show);
        const movie = show ? getMovieById(show.movie) : null;
        const title = movie ? movie.title : `Show #${booking.show}`;
        return `
          <div class="booking-row" style="--i: ${Math.min(index, 10)}">
            <div class="booking-info">
              <span class="booking-title">#${booking.id} &mdash; ${escapeHtml(booking.customer_name)} (${booking.seats_booked} ${booking.seats_booked === 1 ? 'SEAT' : 'SEATS'})</span>
              <span class="booking-sub">${escapeHtml(title)} &middot; ${escapeHtml(booking.customer_phone)} &middot; INR ${Number(booking.total_price).toFixed(2)}</span>
            </div>
            <button class="btn btn-outline cancel-booking-btn" data-booking-id="${booking.id}" type="button">
              CANCEL
            </button>
          </div>
        `;
      })
      .join('');
  }

  async function loadAllData() {
    try {
      const user = await syncCurrentUser();
      authUI.renderAuthHeader();
      renderManageAccess(user);

      const requests = [
        apiRequest('/movies/', { skipAuth: true }),
        apiRequest('/shows/', { skipAuth: true }),
      ];
      if (user) {
        requests.push(apiRequest('/bookings/'));
      }

      const [moviesData, showsData, bookingsData = []] = await Promise.all(requests);
      movies = moviesData;
      shows = showsData;
      bookings = bookingsData;

      if (!appliedInitialQueryParam) {
        appliedInitialQueryParam = true;
        const movieParam = Number(new URLSearchParams(window.location.search).get('movie'));
        if (movieParam && getMovieById(movieParam)) {
          selectedMovieId = movieParam;
        }
      }

      if (selectedShowId && !getShowById(selectedShowId)) {
        selectedShowId = null;
      }
      if (selectedGenre && !movies.some((m) => m.genre === selectedGenre)) {
        selectedGenre = null;
      }

      renderStats();
      renderMovieSelect();
      renderGenreBar();
      renderMovies();
      renderShows();
      renderTerminal();
      renderBookings();
    } catch (err) {
      showMessage(`API ERROR: ${err.message}`, true);
    }
  }

  // Event Listeners
  toggleManageBtn?.addEventListener('click', () => {
    const isOpen = !manageDrawer.classList.contains('is-open');
    setDrawerOpen(manageDrawer, toggleManageBtn, isOpen);
  });

  genreFilterBar?.addEventListener('click', (e) => {
    const pill = e.target.closest('.genre-pill');
    if (!pill) return;
    selectedGenre = pill.dataset.genre || null;
    if (selectedMovieId) {
      const movie = getMovieById(selectedMovieId);
      if (!movie || (selectedGenre && movie.genre !== selectedGenre)) {
        selectedMovieId = null;
      }
    }
    renderGenreBar();
    renderMovies();
    renderShows();
  });

  showAllMoviesBtn?.addEventListener('click', () => {
    selectedMovieId = null;
    selectedGenre = null;
    renderGenreBar();
    renderMovies(false);
    renderShows();
  });

  moviesGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('.movie-card');
    if (!card) return;
    const id = Number(card.dataset.movieId);
    selectedMovieId = selectedMovieId === id ? null : id;
    updateActiveMovieCards();
    renderShows();
  });

  showsList?.addEventListener('click', (e) => {
    const card = e.target.closest('.show-card');
    if (!card || card.classList.contains('sold-out')) return;
    selectedShowId = Number(card.dataset.showId);
    updateActiveShowCards();
    renderTerminal();
  });

  mobileReserveDock?.addEventListener('click', () => {
    ticketAside?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('customer-name')?.focus(), 420);
  });

  document.getElementById('seat-minus')?.addEventListener('click', () => {
    seatsInput.value = Math.max(1, (Number(seatsInput.value) || 1) - 1);
    renderTerminal();
  });

  document.getElementById('seat-plus')?.addEventListener('click', () => {
    seatsInput.value = (Number(seatsInput.value) || 1) + 1;
    renderTerminal();
  });

  seatsInput?.addEventListener('input', renderTerminal);

  document.getElementById('booking-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedShowId) return;

    if (!getCurrentUser()) {
      authUI.openAuthModal('login');
      showMessage('PLEASE SIGN IN TO CONFIRM RESERVATION', true);
      return;
    }

    try {
      const payload = {
        show: selectedShowId,
        customer_name: document.getElementById('customer-name').value.trim(),
        customer_phone: document.getElementById('customer-phone').value.trim(),
        seats_booked: Number(seatsInput.value),
      };
      const created = await apiRequest('/bookings/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      e.target.reset();
      seatsInput.value = 1;
      showMessage(`RESERVATION CONFIRMED · #${created.id} — INR ${created.total_price}`);
      await loadAllData();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  bookingsList?.addEventListener('click', async (e) => {
    const btn = e.target.closest('.cancel-booking-btn');
    if (!btn) return;
    const bookingId = btn.dataset.bookingId;
    const row = btn.closest('.booking-row');
    if (row) row.classList.add('is-removing');

    try {
      await apiRequest(`/bookings/${bookingId}/`, { method: 'DELETE' });
      showMessage(`RESERVATION #${bookingId} CANCELLED · SEATS RESTORED`);
      await loadAllData();
    } catch (err) {
      if (row) row.classList.remove('is-removing');
      showMessage(err.message, true);
    }
  });

  document.getElementById('movie-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: document.getElementById('movie-title').value.trim(),
        genre: document.getElementById('movie-genre').value.trim(),
        language: document.getElementById('movie-language').value.trim(),
        duration_minutes: Number(document.getElementById('movie-duration').value),
        description: document.getElementById('movie-description').value.trim(),
      };
      const movie = await apiRequest('/movies/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      e.target.reset();
      document.getElementById('movie-language').value = 'English';
      showMessage(`FILM ADDED · ${movie.title}`);
      await loadAllData();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  document.getElementById('show-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        movie: Number(showMovieSelect.value),
        theatre_name: document.getElementById('show-theatre').value.trim(),
        show_time: document.getElementById('show-time').value,
        price: document.getElementById('show-price').value,
        total_seats: Number(document.getElementById('show-seats').value),
      };
      await apiRequest('/shows/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      e.target.reset();
      document.getElementById('show-seats').value = 50;
      showMessage('SCREENING SCHEDULED');
      await loadAllData();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  loadAllData();
  initScrollEffects(ticketTerminal, (visible) => {
    isTerminalInView = visible;
    updateMobileDock();
  });
  initEditorialQuotesAndFacts();
  attachTiltAndSpotlight(moviesGrid, '.movie-card', true);
  attachTiltAndSpotlight(ticketTerminal, null, false);
  attachTiltAndSpotlight(document.getElementById('cinema-fact-card'), null, false);
})();
