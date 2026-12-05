(() => {
  const {
    escapeHtml,
    showMessage,
    apiRequest,
    syncCurrentUser,
    initAuthUI,
    initScrollEffects,
    initEditorialQuotesAndFacts,
    attachTiltAndSpotlight,
  } = window.CiniCore;

  const cinemaStage = document.getElementById('cinema-stage');
  const heroReelVideo = document.getElementById('hero-reel-video');
  const stageReelLabel = document.getElementById('stage-reel-label');
  const stageTogglePlay = document.getElementById('stage-toggle-play');
  const reelGallery = document.getElementById('reel-gallery');

  const featuredMoviesGrid = document.getElementById('featured-movies-grid');
  const landingFilmsCount = document.getElementById('landing-films-count');
  const landingShowsCount = document.getElementById('landing-shows-count');

  const authUI = initAuthUI();

  function initStageControls() {
    if (stageTogglePlay && heroReelVideo) {
      stageTogglePlay.addEventListener('click', () => {
        if (heroReelVideo.paused) {
          heroReelVideo.play().catch(() => {});
          stageTogglePlay.textContent = 'PAUSE REEL';
        } else {
          heroReelVideo.pause();
          stageTogglePlay.textContent = 'PLAY REEL';
        }
      });
    }

    if (reelGallery && heroReelVideo) {
      reelGallery.addEventListener('click', (e) => {
        const card = e.target.closest('.reel-card');
        if (!card) return;
        const src = card.dataset.reelSrc;
        const label = card.dataset.reelLabel;

        reelGallery.querySelectorAll('.reel-card').forEach((c) => {
          c.classList.toggle('is-stage-active', c === card);
        });

        if (src && !heroReelVideo.getAttribute('src')?.endsWith(src)) {
          cinemaStage?.classList.add('is-switching');
          setTimeout(() => {
            heroReelVideo.setAttribute('src', src);
            heroReelVideo.load();
            heroReelVideo.play().catch(() => {});
            if (stageTogglePlay) stageTogglePlay.textContent = 'PAUSE REEL';
            if (stageReelLabel && label) stageReelLabel.textContent = label;
            cinemaStage?.classList.remove('is-switching');
          }, 220);
        }

        cinemaStage?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }

  function renderFeaturedMovies(movies, shows) {
    if (landingFilmsCount) {
      landingFilmsCount.textContent = `${movies.length} FILM${movies.length === 1 ? '' : 'S'}`;
    }
    if (landingShowsCount) {
      landingShowsCount.textContent = `${shows.length} SCREENING${shows.length === 1 ? '' : 'S'}`;
    }

    if (!featuredMoviesGrid) return;

    const showsByMovie = new Map();
    shows.forEach((show) => {
      const entry = showsByMovie.get(show.movie) || { count: 0, minPrice: Infinity };
      entry.count += 1;
      entry.minPrice = Math.min(entry.minPrice, Number(show.price));
      showsByMovie.set(show.movie, entry);
    });

    const featured = movies.slice(0, 4);
    if (featured.length === 0) {
      featuredMoviesGrid.innerHTML =
        '<div class="empty-state">No films curated in the vault yet. Visit the Box Office to publish screenings.</div>';
      return;
    }

    featuredMoviesGrid.innerHTML = featured
      .map((movie, index) => {
        const stats = showsByMovie.get(movie.id);
        const showMeta = stats
          ? `${stats.count} SHOW${stats.count === 1 ? '' : 'S'} · FROM INR ${stats.minPrice.toFixed(0)}`
          : 'COMING SOON';
        return `
          <a class="movie-card featured-movie-link" href="booking.html?movie=${movie.id}" style="--i: ${index}">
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
            <div class="featured-card-foot">
              <span class="mono-badge">${showMeta}</span>
              <span class="featured-reserve-cue">RESERVE &rarr;</span>
            </div>
          </a>
        `;
      })
      .join('');
  }

  async function initLanding() {
    await syncCurrentUser();
    authUI.renderAuthHeader();

    try {
      const [movies, shows] = await Promise.all([
        apiRequest('/movies/', { skipAuth: true }),
        apiRequest('/shows/', { skipAuth: true }),
      ]);
      renderFeaturedMovies(movies, shows);
    } catch (err) {
      showMessage(`API ERROR: ${err.message}`, true);
    }
  }

  initLanding();
  initScrollEffects();
  initEditorialQuotesAndFacts();
  initStageControls();
  attachTiltAndSpotlight(reelGallery, '.reel-diptych', false);
  attachTiltAndSpotlight(featuredMoviesGrid, '.movie-card', true);
  attachTiltAndSpotlight(document.getElementById('cinema-fact-card'), null, false);
})();
