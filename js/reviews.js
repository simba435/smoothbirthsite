/**
 * Smooth Birth Apothecary - Practitioner Reviews Interactions
 *
 * 1. Main Page "Trusted by Midwives" Slider:
 *    - 1–2 reviews: clean, centered static cards (no arrows, no empty slots, no looping).
 *    - 3+ reviews: automatically activates a calm horizontal right-to-left sliding carousel
 *      with subtle < > arrows, touch-swipe support on mobile, and a 7.5s auto-advance
 *      interval that pauses immediately on hover, focus, or user interaction.
 *
 * 2. Dedicated Reviews Page (/reviews.html):
 *    - Interactive perinatal phase filter pills.
 *    - Smooth anchor scrolling & subtle highlight when arriving via /reviews.html#review-...
 */

document.addEventListener('DOMContentLoaded', () => {
    initMidwifeSlider();
    initReviewsPageFilters();
    initReviewHashScroll();
});

function initMidwifeSlider() {
    const shell = document.getElementById('midwife-slider-shell');
    const viewport = document.getElementById('midwife-slider-viewport');
    const track = document.getElementById('midwife-reviews-track');
    const prevBtn = document.getElementById('midwife-slider-prev');
    const nextBtn = document.getElementById('midwife-slider-next');
    const dotsWrap = document.getElementById('midwife-slider-dots');

    if (!shell || !viewport || !track) return;

    const cards = Array.from(track.querySelectorAll('.midwife-review-card'));
    const count = cards.length;

    if (count === 0) return;

    // 1–2 Reviews: Static centered layout (no arrows, no dots, no looping)
    if (count <= 2) {
        shell.classList.add('is-static', count === 1 ? 'count-1' : 'count-2');
        shell.classList.remove('is-carousel');
        track.style.transform = '';
        return;
    }

    // 3+ Reviews: Calm horizontal right-to-left sliding carousel
    shell.classList.remove('is-static', 'count-1', 'count-2');
    shell.classList.add('is-carousel');

    const AUTO_INTERVAL_MS = 7500; // Calm 7.5s interval
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let currentIndex = 0;
    let autoTimer = null;
    let userPaused = false;

    const getVisibleCount = () => (window.innerWidth <= 768 ? 1 : 2);
    const getMaxIndex = () => Math.max(0, count - getVisibleCount());

    function buildDots() {
        if (!dotsWrap) return;
        const totalStops = getMaxIndex() + 1;
        dotsWrap.innerHTML = '';
        for (let i = 0; i < totalStops; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'midwife-slider-dot' + (i === currentIndex ? ' active' : '');
            dot.setAttribute('aria-label', `Show review group ${i + 1} of ${totalStops}`);
            dot.setAttribute('aria-current', i === currentIndex ? 'true' : 'false');
            dot.addEventListener('click', () => {
                pausePermanently();
                goToSlide(i);
            });
            dotsWrap.appendChild(dot);
        }
    }

    function updateDots() {
        if (!dotsWrap) return;
        const dots = dotsWrap.querySelectorAll('.midwife-slider-dot');
        dots.forEach((dot, idx) => {
            const isActive = idx === currentIndex;
            dot.classList.toggle('active', isActive);
            dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
    }

    function goToSlide(index) {
        const maxIndex = getMaxIndex();
        if (index > maxIndex) {
            currentIndex = 0;
        } else if (index < 0) {
            currentIndex = maxIndex;
        } else {
            currentIndex = index;
        }

        const firstCard = cards[0];
        if (!firstCard) return;

        const style = window.getComputedStyle(track);
        const gap = parseFloat(style.columnGap || style.gap || '0') || 0;
        const stepWidth = firstCard.getBoundingClientRect().width + gap;
        track.style.transform = `translate3d(-${currentIndex * stepWidth}px, 0, 0)`;
        updateDots();
    }

    function stopAutoAdvance() {
        if (autoTimer) {
            clearInterval(autoTimer);
            autoTimer = null;
        }
    }

    function startAutoAdvance() {
        if (prefersReducedMotion || userPaused) return;
        stopAutoAdvance();
        autoTimer = setInterval(() => {
            goToSlide(currentIndex + 1);
        }, AUTO_INTERVAL_MS);
    }

    function pausePermanently() {
        userPaused = true;
        stopAutoAdvance();
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            pausePermanently();
            goToSlide(currentIndex - 1);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            pausePermanently();
            goToSlide(currentIndex + 1);
        });
    }

    // Pause immediately on hover or keyboard focus
    shell.addEventListener('mouseenter', stopAutoAdvance);
    shell.addEventListener('mouseleave', () => {
        if (!userPaused) startAutoAdvance();
    });
    shell.addEventListener('focusin', stopAutoAdvance);
    shell.addEventListener('focusout', () => {
        if (!userPaused) startAutoAdvance();
    });

    // Touch-swipe support on mobile
    let touchStartX = 0;
    let touchStartY = 0;
    let isSwiping = false;

    viewport.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        isSwiping = true;
        stopAutoAdvance();
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
        if (!isSwiping || !e.changedTouches || e.changedTouches.length === 0) return;
        isSwiping = false;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        const deltaY = e.changedTouches[0].clientY - touchStartY;

        if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
            pausePermanently();
            if (deltaX < 0) {
                goToSlide(currentIndex + 1);
            } else {
                goToSlide(currentIndex - 1);
            }
        } else if (!userPaused) {
            startAutoAdvance();
        }
    }, { passive: true });

    // Recalculate slide positions on resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (currentIndex > getMaxIndex()) {
                currentIndex = getMaxIndex();
            }
            buildDots();
            goToSlide(currentIndex);
        }, 120);
    });

    buildDots();
    goToSlide(0);
    startAutoAdvance();
}

function initReviewsPageFilters() {
    const filterBar = document.getElementById('reviews-filter-bar');
    const reviewsList = document.getElementById('reviews-list');
    const emptyState = document.getElementById('reviews-empty-state');
    const emptyPhaseName = document.getElementById('reviews-empty-phase-name');
    const resetBtn = document.getElementById('reviews-reset-btn');

    if (!filterBar || !reviewsList) return;

    const pills = Array.from(filterBar.querySelectorAll('.review-filter-pill'));
    const cards = Array.from(reviewsList.querySelectorAll('.editorial-review-card'));

    function applyFilter(phase, labelText) {
        pills.forEach(pill => {
            const isActive = pill.getAttribute('data-phase') === phase;
            pill.classList.toggle('active', isActive);
            pill.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        let visibleCount = 0;
        cards.forEach(card => {
            const cardPhases = (card.getAttribute('data-phases') || '').split(',').map(p => p.trim());
            const shouldShow = phase === 'all' || cardPhases.includes(phase);
            card.classList.toggle('is-hidden', !shouldShow);
            if (shouldShow) visibleCount++;
        });

        if (emptyState) {
            if (visibleCount === 0) {
                if (emptyPhaseName && labelText) {
                    emptyPhaseName.textContent = labelText;
                }
                emptyState.hidden = false;
            } else {
                emptyState.hidden = true;
            }
        }
    }

    pills.forEach(pill => {
        pill.addEventListener('click', () => {
            const phase = pill.getAttribute('data-phase') || 'all';
            const label = pill.getAttribute('data-label') || pill.textContent.trim();
            applyFilter(phase, label);
        });
    });

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            applyFilter('all', 'All');
        });
    }
}

function initReviewHashScroll() {
    // Smooth scroll & subtle highlight when arriving via anchor (e.g., reviews.html#review-bry)
    function handleReviewHash() {
        const hash = window.location.hash;
        if (!hash || hash.length < 2) return;
        const target = document.getElementById(hash.slice(1));
        if (!target || !target.classList.contains('editorial-review-card')) return;

        if (target.classList.contains('is-hidden')) {
            target.classList.remove('is-hidden');
        }

        setTimeout(() => {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            target.classList.add('is-highlighted');
            setTimeout(() => {
                target.classList.remove('is-highlighted');
            }, 2200);
        }, 120);
    }

    handleReviewHash();
    window.addEventListener('hashchange', handleReviewHash);
}
