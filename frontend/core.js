(() => {
  const API_BASE =
    window.location.port === '8000' ? '/api' : 'https://adwait112.pythonanywhere.com/api';

  const ACCESS_TOKEN_KEY = 'cinibook_access_token';
  const REFRESH_TOKEN_KEY = 'cinibook_refresh_token';

  const DIRECTOR_QUOTES = [
    {
      text: 'Cinema is a matter of what’s in the frame and what’s out.',
      author: 'Martin Scorsese',
    },
    {
      text: 'A film is—or should be—more like music than like fiction.',
      author: 'Stanley Kubrick',
    },
    {
      text: 'In cinema, sound is half the picture—silence is the other half.',
      author: 'Satyajit Ray',
    },
    {
      text: 'Cinema is mosaic made of time.',
      author: 'Andrei Tarkovsky',
    },
    {
      text: 'Drama is life with the dull bits cut out.',
      author: 'Alfred Hitchcock',
    },
    {
      text: 'I don’t want to show people what they already know; I want them to feel the frame breathe.',
      author: 'Wong Kar-wai',
    },
    {
      text: 'Cinema is a universal language that bypasses logic and goes straight to emotion.',
      author: 'Denis Villeneuve',
    },
    {
      text: 'The camera is an instrument that teaches people how to see without a camera.',
      author: 'Dorothea Lange',
    },
  ];

  const CINEMA_FACTS = [
    {
      tag: 'CELLULOID LORE',
      text: 'Standard 35mm cinema projects 24 individual still frames every second—meaning a two-hour feature unspools more than 172,800 photographs in darkness.',
    },
    {
      tag: 'OPTICAL HISTORY',
      text: 'For Barry Lyndon (1975), Stanley Kubrick used custom NASA-developed Carl Zeiss f/0.7 lenses to film scenes lit solely by real beeswax candles.',
    },
    {
      tag: 'IMAX ARCHITECTURE',
      text: 'A single 15/70mm IMAX print of a three-hour epic weighs roughly 270 kilograms and stretches over 17 kilometers of celluloid.',
    },
    {
      tag: 'INDIAN CINEMA',
      text: 'Satyajit Ray’s Pather Panchali (1955) was shot largely on weekends over three years with mostly non-professional actors and won Best Human Document at Cannes.',
    },
    {
      tag: 'NOIR CHIAROSCURO',
      text: 'Classic 1940s film noir borrowed its stark high-contrast shadows from German Expressionism, turning venetian blinds and rain-slicked asphalt into psychological tension.',
    },
    {
      tag: 'ANAMORPHIC MAGIC',
      text: 'The signature 2.39:1 widescreen ratio squeezes a wide image horizontally onto standard film and stretches it back out through the projector lens.',
    },
    {
      tag: 'THEATRE ACOUSTICS',
      text: 'In modern cinemas, the screen itself is perforated with thousands of microscopic holes so centre-channel dialogue travels directly through the image.',
    },
    {
      tag: 'SILENCE & SUSPENSE',
      text: 'Alfred Hitchcock originally planned the iconic Psycho shower sequence without any music—until Bernard Herrmann’s shrieking strings changed his mind.',
    },
  ];

  const PROJECTION_NOTES = [
    '“A film is never really good unless the camera is an eye in the head of a poet.” — Orson Welles',
    '“Cinema should make you forget you are sitting in a theater.” — Roman Polanski',
    '“Every frame is a painting that refuses to sit still.” — Akira Kurosawa',
    '“Darkness in the auditorium is the canvas before the first cut.” — Atelier Note',
    '“Good seats sit roughly two-thirds back, where the screen fills your peripheral vision.” — Projectionist Tip',
    '“Great sound design lets you hear the room before a single word is spoken.” — Walter Murch',
  ];

  let currentUser = null;
  let refreshPromise = null;
  let quoteIndex = 0;
  let factIndex = 0;
  let quoteTimer = null;

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
  }

  function formatDate(isoString) {
    return new Date(isoString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function retriggerAnimation(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  function showMessage(message, isError = false) {
    const statusBanner = document.getElementById('status-banner');
    if (!statusBanner) return;
    statusBanner.textContent = message;
    statusBanner.classList.toggle('error', isError);
    statusBanner.classList.add('is-visible');
    clearTimeout(showMessage.timer);
    showMessage.timer = setTimeout(() => {
      statusBanner.classList.remove('is-visible');
    }, 4000);
  }

  function getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  function getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  function setTokens(access, refresh) {
    if (access) localStorage.setItem(ACCESS_TOKEN_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  }

  function clearAuth() {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    currentUser = null;
  }

  function extractErrorMessage(data) {
    if (!data) return 'Request failed';
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) return data[0] || 'Request failed';
    if (data.detail) return data.detail;
    return (
      Object.entries(data)
        .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(' ') : val}`)
        .join(' · ') || 'Request failed'
    );
  }

  async function refreshAccessToken() {
    const refresh = getRefreshToken();
    if (!refresh) return null;

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const res = await fetch(`${API_BASE}/auth/jwt/refresh/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh }),
          });
          if (!res.ok) return null;
          const data = await res.json();
          if (data.access) {
            setTokens(data.access, data.refresh);
            return data.access;
          }
          return null;
        } catch {
          return null;
        } finally {
          refreshPromise = null;
        }
      })();
    }
    return refreshPromise;
  }

  let onSessionExpiredCallback = null;

  async function apiRequest(endpoint, options = {}, allowRetry = true) {
    const { skipAuth = false, headers: customHeaders = {}, ...fetchOptions } = options;
    const headers = {
      'Content-Type': 'application/json',
      ...customHeaders,
    };

    const token = getAccessToken();
    if (token && !skipAuth) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...fetchOptions,
      headers,
    });

    if (
      response.status === 401 &&
      allowRetry &&
      !skipAuth &&
      !endpoint.startsWith('/auth/jwt/') &&
      getRefreshToken()
    ) {
      const newAccess = await refreshAccessToken();
      if (newAccess) {
        return apiRequest(endpoint, options, false);
      }
      clearAuth();
      if (typeof onSessionExpiredCallback === 'function') {
        onSessionExpiredCallback();
      }
      throw new Error('Session expired. Please sign in again.');
    }

    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(extractErrorMessage(data));
    }
    return data;
  }

  async function syncCurrentUser() {
    if (!getAccessToken()) {
      currentUser = null;
      return null;
    }
    try {
      currentUser = await apiRequest('/auth/users/me/');
    } catch {
      clearAuth();
    }
    return currentUser;
  }

  function setDrawerOpen(drawer, toggleBtn, isOpen) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    }
    if (drawer.id === 'auth-drawer') {
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }
  }

  function initAuthUI(options = {}) {
    const { onAuthChange } = options;
    const authDrawer = document.getElementById('auth-drawer');
    const toggleAuthBtn = document.getElementById('toggle-auth-btn');
    const closeAuthBtn = document.getElementById('close-auth-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const authUserBadge = document.getElementById('auth-user-badge');
    const segmentedControl = document.querySelector('.segmented-control');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    const switchAuthTab = (tabName) => {
      if (!segmentedControl || !authDrawer) return;
      segmentedControl.dataset.activeTab = tabName;
      segmentedControl.querySelectorAll('.segmented-btn').forEach((btn) => {
        const active = btn.dataset.authTab === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      authDrawer.querySelectorAll('.auth-pane').forEach((pane) => {
        pane.classList.toggle('is-active', pane.dataset.authPane === tabName);
      });
    };

    const renderAuthHeader = () => {
      const isLoggedIn = Boolean(currentUser);
      if (authUserBadge) {
        authUserBadge.textContent = isLoggedIn ? `@${currentUser.username}` : '';
        authUserBadge.classList.toggle('hidden', !isLoggedIn);
      }
      if (toggleAuthBtn) toggleAuthBtn.classList.toggle('hidden', isLoggedIn);
      if (logoutBtn) logoutBtn.classList.toggle('hidden', !isLoggedIn);
      if (isLoggedIn && authDrawer) {
        setDrawerOpen(authDrawer, toggleAuthBtn, false);
      }
    };

    onSessionExpiredCallback = () => {
      renderAuthHeader();
      if (typeof onAuthChange === 'function') onAuthChange(null);
    };

    toggleAuthBtn?.addEventListener('click', () => {
      const isOpen = !authDrawer.classList.contains('is-open');
      setDrawerOpen(authDrawer, toggleAuthBtn, isOpen);
    });

    closeAuthBtn?.addEventListener('click', () => {
      setDrawerOpen(authDrawer, toggleAuthBtn, false);
    });

    authDrawer?.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-close-auth')) {
        setDrawerOpen(authDrawer, toggleAuthBtn, false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && authDrawer?.classList.contains('is-open')) {
        setDrawerOpen(authDrawer, toggleAuthBtn, false);
      }
    });

    segmentedControl?.addEventListener('click', (e) => {
      const btn = e.target.closest('.segmented-btn');
      if (!btn) return;
      switchAuthTab(btn.dataset.authTab);
    });

    logoutBtn?.addEventListener('click', async () => {
      clearAuth();
      renderAuthHeader();
      showMessage('SIGNED OUT');
      if (typeof onAuthChange === 'function') await onAuthChange(null);
    });

    loginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        const tokens = await apiRequest(
          '/auth/jwt/create/',
          {
            method: 'POST',
            skipAuth: true,
            body: JSON.stringify({ username, password }),
          },
          false
        );
        setTokens(tokens.access, tokens.refresh);
        e.target.reset();
        await syncCurrentUser();
        renderAuthHeader();
        showMessage(`WELCOME BACK · @${username}`);
        if (typeof onAuthChange === 'function') await onAuthChange(currentUser);
      } catch (err) {
        showMessage(err.message, true);
      }
    });

    registerForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const username = document.getElementById('register-username').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;

        await apiRequest(
          '/auth/users/',
          {
            method: 'POST',
            skipAuth: true,
            body: JSON.stringify({ username, email, password }),
          },
          false
        );

        const tokens = await apiRequest(
          '/auth/jwt/create/',
          {
            method: 'POST',
            skipAuth: true,
            body: JSON.stringify({ username, password }),
          },
          false
        );

        setTokens(tokens.access, tokens.refresh);
        e.target.reset();
        await syncCurrentUser();
        renderAuthHeader();
        showMessage(`ACCOUNT CREATED · @${username}`);
        if (typeof onAuthChange === 'function') await onAuthChange(currentUser);
      } catch (err) {
        showMessage(err.message, true);
      }
    });

    return {
      renderAuthHeader,
      openAuthModal: (tab = 'login') => {
        switchAuthTab(tab);
        setDrawerOpen(authDrawer, toggleAuthBtn, true);
      },
    };
  }

  function initScrollEffects(extraObserverEl = null, onExtraIntersect = null) {
    const topbar = document.getElementById('topbar');
    const scrollProgress = document.getElementById('scroll-progress');

    const updateScroll = () => {
      const y = window.scrollY;
      topbar?.classList.toggle('is-scrolled', y > 12);
      if (scrollProgress) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
        scrollProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();

    const revealEls = document.querySelectorAll('.scroll-reveal');
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.02, rootMargin: '80px 0px 80px 0px' }
      );
      revealEls.forEach((el) => revealObserver.observe(el));

      setTimeout(() => {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }, 900);

      if (extraObserverEl && typeof onExtraIntersect === 'function') {
        const extraObserver = new IntersectionObserver(
          (entries) => onExtraIntersect(entries[0]?.isIntersecting ?? false),
          { threshold: 0.2 }
        );
        extraObserver.observe(extraObserverEl);
      }
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  function initEditorialQuotesAndFacts() {
    const heroQuoteWrap = document.getElementById('hero-quote-wrap');
    const heroQuoteText = document.getElementById('hero-quote-text');
    const heroQuoteAuthor = document.getElementById('hero-quote-author');
    const nextQuoteBtn = document.getElementById('next-quote-btn');

    const factTag = document.getElementById('fact-tag');
    const factText = document.getElementById('fact-text');
    const shuffleFactBtn = document.getElementById('shuffle-fact-btn');

    const cycleHeroQuote = (step = 1) => {
      if (!heroQuoteWrap || !heroQuoteText || !heroQuoteAuthor) return;
      quoteIndex = (quoteIndex + step + DIRECTOR_QUOTES.length) % DIRECTOR_QUOTES.length;
      const q = DIRECTOR_QUOTES[quoteIndex];
      heroQuoteWrap.classList.add('is-swapping');
      setTimeout(() => {
        heroQuoteText.textContent = `“${q.text}”`;
        heroQuoteAuthor.textContent = `— ${q.author}`;
        heroQuoteWrap.classList.remove('is-swapping');
      }, 240);
    };

    const cycleCinemaFact = (step = 1) => {
      if (!factText || !factTag) return;
      factIndex = (factIndex + step + CINEMA_FACTS.length) % CINEMA_FACTS.length;
      const fact = CINEMA_FACTS[factIndex];
      factText.classList.add('is-swapping');
      setTimeout(() => {
        const idxLabel = String(factIndex + 1).padStart(2, '0');
        const totalLabel = String(CINEMA_FACTS.length).padStart(2, '0');
        factTag.textContent = `${fact.tag} · ${idxLabel}/${totalLabel}`;
        factText.textContent = fact.text;
        factText.classList.remove('is-swapping');
      }, 220);
    };

    if (nextQuoteBtn && heroQuoteWrap) {
      const startAutoQuote = () => {
        clearInterval(quoteTimer);
        quoteTimer = setInterval(() => cycleHeroQuote(1), 12000);
      };
      nextQuoteBtn.addEventListener('click', () => {
        cycleHeroQuote(1);
        startAutoQuote();
      });
      heroQuoteWrap.addEventListener('mouseenter', () => clearInterval(quoteTimer));
      heroQuoteWrap.addEventListener('mouseleave', startAutoQuote);
      startAutoQuote();
    }

    shuffleFactBtn?.addEventListener('click', () => cycleCinemaFact(1));
  }

  function attachTiltAndSpotlight(container, itemSelector, enableTilt = true) {
    if (!container || !window.matchMedia('(hover: hover)').matches) return;

    const updateSpotlight = (el, e) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
      return rect;
    };

    let activeEl = null;
    let tiltRaf = null;
    let pendingTilt = null;

    const resetTilt = (el) => {
      if (!el) return;
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };

    container.addEventListener('pointermove', (e) => {
      const target = itemSelector ? e.target.closest(itemSelector) : container;
      if (!target) {
        if (activeEl) {
          resetTilt(activeEl);
          activeEl = null;
        }
        return;
      }

      if (activeEl && activeEl !== target) {
        resetTilt(activeEl);
      }
      activeEl = target;

      const rect = updateSpotlight(target, e);
      if (!enableTilt) return;

      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pendingTilt = {
        el: target,
        rx: (-ny * 5).toFixed(2),
        ry: (nx * 6).toFixed(2),
      };

      if (!tiltRaf) {
        tiltRaf = requestAnimationFrame(() => {
          if (pendingTilt && pendingTilt.el === activeEl) {
            pendingTilt.el.classList.add('is-tilting');
            pendingTilt.el.style.setProperty('--rx', `${pendingTilt.rx}deg`);
            pendingTilt.el.style.setProperty('--ry', `${pendingTilt.ry}deg`);
          }
          tiltRaf = null;
        });
      }
    });

    container.addEventListener('pointerleave', () => {
      if (activeEl) {
        resetTilt(activeEl);
        activeEl = null;
      }
    });
  }

  window.CiniCore = {
    DIRECTOR_QUOTES,
    CINEMA_FACTS,
    PROJECTION_NOTES,
    escapeHtml,
    formatDate,
    retriggerAnimation,
    showMessage,
    apiRequest,
    syncCurrentUser,
    getCurrentUser: () => currentUser,
    setDrawerOpen,
    initAuthUI,
    initScrollEffects,
    initEditorialQuotesAndFacts,
    attachTiltAndSpotlight,
  };
})();
