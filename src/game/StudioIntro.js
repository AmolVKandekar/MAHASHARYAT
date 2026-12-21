/**
 * DecoderSolution Studio Intro player (owned by Amol V Kandekar).
 * Plays once at game launch while 3D assets load underneath, respecting
 * sound/motion preferences, with click/tap/Esc/Enter/Space skip and safe cleanup.
 */

let inProgress = null;

export function playStudioIntro({
  muted = false,
  allowSkip = true,
  respectReducedMotion = true,
} = {}) {
  if (inProgress) return inProgress;
  if (
    respectReducedMotion &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return Promise.resolve('reduced-motion');
  }

  inProgress = new Promise((resolve) => {
    const isLandscape = window.innerWidth >= window.innerHeight;
    const videoSrc = isLandscape
      ? './studio/DecoderSolution-landscape.mp4'
      : './studio/DecoderSolution-portrait.mp4';

    const overlay = document.createElement('div');
    overlay.id = 'studio-intro-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'DecoderSolution Studio Intro');
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'background:#000',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'transition:opacity 0.4s ease',
      'touch-action:manipulation',
      'cursor:pointer',
      'overflow:hidden',
    ].join(';');

    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = Boolean(muted);
    video.preload = 'auto';
    video.disablePictureInPicture = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#000;outline:0;';

    overlay.appendChild(video);
    document.body.appendChild(overlay);

    const previousFocus = document.activeElement;
    let done = false;
    let playCapTimer = null;
    const safetyTimer = setTimeout(() => finish('timeout'), 8500);

    function finish(result) {
      if (done) return;
      done = true;
      clearTimeout(safetyTimer);
      clearTimeout(playCapTimer);
      window.removeEventListener('keydown', onKey, true);
      video.pause();
      video.removeAttribute('src');
      video.load();
      overlay.style.opacity = '0';
      overlay.style.pointerEvents = 'none';
      setTimeout(() => {
        overlay.remove();
        try { previousFocus?.focus?.({ preventScroll: true }); } catch {}
        resolve(result);
      }, 360);
    }

    function onKey(e) {
      if (!['Escape', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      finish('skipped');
    }

    if (allowSkip) {
      overlay.addEventListener('click', (e) => {
        e.stopPropagation();
        finish('skipped');
      });
      window.addEventListener('keydown', onKey, true);
    }

    // Complete the 4.8s studio ident smoothly in exactly 4.0 seconds!
    const applyFourSecPace = () => {
      try {
        if (video.duration && Number.isFinite(video.duration) && video.duration > 4.0) {
          const rate = video.duration / 4.0;
          video.defaultPlaybackRate = rate;
          video.playbackRate = rate;
        }
      } catch {}
    };
    video.addEventListener('loadedmetadata', applyFourSecPace, { once: true });
    video.addEventListener('playing', () => {
      applyFourSecPace();
      if (!playCapTimer) {
        playCapTimer = setTimeout(() => finish('ended-4s'), 4000);
      }
    }, { once: true });
    video.addEventListener('ended', () => finish('ended'), { once: true });
    video.addEventListener('error', () => finish('unavailable'), { once: true });
    video.src = videoSrc;

    const startPlayback = async () => {
      try {
        await video.play();
        applyFourSecPace();
      } catch (err) {
        if (done) return;
        if (err?.name !== 'NotAllowedError' || video.muted) {
          finish('unavailable');
          return;
        }
        // Autoplay with sound blocked -> retry muted cleanly
        video.muted = true;
        try {
          await video.play();
          applyFourSecPace();
        } catch {
          finish('unavailable');
        }
      }
    };
    startPlayback();
  }).finally(() => {
    inProgress = null;
  });

  return inProgress;
}
