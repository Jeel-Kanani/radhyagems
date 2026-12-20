(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileViewport = window.matchMedia('(max-width: 749px)');

  document.querySelectorAll('[data-hero-rotation]').forEach((root) => {
    const slides = [...root.querySelectorAll('[data-hero-slide]')];
    if (!slides.length || reducedMotion.matches) return;

    const rotationMs = Math.max(4, Number(root.dataset.rotationSeconds) || 8) * 1000;
    let activeIndex = -1;
    let timer;

    const showSlide = (requestedIndex, attempts = 0) => {
      window.clearTimeout(timer);
      if (attempts >= slides.length) {
        slides.forEach((slide) => {
          slide.classList.remove('is-active');
          slide.setAttribute('aria-hidden', 'true');
          slide.querySelector('video')?.pause();
        });
        return;
      }

      const index = requestedIndex % slides.length;
      const slide = slides[index];
      if (slide.dataset.heroFailed === 'true') {
        showSlide(index + 1, attempts + 1);
        return;
      }

      activeIndex = index;
      slides.forEach((item, itemIndex) => {
        const isActive = itemIndex === index;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-hidden', String(!isActive));
        if (!isActive) item.querySelector('video')?.pause();
      });

      const video = slide.querySelector('video');
      const sourceElement = video?.querySelector('source[data-desktop-src]');
      if (!video || !sourceElement) return;

      const sourceUrl = mobileViewport.matches && sourceElement.dataset.mobileSrc
        ? sourceElement.dataset.mobileSrc
        : sourceElement.dataset.desktopSrc;
      if (!sourceUrl) {
        slide.dataset.heroFailed = 'true';
        showSlide(index + 1, attempts + 1);
        return;
      }

      let sourceTimer;
      const failSlide = () => {
        window.clearTimeout(sourceTimer);
        if (slide.dataset.heroFailed === 'true') return;
        slide.dataset.heroFailed = 'true';
        if (activeIndex === index) showSlide(index + 1, attempts + 1);
      };
      video.addEventListener('error', failSlide, { once: true });
      video.addEventListener('loadeddata', () => window.clearTimeout(sourceTimer), { once: true });

      if (sourceElement.getAttribute('src') !== sourceUrl) {
        sourceElement.src = sourceUrl;
        video.load();
      }
      sourceTimer = window.setTimeout(() => {
        if (activeIndex === index && video.readyState === 0 && video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
          failSlide();
        }
      }, 3000);

      const playRequest = video.play();
      if (playRequest && typeof playRequest.then === 'function') {
        playRequest.then(() => {
          if (activeIndex !== index) return;
          timer = window.setTimeout(() => showSlide(index + 1), rotationMs);
        }).catch(() => {
          if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) {
            failSlide();
            return;
          }
          timer = window.setTimeout(() => showSlide(index + 1), rotationMs);
        });
      } else {
        timer = window.setTimeout(() => showSlide(index + 1), rotationMs);
      }
    };

    const handleViewportChange = () => {
      if (activeIndex >= 0) showSlide(activeIndex);
    };
    if (typeof mobileViewport.addEventListener === 'function') {
      mobileViewport.addEventListener('change', handleViewportChange);
    } else {
      mobileViewport.addListener(handleViewportChange);
    }

    showSlide(0);
  });
})();
