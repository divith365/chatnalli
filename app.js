/* =============================================
   CHATNALLI FOODS – app.js
   Interactive behaviours & animations
   ============================================= */

'use strict';

/* ── DOM helpers ── */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ══════════════════════════════════════════════
   1. NAVBAR – scroll effect + mobile toggle
══════════════════════════════════════════════ */
(function initNavbar() {
  const navbar    = $('#navbar');
  const hamburger = $('#hamburger');
  const links     = $('#navbar-links');

  // Scroll → add .scrolled class
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        navbar.classList.toggle('scrolled', window.scrollY > 40);
        ticking = false;
      });
      ticking = true;
    }
  });

  // Mobile hamburger toggle
  hamburger.addEventListener('click', () => {
    links.classList.toggle('open');
    const spans = $$('span', hamburger);
    const isOpen = links.classList.contains('open');
    spans[0].style.transform = isOpen ? 'rotate(45deg) translate(5px,5px)' : '';
    spans[1].style.opacity   = isOpen ? '0' : '1';
    spans[2].style.transform = isOpen ? 'rotate(-45deg) translate(5px,-5px)' : '';
  });

  // Close mobile menu on link click
  $$('a', links).forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      $$('span', hamburger).forEach(s => { s.style.transform = ''; s.style.opacity = '1'; });
    });
  });
})();

/* ══════════════════════════════════════════════
   2. SCROLL REVEAL – Intersection Observer
══════════════════════════════════════════════ */
(function initReveal() {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  $$('.reveal').forEach(el => observer.observe(el));
})();

/* ══════════════════════════════════════════════
   3. MENU FILTER – show/hide cards by category
══════════════════════════════════════════════ */
function setupCarousel(track, btnPrev, btnNext, filterBtns, cardsPerPageFn, autoPlayDelay) {
  if (!track || !btnPrev || !btnNext) return;

  const cards = $$('.menu-card', track);
  let currentIndex = 0;
  let autoPlayTimer = null;

  function getVisibleCards() {
    return cards.filter(c => c.style.display !== 'none');
  }

  function updateCarousel() {
    const visibleCards = getVisibleCards();
    if (visibleCards.length === 0) return;

    const cardsPerPage = cardsPerPageFn();
    const maxIndex = Math.max(0, visibleCards.length - cardsPerPage);

    // Clamp index
    if (currentIndex > maxIndex) currentIndex = maxIndex;
    if (currentIndex < 0) currentIndex = 0;

    // Toggle navigation buttons
    if (currentIndex === 0) {
      btnPrev.setAttribute('disabled', 'true');
      btnPrev.style.opacity = '0.2';
      btnPrev.style.pointerEvents = 'none';
    } else {
      btnPrev.removeAttribute('disabled');
      btnPrev.style.opacity = '1';
      btnPrev.style.pointerEvents = 'auto';
    }

    if (currentIndex >= maxIndex) {
      btnNext.setAttribute('disabled', 'true');
      btnNext.style.opacity = '0.2';
      btnNext.style.pointerEvents = 'none';
    } else {
      btnNext.removeAttribute('disabled');
      btnNext.style.opacity = '1';
      btnNext.style.pointerEvents = 'auto';
    }

    // Calculate translation
    const firstCard = visibleCards[0];
    const cardWidth = firstCard.getBoundingClientRect().width;
    const gap = parseFloat(window.getComputedStyle(track).gap) || 24;
    const tx = currentIndex * (cardWidth + gap);

    track.style.transform = `translateX(-${tx}px)`;
  }

  // Navigation handlers
  btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    currentIndex--;
    updateCarousel();
    resetAutoPlay();
  });

  btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    currentIndex++;
    updateCarousel();
    resetAutoPlay();
  });

  // Filter functionality (if filters exist)
  if (filterBtns) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.dataset.filter;

        cards.forEach(card => {
          const cat = card.dataset.cat;
          const show = filter === 'all' || cat === filter;

          if (show) {
            card.style.display = '';
            card.style.opacity = '1';
          } else {
            card.style.display = 'none';
          }
        });

        currentIndex = 0;
        updateCarousel();
        resetAutoPlay();
      });
    });
  }

  // Auto-play (moves from right to left, i.e. index increases)
  function startAutoPlay() {
    if (!autoPlayDelay) return;
    autoPlayTimer = setInterval(() => {
      const visibleCards = getVisibleCards();
      const cardsPerPage = cardsPerPageFn();
      const maxIndex = Math.max(0, visibleCards.length - cardsPerPage);

      if (maxIndex === 0) return;

      if (currentIndex >= maxIndex) {
        currentIndex = 0; // Wrap around
      } else {
        currentIndex++;
      }
      updateCarousel();
    }, autoPlayDelay);
  }

  function resetAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      startAutoPlay();
    }
  }

  // Touch swipe gestures
  let startX = 0;
  let isSwiping = false;

  track.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
    isSwiping = true;
    if (autoPlayTimer) clearInterval(autoPlayTimer);
  }, { passive: true });

  track.addEventListener('touchend', e => {
    if (!isSwiping) return;
    const endX = e.changedTouches[0].clientX;
    const diffX = startX - endX;

    if (Math.abs(diffX) > 50) {
      if (diffX > 0) {
        // swipe left -> next
        const visibleCards = getVisibleCards();
        const cardsPerPage = cardsPerPageFn();
        const maxIndex = Math.max(0, visibleCards.length - cardsPerPage);
        if (currentIndex < maxIndex) {
          currentIndex++;
          updateCarousel();
        }
      } else {
        // swipe right -> prev
        if (currentIndex > 0) {
          currentIndex--;
          updateCarousel();
        }
      }
    }
    isSwiping = false;
    startAutoPlay();
  }, { passive: true });

  // Handle Resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      updateCarousel();
    }, 100);
  });

  // Initialize
  setTimeout(() => {
    updateCarousel();
    startAutoPlay();
  }, 300);
}

// ── Initialize Hero Carousel (3/2/1 cards per view) ──
setupCarousel(
  $('#hero-menu-grid'),
  $('#hero-menu-prev'),
  $('#hero-menu-next'),
  null,
  () => {
    if (window.innerWidth > 992) return 3;
    if (window.innerWidth > 600) return 2;
    return 1;
  },
  4000
);

// ── Initialize Menu Carousel (3/2/1 cards per view) ──
setupCarousel(
  $('#menu-grid'),
  $('#menu-prev'),
  $('#menu-next'),
  $$('.filter-btn'),
  () => {
    if (window.innerWidth > 992) return 3;
    if (window.innerWidth > 600) return 2;
    return 1;
  },
  4500
);

/* ══════════════════════════════════════════════
   4. LIGHTBOX – gallery image viewer
══════════════════════════════════════════════ */
(function initLightbox() {
  const lightbox = $('#lightbox');
  const lbImg    = $('#lightbox-img');
  const lbCap    = $('#lightbox-caption');
  const lbClose  = $('#lightbox-close');

  function openLightbox(src, caption) {
    lbImg.src   = src;
    lbImg.alt   = caption;
    lbCap.textContent = caption;
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    // Delay clearing src so the close animation plays
    setTimeout(() => { lbImg.src = ''; }, 300);
  }

  // Gallery items
  $$('.gallery__item[data-lb]').forEach(item => {
    item.addEventListener('click', () => {
      openLightbox(item.dataset.lb, item.dataset.lbCaption || '');
    });
  });

  // Menu cards
  $$('.menu-card').forEach(card => {
    card.addEventListener('click', () => {
      if (card.dataset.img) {
        openLightbox(card.dataset.img, card.dataset.name || '');
      }
    });
  });

  lbClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });

  // Keyboard close
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
  });
})();

/* ══════════════════════════════════════════════
   5. CONTACT FORM – validation + toast
══════════════════════════════════════════════ */
(function initContactForm() {
  const form = $('#contact-form');
  const toast = $('#toast');

  function showToast(msg, duration = 3500) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();

    const name    = $('#name').value.trim();
    const phone   = $('#phone').value.trim();
    const product = $('#product').value;
    const message = $('#message').value.trim();

    if (!name) {
      showToast('⚠️ Please enter your name.');
      $('#name').focus();
      return;
    }
    if (!phone || !/^\d{10}$/.test(phone.replace(/\s/g, ''))) {
      showToast('⚠️ Please enter a valid 10-digit phone number.');
      $('#phone').focus();
      return;
    }

    // Build WhatsApp message
    const wa_msg = encodeURIComponent(
      `Hello Chatnalli Foods! 👋\n\nName: ${name}\nPhone: ${phone}\nProduct: ${product || 'General Inquiry'}\nMessage: ${message || 'No additional details'}`
    );
    const waUrl = `https://wa.me/918105734029?text=${wa_msg}`;

    showToast('✅ Redirecting to WhatsApp… Thank you!');
    setTimeout(() => window.open(waUrl, '_blank'), 1000);

    form.reset();
  });
})();

/* ══════════════════════════════════════════════
   6. SMOOTH ACTIVE NAV – highlight on scroll
══════════════════════════════════════════════ */
(function initActiveNav() {
  const sections = $$('section[id]');
  const navLinks = $$('.navbar__links a[href^="#"]');

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(link => {
          link.style.color = link.getAttribute('href') === `#${id}`
            ? 'var(--clr-gold)'
            : '';
        });
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  sections.forEach(s => obs.observe(s));
})();

/* ══════════════════════════════════════════════
   7. HERO IMAGE CYCLE – Removed (Replaced by Hero visual Carousel)
   ══════════════════════════════════════════════ */

/* ══════════════════════════════════════════════
   8. FLOATING PARTICLE SPARKLES (hero)
══════════════════════════════════════════════ */
(function initSparkles() {
  const hero = $('.hero');
  if (!hero) return;

  const emojis = ['🌶️', '🌿', '⭐', '✨', '🍃'];

  function createSparkle() {
    const el = document.createElement('span');
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.cssText = `
      position: absolute;
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      font-size: ${0.6 + Math.random() * 0.8}rem;
      opacity: 0;
      pointer-events: none;
      z-index: 0;
      animation: sparkleAnim ${2 + Math.random() * 3}s ease forwards;
    `;
    hero.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  // Inject keyframe
  const style = document.createElement('style');
  style.textContent = `
    @keyframes sparkleAnim {
      0%   { opacity: 0; transform: translateY(0) scale(0.5); }
      30%  { opacity: 0.5; }
      100% { opacity: 0; transform: translateY(-80px) scale(1.2); }
    }
  `;
  document.head.appendChild(style);

  setInterval(createSparkle, 1500);
})();

/* ══════════════════════════════════════════════
   9. COUNTER ANIMATION – hero stats
══════════════════════════════════════════════ */
(function initCounters() {
  const statNums = $$('.hero__stat-num');
  const heroStats = $('.hero__stats');
  if (!heroStats || statNums.length === 0) return;

  const targets = [8, 100, 5];
  const suffixes = ['+', '%', '★'];
  let timers = [];
  let isAnimating = false;

  function runCounters() {
    if (isAnimating) return;
    isAnimating = true;

    // Clear any active timers
    timers.forEach(t => clearInterval(t));
    timers = [];

    statNums.forEach((el, i) => {
      const target = targets[i];
      const suffix = suffixes[i];
      let current = 0;
      const step = target / 30;
      
      const timer = setInterval(() => {
        current = Math.min(current + step, target);
        el.textContent = Math.round(current) + suffix;
        if (current >= target) {
          clearInterval(timer);
          if (i === statNums.length - 1) {
            isAnimating = false;
          }
        }
      }, 30);
      
      timers.push(timer);
    });
  }

  // Run on first intersection scroll into view
  let animated = false;
  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      runCounters();
    }
  }, { threshold: 0.5 });
  obs.observe(heroStats);

  // Re-run animation on stats container hover
  heroStats.addEventListener('mouseenter', () => {
    runCounters();
  });
})();

/* ══════════════════════════════════════════════
   10. SCROLL PROGRESS INDICATOR
   ══════════════════════════════════════════════ */
(function initScrollProgress() {
  const progress = $('#scroll-progress');
  if (!progress) return;

  window.addEventListener('scroll', () => {
    const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
    progress.style.width = scrolled + '%';
  });
})();

/* ══════════════════════════════════════════════
   11. HOVER SPICE SHOWER EFFECT (navbar logo)
   ══════════════════════════════════════════════ */
(function initSpiceShower() {
  const logo = $('#nav-logo');
  if (!logo) return;

  const container = document.createElement('div');
  container.className = 'spice-shower-container';
  document.body.appendChild(container);

  let isSpawning = false;

  logo.addEventListener('mouseenter', () => {
    if (isSpawning) return;
    isSpawning = true;

    let count = 0;
    const interval = setInterval(() => {
      spawnSpice(container);
      count++;
      if (count >= 24) {
        clearInterval(interval);
        setTimeout(() => { isSpawning = false; }, 2500); // 2.5s cooldown
      }
    }, 45);
  });
})();

// Detailed SVGs matching the page background elements
const leafSVG = `
<svg viewBox="0 0 30 50" width="100%" height="100%">
  <!-- Curry Leaf -->
  <path d="M15,2 Q26,15 26,30 Q26,45 15,48 Q4,45 4,30 Q4,15 15,2 Z" fill="#386b2d"/>
  <path d="M15,2 L15,48" stroke="#22421b" stroke-width="1.2" fill="none"/>
  <path d="M15,10 Q21,8 24,6 M15,10 Q9,8 6,6 M15,18 Q22,16 25,14 M15,18 Q8,16 5,14 M15,26 Q22,24 25,22 M15,26 Q8,24 5,22 M15,34 Q21,32 24,30 M15,34 Q9,32 6,30 M15,42 Q19,40 21,38 M15,42 Q11,40 9,38" stroke="#22421b" stroke-width="0.8" fill="none"/>
</svg>
`;

const chiliSVG = `
<svg viewBox="0 0 24 60" width="100%" height="100%">
  <!-- Green stem -->
  <path d="M12,1 Q15,7 12,12 M9,10 Q12,12 15,10" stroke="#386b2d" stroke-width="2.5" fill="none"/>
  <!-- Wrinkled red Byadagi chili body -->
  <path d="M12,11 C17,14 18,19 16,25 C14,31 18,37 16,43 C14,49 11,53 12,58 C11,58 9,53 8,45 C7,37 11,31 9,25 C7,19 7,14 12,11 Z" fill="#b02617"/>
  <!-- High-contrast wrinkles & shading -->
  <path d="M13,15 Q16,21 13,27 Q10,33 14,39 Q11,45 13,51" stroke="#f05b48" stroke-width="1" fill="none" opacity="0.6"/>
  <path d="M10,19 Q7,25 10,31" stroke="#6b120a" stroke-width="1.2" fill="none" opacity="0.8"/>
</svg>
`;

const jeeraSVG = `
<svg viewBox="0 0 10 24" width="100%" height="100%">
  <!-- Jeera Seed -->
  <path d="M5,2 Q8,12 5,22 Q2,12 5,2 Z" fill="#785535"/>
  <path d="M5,2 L5,22 M3,6 Q4,12 3,18 M7,6 Q6,12 7,18" stroke="#422f1d" stroke-width="0.8" fill="none"/>
</svg>
`;

function spawnSpice(container) {
  const spice = document.createElement('div');
  spice.className = 'falling-spice';

  const type = Math.floor(Math.random() * 3);
  
  if (type === 0) {
    spice.classList.add('falling-spice--leaf');
    spice.innerHTML = leafSVG;
  } else if (type === 1) {
    spice.classList.add('falling-spice--chili');
    spice.innerHTML = chiliSVG;
  } else {
    spice.classList.add('falling-spice--jeera');
    spice.innerHTML = jeeraSVG;
  }

  const left = Math.random() * 100;
  const size = 0.6 + Math.random() * 0.9;
  const duration = 2.5 + Math.random() * 2.0;
  const rot = (360 + Math.random() * 720) * (Math.random() > 0.5 ? 1 : -1);
  const sway = -80 + Math.random() * 160;

  spice.style.cssText = `
    left: ${left}vw;
    width: calc(var(--base-width, 24px) * ${size});
    height: calc(var(--base-height, 50px) * ${size});
    animation-duration: ${duration}s;
    --rot: ${rot}deg;
    --sway: ${sway}px;
  `;

  // Apply base sizes for flex scaling
  if (type === 0) {
    spice.style.setProperty('--base-width', '28px');
    spice.style.setProperty('--base-height', '46px');
  } else if (type === 1) {
    spice.style.setProperty('--base-width', '22px');
    spice.style.setProperty('--base-height', '55px');
  } else {
    spice.style.setProperty('--base-width', '8px');
    spice.style.setProperty('--base-height', '18px');
  }

  // Scale transform origin center
  spice.style.transform = `scale(${size})`;
  spice.style.transformOrigin = 'center';

  container.appendChild(spice);

  setTimeout(() => {
    spice.remove();
  }, duration * 1000);
}

/* ══════════════════════════════════════════════
   12. PAGE PRELOADER FADE-OUT
   ══════════════════════════════════════════════ */
window.addEventListener('load', () => {
  const preloader = document.getElementById('preloader');
  if (preloader) {
    setTimeout(() => {
      preloader.classList.add('fade-out');
    }, 450);
  }
});

console.log('%c🌶️ Chatnalli Foods', 'font-size:1.5rem; color:#d4943a; font-weight:bold;');
console.log('%cAuthentic Karnataka Homemade Snacks — Bengaluru', 'color:#a08060');
