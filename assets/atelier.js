(function () {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!prefersReduced) {
    document.documentElement.classList.add('js-motion');
  }

  // 1. Scroll Reveals
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('is-visible');
      } else {
        revealObserver.observe(el);
      }
    });
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 2. Animated Number Counters
  const counters = document.querySelectorAll('.count-up');
  const animateCount = (el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = parseInt(el.dataset.countTo || '0', 10);
    if (prefersReduced || !target) {
      el.textContent = String(target);
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((c) => countObserver.observe(c));
  } else {
    counters.forEach(animateCount);
  }

  // 3. Scroll-Linked Effects (Progress Bar, Adaptive Header, Hero/Section Parallax, Optional Home ScrollSpy)
  const progressBar = document.getElementById('scroll-progress-bar');
  const header = document.getElementById('site-header');
  const heroMedia = document.getElementById('hero-parallax-media');
  const parallaxLayers = document.querySelectorAll('[data-parallax-speed]');
  const imgParallaxEls = document.querySelectorAll('[data-img-parallax]');
  const navLinks = document.querySelectorAll('#primary-nav .nav-link');
  const enableScrollSpy = document.body.dataset.scrollSpy === 'true';
  const spySections = [
    { id: 'hero', path: 'home' },
    { id: 'about-us', path: 'about-us' },
    { id: 'services', path: 'services' },
    { id: 'projects', path: 'projects' },
    { id: 'contact-us', path: 'contact-us' }
  ];

  let scrollTicking = false;
  const updateScroll = () => {
    scrollTicking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 40);
    }

    if (!prefersReduced) {
      if (heroMedia) {
        const heroShift = Math.min(scrollY * 0.22, 180);
        const heroScale = Math.max(1, 1.08 - Math.min(scrollY / 1600, 0.08));
        heroMedia.style.transform = `translate3d(0, ${heroShift.toFixed(1)}px, 0) scale(${heroScale.toFixed(4)})`;
      }

      parallaxLayers.forEach((el) => {
        const speed = parseFloat(el.dataset.parallaxSpeed || '0');
        const rect = el.parentElement ? el.parentElement.getBoundingClientRect() : el.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });

      imgParallaxEls.forEach((img) => {
        const amp = parseFloat(img.dataset.imgParallax || '20');
        const rect = img.parentElement.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          const ratio = (rect.top + rect.height / 2) / window.innerHeight - 0.5;
          img.style.transform = `translate3d(0, ${(ratio * amp).toFixed(1)}px, 0) scale(1.06)`;
        }
      });
    }

    if (enableScrollSpy) {
      let activePath = 'home';
      const nearBottom = scrollY + window.innerHeight >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        activePath = 'contact-us';
      } else {
        const marker = scrollY + 180;
        for (const item of spySections) {
          const sec = document.getElementById(item.id);
          if (sec && sec.offsetTop <= marker) {
            activePath = item.path;
          }
        }
      }
      navLinks.forEach((link) => {
        const isActive = link.dataset.path === activePath;
        link.classList.toggle('is-active', isActive);
        if (isActive) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    }
  };

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  // 4. Mobile Navigation Drawer
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-nav-drawer');
  if (mobileToggle && mobileMenu) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = !mobileMenu.classList.contains('hidden');
      mobileMenu.classList.toggle('hidden', isOpen);
      mobileToggle.setAttribute('aria-expanded', String(!isOpen));
    });
    mobileMenu.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        mobileToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 5. Pointer Spotlight, 3D Micro-Tilt, Magnetic Pull & Custom Cursor
  if (isFinePointer && !prefersReduced) {
    document.querySelectorAll('.spotlight-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rx = (-ny * 4.2).toFixed(2);
        const ry = (nx * 4.2).toFixed(2);
        card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(0, -3px, 0)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const strength = parseFloat(el.dataset.magnetic || '0.2');
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });

    const cursor = document.getElementById('atelier-cursor');
    if (cursor) {
      const labelEl = cursor.querySelector('.cursor-label');
      let cx = -100, cy = -100, tx = -100, ty = -100;
      let cursorLoopActive = false;

      const tickCursor = () => {
        cx += (tx - cx) * 0.2;
        cy += (ty - cy) * 0.2;
        cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
        if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
          requestAnimationFrame(tickCursor);
        } else {
          cursorLoopActive = false;
        }
      };

      window.addEventListener('pointermove', (e) => {
        tx = e.clientX;
        ty = e.clientY;
        cursor.classList.add('is-visible');
        if (!cursorLoopActive) {
          cursorLoopActive = true;
          requestAnimationFrame(tickCursor);
        }
        const badgeTarget = e.target.closest('[data-cursor-badge]');
        const linkTarget = e.target.closest('a, button');
        if (badgeTarget && (!linkTarget || (badgeTarget.contains(linkTarget) && !linkTarget.matches('a.btn-luxury-primary, a.btn-luxury-outline')))) {
          cursor.classList.add('is-hover-badge');
          cursor.classList.remove('is-hover-link');
          if (labelEl) labelEl.textContent = badgeTarget.dataset.cursorBadge || 'VIEW';
        } else if (linkTarget) {
          cursor.classList.add('is-hover-link');
          cursor.classList.remove('is-hover-badge');
        } else {
          cursor.classList.remove('is-hover-link', 'is-hover-badge');
        }
      }, { passive: true });

      document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    }
  }

  // 6. Portfolio Horizontal Track, Category Filter & Lightbox Modal
  const portfolioTrack = document.getElementById('portfolio-grid');
  const portfolioCards = Array.from(document.querySelectorAll('.portfolio-card'));
  const prevBtn = document.getElementById('proj-prev');
  const nextBtn = document.getElementById('proj-next');
  const activeIdxLabel = document.getElementById('portfolio-active-index');
  const trackBar = document.getElementById('portfolio-track-bar');
  let activeProject = 0;
  let wasDragged = false;

  if (portfolioTrack && 'IntersectionObserver' in window) {
    const trackRevealObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          portfolioCards.forEach((card) => {
            card.classList.add('is-visible');
            card.querySelectorAll('[data-reveal]').forEach((child) => child.classList.add('is-visible'));
          });
          trackRevealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    trackRevealObs.observe(portfolioTrack);
  }

  const updateTrackIndicators = () => {
    if (!portfolioTrack || !portfolioCards.length) return;
    const maxScroll = Math.max(1, portfolioTrack.scrollWidth - portfolioTrack.clientWidth);
    const ratio = Math.min(1, Math.max(0, portfolioTrack.scrollLeft / maxScroll));
    if (trackBar) {
      const fill = 0.2 + ratio * 0.8;
      trackBar.style.transform = `scaleX(${fill.toFixed(4)})`;
    }
    const mappedIdx = Math.round(ratio * (portfolioCards.length - 1));
    activeProject = mappedIdx;
    portfolioCards.forEach((card, i) => card.classList.toggle('is-highlighted', i === activeProject));
    if (activeIdxLabel) {
      activeIdxLabel.textContent = String(activeProject + 1).padStart(2, '0');
    }
  };

  const setActiveProject = (idx, scrollToCard = false) => {
    if (!portfolioCards.length) return;
    activeProject = (idx + portfolioCards.length) % portfolioCards.length;
    portfolioCards.forEach((card, i) => {
      card.classList.toggle('is-highlighted', i === activeProject);
    });
    if (activeIdxLabel) {
      activeIdxLabel.textContent = String(activeProject + 1).padStart(2, '0');
    }
    if (scrollToCard && portfolioTrack) {
      const maxScroll = Math.max(0, portfolioTrack.scrollWidth - portfolioTrack.clientWidth);
      const targetLeft = portfolioCards.length > 1
        ? (activeProject / (portfolioCards.length - 1)) * maxScroll
        : 0;
      portfolioTrack.scrollTo({
        left: targetLeft,
        behavior: prefersReduced ? 'auto' : 'smooth'
      });
    }
  };

  if (portfolioTrack && portfolioTrack.classList.contains('portfolio-track')) {
    let trackTicking = false;
    portfolioTrack.addEventListener('scroll', () => {
      if (!trackTicking) {
        trackTicking = true;
        requestAnimationFrame(() => {
          trackTicking = false;
          updateTrackIndicators();
        });
      }
    }, { passive: true });

    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    portfolioTrack.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      isPointerDown = true;
      wasDragged = false;
      startX = e.clientX;
      startScrollLeft = portfolioTrack.scrollLeft;
      portfolioTrack.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) wasDragged = true;
      portfolioTrack.scrollLeft = startScrollLeft - dx;
    }, { passive: true });
    window.addEventListener('pointerup', () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      portfolioTrack.classList.remove('is-dragging');
      setTimeout(() => { wasDragged = false; }, 60);
    });

    portfolioTrack.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const maxScroll = portfolioTrack.scrollWidth - portfolioTrack.clientWidth;
      if (maxScroll <= 0) return;
      const atStart = portfolioTrack.scrollLeft <= 1 && e.deltaY < 0;
      const atEnd = portfolioTrack.scrollLeft >= maxScroll - 1 && e.deltaY > 0;
      if (!atStart && !atEnd) {
        e.preventDefault();
        portfolioTrack.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  if (prevBtn) prevBtn.addEventListener('click', () => setActiveProject(activeProject - 1, true));
  if (nextBtn) nextBtn.addEventListener('click', () => setActiveProject(activeProject + 1, true));

  // Category filter buttons on projects.html
  const filterBtns = document.querySelectorAll('[data-filter-cat]');
  if (filterBtns.length && portfolioCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filterCat;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('bg-[#C4A46B]', active);
          b.classList.toggle('text-[#0A0A0A]', active);
          b.classList.toggle('border-[#C4A46B]', active);
          b.classList.toggle('bg-[#12100E]', !active);
          b.classList.toggle('text-[#EED8A1]', !active);
        });
        portfolioCards.forEach((card) => {
          const match = cat === 'all' || (card.dataset.category || '').toLowerCase() === cat.toLowerCase();
          card.classList.toggle('hidden', !match);
        });
      });
    });
  }

  // Project Quick-View Modal
  const modal = document.getElementById('project-modal');
  const modalPanel = document.getElementById('project-modal-panel');
  const modalImg = document.getElementById('modal-img');
  const modalTag = document.getElementById('modal-tag');
  const modalLoc = document.getElementById('modal-location');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');
  const modalYear = document.getElementById('modal-year');
  const modalClose = document.getElementById('modal-close');
  const modalPrev = document.getElementById('modal-prev');
  const modalNext = document.getElementById('modal-next');
  const modalInquire = document.getElementById('modal-inquire');
  const openFeaturedBtn = document.getElementById('open-featured-modal');

  const projectsData = portfolioCards.map((card) => {
    const img = card.querySelector('img');
    const tag = card.querySelector('.top-4.left-4');
    const loc = card.querySelector('.p-6 > div:first-child');
    const title = card.querySelector('h3');
    const desc = card.querySelector('p');
    const year = card.querySelector('.border-t span:first-child');
    return {
      src: img ? img.getAttribute('src') : '',
      alt: img ? img.getAttribute('alt') : '',
      tag: tag ? tag.textContent.trim() : '',
      location: loc ? loc.textContent.trim() : '',
      title: title ? title.textContent.trim() : '',
      desc: desc ? desc.textContent.trim() : '',
      year: year ? year.textContent.trim() : ''
    };
  });

  const populateModal = (idx) => {
    const item = projectsData[(idx + projectsData.length) % projectsData.length];
    if (!item) return;
    setActiveProject(idx, false);
    if (modalImg) { modalImg.src = item.src; modalImg.alt = item.alt; }
    if (modalTag) modalTag.textContent = item.tag;
    if (modalLoc) modalLoc.textContent = item.location;
    if (modalTitle) modalTitle.textContent = item.title;
    if (modalDesc) modalDesc.textContent = item.desc;
    if (modalYear) modalYear.textContent = item.year;
  };

  const openModal = (idx) => {
    if (!modal) return;
    populateModal(idx);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      modal.classList.remove('opacity-0');
      if (modalPanel) modalPanel.classList.remove('scale-95');
    });
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.add('opacity-0');
    if (modalPanel) modalPanel.classList.add('scale-95');
    modal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }, 260);
  };

  portfolioCards.forEach((card, i) => {
    card.addEventListener('click', () => {
      if (wasDragged) return;
      openModal(i);
    });
  });
  if (openFeaturedBtn) openFeaturedBtn.addEventListener('click', () => openModal(activeProject));
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalInquire) modalInquire.addEventListener('click', closeModal);
  if (modalPrev) modalPrev.addEventListener('click', () => populateModal(activeProject - 1));
  if (modalNext) modalNext.addEventListener('click', () => populateModal(activeProject + 1));
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!modal || modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') populateModal(activeProject - 1);
    if (e.key === 'ArrowRight') populateModal(activeProject + 1);
  });

  // 7. Contact Consultation Form Handler (contact.html)
  const contactForm = document.getElementById('atelier-inquiry-form');
  const formSuccess = document.getElementById('inquiry-success');
  if (contactForm && formSuccess) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formSuccess.classList.remove('hidden');
      contactForm.reset();
      formSuccess.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'nearest' });
    });
  }
})();
