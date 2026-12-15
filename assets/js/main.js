/* =========================================================
   PORTFOLIO JAVASCRIPT (fixed + hardened)
   Works with the existing portfolio HTML. Optional libraries
   (MixItUp, Swiper) are guarded so the page never crashes if
   a library fails to load.
   ========================================================= */

(() => {
    'use strict';

    const init = () => {
        const $ = (selector, scope = document) => scope.querySelector(selector);
        const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

        /* Query that never throws on an invalid selector */
        const safeQuery = selector => {
            if (!selector) return null;
            try { return document.querySelector(selector); } catch (_) { return null; }
        };

        const prefersReducedMotion = () =>
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        /* ---------------- SIDEBAR ---------------- */
        const sidebar = $('#sidebar');
        const navToggle = $('#nav-toggle');
        const navClose = $('#nav-close');
        const navLinks = $$('.nav__link');

        const setSidebar = open => {
            if (!sidebar) return;
            sidebar.classList.toggle('show-sidebar', open);
            navToggle?.setAttribute('aria-expanded', String(open));
        };
        const closeSidebar = () => setSidebar(false);

        navToggle?.setAttribute('aria-expanded', 'false');
        navToggle?.addEventListener('click', () =>
            setSidebar(!sidebar?.classList.contains('show-sidebar')));
        navClose?.addEventListener('click', closeSidebar);
        navLinks.forEach(link => link.addEventListener('click', closeSidebar));

        /* Reset the mobile menu state when switching to desktop width */
        const desktopQuery = window.matchMedia('(min-width: 1025px)');
        const onBreakpointChange = e => { if (e.matches) closeSidebar(); };
        if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onBreakpointChange);
        else if (desktopQuery.addListener) desktopQuery.addListener(onBreakpointChange);

        /* ---------------- SKILLS TABS ---------------- */
        const skillPanels = $$('[data-content]');
        const skillTabs = $$('[data-target]').filter(tab => {
            const target = safeQuery(tab.getAttribute('data-target'));
            return target && target.hasAttribute('data-content');
        });

        const activateSkillTab = tab => {
            const target = safeQuery(tab.getAttribute('data-target'));
            if (!target) return;
            skillTabs.forEach(item => {
                const active = item === tab;
                item.classList.toggle('skills__active', active);
                item.setAttribute('aria-expanded', String(active));
            });
            skillPanels.forEach(panel =>
                panel.classList.toggle('skills__active', panel === target));
        };

        skillTabs.forEach(tab => {
            tab.setAttribute('role', 'button');
            tab.setAttribute('tabindex', '0');
            tab.addEventListener('click', () => activateSkillTab(tab));
            tab.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    activateSkillTab(tab);
                }
            });
        });

        /* Make sure one panel is open on first load */
        if (skillTabs.length && !skillPanels.some(p => p.classList.contains('skills__active'))) {
            activateSkillTab(skillTabs[0]);
        }

        /* ---------------- PORTFOLIO FILTER ---------------- */
        const workContainer = $('.work__container');
        const workFilters = $$('.work__item');
        let mixer = null;

        if (workContainer && typeof window.mixitup === 'function') {
            try {
                mixer = window.mixitup(workContainer, {
                    selectors: { target: '.work__card' },
                    animation: { duration: 350, effects: 'fade translateY(-8px)' }
                });
            } catch (error) {
                console.warn('MixItUp could not initialize; using basic filtering.', error);
                mixer = null;
            }
        }

        const cardMatches = (card, value) => {
            if (!value || value === 'all' || value === '*') return true;
            try { return card.matches(value); } catch (_) { return false; }
        };

        workFilters.forEach(filter => {
            filter.addEventListener('click', () => {
                workFilters.forEach(item => item.classList.toggle('active-work', item === filter));
                const value = filter.getAttribute('data-filter') || 'all';

                if (mixer) {
                    mixer.filter(value === '*' ? 'all' : value);
                } else {
                    $$('.work__card', workContainer || document).forEach(card => {
                        card.hidden = !cardMatches(card, value);
                    });
                }
            });
        });

        if (workFilters.length && !workFilters.some(f => f.classList.contains('active-work'))) {
            workFilters[0].classList.add('active-work');
        }

        /* ---------------- PROJECT DETAILS POPUP ---------------- */
        const portfolioPopup = $('.portfolio__popup');
        const popupClose = $('.portfolio__popup-close');
        let lastFocusedBeforePopup = null;

        function closePortfolioPopup() {
            if (!portfolioPopup || !portfolioPopup.classList.contains('open')) return;
            portfolioPopup.classList.remove('open');
            if (!$('.active-modal')) document.body.classList.remove('modal-open');
            lastFocusedBeforePopup?.focus?.();
            lastFocusedBeforePopup = null;
        }

        function openPortfolioPopup(card) {
            if (!portfolioPopup || !card) return;
            const image = $('.pp__thumbnail img', portfolioPopup);
            const subtitle = $('.portfolio__popup-subtitle span', portfolioPopup);
            const body = $('.portfolio__popup-body', portfolioPopup);
            const cardImage = $('.work__img', card);
            const title = $('.work__title', card);
            const details = $('.portfolio__item-details', card);

            if (image && cardImage) {
                image.src = cardImage.currentSrc || cardImage.src;
                image.alt = cardImage.alt || title?.textContent?.trim() || 'Project preview';
            }
            if (subtitle) subtitle.textContent = title?.textContent?.trim() || 'Project details';
            if (body) body.innerHTML = details?.innerHTML || '<p>Project details will be added soon.</p>';

            lastFocusedBeforePopup = document.activeElement;
            portfolioPopup.classList.add('open');
            document.body.classList.add('modal-open');
            popupClose?.setAttribute('tabindex', '0');
            popupClose?.focus?.();
        }

        document.addEventListener('click', event => {
            const button = event.target.closest?.('.work__button');
            if (button) {
                /* Stop "#" links from jumping to the top of the page */
                if (button.tagName === 'A') event.preventDefault();
                openPortfolioPopup(button.closest('.work__card'));
                return;
            }
            if (event.target === portfolioPopup) closePortfolioPopup();
        });
        popupClose?.addEventListener('click', closePortfolioPopup);

        /* ---------------- SERVICE MODALS ---------------- */
        const serviceModals = $$('.services__modal');
        const serviceButtons = $$('.services__button');
        const serviceCloseButtons = $$('.services__modal-close');

        function closeServiceModals() {
            serviceModals.forEach(modal => modal.classList.remove('active-modal'));
            if (!portfolioPopup?.classList.contains('open')) {
                document.body.classList.remove('modal-open');
            }
        }

        serviceButtons.forEach((button, index) => {
            button.addEventListener('click', event => {
                if (button.tagName === 'A') event.preventDefault();
                const modalIndex = Number(button.dataset.modalIndex ?? index);
                const modal = serviceModals[modalIndex];
                if (!modal) return;
                closeServiceModals();
                modal.classList.add('active-modal');
                document.body.classList.add('modal-open');
            });
        });
        serviceCloseButtons.forEach(button => button.addEventListener('click', closeServiceModals));
        serviceModals.forEach(modal => modal.addEventListener('click', event => {
            if (event.target === modal) closeServiceModals();
        }));

        /* ---------------- KEYBOARD ACCESS FOR CLICKABLE SPANS/DIVS ---------------- */
        $$('#nav-toggle, .nav__close, .work__button, .services__button, .work__item, .portfolio__popup-close, .services__modal-close')
            .forEach(el => {
                if (el.matches('button, a')) return;
                el.setAttribute('role', 'button');
                if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
            });

        document.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const el = event.target;
            if (el.matches?.('[role="button"]:not(button):not(a):not([data-target])')) {
                event.preventDefault();
                el.click();
            }
        });

        /* ---------------- ESCAPE KEY (closes everything) ---------------- */
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            closeSidebar();
            closePortfolioPopup();
            closeServiceModals();
        });

        /* ---------------- TESTIMONIAL SWIPER ---------------- */
        const testimonials = $('.testimonials__container');
        if (testimonials && typeof window.Swiper === 'function') {
            try {
                const slideCount = $$('.swiper-slide', testimonials).length;
                const paginationEl = $('.swiper-pagination', testimonials);

                new window.Swiper(testimonials, {
                    slidesPerView: 1,
                    spaceBetween: 24,
                    /* loop needs more slides than slidesPerView, or Swiper warns/glitches */
                    loop: slideCount >= 4,
                    grabCursor: true,
                    watchOverflow: true,
                    ...(paginationEl ? { pagination: { el: paginationEl, clickable: true } } : {}),
                    breakpoints: {
                        576: { slidesPerView: 1 },
                        768: { slidesPerView: 2, spaceBetween: 32 },
                        1100: { slidesPerView: 2, spaceBetween: 40 }
                    }
                });
            } catch (error) {
                console.warn('Swiper could not initialize.', error);
            }
        }

        /* ---------------- ACTIVE NAV LINK + SCROLL UP ---------------- */
        const mainSections = $$('main section[id]');
        const sections = mainSections.length ? mainSections : $$('section[id]');
        const scrollUp = $('.scrollup') || $('#scroll-up');

        const updateActiveLink = () => {
            if (!sections.length) return;
            const scrollY = window.scrollY;
            const offset = scrollY + Math.min(window.innerHeight * 0.35, 180);
            let activeId = sections[0].id;

            sections.forEach(section => {
                const top = section.getBoundingClientRect().top + scrollY;
                if (top <= offset) activeId = section.id;
            });

            /* At the very bottom of the page, highlight the last section */
            const atBottom = window.innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
            if (atBottom) activeId = sections[sections.length - 1].id;

            navLinks.forEach(link => {
                link.classList.toggle('active-link', link.getAttribute('href') === `#${activeId}`);
            });
        };

        const toggleScrollUp = () => {
            scrollUp?.classList.toggle('show-scroll', window.scrollY > 350);
        };

        /* One rAF-throttled handler for both */
        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                updateActiveLink();
                toggleScrollUp();
                ticking = false;
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        window.addEventListener('load', onScroll);
        onScroll();

        scrollUp?.addEventListener('click', event => {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        });
    };

    /* Run even if the script loads after DOMContentLoaded (defer/async/dynamic) */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
