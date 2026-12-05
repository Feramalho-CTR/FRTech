document.addEventListener('DOMContentLoaded', () => {
  const WA_NUMBER = '5547984486727';
  const reduceMQ  = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = window.matchMedia('(min-width: 900px)');
  const prefersReducedMotion = reduceMQ.matches;

  if (!prefersReducedMotion) document.documentElement.classList.add('js-motion');

  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // ── Copyright year ───────────────────────────────────────
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

  // ── Mobile nav ──────────────────────────────────────────
  const menuToggle = document.getElementById('menuToggle');
  const nav        = document.getElementById('nav');

  const setMenu = (open) => {
    if (!nav || !menuToggle) return;
    nav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach((l) => l.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(e.target) || menuToggle.contains(e.target)) return;
      setMenu(false);
    });
    desktopMQ.addEventListener('change', () => setMenu(false));
  }

  // ── Current section in nav ───────────────────────────────
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sectionsForNav = navLinks
    .map((l) => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);
  if (sectionsForNav.length && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navLinks.forEach((l) => {
          const on = l.getAttribute('href') === id;
          l.classList.toggle('is-current', on);
          if (on) l.setAttribute('aria-current', 'true');
          else l.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sectionsForNav.forEach((s) => navObs.observe(s));
  }

  // ── Hero video: pause control + reduced motion ───────────
  const video     = document.getElementById('heroBgImg');
  const pauseBtn  = document.getElementById('heroPause');
  const pauseText = pauseBtn ? pauseBtn.querySelector('.hero-pause__text') : null;

  const syncPauseBtn = () => {
    if (!video || !pauseBtn) return;
    const paused = video.paused;
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.setAttribute('aria-label', paused ? 'Reproduzir vídeo de fundo' : 'Pausar vídeo de fundo');
    if (pauseText) pauseText.textContent = paused ? 'Reproduzir' : 'Pausar';
  };

  if (video) {
    if (prefersReducedMotion) {
      video.removeAttribute('autoplay');
      video.pause();
    }
    video.addEventListener('play', syncPauseBtn);
    video.addEventListener('pause', syncPauseBtn);
    syncPauseBtn();
  }
  if (video && pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      if (video.paused) {
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  // ── Portal scroll engine (desktop only) ──────────────────
  const heroEl  = document.getElementById('hero');
  const panelL  = document.getElementById('heroPanelL');
  const panelR  = document.getElementById('heroPanelR');
  const frame   = document.getElementById('heroFrame');
  const duotone = document.getElementById('heroDuotone');
  const dotL    = document.getElementById('heroDotL');
  const dotR    = document.getElementById('heroDotR');
  const copy    = document.getElementById('heroCopy');
  const scrim   = document.querySelector('.hero-scrim');

  const portalEls = [panelL, panelR, frame, video, duotone, dotL, dotR, copy, scrim];

  const clearPortal = () => {
    portalEls.forEach((el) => {
      if (!el) return;
      el.style.transform = '';
      el.style.opacity = '';
      el.style.visibility = '';
    });
  };

  if (!prefersReducedMotion && heroEl && panelL && panelR) {
    let rafPending = false;

    const applyPortal = () => {
      rafPending = false;
      if (!desktopMQ.matches) { clearPortal(); return; }

      const scrollable = heroEl.offsetHeight - window.innerHeight;
      const p  = scrollable > 0 ? clamp01(window.scrollY / scrollable) : 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      /* Estado inicial: janela entre 50% e 94% da largura. */
      const startL = 0.02 * vw;
      const startR = 0.46 * vw;
      const travel = panelL.offsetWidth + 24;
      /* O texto sai primeiro (p 0→0.4); o portal abre logo depois,
         assim o H1 nunca fica sobre o logo do vídeo. */
      const open = clamp01((p - 0.12) / 0.88);
      const e = 1 - Math.pow(1 - open, 2);       // ease-out no scroll

      panelL.style.transform = `translateX(${-(startL + e * (travel - startL))}px)`;
      panelR.style.transform = `translateX(${startR + e * (travel - startR)}px)`;

      /* O vídeo começa centralizado na janela e desliza para o centro da tela. */
      if (frame) frame.style.transform = `translateX(${(1 - e) * 0.22 * vw}px)`;
      if (video) video.style.transform = `scale(${1.08 - e * 0.08})`;
      if (duotone) duotone.style.opacity = String(e * 0.16);

      if (dotL && dotR) {
        dotL.style.transform = `translate(${-e * vw * 0.42}px, ${-e * vh * 0.38}px)`;
        dotR.style.transform = `translate(${e * vw * 0.42}px, ${e * vh * 0.38}px)`;
      }

      /* Texto sai de cena na segunda metade, revelando a marca por inteiro. */
      const fade = clamp01((p - 0.02) / 0.36);
      if (copy) {
        copy.style.opacity    = String(1 - fade);
        copy.style.transform  = `translateY(${-fade * 28}px)`;
        copy.style.visibility = fade >= 1 ? 'hidden' : '';
      }
      if (scrim) scrim.style.opacity = String(1 - fade);
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(applyPortal);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    desktopMQ.addEventListener('change', onScroll);
    applyPortal();
  }

  // ── Statement figure parallax ────────────────────────────
  const statementFig = document.getElementById('statementFig');
  const statementSec = document.getElementById('statement');

  if (!prefersReducedMotion && statementFig && statementSec) {
    let rafFig = false;
    const onScrollFig = () => {
      if (rafFig) return;
      rafFig = true;
      requestAnimationFrame(() => {
        rafFig = false;
        const rect   = statementSec.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const center = rect.top + rect.height / 2;
        const offset = (window.innerHeight / 2 - center) / window.innerHeight;
        statementFig.style.transform = `translateY(calc(-50% + ${offset * 60}px)) rotate(${offset * 4 - 2}deg)`;
      });
    };
    window.addEventListener('scroll', onScrollFig, { passive: true });
  }

  // ── Throwable card deck ──────────────────────────────────
  const deck       = document.getElementById('cardDeck');
  const deckWrap   = deck ? deck.closest('.releases-deck-wrap') : null;
  const deckDots   = document.getElementById('deckDots');
  const deckStatus = document.getElementById('deckStatus');
  const deckMode   = document.getElementById('deckMode');

  if (deck) {
    const cards   = Array.from(deck.querySelectorAll('.card'));
    const dotBtns = deckDots ? Array.from(deckDots.querySelectorAll('.deck-dot')) : [];
    const N       = cards.length;
    let topIdx    = 0;
    let throwing  = false;
    let listMode  = false;

    const titleOf = (i) => {
      const t = cards[i].querySelector('.card-title');
      return t ? t.textContent.trim() : `Card ${i + 1}`;
    };

    const zLevelOf = (ci) => (ci - topIdx + N) % N;

    const setInert = () => {
      cards.forEach((card, ci) => {
        const hidden = !listMode && ci !== topIdx;
        card.inert = hidden;
        if (hidden) card.setAttribute('aria-hidden', 'true');
        else card.removeAttribute('aria-hidden');
      });
    };

    const announce = () => {
      if (deckStatus) deckStatus.textContent = `${topIdx + 1} de ${N}: ${titleOf(topIdx)}`;
    };

    const renderStack = (animate) => {
      if (listMode) return;
      cards.forEach((card, ci) => {
        const z = zLevelOf(ci);
        card.style.zIndex = String(N - z);
        card.style.transition = (!animate || z === 0 || prefersReducedMotion)
          ? 'none'
          : 'transform 420ms cubic-bezier(0.16,1,0.3,1), opacity 300ms ease';
        card.style.opacity   = '1';
        card.style.transform = `translate(${z * 6}px, ${-z * 4}px) rotate(${z * 2}deg) scale(${1 - z * 0.03})`;
      });

      dotBtns.forEach((dot, i) => {
        const active = i === topIdx;
        dot.classList.toggle('is-active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      setInert();
    };

    const goTo = (idx, announceIt = true) => {
      const focusWasInside = deck.contains(document.activeElement) && document.activeElement !== deck;
      topIdx = (idx + N) % N;
      renderStack(true);
      if (focusWasInside) deck.focus({ preventScroll: true });
      if (announceIt) announce();
    };

    renderStack(false);

    const throwCard = (direction) => {
      if (throwing || listMode) return;
      if (prefersReducedMotion) { goTo(topIdx + (direction > 0 ? 1 : -1)); return; }
      throwing = true;
      const topCard   = cards[topIdx];
      const throwDist = deck.offsetWidth * 1.4;

      topCard.style.transition = 'transform 380ms cubic-bezier(0.4,0,0.6,1), opacity 320ms ease';
      topCard.style.transform  = `translateX(${direction * throwDist}px) rotate(${direction * 22}deg) scale(.9)`;
      topCard.style.opacity    = '0';

      window.setTimeout(() => {
        goTo(direction > 0 ? topIdx + 1 : topIdx - 1);
        window.setTimeout(() => { throwing = false; }, 60);
      }, 380);
    };

    /* Pointer drag (ignora cliques em links/botões dentro do card) */
    let startX = 0;
    let currentDX = 0;
    let dragging = false;
    let pointerId = null;

    deck.addEventListener('pointerdown', (e) => {
      if (throwing || listMode) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('a, button')) return;
      dragging  = true;
      startX    = e.clientX;
      currentDX = 0;
      pointerId = e.pointerId;
      deck.setPointerCapture(e.pointerId);
      cards[topIdx].style.transition = 'none';
    });

    deck.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      currentDX = e.clientX - startX;
      const rot = (currentDX / 300) * 12;
      const sc  = Math.min(1 + Math.abs(currentDX) / 1000, 1.04);
      cards[topIdx].style.transform = `translate(${currentDX}px, 0px) rotate(${rot}deg) scale(${sc})`;
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (pointerId !== null && deck.hasPointerCapture(pointerId)) deck.releasePointerCapture(pointerId);
      pointerId = null;
      const threshold = deck.offsetWidth * 0.1;
      if (Math.abs(currentDX) > threshold) {
        throwCard(currentDX > 0 ? 1 : -1);
      } else {
        const topCard = cards[topIdx];
        topCard.style.transition = 'transform 360ms cubic-bezier(0.16,1,0.3,1)';
        topCard.style.transform  = 'translate(0px, 0px) rotate(0deg) scale(1)';
      }
    };

    deck.addEventListener('pointerup', endDrag);
    deck.addEventListener('pointercancel', endDrag);

    deck.addEventListener('keydown', (e) => {
      if (listMode) return;
      if (e.key === 'ArrowLeft')  { throwCard(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { throwCard(1);  e.preventDefault(); }
    });

    dotBtns.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        if (throwing || i === topIdx) return;
        goTo(i);
      });
    });

    /* Alternar baralho ↔ lista */
    if (deckMode) {
      const modeLabel = deckMode.querySelector('.deck-mode__label');
      deckMode.addEventListener('click', () => {
        listMode = !listMode;
        deck.classList.toggle('is-list', listMode);
        if (deckWrap) deckWrap.classList.toggle('is-list', listMode);
        deckMode.setAttribute('aria-pressed', String(listMode));
        if (modeLabel) modeLabel.textContent = listMode ? 'Voltar ao baralho' : 'Ver todas em lista';

        if (listMode) {
          deck.removeAttribute('tabindex');
          deck.removeAttribute('aria-roledescription');
          deck.setAttribute('aria-label', 'Soluções FR TECH em lista');
          cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.style.transition = ''; });
          setInert();
          if (deckStatus) deckStatus.textContent = `Mostrando as ${N} soluções em lista.`;
        } else {
          deck.setAttribute('tabindex', '0');
          deck.setAttribute('aria-roledescription', 'carrossel');
          deck.setAttribute('aria-label', 'Soluções FR TECH. Use as setas esquerda e direita para trocar de card.');
          renderStack(false);
          announce();
        }
      });
    }
  }

  // ── Process tiles: pointer-follow glow ───────────────────
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.step').forEach((step) => {
      step.addEventListener('pointermove', (e) => {
        const r = step.getBoundingClientRect();
        step.style.setProperty('--mx', `${e.clientX - r.left}px`);
        step.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // ── Section reveals ──────────────────────────────────────
  const steps = document.querySelectorAll('.step');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -48px 0px' });

    [
      { sel: '.statement-heading' },
      { sel: '.statement-body p:nth-child(1)', delay: '0ms' },
      { sel: '.statement-body p:nth-child(2)', delay: '60ms' },
      { sel: '.statement-body p:nth-child(3)', delay: '110ms' },
      { sel: '.statement-body p:nth-child(4)', delay: '160ms' },
      { sel: '.releases-heading' },
      { sel: '.releases-lede',    delay: '60ms' },
      { sel: '.releases-actions', delay: '120ms' },
      { sel: '.process-head' },
      { sel: '.process-cta' },
      { sel: '.roster-head' },
      { sel: '.faq-head' },
      { sel: '.contact-heading' },
      { sel: '.contact-lede',     delay: '60ms' },
      { sel: '.contact-channels', delay: '120ms' },
      { sel: '.contact-form',     delay: '80ms' },
      { sel: '.contact-right',    extra: 'reveal--right' },
      { sel: '.close-heading' },
      { sel: '.close-fine',       delay: '60ms' },
    ].forEach(({ sel, delay, extra }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.classList.add('reveal');
      if (extra) el.classList.add(extra);
      if (delay) el.style.setProperty('--reveal-delay', delay);
      revealObs.observe(el);
    });

    const staggered = (selector) => {
      document.querySelectorAll(selector).forEach((item, i) => {
        item.classList.add('reveal');
        item.style.setProperty('--i', String(i));
        revealObs.observe(item);
      });
    };
    staggered('.roster-item');
    staggered('.step');
    staggered('.faq-item');
    staggered('.promise-item');
  } else {
    steps.forEach((s) => s.classList.add('is-visible'));
  }

  // ── Contact form → WhatsApp ──────────────────────────────
  const contactForm   = document.getElementById('contactForm');
  const nameInput     = document.getElementById('name');
  const companyInput  = document.getElementById('company');
  const serviceSelect = document.getElementById('service');
  const messageInput  = document.getElementById('message');
  const nameError     = document.getElementById('nameError');
  const messageError  = document.getElementById('messageError');
  const submitBtn     = document.getElementById('submitBtn');
  const formFeedback  = document.getElementById('formFeedback');

  const setFieldError = (input, errEl, msg) => {
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = msg;
    } else {
      input.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    }
  };

  if (contactForm && nameInput && messageInput && submitBtn && formFeedback) {
    [[nameInput, nameError], [messageInput, messageError]].forEach(([input, errEl]) => {
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, errEl, '');
      });
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formFeedback.hidden = true;
      formFeedback.textContent = '';

      const nameVal    = nameInput.value.trim();
      const companyVal = companyInput ? companyInput.value.trim() : '';
      const serviceVal = serviceSelect ? serviceSelect.value : '';
      const msgVal     = messageInput.value.trim();

      const nameMsg = nameVal.length < 2 ? 'Informe seu nome para iniciarmos o atendimento.' : '';
      const bodyMsg = msgVal.length < 10 ? 'Descreva brevemente seu projeto (mínimo 10 caracteres).' : '';
      setFieldError(nameInput, nameError, nameMsg);
      setFieldError(messageInput, messageError, bodyMsg);

      if (nameMsg || bodyMsg) {
        (nameMsg ? nameInput : messageInput).focus();
        return;
      }

      const lines = [
        'Olá, FR TECH! Vim pelo site.',
        '',
        `Nome: ${nameVal}`,
      ];
      if (companyVal) lines.push(`Empresa: ${companyVal}`);
      if (serviceVal) lines.push(`Interesse: ${serviceVal}`);
      lines.push('', 'Sobre o projeto:', msgVal);

      const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;

      /* Abrir no mesmo gesto do usuário evita bloqueio de pop-up. */
      window.open(url, '_blank', 'noopener,noreferrer');

      const firstName = nameVal.split(/\s+/)[0];
      formFeedback.textContent = '';
      const p = document.createElement('p');
      p.textContent = `Pronto, ${firstName}! Abrimos o WhatsApp em uma nova aba com a sua mensagem. É só revisar e tocar em enviar. `;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'A aba não abriu? Toque aqui para abrir o WhatsApp.';
      p.appendChild(a);
      formFeedback.appendChild(p);
      formFeedback.hidden = false;
    });
  }
});
