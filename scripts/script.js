/* Menopause, unseen — landing interactions (vanilla JS, no dependencies) */
/* Menopause, unseen — landing interactions (vanilla JS, no dependencies) */
(() => {
  'use strict';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* 1. Monster carousel: arrows, keyboard, end-state */
  const rail = $('[data-rail-track]');
  if (rail) {
    const prev = $('[data-rail="prev"]');
    const next = $('[data-rail="next"]');
    const step = () => {
      const card = $('.mcard', rail);
      return card ? card.getBoundingClientRect().width + 24 : 376;
    };
    const go = (dir) =>
      rail.scrollBy({
        left: dir * step(),
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth - 2;
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
      [prev, next].forEach(
        (b) => b && (b.style.opacity = b.disabled ? '.4' : '1'),
      );
    };
    prev && prev.addEventListener('click', () => go(-1));
    next && next.addEventListener('click', () => go(1));
    rail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    });
    rail.addEventListener('scroll', () => requestAnimationFrame(sync), {
      passive: true,
    });
    addEventListener('resize', sync);
    sync();

    // drag to scroll with a mouse
    let down = false,
      startX = 0,
      startLeft = 0,
      moved = false;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = rail.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) {
        moved = true;
        rail.style.scrollSnapType = 'none';
      }
      rail.scrollLeft = startLeft - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      rail.style.scrollSnapType = '';
      if (moved) rail.scrollBy({ left: 0 });
    });
  }

  /* 2. Trailer: set data-video on .trailer__frame (mp4/webm file, YouTube or Vimeo link) */
  const frame = $('[data-trailer]');
  const embedFor = (url) => {
    let m = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/,
    );
    if (m)
      return `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`;
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return `https://player.vimeo.com/video/${m[1]}?autoplay=1`;
    return null;
  };
  const playTrailer = () => {
    if (!frame || frame.dataset.playing) return;
    const src = (frame.dataset.video || '').trim();
    const tag = $('.trailer__tag', frame);
    if (!src) {
      if (tag) tag.textContent = 'Trailer coming soon';
      return;
    }
    const embed = embedFor(src);
    let el;
    if (embed) {
      el = document.createElement('iframe');
      el.src = embed;
      el.title = 'Trailer';
      el.allow = 'autoplay; fullscreen; picture-in-picture';
      el.allowFullscreen = true;
    } else {
      el = document.createElement('video');
      el.src = src;
      el.controls = true;
      el.autoplay = true;
      el.playsInline = true;
      const poster = $('img', frame);
      if (poster) el.poster = poster.getAttribute('src');
    }
    el.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
    frame.append(el);
    frame.dataset.playing = '1';
    $$('.play, .trailer__tag', frame).forEach((n) => (n.hidden = true));
    if (el.focus) el.focus();
  };
  const playBtn = $('.play', frame || document);
  playBtn && playBtn.addEventListener('click', playTrailer);
  $$('a[href="#trailer"]').forEach((a) =>
    a.addEventListener('click', () =>
      setTimeout(playTrailer, reduceMotion ? 0 : 600),
    ),
  );

  /* 3. "What would you say?" — 3 scenarios, feedback, Next, Start over */
  const quiz = $('[data-quiz]');
  if (quiz) {
    // level: 2 = very supportive, 1 = partly supportive, 0 = not very supportive
    const LEVELS = {
      2: { label: 'Very supportive', cls: 'badge--2' },
      1: { label: 'Partly supportive', cls: 'badge--1' },
      0: { label: 'Not very supportive', cls: 'badge--0' },
    };
    const SCENARIOS = [
      {
        q: 'She loses her train of thought mid-sentence and goes quiet.',
        context:
          'Brain fog can make words and thoughts slip away for a moment. Many women find it frustrating, and some worry something is wrong with them. Pressure makes it harder to find the thread again.',
        better: 'Take your time. I’m listening.',
        options: [
          {
            text: 'Just relax, it’s nothing.',
            level: 0,
            note: 'It brushes the feeling aside. She can’t relax her way out of it, and she may hear that she’s overreacting.',
          },
          {
            text: 'Take your time. I’m listening.',
            level: 2,
            note: 'It takes the pressure off, gives her time and tells her you are with her.',
          },
          {
            text: 'Don’t worry, I forget things too.',
            level: 1,
            note: 'Kind, and it comes from a good place. But it can make what she feels sound smaller than it is.',
          },
        ],
      },
      {
        q: 'It’s 3 a.m. She’s awake again after another night sweat.',
        context:
          'Night sweats can wake her several times and leave her exhausted the next day. Tiredness makes everything else harder, and it’s easy for her to feel like a burden.',
        better: 'Shall I open the window and get you some water?',
        options: [
          {
            text: 'Again? Maybe you should skip the coffee.',
            level: 0,
            note: 'It turns something she can’t control into something she did wrong, and guesses a cause nobody asked about.',
          },
          {
            text: 'Go back to sleep, you’ll be fine.',
            level: 1,
            note: 'You want to comfort her, but nothing changes for her right now. She may feel unheard.',
          },
          {
            text: 'Shall I open the window and get you some water?',
            level: 2,
            note: 'Practical, calm and free of blame. It shows you noticed and offers real help.',
          },
        ],
      },
      {
        q: 'She snaps at you, then says she doesn’t know where that came from.',
        context:
          'Hormonal changes can affect mood, sleep and patience. Many women feel guilty afterwards, and some feel they are no longer themselves.',
        better: 'Thanks for telling me. Do you want company or space?',
        options: [
          {
            text: 'Thanks for telling me. Do you want company or space?',
            level: 2,
            note: 'It meets her honesty with kindness, doesn’t judge, and lets her decide what she needs.',
          },
          {
            text: 'You’re overreacting.',
            level: 0,
            note: 'It makes her feelings the problem. That can deepen the guilt and close the conversation.',
          },
          {
            text: 'It’s okay, let’s just forget it.',
            level: 1,
            note: 'Gentle and well meant. But skipping past it can leave her alone with the feeling. A small question helps more.',
          },
        ],
      },
    ];

    const stage = $('[data-quiz-stage]', quiz);
    const finalBox = $('[data-quiz-final]', quiz);
    const qEl = $('[data-quiz-q]', quiz);
    const optsEl = $('[data-quiz-options]', quiz);
    const fbEl = $('[data-quiz-feedback]', quiz);
    const nextBtn = $('[data-quiz-next]', quiz);
    const stepEl = $('[data-quiz-step]', quiz);
    const barEl = $('[data-quiz-bar]', quiz);
    const restartBtn = $('[data-quiz-restart]', quiz);
    let index = 0;
    let answers = [];

    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };

    const setProgress = (done) => {
      stepEl.textContent = done
        ? 'Done'
        : `Question ${index + 1} of ${SCENARIOS.length}`;
      barEl.style.width = `${((done ? SCENARIOS.length : index) / SCENARIOS.length) * 100}%`;
    };

    const renderQuestion = (focus) => {
      const s = SCENARIOS[index];
      finalBox.hidden = true;
      stage.hidden = false;
      setProgress(false);
      qEl.textContent = s.q;
      optsEl.replaceChildren();
      fbEl.hidden = true;
      fbEl.replaceChildren();
      nextBtn.hidden = true;
      s.options.forEach((o, i) => {
        const b = make('button', 'opt', `“${o.text}”`);
        b.type = 'button';
        b.addEventListener('click', () => answer(i));
        optsEl.append(b);
      });
      if (focus) qEl.focus({ preventScroll: true });
    };

    const answer = (i) => {
      const s = SCENARIOS[index];
      const picked = s.options[i];
      answers[index] = picked.level;
      $$('.opt', optsEl).forEach((b, k) => {
        b.disabled = true;
        if (k === i) b.classList.add('is-picked');
        if (s.options[k].level === 2) b.classList.add('is-best');
      });
      const lv = LEVELS[picked.level];
      fbEl.replaceChildren(
        make('span', `badge ${lv.cls}`, lv.label),
        make('p', 'fb__note', picked.note),
        make('p', 'fb__label', 'What may be going on'),
        make('p', 'fb__text', s.context),
      );
      if (picked.level < 2) {
        fbEl.append(
          make('p', 'fb__label', 'A better way to say it'),
          make('p', 'fb__better', `“${s.better}”`),
        );
      }
      fbEl.hidden = false;
      nextBtn.textContent =
        index === SCENARIOS.length - 1 ? 'See results' : 'Next';
      nextBtn.hidden = false;
      nextBtn.focus({ preventScroll: true });
    };

    const renderFinal = () => {
      const score = answers.filter((l) => l === 2).length;
      const total = SCENARIOS.length;
      stage.hidden = true;
      setProgress(true);
      $('[data-quiz-score]', quiz).textContent =
        `${score} of ${total} most supportive`;
      $('[data-quiz-summary]', quiz).textContent =
        score === total
          ? 'Every answer gave her time and room. That is what helps most.'
          : score > 0
            ? 'Good instincts. A calm offer or a question beats advice or a joke.'
            : 'Easy to do, even with the best intentions. Try offering time or help instead of advice.';
      const recap = $('[data-quiz-recap]', quiz);
      recap.replaceChildren(
        ...SCENARIOS.map((s) => make('li', '', `“${s.better}”`)),
      );
      finalBox.hidden = false;
      $('.quiz__score', quiz).setAttribute('tabindex', '-1');
      $('.quiz__score', quiz).focus({ preventScroll: true });
    };

    nextBtn.addEventListener('click', () => {
      if (index < SCENARIOS.length - 1) {
        index += 1;
        renderQuestion(true);
      } else renderFinal();
    });
    restartBtn.addEventListener('click', () => {
      index = 0;
      answers = [];
      renderQuestion(true);
    });
    renderQuestion(false);
  }

  /* 4. Monsters in the hero drift toward the cursor (fine pointers only) */
  const parade = $$('.parade img');
  if (parade.length && !reduceMotion && matchMedia('(pointer:fine)').matches) {
    const hero = $('.hero');
    let raf = 0,
      mx = 0,
      my = 0;
    const apply = () => {
      raf = 0;
      parade.forEach((img) => {
        const r = img.getBoundingClientRect();
        const dx = mx - (r.left + r.width / 2);
        const dy = my - (r.top + r.height / 2);
        const dist = Math.hypot(dx, dy) || 1;
        const pull = Math.max(0, 1 - dist / 420) * 14;
        img.style.transform = `translate(${(dx / dist) * pull}px, ${(dy / dist) * pull}px)`;
      });
    };
    hero.addEventListener('pointermove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      raf = raf || requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', () =>
      parade.forEach((img) => (img.style.transform = '')),
    );
  }

  /* 5. Fade-in on scroll */
  const items = $$(
    '.section-head, .mcard, .all72, .fact, .bubble, .phrases li, .quiz, .qcard, .notes li, .jcard',
  );
  if ('IntersectionObserver' in window && !reduceMotion) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    items.forEach((el, i) => {
      el.style.setProperty('--d', `${(i % 4) * 70}ms`);
      io.observe(el);
    });
  }

  /* 6. Highlight current section in the nav */
  const links = $$('.nav__links a');
  if (links.length && 'IntersectionObserver' in window) {
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          const a = map.get(en.target.id);
          if (a && en.isIntersecting) {
            links.forEach((l) => l.removeAttribute('aria-current'));
            a.setAttribute('aria-current', 'true');
          }
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    map.forEach((_, id) => {
      const s = document.getElementById(id);
      s && spy.observe(s);
    });
  }
})();
