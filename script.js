document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) document.documentElement.classList.add('reduced-motion');

  // ── Copyright year ───────────────────────────────────────
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  // ── Mobile nav ──────────────────────────────────────────
  const menuToggle = document.getElementById('menuToggle');
  const nav        = document.getElementById('nav');
  const navLinks   = document.querySelectorAll('.nav a');

  const closeMenu = () => {
    if (!nav || !menuToggle) return;
    nav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    navLinks.forEach((l) => l.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // ── Portal scroll engine ─────────────────────────────────
  const heroEl   = document.getElementById('hero');
  const panelL   = document.getElementById('heroPanelL');
  const panelR   = document.getElementById('heroPanelR');
  const bgImg    = document.getElementById('heroBgImg');
  const duotone  = document.getElementById('heroDuotone');
  const dotL     = document.getElementById('heroDotL');
  const dotR     = document.getElementById('heroDotR');
  const wordmark = document.getElementById('heroWordmark');
  const wmL      = document.getElementById('wmL');
  const wmR      = document.getElementById('wmR');

  if (!prefersReducedMotion && heroEl && panelL && panelR) {
    let rafPending = false;

    const getProgress = () => {
      const heroH    = heroEl.offsetHeight;
      const scrollable = heroH - window.innerHeight;
      return scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
    };

    const applyPortal = () => {
      rafPending = false;
      const p = getProgress();

      /* Panels slide outward past their own width */
      const panelW = panelL.offsetWidth;
      const travel = panelW + 20;
      panelL.style.transform = `translateX(${-p * travel}px)`;
      panelR.style.transform = `translateX(${p  * travel}px)`;

      /* Background un-zooms to scale(1) */
      if (bgImg) bgImg.style.transform = `scale(${1.08 - p * 0.08})`;

      /* Duotone wash fades in subtly */
      if (duotone) duotone.style.opacity = p * 0.18;

      /* Dots: travel from center to opposite corners */
      const stageW  = window.innerWidth;
      const stageH  = window.innerHeight;
      const dxTarget = stageW * 0.42;
      const dyTarget = stageH * 0.38;
      if (dotL) dotL.style.transform = `translate(${-p * dxTarget}px, ${-p * dyTarget}px)`;
      if (dotR) dotR.style.transform = `translate(${p  * dxTarget}px, ${p  * dyTarget}px)`;

      /* Wordmark: tighten tracking, scale up, then fade */
      if (wordmark && wmL && wmR) {
        const pLs = Math.min(1, p / 0.6);   /* 0→1 as p goes 0→0.6 */
        const pSc = Math.min(1, p / 0.5);   /* 0→1 as p goes 0→0.5 */
        const pFd = p < 0.72 ? 0 : (p - 0.72) / 0.28;

        const tracking   =  0.08 - pLs * 0.10;   /* 0.08em → -0.02em */
        const scaleVal   =  1    + pSc * 0.42;    /* 1 → 1.42 */
        const opacityVal =  1    - pFd;

        wordmark.style.letterSpacing = `${tracking}em`;
        wordmark.style.transform     = `translate(-50%, -50%) scale(${scaleVal})`;
        wordmark.style.opacity       = opacityVal;

        /* Each half spreads outward from center */
        const lW = wmL.offsetWidth || 0;
        const rW = wmR.offsetWidth || 0;
        wmL.style.transform = `translateX(${-p * lW * 0.5}px)`;
        wmR.style.transform = `translateX(${p  * rW * 0.5}px)`;
      }
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(applyPortal);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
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
        const rect    = statementSec.getBoundingClientRect();
        const center  = rect.top + rect.height / 2;
        const offset  = (window.innerHeight / 2 - center) / window.innerHeight;
        const dy  = offset * 60;
        const rot = offset * 4 - 2;
        statementFig.style.transform = `translateY(calc(-50% + ${dy}px)) rotate(${rot}deg)`;
      });
    };
    window.addEventListener('scroll', onScrollFig, { passive: true });
  }

  // ── Throwable card deck ──────────────────────────────────
  const deck     = document.getElementById('cardDeck');
  const deckDots = document.getElementById('deckDots');

  if (deck) {
    const cards     = Array.from(deck.querySelectorAll('.card'));
    const dotBtns   = deckDots ? Array.from(deckDots.querySelectorAll('.deck-dot')) : [];
    const N         = cards.length;
    let   topIdx    = 0;
    let   throwing  = false;

    /* zLevel 0 = top card (no visual offset), zLevel N-1 = furthest back */
    const getZLevel = (cardIndex) => {
      for (let i = 0; i < N; i++) {
        if ((topIdx + i) % N === cardIndex) return i;
      }
      return 0;
    };

    const renderStack = (animate) => {
      cards.forEach((card, ci) => {
        const zLevel = getZLevel(ci);
        const isTop  = zLevel === 0;
        /* relI 0 = top (smallest offset), increases toward back */
        const tx  = zLevel * 5;
        const ty  = -zLevel * 3;
        const rot = zLevel * 2;
        const sc  = 1 - zLevel * 0.025;
        const zi  = N - zLevel;

        card.style.zIndex = zi;

        if (!animate || isTop) {
          /* Instant reposition (no transition) */
          card.style.transition = 'none';
          card.style.opacity    = '1';
          card.style.transform  = `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`;
        } else {
          /* Remaining cards shuffle to new positions with easing */
          card.style.transition = 'transform 400ms cubic-bezier(0.16,1,0.3,1), opacity 300ms';
          card.style.opacity    = '1';
          card.style.transform  = `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc})`;
        }
      });

      dotBtns.forEach((dot, i) => {
        const active = i === topIdx;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    };

    renderStack(false);

    const throwCard = (direction) => {
      if (throwing) return;
      throwing = true;
      const topCard   = cards[topIdx];
      const throwDist = deck.offsetWidth * 1.4;

      topCard.style.transition = 'transform 400ms cubic-bezier(0.4,0,0.6,1), opacity 350ms';
      topCard.style.transform  = `translateX(${direction * throwDist}px) rotate(${direction * 22}deg) scale(.9)`;
      topCard.style.opacity    = '0';

      setTimeout(() => {
        topIdx = (topIdx + 1) % N;
        renderStack(true);

        /* Reset thrown card off-screen silently after re-stack */
        setTimeout(() => {
          topCard.style.transition = 'none';
          topCard.style.opacity    = '1';
          throwing = false;
        }, 60);
      }, 400);
    };

    /* Pointer drag */
    let startX   = 0;
    let currentDX = 0;
    let dragging  = false;

    deck.addEventListener('pointerdown', (e) => {
      if (throwing) return;
      dragging  = true;
      startX    = e.clientX;
      currentDX = 0;
      deck.setPointerCapture(e.pointerId);
      cards[topIdx].style.transition = 'none';
    });

    deck.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      currentDX = e.clientX - startX;
      const rot = (currentDX / 300) * 12;
      const sc  = Math.min(1 + Math.abs(currentDX) / 1000, 1.04);
      /* Top card base is 0,0 — drag is pure translation from that origin */
      cards[topIdx].style.transform = `translate(${currentDX}px, 0px) rotate(${rot}deg) scale(${sc})`;
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      const threshold = deck.offsetWidth * 0.1;
      if (Math.abs(currentDX) > threshold) {
        throwCard(currentDX > 0 ? 1 : -1);
      } else {
        /* Snap top card back to its rest position (relI = 0, so tx=0, ty=0) */
        const topCard = cards[topIdx];
        topCard.style.transition = 'transform 360ms cubic-bezier(0.16,1,0.3,1)';
        topCard.style.transform  = 'translate(0px, 0px) rotate(0deg) scale(1)';
      }
    };

    deck.addEventListener('pointerup',     endDrag);
    deck.addEventListener('pointercancel', endDrag);

    /* Keyboard */
    deck.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft')  { throwCard(-1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { throwCard(1);  e.preventDefault(); }
    });

    /* Dot navigation */
    dotBtns.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        if (throwing) return;
        topIdx = i;
        renderStack(true);
      });
    });
  }

  // ── Section reveals ──────────────────────────────────────
  if (!prefersReducedMotion) {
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
      { sel: '.statement-body p:nth-child(1)',  delay: '0ms' },
      { sel: '.statement-body p:nth-child(2)',  delay: '60ms' },
      { sel: '.statement-body p:nth-child(3)',  delay: '110ms' },
      { sel: '.statement-body p:nth-child(4)',  delay: '160ms' },
      { sel: '.releases-heading' },
      { sel: '.releases-lede',                  delay: '60ms' },
      { sel: '.releases-actions',               delay: '120ms' },
      { sel: '.roster-head' },
      { sel: '.contact-heading' },
      { sel: '.contact-lede',                   delay: '60ms' },
      { sel: '.contact-channels',               delay: '120ms' },
      { sel: '.contact-form',                   delay: '80ms',  extra: 'reveal--right' },
      { sel: '.contact-right',                  extra: 'reveal--right' },
      { sel: '.close-heading' },
      { sel: '.close-fine',                     delay: '60ms' },
    ].forEach(({ sel, delay, extra }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.classList.add('reveal');
      if (extra)  el.classList.add(extra);
      if (delay)  el.style.setProperty('--reveal-delay', delay);
      revealObs.observe(el);
    });

    document.querySelectorAll('.roster-item').forEach((item, i) => {
      item.classList.add('reveal');
      item.style.setProperty('--i', i);
      revealObs.observe(item);
    });

    document.querySelectorAll('.dates-table tbody tr').forEach((tr, i) => {
      tr.classList.add('reveal');
      tr.style.setProperty('--i', i);
      revealObs.observe(tr);
    });
  }

  // ── Service pre-select ───────────────────────────────────
  const serviceSelect = document.getElementById('service');
  document.querySelectorAll('[data-select-service]').forEach((cta) => {
    cta.addEventListener('click', () => {
      if (serviceSelect && cta.dataset.selectService) {
        serviceSelect.value = cta.dataset.selectService;
      }
    });
  });

  // ── Contact form validation ──────────────────────────────
  const contactForm  = document.getElementById('contactForm');
  const nameInput    = document.getElementById('name');
  const messageInput = document.getElementById('message');
  const nameError    = document.getElementById('nameError');
  const messageError = document.getElementById('messageError');
  const submitBtn    = document.getElementById('submitBtn');
  const submitLabel  = submitBtn ? submitBtn.querySelector('.btn-submit__label') : null;
  const formFeedback = document.getElementById('formFeedback');

  const clearErrors = () => {
    if (nameInput)    nameInput.removeAttribute('aria-invalid');
    if (messageInput) messageInput.removeAttribute('aria-invalid');
    if (nameError)    nameError.textContent    = '';
    if (messageError) messageError.textContent = '';
  };

  if (contactForm && nameInput && messageInput && submitBtn && formFeedback) {
    [nameInput, messageInput].forEach((input) => {
      input.addEventListener('input', () => {
        input.removeAttribute('aria-invalid');
        const errEl = input === nameInput ? nameError : messageError;
        if (errEl) errEl.textContent = '';
      });
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors();
      formFeedback.hidden = true;

      const nameVal = nameInput.value.trim();
      const msgVal  = messageInput.value.trim();
      let   hasError = false;

      if (nameVal.length < 2) {
        nameInput.setAttribute('aria-invalid', 'true');
        if (nameError) nameError.textContent = 'Informe seu nome para iniciarmos o atendimento.';
        hasError = true;
      }

      if (msgVal.length < 10) {
        messageInput.setAttribute('aria-invalid', 'true');
        if (messageError) messageError.textContent = 'Descreva brevemente seu projeto (mínimo 10 caracteres).';
        hasError = true;
      }

      if (hasError) {
        const firstInvalid = contactForm.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Enviando…';

      setTimeout(() => {
        const selectedService = serviceSelect ? serviceSelect.value : 'Soluções Digitais';
        submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Enviar mensagem';

        formFeedback.textContent = `Recebemos seu contato, ${nameVal}. Nossa equipe retornará sobre ${selectedService} com atenção e transparência.`;
        formFeedback.hidden = false;
        contactForm.reset();
      }, 240);
    });
  }
});
