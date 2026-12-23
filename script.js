document.addEventListener('DOMContentLoaded', () => {
  const WA_NUMBER = '5547984486727';
  const reduceMQ  = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = window.matchMedia('(min-width: 900px)');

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
    ['compromissos', '#processo'],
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

  const root = document.documentElement;
  root.classList.add('js');

  // ═════════════════════════════════════════════════════════
  //  ANIMAÇÕES
  //  Todas são contidas e lentas. Quem usa "reduzir movimento" no sistema
  //  continua vendo as cenas, mas sem o zoom ligado à rolagem e sem parallax.
  //  O botão de pausa (abertura e rodapé) congela tudo e a escolha é lembrada.
  // ═════════════════════════════════════════════════════════
  const hasIO = 'IntersectionObserver' in window;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = {
    get() { try { return localStorage.getItem('frtech-animacoes'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem('frtech-animacoes', v); } catch (e) { /* sem armazenamento */ } },
  };
  let paused = store.get() === 'pausadas';
  root.classList.toggle('mov-reduzido', reduceMQ.matches);

  const play = (v) => {
    if (!v.src && v.dataset.src) v.src = v.dataset.src;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  // ── Vídeos das cenas: carregam perto da tela e só rodam quando visíveis ──
  const heroVideo = document.getElementById('heroVideo');
  const onScreen = new Set();
  const wanted = (v) => !paused && onScreen.has(v) && (!v.dataset.stage || v.classList.contains('is-on'));
  const syncVideo = (v) => { if (wanted(v)) play(v); else v.pause(); };
  const videos = Array.from(document.querySelectorAll('video'));
  if (hasIO) {
    const near = new IntersectionObserver((entries) => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (!isIntersecting) return;
        if (!v.src && v.dataset.src) { v.preload = 'auto'; v.src = v.dataset.src; }
        near.unobserve(v);
      });
    }, { rootMargin: '900px 0px' });
    const seen = new IntersectionObserver((entries) => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting) onScreen.add(v); else onScreen.delete(v);
        syncVideo(v);
      });
    }, { rootMargin: '80px 0px' });
    videos.forEach((v) => { if (v.dataset.src) near.observe(v); seen.observe(v); });
  }

  // ── Botão de pausa geral ─────────────────────────────────
  const heroPause = document.getElementById('heroPause');
  const footToggle = document.querySelector('[data-anim-toggle]');
  let mapLoop = () => {};
  const syncPause = () => {
    root.classList.toggle('anim-off', paused);
    const label = paused ? 'Ativar animações' : 'Pausar animações';
    if (heroPause) { heroPause.setAttribute('aria-pressed', String(paused)); heroPause.setAttribute('aria-label', label); }
    if (footToggle) { footToggle.setAttribute('aria-pressed', String(paused)); footToggle.textContent = label; }
    videos.forEach(syncVideo);
    if (paused && heroVideo) heroVideo.pause();
    mapLoop();
  };
  [heroPause, footToggle].forEach((b) => b && b.addEventListener('click', () => {
    paused = !paused;
    store.set(paused ? 'pausadas' : 'ativas');
    syncPause();
  }));

  // ── Turbina: acelera com a velocidade da rolagem ─────────
  if (heroVideo) {
    let last = window.scrollY; let rate = 1; let boost = 0; let raf = 0;
    const ease = () => {
      raf = 0;
      boost *= 0.94;
      const next = 1 + Math.min(3, boost);
      if (Math.abs(next - rate) > 0.03) { rate = next; heroVideo.playbackRate = rate; }
      if (boost > 0.02) raf = requestAnimationFrame(ease);
      else if (rate !== 1) { rate = 1; heroVideo.playbackRate = 1; }
    };
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < window.innerHeight) boost = Math.min(3, boost + Math.abs(y - last) / 60);
      last = y;
      if (!raf) raf = requestAnimationFrame(ease);
    }, { passive: true });
  }

  // ── Cabeçalho: transparente sobre a abertura, sólido depois ──
  const header = document.getElementById('navBar');
  const heroEl = document.getElementById('hero');
  if (header && heroEl && hasIO) {
    new IntersectionObserver(([e]) => header.classList.toggle('is-solid', !e.isIntersecting),
      { rootMargin: '-90px 0px 0px 0px', threshold: 0.12 }).observe(heroEl);
  }

  // ── Títulos: cada palavra sobe de trás de uma linha ───────
  const splitWords = (el) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        n.data.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w';
          const t = document.createElement('span'); t.textContent = part; t.style.setProperty('--i', i++);
          w.append(t); frag.append(w);
        });
        n.replaceWith(frag);
      });
    };
    walk(el);
    el.classList.add('sobe');
  };

  // ── Entradas ao rolar ─────────────────────────────────────
  if (hasIO) {
    const enter = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('on');
        enter.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });

    document.querySelectorAll('.hero h1, .h2, .close h2, .sol h3').forEach((h) => { splitWords(h); enter.observe(h); });
    /* linhas que se desenham, com o conteúdo entrando logo depois */
    ['.sol ul', '.steps', '.promises', '.values-list', '.faq-list', '.channels'].forEach((sel) => {
      document.querySelectorAll(sel).forEach((list) => Array.from(list.children).forEach((item, i) => {
        item.classList.add('linha');
        item.style.setProperty('--d', `${Math.min(i, 5) * 80}ms`);
        enter.observe(item);
      }));
    });
    document.querySelectorAll('.sol-intro > div, .process-head > p, .sol > p, .sol .link, .process-cta, .about-text p, .faq-head > p, .faq-head .btn, .contact-side > p, .contact-form, .close p, .close .actions, .hero-foot')
      .forEach((el) => { el.classList.add('entra'); enter.observe(el); });
    document.querySelectorAll('.about-photo').forEach((el) => { el.classList.add('cortina'); enter.observe(el); });
  }

  // ── Soluções: a peça 3D fixa troca conforme o texto central ──
  const stageItems = Array.from(document.querySelectorAll('.stage-item'));
  if (stageItems.length && hasIO) {
    const solObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        stageItems.forEach((v) => {
          v.classList.toggle('is-on', v.dataset.stage === entry.target.dataset.sol);
          syncVideo(v);
        });
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    document.querySelectorAll('[data-sol]').forEach((el) => solObs.observe(el));
  }

  // ── Etapas: a que está no centro da tela fica acesa ──────
  const steps = Array.from(document.querySelectorAll('.step'));
  if (steps.length && hasIO) {
    const stepObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) steps.forEach((s) => s.classList.toggle('is-atual', s === e.target));
      });
    }, { rootMargin: '-48% 0px -48% 0px' });
    steps.forEach((s) => stepObs.observe(s));
  }

  // ── Mouse: a cena e as peças acompanham de leve o cursor ──
  if (finePointer) {
    const follow = (area, target, max) => {
      if (!area || !target) return;
      let x = 0; let y = 0; let cx = 0; let cy = 0; let raf = 0;
      const tick = () => {
        cx += (x - cx) * 0.07; cy += (y - cy) * 0.07;
        target.style.setProperty('--px', (cx * max).toFixed(2));
        target.style.setProperty('--py', (cy * max).toFixed(2));
        raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.002 ? requestAnimationFrame(tick) : 0;
      };
      const go = () => { if (!raf && !paused) raf = requestAnimationFrame(tick); };
      area.addEventListener('pointermove', (e) => {
        const r = area.getBoundingClientRect();
        x = ((e.clientX - r.left) / r.width - 0.5) * 2; y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        go();
      });
      area.addEventListener('pointerleave', () => { x = 0; y = 0; go(); });
    };
    follow(heroEl, document.querySelector('.hero-media'), 1);
    follow(document.querySelector('.showcase'), document.querySelector('.stage-inner'), 1);
  }

  // ── Mapa: pulsos saindo de Joinville e onda de luz nos pinos ──
  /* Os pontos foram projetados pela mesma câmera do render, por isso a luz
     cai exatamente sobre os arcos e os pinos da imagem. */
  const canvas = document.getElementById('mapaLuz');
  if (canvas && hasIO && window.fetch) {
    const ctx = canvas.getContext('2d');
    let data = null; let visible = false; let raf = 0; let k = 1; let loading = false;
    const glow = document.createElement('canvas'); glow.width = glow.height = 64;
    const g = glow.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(225,235,255,1)'); gr.addColorStop(0.18, 'rgba(130,168,255,.85)'); gr.addColorStop(1, 'rgba(31,75,245,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);

    const fit = () => {
      const w = canvas.clientWidth; if (!w || !data) return;
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(w * dpr * data.h / data.w);
      k = canvas.width / data.w;
    };
    const spot = (x, y, r, a) => { ctx.globalAlpha = a; ctx.drawImage(glow, x * k - r, y * k - r, r * 2, r * 2); };
    const WAVE = 4200; const BAND = 26;

    const draw = (now) => {
      raf = 0;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';
      /* onda */
      const t = (now % WAVE) / WAVE; const reach = t * data.max * 1.08; const P = data.pinos;
      ctx.fillStyle = '#2f62ff';
      for (let i = 0; i < P.length; i += 4) {
        const off = Math.abs(P[i + 3] - reach);
        if (off > BAND) continue;
        const a = (1 - off / BAND) * (1 - t * 0.7);
        ctx.globalAlpha = a;
        const r = Math.max(1, P[i + 2] * k);
        ctx.beginPath(); ctx.ellipse(P[i] * k, P[i + 1] * k, r, r * 0.6, 0, 0, 6.2832); ctx.fill();
      }
      /* base em Joinville */
      const beat = 0.6 + 0.4 * Math.sin(now / 420);
      spot(data.base[0], data.base[1], 150 * k * (1 + beat * 0.25), 0.55 * beat + 0.2);
      /* pulsos nos arcos */
      ctx.lineCap = 'round';
      data.arcos.forEach((A, n) => {
        const dur = 2300 + (n * 377) % 1500;
        const p = ((now + n * 911) % (dur + 900)) / dur;
        const last = A.length / 2 - 1;
        const at = (q) => { const s = Math.max(0, Math.min(1, q)) * last; const i = Math.min(last - 1, Math.floor(s)); const f = s - i; return [A[i * 2] + (A[i * 2 + 2] - A[i * 2]) * f, A[i * 2 + 1] + (A[i * 2 + 3] - A[i * 2 + 1]) * f]; };
        const e = p < 1 ? 1 - Math.pow(1 - p, 1.7) : 1;
        if (p < 1) {
          let prev = at(e - 0.26);
          for (let s = 1; s <= 12; s += 1) {
            const c = at(e - 0.26 + 0.26 * s / 12);
            ctx.globalAlpha = Math.pow(s / 12, 1.6); ctx.strokeStyle = '#9db8ff'; ctx.lineWidth = Math.max(1, 13 * k * s / 12);
            ctx.beginPath(); ctx.moveTo(prev[0] * k, prev[1] * k); ctx.lineTo(c[0] * k, c[1] * k); ctx.stroke(); prev = c;
          }
          spot(prev[0], prev[1], 62 * k, 1);
        }
        /* chegada */
        const hit = (p - 0.96) * dur / 900;
        if (hit > 0 && hit < 1) { const d = at(1); spot(d[0], d[1], (40 + 150 * hit) * k, 1 - hit); }
      });
      ctx.globalAlpha = 1;
      if (visible && !paused) raf = requestAnimationFrame(draw);
    };
    mapLoop = () => { if (data && visible && !paused && !raf) raf = requestAnimationFrame(draw); };
    const load = () => {
      if (loading) return; loading = true;
      fetch(canvas.dataset.pontos).then((r) => r.json()).then((d) => {
        d.max = 0; for (let i = 3; i < d.pinos.length; i += 4) d.max = Math.max(d.max, d.pinos[i]);
        data = d; fit(); mapLoop();
      }).catch(() => {});
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '700px 0px' }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; mapLoop(); }).observe(canvas);
    window.addEventListener('resize', fit, { passive: true });
  }

  syncPause();
  requestAnimationFrame(() => root.classList.add('pronto'));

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
