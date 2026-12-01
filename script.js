document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 0. Header glass-on-scroll
  const header = document.getElementById('header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 0b. Spotlight cursor tracking on .spotlight-card elements
  if (finePointer) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      });
    });
  }

  // 1. Mobile Navigation
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');
  const navLinks = document.querySelectorAll('.nav a');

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

    navLinks.forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // 2. Clipped-Overlay Solution Tabs & Stage Views
  const tabsTrack = document.querySelector('.tabs-track');
  const clipLayer = document.querySelector('.tabs-clip-layer');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.solution-panel');
  const stageViews = document.querySelectorAll('.stage-view');
  const stageLabel = document.getElementById('stageLabel');

  const stageLabels = {
    sites: 'Demonstração ilustrativa · Sites e Landing Pages',
    whatsapp: 'Simulação ilustrativa · Automação para WhatsApp',
    marketing: 'Estrutura estratégica · Marketing Digital',
    crm: 'Fluxo ilustrativo · CRM e Estratégias',
  };

  const updateClipHighlight = (activeBtn) => {
    if (!tabsTrack || !clipLayer || !activeBtn) return;
    const trackWidth = clipLayer.offsetWidth;
    if (!trackWidth) return;

    const btnLeft = activeBtn.offsetLeft - clipLayer.offsetLeft;
    const btnRight = trackWidth - (btnLeft + activeBtn.offsetWidth);
    const leftPct = Math.max(0, (btnLeft / trackWidth) * 100);
    const rightPct = Math.max(0, (btnRight / trackWidth) * 100);

    clipLayer.style.clipPath = `inset(0 ${rightPct.toFixed(2)}% 0 ${leftPct.toFixed(2)}% round 9999px)`;
  };

  const activateSolutionTab = (targetBtn) => {
    const key = targetBtn.dataset.tab;
    if (!key) return;

    tabButtons.forEach((btn) => {
      const isTarget = btn === targetBtn;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', String(isTarget));
    });

    updateClipHighlight(targetBtn);

    panels.forEach((panel) => {
      const matches = panel.id === `panel-${key}`;
      panel.hidden = !matches;
      panel.classList.toggle('is-active', matches);
      panel.tabIndex = matches ? 0 : -1;
    });

    stageViews.forEach((view) => {
      const matches = view.dataset.stage === key;
      view.hidden = !matches;
      view.classList.toggle('is-active', matches);
    });

    if (stageLabel && stageLabels[key]) {
      stageLabel.textContent = stageLabels[key];
    }
  };

  if (tabButtons.length > 0) {
    const initialTab = document.querySelector('.tab-btn.is-active') || tabButtons[0];
    requestAnimationFrame(() => updateClipHighlight(initialTab));

    window.addEventListener('resize', () => {
      const current = document.querySelector('.tab-btn.is-active');
      if (current) updateClipHighlight(current);
    });

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => activateSolutionTab(btn));
    });

    tabButtons.forEach((btn, i) => {
      btn.addEventListener('keydown', (e) => {
        let next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % tabButtons.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabButtons.length) % tabButtons.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabButtons.length - 1;
        if (next >= 0) { e.preventDefault(); activateSolutionTab(tabButtons[next]); tabButtons[next].focus(); }
      });
    });
  }

  // 3. Responsive Preview Toggle (Sites Mockup)
  const deviceButtons = document.querySelectorAll('.device-btn');
  const siteMockup = document.getElementById('siteMockup');
  deviceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.device;
      if (!mode || !siteMockup) return;
      deviceButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      siteMockup.setAttribute('data-device', mode);
    });
  });

  // 4. Interactive WhatsApp + CRM Simulator
  const scenarioButtons = document.querySelectorAll('.scenario-btn');
  const waChat = document.getElementById('waChat');
  const scenarios = {
    orcamento: {
      incoming: 'Olá! Gostaria de saber como funciona um site para minha empresa.',
      bot: 'Olá! Bem-vindo à FR TECH. Para agilizar seu atendimento, qual solução você procura?',
      crm: 'Qualificação → Sites e Landing Pages',
    },
    suporte: {
      incoming: 'Oi! Já temos atendimento, mas queremos organizar os contatos no WhatsApp.',
      bot: 'Perfeito! Vamos direcionar você para nossa equipe estruturar o fluxo e o CRM ideal.',
      crm: 'Atendimento → Automação e CRM',
    },
  };

  scenarioButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.scenario;
      const data = scenarios[key];
      if (!data || !waChat) return;

      scenarioButtons.forEach((b) => b.classList.toggle('is-active', b === btn));

      waChat.replaceChildren();
      const createMsg = (cls, text, isCrm = false) => {
        const div = document.createElement('div');
        div.className = `wa-msg ${cls}`;
        if (isCrm) {
          const badge = document.createElement('span');
          badge.className = 'crm-badge';
          badge.textContent = 'CRM';
          const span = document.createElement('span');
          span.textContent = 'Lead registrado em ';
          const strong = document.createElement('strong');
          strong.textContent = text;
          span.appendChild(strong);
          div.append(badge, span);
        } else {
          div.textContent = text;
        }
        return div;
      };

      waChat.append(
        createMsg('wa-msg--in', data.incoming),
        createMsg('wa-msg--bot', data.bot),
        createMsg('wa-msg--crm', data.crm, true)
      );
    });
  });

  // 5. Damped Spring 3D Perspective Tilt on Stage
  const stage3d = document.getElementById('stage3d');
  if (stage3d && finePointer && !prefersReducedMotion) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    const animateTilt = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;

      stage3d.style.transform = `rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;

      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        rafId = requestAnimationFrame(animateTilt);
      } else {
        stage3d.style.transform = `rotateX(${targetX.toFixed(2)}deg) rotateY(${targetY.toFixed(2)}deg)`;
        rafId = null;
      }
    };

    const scheduleTilt = () => {
      if (!rafId) rafId = requestAnimationFrame(animateTilt);
    };

    stage3d.addEventListener('pointermove', (event) => {
      const rect = stage3d.getBoundingClientRect();
      const normX = (event.clientX - rect.left) / rect.width - 0.5;
      const normY = (event.clientY - rect.top) / rect.height - 0.5;
      targetY = normX * 7;
      targetX = -normY * 6;
      scheduleTilt();
    });

    stage3d.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      scheduleTilt();
    });
  }

  // 6. Purpose / Mission / Vision Tabs
  const pmvTabs = document.querySelectorAll('.pmv-tab');
  const pmvQuestion = document.getElementById('pmvQuestion');
  const pmvAnswer = document.getElementById('pmvAnswer');
  const pmvCopy = {
    proposito: {
      q: 'Por que existimos?',
      a: 'Conectar empresas a novas oportunidades por meio da tecnologia, facilitando seu crescimento, fortalecendo sua presença digital e contribuindo para sua evolução no mercado.',
    },
    missao: {
      q: 'O que fazemos?',
      a: 'Desenvolver soluções tecnológicas e estratégias digitais que fortaleçam a presença online das empresas, otimizem seus processos e ampliem suas oportunidades de crescimento, oferecendo serviços com qualidade, eficiência e responsabilidade.',
    },
    visao: {
      q: 'Onde queremos chegar?',
      a: 'Ser uma empresa de referência em soluções digitais, reconhecida pela inovação, qualidade dos serviços, confiança e compromisso com o crescimento dos nossos clientes.',
    },
  };

  pmvTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.pmv;
      const item = pmvCopy[key];
      if (!item || !pmvQuestion || !pmvAnswer) return;

      pmvTabs.forEach((t) => {
        const isCurrent = t === tab;
        t.classList.toggle('is-active', isCurrent);
        t.setAttribute('aria-selected', String(isCurrent));
      });

      pmvQuestion.textContent = item.q;
      pmvAnswer.textContent = item.a;
    });
  });

  // 7. Pre-select solution in contact form from CTA buttons
  const serviceSelect = document.getElementById('service');
  document.querySelectorAll('[data-select-service]').forEach((cta) => {
    cta.addEventListener('click', () => {
      if (serviceSelect && cta.dataset.selectService) {
        serviceSelect.value = cta.dataset.selectService;
      }
    });
  });

  // Copyright year
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = new Date().getFullYear();

  // 8. Accessible Contact Form Validation & States
  const contactForm = document.getElementById('contactForm');
  const nameInput = document.getElementById('name');
  const messageInput = document.getElementById('message');
  const nameError = document.getElementById('nameError');
  const messageError = document.getElementById('messageError');
  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = submitBtn ? submitBtn.querySelector('.btn-submit__label') : null;
  const formFeedback = document.getElementById('formFeedback');

  const clearErrors = () => {
    if (nameInput) nameInput.removeAttribute('aria-invalid');
    if (messageInput) messageInput.removeAttribute('aria-invalid');
    if (nameError) nameError.textContent = '';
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

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      clearErrors();
      formFeedback.hidden = true;

      const nameVal = nameInput.value.trim();
      const msgVal = messageInput.value.trim();
      let hasError = false;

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
      if (submitLabel) submitLabel.textContent = 'Enviando...';

      setTimeout(() => {
        const selectedService = serviceSelect ? serviceSelect.value : 'Soluções Digitais';
        submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Enviar mensagem';

        formFeedback.textContent = `Recebemos seu contato, ${nameVal}. Nossa equipe retornará sobre ${selectedService} com atenção e transparência.`;
        formFeedback.hidden = false;
        contactForm.reset();
      }, 220);
    });
  }
});
