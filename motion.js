(() => {
  // The past-journey film opens in a player on the page. The video only downloads once someone presses play.
  const film = document.querySelector('.film-dialog');
  const video = film?.querySelector('video');
  if (film && video) {
    const open = () => {
      if (typeof film.showModal !== 'function') { location.href = video.currentSrc || video.src; return; }
      film.showModal();
      video.play().catch(() => {});
    };
    document.querySelectorAll('[data-film]').forEach((button) => button.addEventListener('click', open));
    film.querySelector('.film-close').addEventListener('click', () => film.close());
    // A tap on the dark backdrop (outside the video) closes it too.
    film.addEventListener('click', (event) => { if (event.target === film) film.close(); });
    film.addEventListener('close', () => video.pause());
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero photo and its pastel bloom drift apart a little as the pointer moves (desktop only).
  const art = document.querySelector('.hero-art');
  if (art && !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let frame = 0;
    window.addEventListener('pointermove', (event) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        art.style.setProperty('--px', (event.clientX / innerWidth - 0.5).toFixed(3));
        art.style.setProperty('--py', (event.clientY / innerHeight - 0.5).toFixed(3));
      });
    }, { passive: true });
  }
  if (reduced || !('IntersectionObserver' in window)) return;

  // The testimonial types itself in, word by word, when it scrolls into view.
  // Words stay visible if this script never runs; it only hides them once it can show them again.
  const quote = document.querySelector('.typed');
  const mark = document.querySelector('.qmark');
  if (quote) {
    const parts = [quote, mark].filter(Boolean);
    parts.forEach((el) => el.classList.add('armed'));
    const typer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      parts.forEach((el) => { el.classList.remove('armed'); el.classList.add('play'); });
      typer.disconnect();
    }, { threshold: 0.35 });
    typer.observe(quote);
  }

  // Genre circles pop in one after another the first time they come into view.
  const genres = document.querySelector('.genres');
  if (genres) {
    genres.classList.add('armed');
    const popper = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      genres.classList.remove('armed');
      setTimeout(() => genres.classList.add('settled'), 2200);
      popper.disconnect();
    }, { threshold: 0.2 });
    popper.observe(genres);
  }

  // Scroll reveals for browsers without CSS scroll-driven animations (Firefox, older Safari).
  // Modern browsers do these in CSS, so the rest is skipped there.
  if (CSS.supports('animation-timeline: view()')) return;
  const targets = document.querySelectorAll('.rise, .grow, .feelings li');
  document.documentElement.classList.add('no-sdt');
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  targets.forEach((el, i) => {
    if (el.matches('.feelings li')) el.style.transitionDelay = `${(i % 6) * 70}ms`;
    io.observe(el);
  });
})();
