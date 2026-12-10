/* Menopause, unseen — landing interactions (vanilla JS, no dependencies) */
/* Menopause, unseen — landing interactions (vanilla JS, no dependencies) */

import { db } from './firebase.js';

import {
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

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

  /* 3. "What would you say?" — 3 scenarios, fixed-height card, Next, Start over */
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
          'Brain fog can make a thought slip away. Pressure makes it harder to find again.',
        better: 'Take your time. I’m listening.',
        options: [
          {
            text: 'Just relax, it’s nothing.',
            level: 0,
            note: 'It brushes the feeling aside. She can’t relax her way out of it.',
          },
          {
            text: 'Take your time. I’m listening.',
            level: 2,
            note: 'It removes the pressure and tells her you are with her.',
          },
          {
            text: 'Don’t worry, I forget things too.',
            level: 1,
            note: 'Kind, but it can make what she feels sound smaller than it is.',
          },
        ],
      },
      {
        q: 'She mentioned waking up completely sweaty at 3 a.m. every single night.',
        context:
          'Night sweats can wake her again and again, and leave her exhausted the next day.',
        better: 'Shall I open the window and get you some water?',
        options: [
          {
            text: 'Again? Maybe you should drink less coffee.',
            level: 0,
            note: 'It turns a symptom she can’t control into something she did wrong.',
          },
          {
            text: 'At least it’s just sweating. You’ll be fine.',
            level: 1,
            note: 'Well meant, but it minimises her experience and may make her feel unheard.',
          },
          {
            text: 'That sounds exhausting. Is there anything that might help you feel more comfortable?',
            level: 2,
            note: 'It acknowledges her experience and opens the door to offering practical support.',
          },
        ],
      },
      {
        q: 'She snaps at you, then says she doesn’t know where that came from.',
        context:
          'Hormonal changes can affect mood and patience. Many women feel guilty afterwards.',
        better: 'Thanks for telling me. Do you want company or space?',
        options: [
          {
            text: 'Thanks for telling me. Do you want company or space?',
            level: 2,
            note: 'It meets her honesty with kindness and lets her decide what she needs.',
          },
          {
            text: 'You’re overreacting.',
            level: 0,
            note: 'It makes her feelings the problem and can close the conversation.',
          },
          {
            text: 'It’s okay, let’s just forget it.',
            level: 1,
            note: 'Gentle, but skipping past it can leave her alone with the feeling.',
          },
        ],
      },
    ];

    const stage = $('[data-quiz-stage]', quiz);
    const finalBox = $('[data-quiz-final]', quiz);
    const qEl = $('[data-quiz-q]', quiz);
    const ctxEl = $('[data-quiz-context]', quiz);
    const optsEl = $('[data-quiz-options]', quiz);
    const fbEl = $('[data-quiz-feedback]', quiz);
    const nextBtn = $('[data-quiz-next]', quiz);
    const stepEl = $('[data-quiz-step]', quiz);
    const barEl = $('[data-quiz-bar]', quiz);
    const restartBtn = $('[data-quiz-restart]', quiz);
    let index = 0;
    let picked = null;
    let answers = [];

    const make = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const hint = () =>
      make('p', 'fb__hint', 'Choose an answer to see how it lands.');

    const setProgress = (done) => {
      stepEl.textContent = done
        ? 'Done'
        : `Question ${index + 1} of ${SCENARIOS.length}`;
      barEl.style.width = `${((done ? SCENARIOS.length : index) / SCENARIOS.length) * 100}%`;
    };

    const renderQuestion = (focus) => {
      const s = SCENARIOS[index];
      picked = null;
      finalBox.hidden = true;
      stage.hidden = false;
      setProgress(false);
      qEl.textContent = s.q;
      ctxEl.textContent = s.context;
      optsEl.replaceChildren();
      fbEl.replaceChildren(hint());
      nextBtn.disabled = true;
      nextBtn.classList.add('is-off');
      s.options.forEach((o, i) => {
        const b = make('button', 'opt', `“${o.text}”`);
        b.type = 'button';
        b.addEventListener('click', () => answer(i));
        optsEl.append(b);
      });
      if (focus) qEl.focus({ preventScroll: true });
    };

    // silent = true is used while measuring: no focus, nothing is recorded
    const answer = (i, silent) => {
      const s = SCENARIOS[index];
      const o = s.options[i];
      picked = i;
      if (!silent) answers[index] = o.level;
      $$('.opt', optsEl).forEach((b, k) => {
        b.disabled = true;
        b.classList.toggle('is-picked', k === i);
        b.classList.toggle('is-best', s.options[k].level === 2);
      });
      const lv = LEVELS[o.level];
      fbEl.replaceChildren(
        make('span', `badge ${lv.cls}`, lv.label),
        make('p', 'fb__note', o.note),
      );
      if (o.level < 2) {
        fbEl.append(make('p', 'fb__better', `Try: “${s.better}”`));
      }
      nextBtn.textContent =
        index === SCENARIOS.length - 1 ? 'See results' : 'Next';
      nextBtn.disabled = false;
      nextBtn.classList.remove('is-off');
      if (!silent) nextBtn.focus({ preventScroll: true });
    };

    const fillFinal = (score) => {
      const total = SCENARIOS.length;
      $('[data-quiz-score]', quiz).textContent =
        `${score} of ${total} most supportive`;
      $('[data-quiz-summary]', quiz).textContent =
        score === total
          ? 'Every answer gave her time and room. That is what helps most.'
          : score > 0
            ? 'Good instincts. A calm offer or a question beats advice or a joke.'
            : 'Easy to do, even with the best intentions. Try offering time or help instead of advice.';
      $('[data-quiz-recap]', quiz).replaceChildren(
        ...SCENARIOS.map((s) => make('li', '', `“${s.better}”`)),
      );
    };

    /* Keep the card the same height in every state: render each question with each
       answer (and the final screen), take the tallest, and use it as the minimum
       height (--stage-h). The card's current height is locked while measuring so
       the page below it does not move. */
    let measureDirty = false;
    const measure = () => {
      if (stage.hidden) {
        measureDirty = true;
        return;
      }
      const keepIndex = index;
      const keepPick = picked;
      quiz.style.minHeight = `${quiz.offsetHeight}px`;
      quiz.classList.add('is-measuring');
      quiz.style.removeProperty('--stage-h');
      let max = 0;
      SCENARIOS.forEach((s, si) => {
        index = si;
        renderQuestion(false);
        max = Math.max(max, stage.offsetHeight);
        s.options.forEach((_, oi) => {
          answer(oi, true);
          max = Math.max(max, stage.offsetHeight);
        });
      });
      stage.hidden = true;
      finalBox.hidden = false;
      [0, 1, SCENARIOS.length].forEach((score) => {
        fillFinal(score);
        max = Math.max(max, finalBox.offsetHeight);
      });
      finalBox.hidden = true;
      stage.hidden = false;
      index = keepIndex;
      renderQuestion(false);
      if (keepPick !== null) answer(keepPick, true);
      quiz.style.setProperty('--stage-h', `${Math.ceil(max)}px`);
      quiz.classList.remove('is-measuring');
      quiz.style.minHeight = '';
      measureDirty = false;
    };

    const renderFinal = () => {
      stage.hidden = true;
      setProgress(true);
      fillFinal(answers.filter((l) => l === 2).length);
      finalBox.hidden = false;
      const sc = $('[data-quiz-score]', quiz);
      sc.setAttribute('tabindex', '-1');
      sc.focus({ preventScroll: true });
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
      if (measureDirty) measure();
    });

    renderQuestion(false);
    measure();
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(measure);

    // Re-measure only when the card's WIDTH changes (rotation, window resize).
    // Mobile browsers fire "resize" whenever the address bar shows or hides while
    // scrolling; reacting to that rebuilt the card mid-scroll and made it jump.
    let lastWidth = quiz.clientWidth;
    let resizeTimer;
    const onWidthChange = () => {
      const w = quiz.clientWidth;
      if (w === lastWidth) return;
      lastWidth = w;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 150);
    };
    if ('ResizeObserver' in window)
      new ResizeObserver(onWidthChange).observe(quiz);
    else addEventListener('resize', onWidthChange);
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

//postcards

const backgrounds = [
  'BG06.png',
  'BG05.png',
  'BG04.png',
  'BG05.png',
  'BG04.png',
  'BG03.png',
  'BG02.png',
  'BG01.png',
  'BG00.png',
];

const illustrations = [
  'brain-fog.png',
  'digestion.png',
  'ghost.png',
  'heart.png',
  'hot-flush.png',
  'memory.png',
  'needle.png',
  'vertigo.png',
  'tinnitus.png',
];

const messages = [
  'You are not alone.',
  'A little reminder to care.',
  'Your feelings matter.',
  'Take it one day at a time.',
  "It's okay to ask for help.",
  'You deserve to feel supported.',
  'Be kind to yourself.',
  "You don't have to do it all.",
  'Your story matters.',
  'Here for you, always.',
];

const state = {
  background: backgrounds[0],
  illustration: illustrations[0],
  message: messages[0],
};

const postcard = document.getElementById('postcard');

const illustrationPreview = document.getElementById('postcard-illustration');

const messagePreview = document.getElementById('postcard-message');

function updatePreview() {
  postcard.style.backgroundImage = `url("assets/postcards/${state.background}")`;

  postcard.style.backgroundSize = 'cover';
  postcard.style.backgroundPosition = 'center';

  illustrationPreview.src = `assets/postcards/${state.illustration}`;

  messagePreview.textContent = state.message;
}

function createOptions(containerId, items, type) {
  const container = document.getElementById(containerId);

  items.forEach((item, index) => {
    const button = document.createElement('button');

    button.className = 'option';
    button.type = 'button';

    if (index === 0) {
      button.classList.add('selected');
    }

    if (type === 'message') {
      button.textContent = item;
    } else {
      const image = document.createElement('img');

      image.src =
        type === 'background'
          ? `assets/postcards/${item}`
          : `assets/postcards/${item}`;

      image.alt = `${type} ${index + 1}`;

      button.appendChild(image);
    }

    button.addEventListener('click', () => {
      state[type] = item;

      container.querySelectorAll('.option').forEach((option) => {
        option.classList.remove('selected');
      });

      button.classList.add('selected');

      updatePreview();
    });

    container.appendChild(button);
  });
}

createOptions('background-options', backgrounds, 'background');

createOptions('illustration-options', illustrations, 'illustration');

createOptions('message-options', messages, 'message');

updatePreview();

//downloading button

async function loadFont(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load font');
  }

  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

const downloadButton = document.getElementById('download-pdf');

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load image: ${src}`));

    image.src = src;
  });
}

downloadButton.addEventListener('click', async () => {
  downloadButton.disabled = true;
  downloadButton.textContent = 'Creating PDF...';

  try {
    const { jsPDF } = window.jspdf;

    // A5 portrait format, in millimeters
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5',
    });

    const width = 148;
    const height = 210;

    const background = await loadImage(`assets/postcards/${state.background}`);

    const illustration = await loadImage(
      `assets/postcards/${state.illustration}`,
    );

    // add font

    const fontData = await loadFont('assets/fonts/PatrickHand-Regular.ttf');

    pdf.addFileToVFS('PatrickHand-Regular.ttf', fontData);
    pdf.addFont('PatrickHand-Regular.ttf', 'PatrickHand', 'regular');

    // Add the background
    pdf.addImage(background, 'JPEG', 0, 0, width, height);

    // Add the illustration
    const maxWidth = 100;
    const maxHeight = 100;

    const ratio = Math.min(
      maxWidth / illustration.width,
      maxHeight / illustration.height,
    );

    const imageWidth = illustration.width * ratio;
    const imageHeight = illustration.height * ratio;

    const x = (width - imageWidth) / 2;
    const y = 55;

    pdf.addImage(illustration, 'PNG', x, y, imageWidth, imageHeight);

    // Add the message
    pdf.setFont('PatrickHand', 'regular');
    pdf.setFontSize(22);
    pdf.setTextColor(51, 51, 51);

    const lines = pdf.splitTextToSize(state.message, 120);

    pdf.text(lines, width / 2, 25, { align: 'center' });

    // Download the file
    pdf.save('my-postcard.pdf');
  } catch (error) {
    console.error(error);
    alert('Something went wrong. Please try again.');
  } finally {
    downloadButton.disabled = false;
    downloadButton.textContent = 'Download PDF';
  }
});

const overlay = document.getElementById('card-overlay');

const openButton = document.getElementById('open-card-maker');
const closeButton = document.getElementById('close-card-maker');

// Open popup
openButton.addEventListener('click', () => {
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
});

// Close popup
function closeModal() {
  overlay.classList.remove('active');
  document.body.style.overflow = '';
}

closeButton.addEventListener('click', closeModal);

// Close when clicking outside the modal
overlay.addEventListener('click', (event) => {
  if (event.target === overlay) {
    closeModal();
  }
});

// Close with Escape
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && overlay.classList.contains('active')) {
    closeModal();
  }
});

//copy the questions

const copyQuestionsButton = document.getElementById('copy-questions');

const questions = [
  'How are you doing today?',
  'Is there something I can help you with?',
  'What seems to be bothering you the most right now?',
  "You mentioned feeling off. How's it going now?",
  'Is there anything I could take off your plate or help you with?',
];

copyQuestionsButton.addEventListener('click', async () => {
  const questionsText = questions
    .map((question, index) => `${index + 1}. "${question}"`)
    .join('\n');

  try {
    await navigator.clipboard.writeText(questionsText);

    copyQuestionsButton.textContent = 'Copied!';

    setTimeout(() => {
      copyQuestionsButton.textContent = 'Copy all questions';
    }, 2000);
  } catch (error) {
    console.error('Could not copy questions:', error);
    copyQuestionsButton.textContent = 'Copy failed';
  }
});

//donating a voice

// const shareOverlay = document.getElementById('share-overlay');
// const openShareButton = document.getElementById('open-share-form');
// const closeShareButton = document.getElementById('close-share-form');

// const shareForm = document.getElementById('share-form');
// const shareInput = document.getElementById('share-message');
// const charCount = document.getElementById('char-count');

// const notesList = document.querySelector('.notes');
// const shareFeedback = document.getElementById('share-feedback');

// // Open form
// openShareButton.addEventListener('click', () => {
//   shareOverlay.hidden = false;
//   shareInput.focus();
// });

// // Close form
// function closeShareModal() {
//   shareOverlay.hidden = true;
// }

// closeShareButton.addEventListener('click', closeShareModal);

// // Close on outside click
// shareOverlay.addEventListener('click', (event) => {
//   if (event.target === shareOverlay) {
//     closeShareModal();
//   }
// });

// // Close with Escape
// document.addEventListener('keydown', (event) => {
//   if (event.key === 'Escape' && !shareOverlay.hidden) {
//     closeShareModal();
//   }
// });

// // Character counter
// shareInput.addEventListener('input', () => {
//   charCount.textContent = shareInput.value.length;
// });

// // Submit message
// shareForm.addEventListener('submit', (event) => {
//   event.preventDefault();

//   const message = shareInput.value.trim();

//   if (!message) return;

//   // Create a new message element
//   const newNote = document.createElement('li');

//   const quote = document.createTextNode(`“${message}”`);
//   newNote.appendChild(quote);

//   const author = document.createElement('span');
//   author.textContent = 'You';
//   newNote.appendChild(author);

//   // Replace the first existing message
//   notesList.replaceChild(newNote, notesList.children[0]);

//   shareFeedback.textContent = 'Thank you for sharing your voice!';

//   shareForm.reset();
//   charCount.textContent = '0';

//   closeShareModal();
// });

const shareOverlay = document.getElementById('share-overlay');
const openShareButton = document.getElementById('open-share-form');
const closeShareButton = document.getElementById('close-share-form');

const shareForm = document.getElementById('share-form');
const shareInput = document.getElementById('supporter-name');
const nameConsent = document.getElementById('name-consent');
const shareFeedback = document.getElementById('share-feedback');

const supporterCount = document.getElementById('supporter-count');

const supportersRef = collection(db, 'supporters');

// Open form
openShareButton.addEventListener('click', () => {
  shareOverlay.hidden = false;
  shareInput.focus();
});

// Close form
function closeShareModal() {
  shareOverlay.hidden = true;
}

closeShareButton.addEventListener('click', closeShareModal);

// Close on outside click
shareOverlay.addEventListener('click', (event) => {
  if (event.target === shareOverlay) {
    closeShareModal();
  }
});

// Close with Escape
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !shareOverlay.hidden) {
    closeShareModal();
  }
});

// Listen for supporters and update counter
onSnapshot(
  supportersRef,
  (snapshot) => {
    supporterCount.textContent = snapshot.size;
  },
  (error) => {
    console.error('Error loading supporters:', error);
  },
);

// Submit supporter name
shareForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const displayName = shareInput.value.trim();

  if (!displayName || !nameConsent.checked) return;

  const submitButton = shareForm.querySelector('button[type="submit"]');

  submitButton.disabled = true;
  shareFeedback.textContent = 'Adding your voice...';

  try {
    await addDoc(supportersRef, {
      displayName: displayName,
      createdAt: serverTimestamp(),
    });

    shareFeedback.textContent = 'Thank you for adding your voice!';

    shareForm.reset();

    setTimeout(() => {
      closeShareModal();
      shareFeedback.textContent = '';
    }, 800);
  } catch (error) {
    console.error('Error adding supporter:', error);
    shareFeedback.textContent = 'Something went wrong. Please try again.';
  } finally {
    submitButton.disabled = false;
  }
});

//video

const trailer = document.querySelector('[data-trailer]');
const playButton = trailer.querySelector('.play');

playButton.addEventListener('click', () => {
  const videoId = 'DrYPzsblZBM';

  trailer.innerHTML = `
    <iframe
      src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0"
      title="Menopause awareness trailer"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen>
    </iframe>
  `;

  trailer.classList.add('is-playing');
});

//dots hover

const symptoms = [
  // The nine monsters
  'Brain fog',
  'Hot flushes',
  'Heart palpitations',
  'Mood swings',
  'Digestive changes and bloating',
  'Tinnitus',
  'Memory issues',
  'Vertigo',
  'Tingling in the fingers',

  // Additional symptoms from the research
  'Limited social contact',
  'Minimal outside stimulation/leisure time activities',
  'Sadness/hopelessness/decreased self-esteem',
  'Apprehension/undefined fear',
  'Loss of interest/involvement in activities/self-care',
  'Difficulty managing stress',
  'Somatic complaints/fatigue',
  'Irritable/agitated/aggressive',
  'Difficulty expressing intimacy',
  'Dissatisfied with sexual relationships',
  'Absent/abnormal response to sound',
  'Absent/abnormal response to visual stimuli',
  'Squinting, blinking, tearing or blurred vision',
  'Limited reasoning or abstract thinking ability',
  'Expresses discomfort or pain',
  'Pallor and perspiration',
  'Rash',
  'Excessively dry skin',
  'Excessively oily skin',
  'Inflammation',
  'Pruritus (itching)',
  'Hypertrophy of nails',
  'Delayed incisional healing',
  'Increased facial hair',
  'Increased body hair growth',
  'Excessive hair shedding or loss',
  'Changes in skin appearance, tone and texture',
  'Limited range of motion',
  'Decreased muscle strength',
  'Decreased coordination',
  'Decreased muscle tone',
  'Increased muscle tone',
  'Decreased sensation',
  'Difficulty with thermoregulation',
  'Abnormal breathing patterns',
  'Edema',
  'Irregular heart rate',
  'Excessively rapid heart rate',
  'Anginal pain',
  'Abnormal heart sounds or murmurs',
  'Abnormal clotting',
  'Nausea or vomiting',
  'Anorexia',
  'Abnormal frequency or consistency of stool',
  'Cramping or abdominal discomfort',
  'Sore, swollen or bleeding gums',
  'Burning or painful urination',
  'Urinary incontinence',
  'Urinary urgency or frequency',
  'Difficulty initiating urination',
  'Different or bad-smelling urine',
  'Nocturia (nighttime urination)',
  'Abnormal discharge',
  'Abnormal menstrual pattern',
  'Difficulty managing menopause/andropause',
  'Abnormal lumps, swelling or tenderness of genital organs or breasts',
  'Pain during or after sexual intercourse',
  'Infection',
  'Insufficient daily caloric or fluid intake',
  'Excessive daily caloric or fluid intake',
  'Sleep/rest pattern disrupts family',
  'Frequent waking during the night',
  'Foul body odor',
];

const dots = document.querySelectorAll('.dots i');

dots.forEach((dot, index) => {
  const symptom = symptoms[index];

  if (!symptom) return;

  dot.dataset.tooltip = symptom;
  dot.setAttribute('aria-label', symptom);
  dot.setAttribute('role', 'button');
  dot.setAttribute('tabindex', '0');

  dot.addEventListener('click', () => {
    dots.forEach((otherDot) => {
      if (otherDot !== dot) {
        otherDot.classList.remove('is-active');
      }
    });

    dot.classList.toggle('is-active');
  });

  dot.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      dot.click();
    }
  });
});

// Close tooltip when clicking outside the dots
document.addEventListener('click', (event) => {
  if (!event.target.closest('.dots i')) {
    dots.forEach((dot) => dot.classList.remove('is-active'));
  }
});
