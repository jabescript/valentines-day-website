/* ==========================================================================
   For Nhaz — a Valentine's keepsake
   Vanilla JS: music player, keepsake lightbox, invitation dialogs & heart burst
   ========================================================================== */

(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const padTwo = (value) => String(value).padStart(2, '0');

  const dialogs = $$('dialog');
  const askDialog = $('#ask-dialog');
  const yesDialog = $('#yes-dialog');
  const lightbox = $('#lightbox');
  const burstLayer = $('#heart-burst');

  /* ------------------------------------------------------------------------
     Dialogs — only one dialog and backdrop may exist at a time
     ------------------------------------------------------------------------ */

  function syncPageLock() {
    document.body.classList.toggle('has-modal', Boolean(document.querySelector('dialog[open]')));
  }

  function closeDialog(dialog) {
    if (dialog && dialog.open) dialog.close();
    syncPageLock();
  }

  function openDialog(dialog) {
    if (!dialog) return;
    dialogs.forEach((other) => {
      if (other !== dialog && other.open) other.close();
    });
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    syncPageLock();
  }

  dialogs.forEach((dialog) => {
    // A click whose target is the dialog itself landed on the backdrop.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
    dialog.addEventListener('close', () => {
      syncPageLock();
      if (dialog === yesDialog) clearBurst();
    });
  });

  $$('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => {
      const dialog = button.closest('dialog');
      if (dialog) closeDialog(dialog);
    });
  });

  // If the page is restored from the back/forward cache, never revive a stale modal.
  window.addEventListener('pageshow', () => {
    dialogs.forEach((dialog) => {
      if (dialog.open) dialog.close();
    });
    syncPageLock();
  });

  /* ------------------------------------------------------------------------
     Heart burst — playful on "Yes", calm opacity-only under reduced motion
     ------------------------------------------------------------------------ */

  const HEART_PATH = 'M12 20.6S3.9 15.7 3.9 9.8A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.1 3c0 5.9-8.1 10.8-8.1 10.8Z';
  let burstClearTimer = 0;

  function clearBurst() {
    window.clearTimeout(burstClearTimer);
    if (burstLayer) burstLayer.replaceChildren();
  }

  function launchHeartBurst() {
    if (!burstLayer) return;
    clearBurst();

    const calm = motionQuery.matches;
    const count = calm ? 7 : 18;
    const colors = ['#b3184b', '#c92a5d', '#d64a76', '#e48aa5', '#c6a15b'];

    for (let i = 0; i < count; i += 1) {
      const heart = document.createElement('span');
      heart.className = 'heart-burst__heart';
      const size = calm ? 14 + Math.random() * 10 : 12 + Math.random() * 18;
      heart.style.setProperty('--size', `${size.toFixed(1)}px`);
      heart.style.setProperty('--heart-color', colors[i % colors.length]);
      heart.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${HEART_PATH}"></path></svg>`;

      if (calm) {
        heart.style.left = `${12 + Math.random() * 76}%`;
        heart.style.top = `${14 + Math.random() * 70}%`;
      } else {
        heart.style.left = `${50 + (Math.random() * 16 - 8)}%`;
        heart.style.top = `${58 + (Math.random() * 10 - 5)}%`;
      }

      burstLayer.appendChild(heart);
      if (typeof heart.animate !== 'function') continue;

      if (calm) {
        heart.animate(
          [
            { opacity: 0 },
            { opacity: 0.82, offset: 0.35 },
            { opacity: 0.68, offset: 0.65 },
            { opacity: 0 }
          ],
          { duration: 1600, delay: i * 90, easing: 'ease-out', fill: 'both' }
        );
      } else {
        const horizontal = (Math.random() * 2 - 1) * (150 + Math.random() * 120);
        const rise = -(140 + Math.random() * 300);
        const drift = (Math.random() * 2 - 1) * 50;
        const rotation = (Math.random() * 2 - 1) * 80;
        const duration = 1300 + Math.random() * 700;
        const delay = Math.random() * 160;
        heart.animate(
          [
            { transform: 'translate3d(0, 0, 0) scale(0.35) rotate(0deg)', opacity: 0 },
            {
              transform: `translate3d(${horizontal * 0.55}px, ${rise * 0.6}px, 0) scale(1) rotate(${rotation * 0.6}deg)`,
              opacity: 1,
              offset: 0.45
            },
            {
              transform: `translate3d(${horizontal + drift}px, ${rise - 60}px, 0) scale(0.85) rotate(${rotation}deg)`,
              opacity: 0
            }
          ],
          { duration, delay, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'both' }
        );
      }
    }

    burstClearTimer = window.setTimeout(clearBurst, calm ? 3200 : 2500);
  }

  /* ------------------------------------------------------------------------
     The little question → the happy answer
     ------------------------------------------------------------------------ */

  const openInvite = $('#open-invite');
  const sayYes = $('#say-yes');
  let yesTimer = 0;

  if (openInvite && askDialog) {
    openInvite.addEventListener('click', () => {
      window.clearTimeout(yesTimer);
      openDialog(askDialog);
    });
  }

  if (sayYes && askDialog && yesDialog) {
    sayYes.addEventListener('click', () => {
      if (!askDialog.open) return;

      // 1. Fully close the question dialog (and its backdrop) first.
      closeDialog(askDialog);

      // 2. After a short breath, open the date dialog and celebrate.
      window.clearTimeout(yesTimer);
      const pause = motionQuery.matches ? 80 : 200;
      yesTimer = window.setTimeout(() => {
        if (askDialog.open || yesDialog.open) return;
        openDialog(yesDialog);
        launchHeartBurst();
      }, pause);
    });
  }

  /* ------------------------------------------------------------------------
     Keepsake wall lightbox
     ------------------------------------------------------------------------ */

  const memoryButtons = $$('.memory__open');
  const lightboxImage = $('#lightbox-image');
  const lightboxCaption = $('#lightbox-caption');
  const lightboxCounter = $('#lightbox-counter');
  const lightboxPrev = $('#lightbox-prev');
  const lightboxNext = $('#lightbox-next');

  const photos = memoryButtons
    .map((button) => {
      const image = $('img', button);
      const figure = button.closest('.memory');
      const caption = figure ? $('.memory__caption', figure) : null;
      if (!image) return null;
      return {
        src: image.getAttribute('src') || '',
        alt: image.getAttribute('alt') || '',
        caption: button.dataset.caption || (caption ? caption.textContent.trim() : ''),
        width: Number(image.getAttribute('width')) || 1224,
        height: Number(image.getAttribute('height')) || 1530
      };
    })
    .filter((photo) => photo && photo.src);

  let currentPhoto = 0;

  function renderLightboxPhoto(index, direction) {
    if (!lightboxImage || !photos.length) return;
    const total = photos.length;
    const next = ((index % total) + total) % total;
    const photo = photos[next];
    currentPhoto = next;

    lightboxImage.src = photo.src;
    lightboxImage.alt = photo.alt;
    lightboxImage.width = photo.width;
    lightboxImage.height = photo.height;
    if (lightboxCaption) lightboxCaption.textContent = photo.caption;
    if (lightboxCounter) lightboxCounter.textContent = `${padTwo(next + 1)} / ${padTwo(total)}`;

    if (!motionQuery.matches && typeof lightboxImage.animate === 'function') {
      lightboxImage.getAnimations().forEach((animation) => animation.cancel());
      const shift = direction === 0 ? 10 : direction > 0 ? 24 : -24;
      lightboxImage.animate(
        [
          { opacity: 0.35, transform: `translate3d(${shift}px, 0, 0) scale(0.985)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
        ],
        { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
    }
  }

  function openLightbox(index) {
    if (!lightbox || !photos.length) return;
    renderLightboxPhoto(index, 0);
    openDialog(lightbox);
  }

  function stepLightbox(direction) {
    if (!lightbox || !lightbox.open || !photos.length) return;
    renderLightboxPhoto(currentPhoto + direction, direction);
  }

  memoryButtons.forEach((button, index) => {
    button.addEventListener('click', () => openLightbox(index));
  });

  if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', (event) => {
    if (!lightbox || !lightbox.open) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepLightbox(-1);
    }
  });

  /* ------------------------------------------------------------------------
     Music player
     ------------------------------------------------------------------------ */

  const audio = $('#audio');

  if (audio) {
    const musicCard = $('#music-card');
    const playButton = $('#play-toggle');
    const playLabel = $('#play-label');
    const playIcon = playButton ? $('[data-icon="play"]', playButton) : null;
    const pauseIcon = playButton ? $('[data-icon="pause"]', playButton) : null;
    const muteButton = $('#mute-toggle');
    const muteLabel = $('#mute-label');
    const volumeIcon = muteButton ? $('[data-icon="volume"]', muteButton) : null;
    const mutedIcon = muteButton ? $('[data-icon="muted"]', muteButton) : null;
    const seek = $('#seek');
    const currentTimeEl = $('#current-time');
    const totalTimeEl = $('#total-time');
    const statusEl = $('#player-status');

    const TRACK_NAME = 'Taylor Swift - When Emma Falls In Love';
    let isScrubbing = false;
    let pendingSeekPercent = null;

    const formatTime = (seconds) => {
      if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
      const whole = Math.floor(seconds);
      const minutes = Math.floor(whole / 60);
      const secs = String(whole % 60).padStart(2, '0');
      return `${minutes}:${secs}`;
    };

    const setStatus = (message) => {
      if (statusEl) statusEl.textContent = message || '';
    };

    const setPlayingUI = (playing) => {
      if (playIcon) playIcon.hidden = playing;
      if (pauseIcon) pauseIcon.hidden = !playing;
      if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
      if (playButton) {
        playButton.setAttribute('aria-label', playing ? `Pause ${TRACK_NAME}` : `Play ${TRACK_NAME}`);
      }
      if (musicCard) musicCard.classList.toggle('is-playing', playing);
    };

    const setMutedUI = (muted) => {
      if (volumeIcon) volumeIcon.hidden = muted;
      if (mutedIcon) mutedIcon.hidden = !muted;
      if (muteLabel) muteLabel.textContent = muted ? 'Unmute' : 'Mute';
      if (muteButton) {
        muteButton.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
        muteButton.classList.toggle('is-muted', muted);
      }
    };

    const paintProgress = (percent, currentSeconds, durationSeconds) => {
      const clamped = Math.max(0, Math.min(100, percent));
      if (seek) {
        seek.value = String(clamped);
        seek.style.setProperty('--progress', `${clamped}%`);
        seek.setAttribute('aria-valuetext', `${formatTime(currentSeconds)} of ${formatTime(durationSeconds)}`);
      }
      if (currentTimeEl) currentTimeEl.textContent = formatTime(currentSeconds);
      if (totalTimeEl) totalTimeEl.textContent = formatTime(durationSeconds);
    };

    const getDuration = () => {
      const duration = audio.duration;
      return Number.isFinite(duration) && duration > 0 ? duration : 0;
    };

    const paintPendingSeek = () => {
      if (pendingSeekPercent === null) return;
      const duration = getDuration();
      const target = duration ? (pendingSeekPercent / 100) * duration : 0;
      paintProgress(pendingSeekPercent, target, duration);
    };

    const canSeekTo = (seconds) => {
      const ranges = audio.seekable;
      if (!ranges || !ranges.length) return false;
      for (let i = 0; i < ranges.length; i += 1) {
        if (seconds >= ranges.start(i) - 0.25 && seconds <= ranges.end(i) + 0.25) return true;
      }
      return false;
    };

    // Apply the requested position once the browser has buffered enough of the
    // song to seek there. Until then the controls keep showing the request and
    // retry as more data arrives, so seeking also works on servers that stream
    // the whole file without byte-range support.
    const flushPendingSeek = () => {
      if (pendingSeekPercent === null) return;
      const duration = getDuration();
      if (!duration) return;
      const target = Math.min(duration, Math.max(0, (pendingSeekPercent / 100) * duration));

      if (!audio.seeking && Math.abs(audio.currentTime - target) <= 0.3) {
        pendingSeekPercent = null;
        return;
      }
      if (audio.seeking || !canSeekTo(target)) return;

      try {
        audio.currentTime = target;
      } catch (_) {
        return;
      }

      // If the browser silently clamped the assignment, leave the request
      // pending so a later progress/canplay event can try again.
      if (!audio.seeking && Math.abs(audio.currentTime - target) > 0.75) return;
    };

    const syncTimeline = () => {
      if (isScrubbing) return;

      if (pendingSeekPercent !== null) {
        flushPendingSeek();
        if (pendingSeekPercent !== null) {
          paintPendingSeek();
          return;
        }
      }

      const duration = getDuration();
      const hasDuration = duration > 0;
      const percent = hasDuration ? (audio.currentTime / duration) * 100 : 0;
      paintProgress(percent, audio.currentTime, hasDuration ? duration : 0);
    };

    const retryPendingSeek = () => {
      if (pendingSeekPercent === null || isScrubbing) return;
      flushPendingSeek();
      if (pendingSeekPercent === null) syncTimeline();
    };

    const handleMetadata = () => {
      const duration = getDuration();
      if (totalTimeEl) totalTimeEl.textContent = formatTime(duration);
      flushPendingSeek();
      syncTimeline();
      if (!autoplayBlocked) setStatus('');
    };

    if (playButton) {
      playButton.addEventListener('click', () => {
        if (audio.paused) {
          const attempt = audio.play();
          if (attempt && typeof attempt.then === 'function') {
            attempt
              .then(() => setStatus(''))
              .catch((error) => {
                if (error && error.name === 'AbortError') return;
                setPlayingUI(false);
                setStatus('The song could not start just now. Please tap play again.');
              });
          }
        } else {
          audio.pause();
        }
      });
    }

    if (muteButton) {
      muteButton.addEventListener('click', () => {
        audio.muted = !audio.muted;
        setMutedUI(audio.muted);
      });
    }

    if (seek) {
      seek.addEventListener('pointerdown', () => {
        isScrubbing = true;
      });

      seek.addEventListener('input', () => {
        const percent = Math.max(0, Math.min(100, Number(seek.value) || 0));
        pendingSeekPercent = percent;
        paintPendingSeek();
        if (!isScrubbing) flushPendingSeek();
      });

      seek.addEventListener('change', () => {
        isScrubbing = false;
        flushPendingSeek();
        syncTimeline();
      });
    }

    const endScrub = () => {
      if (!isScrubbing) return;
      isScrubbing = false;
      flushPendingSeek();
      syncTimeline();
    };

    window.addEventListener('pointerup', endScrub);
    window.addEventListener('pointercancel', endScrub);

    let autoplayStarted = false;
    let autoplayBlocked = false;
    let autoplayFallbackArmed = false;

    const handleAutoplayGesture = (event) => {
      if (autoplayStarted || !audio.paused) {
        removeAutoplayFallback();
        return;
      }
      if (playButton && playButton.contains(event.target)) return;
      attemptAutoplay(true);
    };

    function removeAutoplayFallback() {
      if (!autoplayFallbackArmed) return;
      autoplayFallbackArmed = false;
      window.removeEventListener('pointerdown', handleAutoplayGesture, true);
      window.removeEventListener('keydown', handleAutoplayGesture, true);
      window.removeEventListener('touchstart', handleAutoplayGesture, true);
    }

    const armAutoplayFallback = () => {
      if (autoplayFallbackArmed) return;
      autoplayFallbackArmed = true;
      window.addEventListener('pointerdown', handleAutoplayGesture, true);
      window.addEventListener('keydown', handleAutoplayGesture, true);
      window.addEventListener('touchstart', handleAutoplayGesture, true);
    };

    const attemptAutoplay = (fromGesture = false) => {
      if (autoplayStarted || !audio.paused) {
        removeAutoplayFallback();
        return;
      }
      const attempt = audio.play();
      if (!attempt || typeof attempt.then !== 'function') {
        autoplayStarted = true;
        removeAutoplayFallback();
        return;
      }
      attempt
        .then(() => {
          autoplayStarted = true;
          removeAutoplayFallback();
          setStatus('');
        })
        .catch((error) => {
          if (error && error.name === 'AbortError') return;
          setPlayingUI(false);
          if (fromGesture) {
            setStatus('Tap Play to start our song ♥');
          } else {
            autoplayBlocked = true;
            setStatus('Tap anywhere to play our song ♥');
            armAutoplayFallback();
          }
        });
    };

    audio.addEventListener('play', () => {
      autoplayStarted = true;
      autoplayBlocked = false;
      removeAutoplayFallback();
      setPlayingUI(true);
      setStatus('');
    });

    audio.addEventListener('pause', () => {
      setPlayingUI(false);
    });

    audio.addEventListener('ended', () => {
      setPlayingUI(false);
      if (pendingSeekPercent !== null) {
        flushPendingSeek();
        if (pendingSeekPercent !== null) {
          paintPendingSeek();
          return;
        }
      }
      paintProgress(0, 0, getDuration());
    });

    audio.addEventListener('seeked', () => {
      if (pendingSeekPercent !== null) {
        const duration = getDuration();
        const target = duration ? (pendingSeekPercent / 100) * duration : 0;
        const arrived = !duration || Math.abs(audio.currentTime - target) <= 1;
        const atEdge = pendingSeekPercent <= 0.5 || pendingSeekPercent >= 99.5;
        if (arrived || atEdge) pendingSeekPercent = null;
      }
      syncTimeline();
    });

    audio.addEventListener('loadedmetadata', handleMetadata);
    audio.addEventListener('loadeddata', retryPendingSeek);
    audio.addEventListener('canplay', retryPendingSeek);
    audio.addEventListener('canplaythrough', retryPendingSeek);
    audio.addEventListener('progress', retryPendingSeek);
    audio.addEventListener('durationchange', () => {
      if (totalTimeEl) totalTimeEl.textContent = formatTime(getDuration());
      retryPendingSeek();
    });
    audio.addEventListener('timeupdate', syncTimeline);
    audio.addEventListener('volumechange', () => setMutedUI(audio.muted));
    audio.addEventListener('error', () => {
      setPlayingUI(false);
      setStatus("The song couldn't be loaded right now. You can still explore the keepsake below.");
    });

    setPlayingUI(!audio.paused && !audio.ended);
    setMutedUI(audio.muted);
    if (seek) seek.style.setProperty('--progress', '0%');

    if (audio.error) {
      setStatus("The song couldn't be loaded right now. You can still explore the keepsake below.");
    } else if (audio.readyState >= 1) {
      handleMetadata();
    } else {
      syncTimeline();
    }

    // Start the song automatically when the keepsake opens. Browsers that block
    // unmuted autoplay show a gentle prompt and start on the first tap/keypress.
    if (!audio.error) {
      attemptAutoplay();
    }
  }
})();
