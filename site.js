(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = window.matchMedia('(min-width: 1051px)');

  // 0. Cover Ambient Video Reel (crossfading full-bleed clips behind OpenTac)
  // Tip: Replace this array with a single { src, poster } item anytime you record a unified OpenTac teaser MP4.
  const COVER_REEL = [
    {
      label: 'Empty Can Select',
      src: 'assets/mem/can-select.mp4',
      poster: 'assets/mem/can-select.jpg',
    },
    {
      label: 'Real Gear Assembly',
      src: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/gear_assembly/standard/success/demo.mp4',
      poster: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/gear_assembly/standard/success/poster.webp',
    },
    {
      label: 'Tactile Strap Tension',
      src: 'assets/mem/sim-strap.mp4',
      poster: 'assets/mem/sim-strap.jpg',
    },
    {
      label: 'Compositional Manipulation',
      src: 'assets/mem/sim-compositional.mp4',
      poster: 'assets/mem/sim-compositional.jpg',
    },
  ];

  // 1. Sub-project Media Library (bench, mem, omni)
  const MEDIA = {
    bench: [
      {
        type: 'video',
        title: 'Fragile Chip',
        suite: 'OpenTacBench',
        kind: 'bench',
        src: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/grasp_chips/standard/success/demo.mp4',
        poster: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/grasp_chips/standard/success/poster.webp',
      },
      {
        type: 'video',
        title: 'Gear Assembly',
        suite: 'OpenTacBench',
        kind: 'bench',
        src: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/gear_assembly/standard/success/demo.mp4',
        poster: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/gear_assembly/standard/success/poster.webp',
      },
      {
        type: 'video',
        title: 'Insert USB',
        suite: 'OpenTacBench',
        kind: 'bench',
        src: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/insert_usb/standard/success/demo.mp4',
        poster: 'https://fvl-repo.github.io/OpenViTac/assets/demos/real/insert_usb/standard/success/poster.webp',
      },
      {
        type: 'video',
        title: 'Dexterous Piano',
        suite: 'OpenTacBench',
        kind: 'bench',
        src: 'assets/mem/sim-piano.mp4',
        poster: 'assets/mem/sim-piano.jpg',
      },
      {
        type: 'video',
        title: 'Blind Retrieval',
        suite: 'OpenTacBench',
        kind: 'bench',
        src: 'assets/mem/sim-blind.mp4',
        poster: 'assets/mem/sim-blind.jpg',
      },
    ],
    mem: [
      {
        type: 'video',
        title: 'Real Bulb',
        suite: 'OpenTacMem',
        kind: 'mem',
        src: 'assets/mem/real-bulb.mp4',
        poster: 'assets/mem/real-bulb.jpg',
      },
      {
        type: 'video',
        title: 'Real Weight',
        suite: 'OpenTacMem',
        kind: 'mem',
        src: 'assets/mem/real-weight.mp4',
        poster: 'assets/mem/real-weight.jpg',
      },
      {
        type: 'video',
        title: 'Strap Tension',
        suite: 'OpenTacMem',
        kind: 'mem',
        src: 'assets/mem/sim-strap.mp4',
        poster: 'assets/mem/sim-strap.jpg',
      },
      {
        type: 'video',
        title: 'Can Transfer',
        suite: 'Mem → Bench',
        kind: 'mem',
        src: 'assets/mem/can-select.mp4',
        poster: 'assets/mem/can-select.jpg',
      },
    ],
    omni: [
      {
        type: 'image',
        title: 'Real2Sim Alignment (Preview)',
        suite: 'OpenTacOmni',
        kind: 'omni',
        src: 'assets/bench/real_sim_alignment-800.webp',
      },
      {
        type: 'image',
        title: 'Scene Diversification',
        suite: 'OpenTacOmni',
        kind: 'omni',
        src: 'assets/bench/scene_diversity-800.webp',
      },
    ],
  };

  const runway = document.getElementById('hero-runway');
  const hero = document.getElementById('hero-stage');
  const heroCover = document.getElementById('hero-cover');
  const heroSplit = document.getElementById('hero-split');
  const viewport = document.getElementById('studio-viewport');
  const tabs = [...document.querySelectorAll('.mode-tab')];
  const views = [...document.querySelectorAll('.pane-view')];
  const pill = document.getElementById('dock-pill');
  const player = document.getElementById('stage-player');
  const stageImg = document.getElementById('stage-image');
  const badge = document.getElementById('cinema-badge');
  const taskLabel = document.getElementById('cinema-task');
  const dock = document.getElementById('cinema-dock');
  const toggleBtn = document.getElementById('video-toggle');
  const coverVidA = document.getElementById('cover-vid-a');
  const coverVidB = document.getElementById('cover-vid-b');
  const coverDotsWrap = document.getElementById('cover-reel-dots');
  const coverToggleBtn = document.getElementById('cover-bg-toggle');
  let switchTimer;
  let userPaused = false;
  let coverPaused = false;
  let coverIdx = 0;
  let coverActiveEl = coverVidA;
  let coverIdleEl = coverVidB;
  let coverTimer;
  let scrollRaf = false;

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  function syncCoverDots() {
    if (!coverDotsWrap) return;
    coverDotsWrap.querySelectorAll('.cover-dot').forEach((d, idx) => {
      d.classList.toggle('is-active', idx === coverIdx);
      d.setAttribute('aria-pressed', String(idx === coverIdx));
    });
  }

  function setCoverPlaying(shouldPlay) {
    if (!coverActiveEl) return;
    if (shouldPlay && !coverPaused && !motion.matches) {
      coverActiveEl.play().catch(() => {});
    } else {
      coverVidA?.pause();
      coverVidB?.pause();
    }
  }

  function showCoverClip(nextIdx, immediate = false) {
    if (!coverActiveEl || !coverIdleEl || !COVER_REEL.length) return;
    const idx = ((nextIdx % COVER_REEL.length) + COVER_REEL.length) % COVER_REEL.length;
    if (idx === coverIdx && !immediate) return;
    coverIdx = idx;
    syncCoverDots();

    const item = COVER_REEL[idx];
    const incoming = coverIdleEl;
    const outgoing = coverActiveEl;

    incoming.poster = item.poster || '';
    if (incoming.getAttribute('src') !== item.src) {
      incoming.src = item.src;
      incoming.load();
    }
    incoming.currentTime = 0;

    const finishSwap = () => {
      incoming.classList.add('is-active');
      outgoing.classList.remove('is-active');
      coverActiveEl = incoming;
      coverIdleEl = outgoing;
      const coverVisible = !desktopMQ.matches || hero?.dataset.expanded !== 'true';
      if (coverVisible && !coverPaused && !motion.matches) {
        incoming.play().catch(() => {});
      }
      setTimeout(() => {
        if (outgoing !== coverActiveEl) outgoing.pause();
      }, 950);
    };

    if (immediate || motion.matches || incoming.readyState >= 2) {
      finishSwap();
    } else {
      let done = false;
      const onReady = () => {
        if (done) return;
        done = true;
        incoming.removeEventListener('canplay', onReady);
        finishSwap();
      };
      incoming.addEventListener('canplay', onReady, { once: true });
      setTimeout(onReady, 700);
    }
  }

  function restartCoverTimer() {
    clearInterval(coverTimer);
    if (COVER_REEL.length <= 1 || motion.matches) return;
    coverTimer = setInterval(() => {
      const coverVisible = !desktopMQ.matches || hero?.dataset.expanded !== 'true';
      if (coverVisible && !coverPaused && !document.hidden) {
        showCoverClip(coverIdx + 1);
      }
    }, 6500);
  }

  if (coverDotsWrap && COVER_REEL.length) {
    coverDotsWrap.innerHTML = '';
    COVER_REEL.forEach((item, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `cover-dot${idx === 0 ? ' is-active' : ''}`;
      dot.title = item.label;
      dot.setAttribute('aria-label', `Show ${item.label}`);
      dot.addEventListener('click', () => {
        coverPaused = false;
        if (coverToggleBtn) coverToggleBtn.textContent = 'Pause';
        showCoverClip(idx);
        restartCoverTimer();
      });
      coverDotsWrap.appendChild(dot);
    });
  }

  coverToggleBtn?.addEventListener('click', () => {
    coverPaused = !coverPaused;
    coverToggleBtn.textContent = coverPaused ? 'Play' : 'Pause';
    setCoverPlaying(!coverPaused);
  });

  if (motion.matches) {
    coverVidA?.pause();
    if (coverToggleBtn) coverToggleBtn.textContent = 'Play';
  } else {
    coverVidA?.play().catch(() => {});
    restartCoverTimer();
  }

  function syncPill() {
    const active = document.querySelector('.mode-tab.is-active');
    if (!active || !pill) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }

  function syncToggleBtn() {
    if (!toggleBtn || !player) return;
    if (player.hidden) {
      toggleBtn.hidden = true;
      return;
    }
    toggleBtn.hidden = false;
    toggleBtn.textContent = player.paused ? 'Play' : 'Pause';
  }

  toggleBtn?.addEventListener('click', () => {
    if (!player || player.hidden) return;
    if (player.paused) {
      userPaused = false;
      player.play().catch(() => {});
    } else {
      userPaused = true;
      player.pause();
    }
  });
  player?.addEventListener('play', syncToggleBtn);
  player?.addEventListener('pause', syncToggleBtn);

  function loadItem(item, btn, immediate = false) {
    if (!item) return;
    badge.textContent = item.suite;
    badge.className = `studio-badge${item.kind === 'mem' ? ' is-mem' : item.kind === 'omni' ? ' is-omni' : ''}`;
    taskLabel.textContent = item.title;
    dock.querySelectorAll('.dock-clip').forEach(b => b.classList.toggle('is-active', b === btn));

    const swap = () => {
      if (item.type === 'image') {
        player.pause();
        player.hidden = true;
        stageImg.hidden = false;
        stageImg.src = item.src;
        stageImg.alt = item.title;
      } else {
        stageImg.hidden = true;
        player.hidden = false;
        if (player.getAttribute('src') !== item.src) {
          player.poster = item.poster || '';
          player.src = item.src;
          player.load();
        }
        const splitActive = !desktopMQ.matches || hero.dataset.expanded === 'true';
        if (splitActive && !userPaused && !motion.matches) {
          player.play().catch(() => {});
        }
      }
      syncToggleBtn();
      viewport?.classList.remove('is-switching');
    };

    clearTimeout(switchTimer);
    if (immediate || motion.matches) {
      swap();
    } else {
      viewport?.classList.add('is-switching');
      switchTimer = setTimeout(swap, 130);
    }
  }

  function renderDock(paper, immediate = false) {
    const list = MEDIA[paper] || MEDIA.bench;
    dock.innerHTML = '';
    list.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dock-clip${idx === 0 ? ' is-active' : ''}`;
      btn.textContent = item.title;
      btn.addEventListener('click', () => {
        userPaused = false;
        loadItem(item, btn);
      });
      dock.appendChild(btn);
      if (idx === 0) loadItem(item, btn, immediate);
    });
  }

  function selectPaper(paper, immediate = false, animateText = true) {
    if (!MEDIA[paper] || !hero) return;
    hero.dataset.paper = paper;
    tabs.forEach(t => {
      const on = t.dataset.paper === paper;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    views.forEach(v => {
      const on = v.dataset.view === paper;
      v.classList.toggle('is-active', on);
      v.classList.remove('just-switched');
      if (on && animateText) {
        void v.offsetWidth;
        v.classList.add('just-switched');
      }
    });
    syncPill();
    renderDock(paper, immediate);
  }

  // 2. Scroll-Driven Sticky Morph (Centered OpenTac -> Split Left/Right Studio)
  function getRunwayTravel() {
    if (!runway || !hero) return 960;
    return Math.max(320, runway.offsetHeight - hero.offsetHeight);
  }

  function updateHeroScroll() {
    scrollRaf = false;
    if (!runway || !hero) return;

    if (!desktopMQ.matches) {
      hero.style.setProperty('--cover-out', '0');
      hero.style.setProperty('--split-in', '1');
      hero.dataset.expanded = 'true';
      heroCover?.setAttribute('aria-hidden', 'false');
      heroSplit?.setAttribute('aria-hidden', 'false');
      syncPill();
      return;
    }

    const travel = getRunwayTravel();
    const headerOffset = 60;
    const traveled = headerOffset - runway.getBoundingClientRect().top;
    const rawP = clamp01(traveled / travel);

    let coverOut;
    let splitIn;
    if (motion.matches) {
      coverOut = rawP >= 0.28 ? 1 : 0;
      splitIn = rawP >= 0.28 ? 1 : 0;
    } else {
      // 0%..28%: OpenTac glides out; 12%..46%: Split studio glides in;
      // 46%..100%: ~520px pinned dwell plateau so Split studio stays fully visible & centered!
      coverOut = easeOutCubic(clamp01(rawP / 0.28));
      splitIn = easeOutCubic(clamp01((rawP - 0.12) / 0.34));
    }

    hero.style.setProperty('--cover-out', coverOut.toFixed(4));
    hero.style.setProperty('--split-in', splitIn.toFixed(4));

    const isExpanded = rawP >= 0.34;
    const wasExpanded = hero.dataset.expanded === 'true';
    if (isExpanded !== wasExpanded) {
      hero.dataset.expanded = String(isExpanded);
      heroCover?.setAttribute('aria-hidden', String(isExpanded));
      heroSplit?.setAttribute('aria-hidden', String(!isExpanded));
      if (isExpanded) {
        syncPill();
        setCoverPlaying(false);
        if (player && !player.hidden && !userPaused && !motion.matches) {
          player.play().catch(() => {});
        }
      } else {
        player?.pause();
        setCoverPlaying(true);
      }
    }
  }

  function scheduleHeroScroll() {
    if (!scrollRaf) {
      scrollRaf = true;
      requestAnimationFrame(updateHeroScroll);
    }
  }

  function scrollToSplit(paper) {
    if (paper) selectPaper(paper, false, true);
    if (!desktopMQ.matches) {
      heroSplit?.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    const targetY = Math.round(getRunwayTravel() * 0.62);
    window.scrollTo({ top: targetY, behavior: motion.matches ? 'auto' : 'smooth' });
  }

  function scrollToCover() {
    window.scrollTo({ top: 0, behavior: motion.matches ? 'auto' : 'smooth' });
  }

  // Click triggers smoothly scroll along the exact same morph runway!
  document.getElementById('cover-enter-brand')?.addEventListener('click', () => {
    scrollToSplit(hero.dataset.paper || 'bench');
  });
  document.getElementById('scroll-cue-btn')?.addEventListener('click', () => {
    scrollToSplit(hero.dataset.paper || 'bench');
  });
  document.querySelectorAll('[data-open-paper]').forEach(el => {
    el.addEventListener('click', () => scrollToSplit(el.dataset.openPaper));
  });
  tabs.forEach(tab => {
    tab.addEventListener('click', () => selectPaper(tab.dataset.paper, false, true));
  });
  document.getElementById('back-to-cover')?.addEventListener('click', scrollToCover);
  document.getElementById('brand-home')?.addEventListener('click', e => {
    e.preventDefault();
    scrollToCover();
  });

  window.addEventListener('scroll', scheduleHeroScroll, { passive: true });
  window.addEventListener('resize', () => {
    syncPill();
    updateHeroScroll();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      syncPill();
      updateHeroScroll();
    });
  }

  selectPaper('bench', true, false);
  updateHeroScroll();

  // 3. Smooth Scroll-Triggered Stagger Reveals + KPI Counter Animation + Animated Bar Charts
  function animateCounter(el) {
    if (el.dataset.counted || motion.matches) return;
    const target = Number(el.dataset.countTo);
    if (Number.isNaN(target)) return;
    el.dataset.counted = 'true';
    const decimals = Number(el.dataset.countDecimals || 0);
    const suffix = el.dataset.countSuffix || '';
    const pad = Number(el.dataset.countPad || 0);
    const duration = 680;
    const start = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = target * eased;
      let text = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
      if (pad > 0) text = text.padStart(pad, '0');
      el.textContent = text + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window && !motion.matches) {
    document.querySelectorAll('[data-reveal-group]').forEach(group => {
      group.querySelectorAll(':scope > .reveal').forEach((child, idx) => {
        child.style.transitionDelay = `${idx * 65}ms`;
      });
    });

    const revealObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        entry.target.querySelectorAll('[data-count-to]').forEach(animateCounter);
        revealObs.unobserve(entry.target);
      });
    }, { threshold: 0.14 });

    document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

    const resultsGrid = document.getElementById('results-grid');
    if (resultsGrid) {
      resultsGrid.querySelectorAll('.bar-chart').forEach(chart => {
        chart.querySelectorAll('.bar-row b').forEach((bar, idx) => {
          bar.style.transitionDelay = `${idx * 60}ms`;
        });
      });
      const barObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            resultsGrid.classList.add('bars-animated');
            barObs.unobserve(resultsGrid);
          }
        });
      }, { threshold: 0.18 });
      barObs.observe(resultsGrid);
    }
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
    document.getElementById('results-grid')?.classList.add('bars-animated');
  }

  // 3b. Frontier & Tactile RUA Arena (3-Tab Sliding Pill + Choreographed Re-Animation)
  const BENCH7_TASKS = [
    { name: 'Weight', star: true, tm: 86.7, direct: 40.0, tokens: '—' },
    { name: 'Hardness', star: true, tm: 90.0, direct: 90.0, tokens: '—' },
    { name: 'Roughness', star: true, tm: 86.7, direct: 100.0, tokens: '—' },
    { name: 'Compositional', star: false, tm: 73.3, direct: 100.0, tokens: '996k', hot: true },
    { name: 'Strap Pulling', star: false, tm: 90.0, direct: 20.0, tokens: '3.13M', hot: true },
    { name: 'Blind Retrieval', star: false, tm: 90.0, direct: 0.0, tokens: '547k' },
    { name: 'Bulb Tightening', star: false, tm: 80.0, direct: 0.0, tokens: '275k' },
  ];

  const TACTALENT_TASKS = [
    { name: 'Weight Classify', vt: 40, v: 50, vtla: 89, tag: 'OpenVTLA +49', tagKind: 'bench' },
    { name: 'Hardness Classify', vt: 90, v: 70, vtla: 99, tag: 'Touch +20', tagKind: 'frontier' },
    { name: 'Roughness Classify', vt: 100, v: 100, vtla: 100 },
    { name: 'Roughness Regrasp', vt: 100, v: 100, vtla: 90 },
    { name: 'Empty-Can Select', vt: 50, v: 70, vtla: 73, tag: 'TouchMem 83.3%', tagKind: 'mem' },
    { name: 'Grasp Chip', vt: 100, v: 100, vtla: 69 },
    { name: 'Gear Assembly', vt: 80, v: 80, vtla: 91 },
    { name: 'Pull Drawer', vt: 100, v: 100, vtla: 99 },
    { name: 'Insert USB', vt: 100, v: 100, vtla: 27, tag: 'Astra +73', tagKind: 'frontier' },
    { name: 'Insert Block v1', vt: 70, v: 40, vtla: 11, tag: 'Touch +30', tagKind: 'frontier' },
    { name: 'Insert Block v2', vt: 70, v: 76.7, vtla: 8 },
  ];

  const arenaCard = document.getElementById('arena-card');
  const arenaPill = document.getElementById('arena-pill');
  const arenaBench7Rows = document.getElementById('arena-bench7-rows');
  const arenaTaskGrid = document.getElementById('arena-task-grid');
  const arenaTabs = [...document.querySelectorAll('.arena-tab')];
  const arenaPanes = [...document.querySelectorAll('[data-arena-pane]')];
  let arenaInView = false;

  function syncArenaPill() {
    const active = document.querySelector('.arena-tab.is-active');
    if (!active || !arenaPill) return;
    arenaPill.style.width = `${active.offsetWidth}px`;
    arenaPill.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }

  function animateArenaCounters(pane) {
    if (motion.matches || !pane) return;
    pane.querySelectorAll('[data-arena-count]').forEach(el => {
      const target = Number(el.dataset.arenaCount);
      if (Number.isNaN(target)) return;
      const decimals = Number(el.dataset.decimals || 0);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const duration = 620;
      const start = performance.now();
      const token = String(start);
      el.dataset.animToken = token;

      function frame(now) {
        if (el.dataset.animToken !== token) return;
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        const num = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
        el.textContent = `${prefix}${num}${suffix}`;
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function playArenaPane(pane) {
    if (!pane) return;
    if (motion.matches) {
      pane.classList.add('is-animated');
      return;
    }
    pane.classList.remove('is-animated');
    pane.querySelectorAll('.arena-stagger').forEach((el, idx) => {
      el.style.transitionDelay = `${idx * 65}ms`;
    });
    pane.querySelectorAll('.task-cell').forEach((el, idx) => {
      el.style.transitionDelay = `${40 + idx * 28}ms`;
      el.querySelectorAll('.tbar b').forEach((bar, bIdx) => {
        bar.style.transitionDelay = `${110 + idx * 24 + bIdx * 35}ms`;
      });
    });
    pane.querySelectorAll('.b7-row').forEach((row, idx) => {
      row.style.transitionDelay = `${30 + idx * 36}ms`;
      row.querySelectorAll('.b7-bar b').forEach((bar, bIdx) => {
        bar.style.transitionDelay = `${90 + idx * 34 + bIdx * 45}ms`;
      });
    });
    pane.querySelectorAll('.rua-bars .bar-row b').forEach((bar, idx) => {
      bar.style.transitionDelay = `${80 + idx * 70}ms`;
    });
    void pane.offsetWidth;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pane.classList.add('is-animated');
        animateArenaCounters(pane);
      });
    });
  }

  function switchArena(key) {
    arenaTabs.forEach(t => {
      const on = t.dataset.arena === key;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    syncArenaPill();
    let activePane = null;
    arenaPanes.forEach(p => {
      const on = p.dataset.arenaPane === key;
      p.classList.toggle('is-active', on);
      if (!on) p.classList.remove('is-animated');
      else activePane = p;
    });
    if (activePane) playArenaPane(activePane);
  }

  arenaTabs.forEach(tab => {
    tab.addEventListener('click', () => switchArena(tab.dataset.arena));
  });
  document.querySelectorAll('[data-arena-jump]').forEach(btn => {
    btn.addEventListener('click', () => switchArena(btn.dataset.arenaJump));
  });

  if (arenaBench7Rows) {
    const frag = document.createDocumentFragment();
    BENCH7_TASKS.forEach(item => {
      const best = Math.max(item.tm, item.direct);
      const row = document.createElement('div');
      row.className = 'b7-row';
      const tmTxt = Number.isInteger(item.tm) ? `${item.tm}%` : `${item.tm.toFixed(1)}%`;
      const dTxt = Number.isInteger(item.direct) ? `${item.direct}%` : `${item.direct.toFixed(1)}%`;
      row.innerHTML = `
        <span class="b7-name">${item.name}${item.star ? '<sup>*</sup>' : ''}</span>
        <div class="b7-bars">
          <div class="b7-bar is-mem${item.tm === best ? ' is-best' : ''}"><div><b style="--w:${item.tm}%"></b></div><em>${tmTxt}</em></div>
          <div class="b7-bar is-frontier${item.direct === best ? ' is-best' : ''}${item.direct === 0 ? ' is-zero' : ''}"><div><b style="--w:${item.direct}%"></b></div><em>${dTxt}</em></div>
        </div>
        <span class="b7-tok${item.hot ? ' is-hot' : ''}">${item.tokens}</span>
      `;
      frag.appendChild(row);
    });
    arenaBench7Rows.appendChild(frag);
  }

  if (arenaTaskGrid) {
    const frag = document.createDocumentFragment();
    TACTALENT_TASKS.forEach(task => {
      const best = Math.max(task.vt, task.v, task.vtla);
      const cell = document.createElement('article');
      cell.className = 'task-cell';
      const deltaHtml = task.tag
        ? `<span class="task-delta is-${task.tagKind}">${task.tag}</span>`
        : '';
      cell.innerHTML = `
        <div class="task-cell-head">
          <strong>${task.name}</strong>
          ${deltaHtml}
        </div>
        <div class="task-bars">
          <div class="tbar is-frontier${task.vt === best ? ' is-best' : ''}"><span>V+T</span><div><b style="--w:${task.vt}%"></b></div><em>${task.vt}</em></div>
          <div class="tbar is-slate${task.v === best ? ' is-best' : ''}"><span>V</span><div><b style="--w:${task.v}%"></b></div><em>${task.v}</em></div>
          <div class="tbar is-bench${task.vtla === best ? ' is-best' : ''}"><span>VTLA</span><div><b style="--w:${task.vtla}%"></b></div><em>${task.vtla}</em></div>
        </div>
      `;
      frag.appendChild(cell);
    });

    const insight = document.createElement('article');
    insight.className = 'task-cell is-insight';
    insight.innerHTML = `
      <div>
        <strong>Precision &uarr; &middot; Latent Touch &darr;</strong>
        <p>Astra leads USB &amp; Block, but trails on Weight (40%) &amp; Empty-Can (50%).</p>
      </div>
      <button class="arena-jump" type="button">Compare TouchMem (7 Tasks) &rarr;</button>
    `;
    insight.querySelector('.arena-jump')?.addEventListener('click', () => switchArena('bench7'));
    frag.appendChild(insight);
    arenaTaskGrid.appendChild(frag);
  }

  window.addEventListener('resize', syncArenaPill);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncArenaPill);
  }
  syncArenaPill();

  if (arenaCard && 'IntersectionObserver' in window && !motion.matches) {
    const arenaObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !arenaInView) {
          arenaInView = true;
          playArenaPane(arenaCard.querySelector('.arena-pane.is-active'));
          arenaObs.unobserve(arenaCard);
        }
      });
    }, { threshold: 0.16 });
    arenaObs.observe(arenaCard);
  } else {
    arenaCard?.querySelector('.arena-pane.is-active')?.classList.add('is-animated');
  }

  // 4. Scroll-spy on sticky header links
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));
  function syncNav() {
    const line = Math.max(90, window.innerHeight * 0.35);
    let active = -1;
    sections.forEach((sec, idx) => {
      if (sec && sec.getBoundingClientRect().top <= line) active = idx;
    });
    navLinks.forEach((link, idx) => {
      if (idx === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', syncNav, { passive: true });
  syncNav();

  // 5. Tabbed BibTeX
  const BIB_BENCH = `@misc{wu2026openvitac,
  title         = {{OpenViTac}: Learning and Benchmarking Visuo-Tactile Policies in a Unified Sim-and-Real Framework},
  author        = {Wu, Yifan and Li, Qin and Min, Nan and Zhong, Guojin and Zhao, Haoyu and
                   Li, Zhiyuan and Xu, Houze and Xu, Shengqi and Lin, Xingyao and Diao, Zijie and
                   Liu, Zhaoxiang and Lian, Shiguo and Lu, Shunlin and Zhao, Shihao and
                   Ye, Ziyi and Wu, Zuxuan and Jiang, Yu-Gang},
  year          = {2026},
  eprint        = {2610.10384},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2610.10384}
}`;

  const BIB_MEM = `@misc{li2026touchmem,
  title         = {{TouchMem}: Improving Embodied Coding Agents with Tactile Memory},
  author        = {Jizhong Li and Mufan Shi and Nan Min and DaLi Zhou and
                   Shunlin Lu and Ziyi Ye and Zuxuan Wu and Yu-Gang Jiang},
  year          = {2026},
  eprint        = {2612.01109},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO},
  url           = {https://arxiv.org/abs/2612.01109}
}`;

  const BIBS = { both: `${BIB_BENCH}\n\n${BIB_MEM}`, bench: BIB_BENCH, mem: BIB_MEM };
  const bibCode = document.getElementById('bib-code');
  const bibTabs = [...document.querySelectorAll('.bib-tab')];
  const bibCopy = document.getElementById('bib-copy');

  if (bibCode) {
    bibCode.textContent = BIBS.both;
    bibTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        bibCode.textContent = BIBS[tab.dataset.bib] || BIBS.both;
        bibTabs.forEach(t => t.classList.toggle('is-active', t === tab));
      });
    });
  }

  let resetTimer;
  bibCopy?.addEventListener('click', async () => {
    clearTimeout(resetTimer);
    try {
      await navigator.clipboard.writeText(bibCode.textContent);
      bibCopy.textContent = 'Copied';
    } catch {
      bibCopy.textContent = 'Selected';
    }
    resetTimer = setTimeout(() => { bibCopy.textContent = 'Copy'; }, 1800);
  });

  // 6. Figure Zoom Lightbox
  const modal = document.getElementById('zoom-modal');
  const zoomImg = document.getElementById('zoom-img');
  const zoomCap = document.getElementById('zoom-cap');
  const zoomClose = document.getElementById('zoom-close');

  if (modal && typeof modal.showModal === 'function') {
    document.querySelectorAll('.zoom-trigger').forEach(el => {
      el.addEventListener('click', () => {
        zoomImg.src = el.dataset.zoomSrc || '';
        zoomImg.alt = el.querySelector('img')?.alt || '';
        zoomCap.textContent = el.dataset.zoomCaption || '';
        modal.showModal();
      });
    });
    zoomClose?.addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  }
})();
