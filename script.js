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
    document.documentElement.classList.toggle('menu-open', open);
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
  /* Cada seção acende um item do menu. Princípios pertence a "Sobre";
     Contato e Fechamento acendem o "Fale conosco". */
  const navItems = Array.from(document.querySelectorAll('.nav-link, .nav-cta'));
  const spyMap = [
    ['hero', null],
    ['solutions', '#solutions'],
    ['processo', '#processo'],
    ['statement', '#statement'],
    ['roster', '#statement'],
    ['faq', '#faq'],
    ['contact', '#contact'],
    ['close', '#contact'],
  ];
  const setCurrent = (href) => {
    navItems.forEach((l) => {
      const on = href !== null && l.getAttribute('href') === href;
      l.classList.toggle('is-current', on);
      if (on) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  };
  if (navItems.length && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const hit = spyMap.find(([id]) => id === entry.target.id);
        if (hit) setCurrent(hit[1]);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyMap.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) navObs.observe(el);
    });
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
  const tagline = document.getElementById('heroTagline');
  const cue     = document.getElementById('heroCue');

  const portalEls = [panelL, panelR, frame, video, duotone, dotL, dotR, copy, scrim, tagline, cue];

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

      /* Estado inicial: janela entre 58% e 94% da largura (coluna de texto mais larga). */
      const startL = 0.02 * vw;
      const startR = 0.46 * vw;
      const travel = panelL.offsetWidth + 24;
      /* O texto sai primeiro (p 0.02→0.30); o portal abre logo atrás
         (p 0.06→0.70), sem "zona morta" de painel vazio. Nos últimos 30%
         o escudo fica em tela cheia e a linha de posicionamento entra. */
      const open = clamp01((p - 0.06) / 0.64);
      const e = 1 - Math.pow(1 - open, 2);       // ease-out no scroll

      panelL.style.transform = `translateX(${-(startL + e * (travel - startL))}px)`;
      panelR.style.transform = `translateX(${startR + e * (travel - startR)}px)`;

      /* O vídeo começa centralizado na janela e desliza para o centro da tela. */
      if (frame) frame.style.transform = `translateX(${(1 - e) * 0.26 * vw}px)`;
      if (video) video.style.transform = `scale(${1.08 - e * 0.08})`;
      if (duotone) duotone.style.opacity = String(e * 0.16);

      if (dotL && dotR) {
        dotL.style.transform = `translate(${-e * vw * 0.42}px, ${-e * vh * 0.38}px)`;
        dotR.style.transform = `translate(${e * vw * 0.42}px, ${e * vh * 0.38}px)`;
      }

      /* Texto sai de cena na segunda metade, revelando a marca por inteiro. */
      const fade = clamp01((p - 0.02) / 0.28);
      if (copy) {
        copy.style.opacity    = String(1 - fade);
        copy.style.transform  = `translateY(${-fade * 28}px)`;
        copy.style.visibility = fade >= 1 ? 'hidden' : '';
      }
      if (scrim) scrim.style.opacity = String(1 - fade);

      if (cue) cue.style.opacity = String(1 - clamp01(p / 0.15));

      if (tagline) {
        const t = clamp01((p - 0.62) / 0.18);
        const te = 1 - Math.pow(1 - t, 2);
        tagline.style.opacity    = String(te);
        tagline.style.transform  = `translateY(${(1 - te) * 12}px)`;
        tagline.style.visibility = t > 0 ? 'visible' : '';
      }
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

  const wideMQ = window.matchMedia('(min-width: 1025px)');
  if (!prefersReducedMotion && statementFig && statementSec) {
    let rafFig = false;
    const onScrollFig = () => {
      if (rafFig) return;
      rafFig = true;
      requestAnimationFrame(() => {
        rafFig = false;
        if (!wideMQ.matches) { statementFig.style.transform = ''; return; }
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
  /* Física: o card arremessado sai com ease-out na velocidade do gesto e
     reentra no fundo da pilha só com opacidade (nunca atravessa a tela de
     volta). Arrastar para qualquer lado = próximo card ("descartar");
     seta ← volta um card sem arremesso. */
  const deck       = document.getElementById('cardDeck');
  const deckWrap   = deck ? deck.closest('.releases-deck-wrap') : null;
  const deckDots   = document.getElementById('deckDots');
  const deckStatus = document.getElementById('deckStatus');
  const deckMode   = document.getElementById('deckMode');

  if (deck) {
    const cards   = Array.from(deck.querySelectorAll('.card'));
    const dotBtns = deckDots ? Array.from(deckDots.querySelectorAll('[data-dot]')) : [];
    const N       = cards.length;
    const EASE_OUT    = 'cubic-bezier(0.23,1,0.32,1)';
    const EASE        = 'cubic-bezier(0.16,1,0.3,1)';
    const EASE_SPRING = 'cubic-bezier(0.34,1.36,0.64,1)';
    let topIdx    = 0;
    let listMode  = false;
    let flight    = null;   // { card, timer, finish }

    const titleOf = (i) => {
      const t = cards[i].querySelector('.card-title');
      return t ? t.textContent.trim() : `Card ${i + 1}`;
    };

    const zLevelOf = (ci) => (ci - topIdx + N) % N;
    const stackPos = (z) => `translate(${z * 6}px, ${-z * 4}px) rotate(${z * 2}deg) scale(${1 - z * 0.03})`;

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

    const syncTabs = () => {
      dotBtns.forEach((dot, i) => {
        const active = i === topIdx;
        dot.classList.toggle('is-active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };

    /* skip = card em voo (o arremesso cuida dele) */
    const renderStack = (animate, skip = null) => {
      if (listMode) return;
      cards.forEach((card, ci) => {
        if (card === skip) return;
        const z = zLevelOf(ci);
        card.style.zIndex = String(N - z);
        card.style.transition = (!animate || prefersReducedMotion)
          ? 'none'
          : `transform 320ms ${EASE}, opacity 200ms ${EASE_OUT}`;
        card.style.opacity   = '1';
        card.style.transform = stackPos(z);
      });
      syncTabs();
      setInert();
    };

    const keepFocus = (fn) => {
      const focusWasInside = deck.contains(document.activeElement) && document.activeElement !== deck;
      fn();
      if (focusWasInside) deck.focus({ preventScroll: true });
    };

    /* Termina um voo pendente na hora (teclado não espera animação) */
    const settleFlight = () => {
      if (!flight) return;
      window.clearTimeout(flight.timer);
      flight.finish(true);
    };

    const goTo = (idx, announceIt = true) => {
      settleFlight();
      keepFocus(() => {
        topIdx = (idx + N) % N;
        renderStack(true);
      });
      if (announceIt) announce();
    };

    /* Voltar um card: o anterior entra pela esquerda, sem cruzar a pilha */
    const goPrev = () => {
      settleFlight();
      if (prefersReducedMotion) { goTo(topIdx - 1); return; }
      const incoming = cards[(topIdx - 1 + N) % N];
      incoming.style.transition = 'none';
      incoming.style.zIndex = String(N + 1);
      incoming.style.opacity = '0';
      incoming.style.transform = 'translateX(-40%) rotate(-8deg)';
      void incoming.offsetWidth;
      keepFocus(() => {
        topIdx = (topIdx - 1 + N) % N;
        renderStack(true, incoming);
        incoming.style.transition = `transform 320ms ${EASE_OUT}, opacity 200ms ${EASE_OUT}`;
        incoming.style.opacity = '1';
        incoming.style.transform = stackPos(0);
        incoming.style.zIndex = String(N);
      });
      announce();
    };

    const throwCard = (direction, velocity = 0, fromDX = 0, fromRot = 0) => {
      if (listMode) return;
      settleFlight();
      if (prefersReducedMotion) { goTo(topIdx + 1); return; }

      const card  = cards[topIdx];
      const width = deck.offsetWidth;
      const dist  = width * 1.3;
      const remaining = Math.max(0, dist - Math.abs(fromDX));
      const dur = velocity > 0
        ? Math.round(Math.max(180, Math.min(320, remaining / Math.max(velocity, 0.6))))
        : 260;

      card.style.zIndex = String(N + 1);
      card.style.transition = `transform ${dur}ms ${EASE_OUT}, opacity 160ms linear ${Math.max(0, dur - 160)}ms`;
      card.style.transform  = `translate(${direction * dist}px, ${Math.abs(fromDX) * 0.04}px) rotate(${fromRot + direction * 10}deg)`;
      card.style.opacity    = '0';

      keepFocus(() => {
        topIdx = (topIdx + 1) % N;
        renderStack(true, card);
      });
      announce();

      const finish = () => {
        flight = null;
        /* Reentra no fundo da pilha sem trajeto de volta: posiciona invisível e faz fade. */
        card.style.transition = 'none';
        card.style.opacity    = '0';
        card.style.zIndex     = String(N - zLevelOf(cards.indexOf(card)));
        card.style.transform  = stackPos(zLevelOf(cards.indexOf(card)));
        void card.offsetWidth;
        card.style.transition = `opacity 200ms ${EASE_OUT}`;
        card.style.opacity    = '1';
      };
      flight = { card, finish, timer: window.setTimeout(finish, dur + 20) };
    };

    renderStack(false);

    /* Pointer drag (ignora cliques em links/botões dentro do card) */
    let startX = 0;
    let currentDX = 0;
    let currentRot = 0;
    let dragging = false;
    let pointerId = null;
    let rafDrag = 0;
    let samples = [];

    deck.addEventListener('pointerdown', (e) => {
      if (listMode) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('a, button')) return;
      settleFlight();
      dragging  = true;
      startX    = e.clientX;
      currentDX = 0;
      currentRot = 0;
      pointerId = e.pointerId;
      samples   = [{ x: e.clientX, t: performance.now() }];
      deck.setPointerCapture(e.pointerId);
      cards[topIdx].style.transition = 'none';
    });

    deck.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      samples.push({ x: e.clientX, t: now });
      while (samples.length > 2 && samples[0].t < now - 100) samples.shift();
      currentDX = e.clientX - startX;
      if (rafDrag) return;
      rafDrag = requestAnimationFrame(() => {
        rafDrag = 0;
        if (!dragging) return;
        const w = deck.offsetWidth || 1;
        currentRot = Math.max(-12, Math.min(12, (currentDX / w) * 10));
        cards[topIdx].style.transform =
          `translate(${currentDX}px, ${Math.abs(currentDX) * 0.04}px) rotate(${currentRot}deg) scale(1.02)`;
      });
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (rafDrag) { cancelAnimationFrame(rafDrag); rafDrag = 0; }
      if (pointerId !== null && deck.hasPointerCapture(pointerId)) deck.releasePointerCapture(pointerId);
      pointerId = null;

      const s0 = samples[0];
      const s1 = samples[samples.length - 1];
      const v  = s0 && s1 && s1.t > s0.t ? (s1.x - s0.x) / (s1.t - s0.t) : 0; // px/ms
      const w  = deck.offsetWidth;
      const far   = Math.abs(currentDX) > w * 0.25;
      const flick = Math.abs(v) > 0.11 && Math.abs(currentDX) > 10 && Math.sign(v) === Math.sign(currentDX);

      if (far || flick) {
        throwCard(currentDX > 0 ? 1 : -1, Math.abs(v), currentDX, currentRot);
      } else {
        const topCard = cards[topIdx];
        topCard.style.transition = Math.abs(currentDX) > 24
          ? `transform 420ms ${EASE_SPRING}`
          : `transform 220ms ${EASE_OUT}`;
        topCard.style.transform = stackPos(0);
      }
    };

    deck.addEventListener('pointerup', endDrag);
    deck.addEventListener('pointercancel', endDrag);

    deck.addEventListener('keydown', (e) => {
      if (listMode) return;
      if (e.key === 'ArrowLeft')  { goPrev();      e.preventDefault(); }
      if (e.key === 'ArrowRight') { throwCard(1);  e.preventDefault(); }
    });

    dotBtns.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        if (i === topIdx) return;
        goTo(i);
      });
    });

    /* Alternar baralho ↔ lista (crossfade simples, sem animar posições) */
    if (deckMode) {
      const modeLabel = deckMode.querySelector('.deck-mode__label');
      deck.addEventListener('animationend', () => deck.classList.remove('is-swapping'));
      deckMode.addEventListener('click', () => {
        settleFlight();
        listMode = !listMode;
        deck.classList.remove('is-swapping');
        void deck.offsetWidth;
        if (!prefersReducedMotion) deck.classList.add('is-swapping');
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
      { sel: '.contact-right',    delay: '120ms' },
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

  // ── CTA fixo de WhatsApp (mobile) ────────────────────────
  /* Aparece quando o CTA do hero sai da tela; some quando Contato,
     Fechamento ou rodapé estão visíveis (lá já há CTA). Só IntersectionObserver,
     nunca evento de scroll. A exibição em si é só no mobile (CSS). */
  const mCta = document.getElementById('mCta');
  if (mCta && 'IntersectionObserver' in window) {
    const blockers = ['heroActions', 'contact', 'close', 'siteFooter']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const visible = new Set();
    const ctaObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      mCta.classList.toggle('is-visible', visible.size === 0);
    });
    blockers.forEach((el) => ctaObs.observe(el));
  }

  // ── Contact form → WhatsApp (ou e-mail) ──────────────────
  const contactForm   = document.getElementById('contactForm');
  const nameInput     = document.getElementById('name');
  const companyInput  = document.getElementById('company');
  const serviceSelect = document.getElementById('service');
  const messageInput  = document.getElementById('message');
  const nameError     = document.getElementById('nameError');
  const messageError  = document.getElementById('messageError');
  const submitBtn     = document.getElementById('submitBtn');
  const mailBtn       = document.getElementById('mailBtn');
  const formFeedback  = document.getElementById('formFeedback');
  const MAIL_TO       = 'fr.inovacaoconect@gmail.com';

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

    /* Valida e devolve os dados, ou null (com foco no 1º campo inválido) */
    const readForm = () => {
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
        return null;
      }

      const lines = ['Olá, FR TECH! Vim pelo site.', '', `Nome: ${nameVal}`];
      if (companyVal) lines.push(`Empresa: ${companyVal}`);
      if (serviceVal) lines.push(`Interesse: ${serviceVal}`);
      lines.push('', 'Sobre o projeto:', msgVal);
      return { firstName: nameVal.split(/\s+/)[0], text: lines.join('\n') };
    };

    const showFeedback = (message, linkText, href, newTab) => {
      formFeedback.textContent = '';
      const p = document.createElement('p');
      p.textContent = message + ' ';
      const a = document.createElement('a');
      a.href = href;
      if (newTab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      a.textContent = linkText;
      p.appendChild(a);
      formFeedback.appendChild(p);
      formFeedback.hidden = false;
    };

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = readForm();
      if (!data) return;

      const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(data.text)}`;
      /* Abrir no mesmo gesto do usuário evita bloqueio de pop-up. */
      window.open(url, '_blank', 'noopener,noreferrer');
      showFeedback(
        `Pronto, ${data.firstName}! Abrimos o WhatsApp em uma nova aba com a sua mensagem. É só revisar e tocar em enviar. Resposta no mesmo dia útil.`,
        'A aba não abriu? Toque aqui para abrir o WhatsApp.',
        url, true
      );
    });

    if (mailBtn) {
      mailBtn.addEventListener('click', () => {
        const data = readForm();
        if (!data) return;
        const subject = 'Contato pelo site — FR TECH';
        const href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(data.text)}`;
        window.location.href = href;
        showFeedback(
          `Pronto, ${data.firstName}! Abrimos o seu aplicativo de e-mail com a mensagem pronta. Resposta no mesmo dia útil.`,
          `Não abriu? Escreva para ${MAIL_TO}.`,
          href, false
        );
      });
    }
  }
});
