"use strict";

// EMAIL COPY

const emailBtn = document.getElementById("copyEmailBtn");

if (emailBtn) {
  const label = emailBtn.querySelector(".btn-label");
  let feedbackTimeout;

  function showFeedback(message, copied = false) {
    clearTimeout(feedbackTimeout);

    if (label) label.textContent = message;

    emailBtn.classList.toggle("copied", copied);

    feedbackTimeout = setTimeout(() => {
      if (label) label.textContent = "Email";
      emailBtn.classList.remove("copied");
    }, 2000);
  }

  function fallbackCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";

    document.body.appendChild(textarea);
    textarea.select();

    let success = false;

    try {
      success = document.execCommand("copy");
    } catch {
      success = false;
    }

    textarea.remove();
    return success;
  }

  emailBtn.addEventListener("click", async () => {
    const email = emailBtn.dataset.email;
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        copied = fallbackCopy(email);
      }
    } else {
      copied = fallbackCopy(email);
    }

    if (copied) {
      showFeedback("Copied!", true);
    } else {
      window.location.href = `mailto:${email}`;
      showFeedback("Opening email");
    }
  });
}


// ORIGINAL SCROLL BUTTONS

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-scroll]");

  if (!link) return;

  const selector = link.getAttribute("data-scroll");

  if (!selector || !selector.startsWith("#")) return;

  const isMobile = window.matchMedia(
    "(max-width: 720px)"
  ).matches;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const target =
    selector === "#works" && isMobile
      ? document.querySelector("#work-1") ||
        document.querySelector(selector)
      : document.querySelector(selector);

  if (!target) return;

  event.preventDefault();

  target.scrollIntoView({
    behavior: reduceMotion ? "instant" : "smooth",
    block: selector === "#works" && isMobile
      ? "start"
      : "start"
  });
});


// ORIGINAL CURSOR LIGHT

const cursorGlow = document.getElementById("cursorGlow");
const gridLit = document.getElementById("gridLit");

const canHover = window.matchMedia(
  "(hover: hover) and (pointer: fine)"
).matches;

if (canHover) {
  let rafId = null;
  let lastX = "-500px";
  let lastY = "-500px";

  function flushPointer() {
    rafId = null;

    [cursorGlow, gridLit].forEach((element) => {
      if (!element) return;

      element.style.setProperty("--mx", lastX);
      element.style.setProperty("--my", lastY);
    });
  }

  window.addEventListener("pointermove", (event) => {
    lastX = `${event.clientX}px`;
    lastY = `${event.clientY}px`;

    if (rafId === null) {
      rafId = requestAnimationFrame(flushPointer);
    }
  }, { passive: true });
}


// SOUND SVG

function createSoundSvg(muted) {
  const ns = "http://www.w3.org/2000/svg";

  const svg = document.createElementNS(ns, "svg");

  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const speaker = document.createElementNS(ns, "path");

  speaker.setAttribute(
    "d",
    "M11 5 6.5 9H3.5v6h3L11 19V5z"
  );

  svg.appendChild(speaker);

  if (muted) {
    const cross = document.createElementNS(ns, "path");
    cross.setAttribute("d", "m15 9 5 6m0-6-5 6");
    svg.appendChild(cross);
  } else {
    const w1 = document.createElementNS(ns, "path");
    w1.setAttribute("d", "M15 9a4.5 4.5 0 0 1 0 6");

    const w2 = document.createElementNS(ns, "path");
    w2.setAttribute("d", "M17.8 6.5a8 8 0 0 1 0 11");

    svg.append(w1, w2);
  }

  return svg;
}

const soundIconTemplate = createSoundSvg(false);
const mutedIconTemplate = createSoundSvg(true);


// VIDEO ELEMENTS

const workGrid = document.querySelector(".work-grid");
const cards = Array.from(document.querySelectorAll(".work-card"));
const videos = Array.from(document.querySelectorAll(".work-video"));

const mobileMode = window.matchMedia("(max-width: 720px)");

let activeVideo = null;


// VIDEO CONTROLS

cards.forEach((card, index) => {
  const frame = card.querySelector(".frame");
  const video = card.querySelector(".work-video");
  const toggleButton = card.querySelector(".video-toggle");
  const muteButton = card.querySelector(".video-mute");
  const volumeSlider = card.querySelector(".video-volume");

  if (!video || !toggleButton || !muteButton || !volumeSlider) return;

  const videoNumber = index + 1;

  let lastVolume = 0.5;
  video.volume = lastVolume;

  let lastIconMuted = null;

  // Progress bar

  let progressBar = card.querySelector(".video-progress");
  let progressFill = card.querySelector(".video-progress-fill");

  if (!progressBar && frame) {
    progressBar = document.createElement("div");
    progressBar.className = "video-progress";
    progressBar.setAttribute("aria-hidden", "true");

    progressFill = document.createElement("div");
    progressFill.className = "video-progress-fill";

    progressBar.appendChild(progressFill);
    frame.appendChild(progressBar);
  }

  function updatePlaybackUI() {
    const isPaused = video.paused;

    toggleButton.setAttribute(
      "aria-label",
      `${isPaused ? "Play" : "Pause"} video ${videoNumber}`
    );

    card.classList.toggle("is-playing", !isPaused);
  }

  function updateProgressUI() {
    if (
      !progressFill ||
      !video.duration ||
      Number.isNaN(video.duration)
    ) return;

    const pct = Math.min(
      100,
      Math.max(0, (video.currentTime / video.duration) * 100)
    );

    progressFill.style.width = `${pct}%`;
  }

  function updateVolumeUI() {
    const silent = video.muted || video.volume === 0;
    const effectiveVolume = silent ? 0 : video.volume;

    if (lastIconMuted !== silent) {
      muteButton.replaceChildren(
        (silent ? mutedIconTemplate : soundIconTemplate).cloneNode(true)
      );

      lastIconMuted = silent;
    }

    muteButton.setAttribute(
      "aria-label",
      `${silent ? "Unmute" : "Mute"} video ${videoNumber}`
    );

    volumeSlider.value = effectiveVolume;

    volumeSlider.style.setProperty(
      "--volume",
      `${effectiveVolume * 100}%`
    );
  }

  async function togglePlay() {
    if (video.paused) {
      videos.forEach((otherVideo) => {
        if (otherVideo !== video) otherVideo.pause();
      });

      activeVideo = video;

      try {
        await video.play();
      } catch (error) {
        console.warn("Could not play video:", error);
      }
    } else {
      video.pause();
    }
  }

  toggleButton.addEventListener("click", togglePlay);

  video.addEventListener("waiting", () => {
    card.classList.add("is-loading");
  });

  video.addEventListener("canplay", () => {
    card.classList.remove("is-loading");
  });

  video.addEventListener("playing", () => {
    card.classList.remove("is-loading");
    updatePlaybackUI();
  });

  video.addEventListener("play", () => {
    videos.forEach((otherVideo) => {
      if (otherVideo !== video && !otherVideo.paused) {
        otherVideo.pause();
      }
    });

    activeVideo = video;
    updatePlaybackUI();
  });

  video.addEventListener("pause", updatePlaybackUI);
  video.addEventListener("timeupdate", updateProgressUI);

  muteButton.addEventListener("click", () => {
    if (video.muted || video.volume === 0) {
      if (video.volume === 0) video.volume = lastVolume;

      video.muted = false;
    } else {
      lastVolume = video.volume;
      video.muted = true;
    }

    updateVolumeUI();
  });

  volumeSlider.addEventListener("input", () => {
    const volume = Number(volumeSlider.value);

    video.volume = volume;
    video.muted = volume === 0;

    if (volume > 0) lastVolume = volume;

    updateVolumeUI();
  });

  video.addEventListener("volumechange", updateVolumeUI);

  updatePlaybackUI();
  updateVolumeUI();
});


// VIDEO ACTIVITY
// Desktop: the video closest to the viewport center plays automatically.
// Mobile: no autoplay — the user starts playback with a tap (portfolio UX).
// In both cases, the active video pauses when it scrolls out of view.

function activateVideo(video) {
  if (!video || document.hidden) return;

  if (activeVideo === video && !video.paused) return;

  videos.forEach((other) => {
    if (other !== video) other.pause();
  });

  activeVideo = video;

  video.play().catch((error) => {
    console.warn("Autoplay blocked:", error);
  });
}

let playbackFrame = null;

function updateActiveVideo() {
  playbackFrame = null;
  if (document.hidden || !videos.length) return;

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const viewportCenter = viewportHeight / 2;
  const mobile = mobileMode.matches;
  const minimumVisibleRatio = mobile ? 0.28 : 0.65;

  let bestVideo = null;
  let bestDistance = Infinity;

  videos.forEach((video) => {
    const rect = video.getBoundingClientRect();
    const visibleTop = Math.max(0, rect.top);
    const visibleBottom = Math.min(viewportHeight, rect.bottom);
    const visibleHeight = Math.max(0, visibleBottom - visibleTop);
    const visibleRatio = visibleHeight / Math.max(1, rect.height);

    if (visibleRatio < minimumVisibleRatio) return;

    const videoCenter = (rect.top + rect.bottom) / 2;
    const distance = Math.abs(videoCenter - viewportCenter);

    if (distance < bestDistance) {
      bestVideo = video;
      bestDistance = distance;
    }
  });

  // Autoplay только на десктопе. На мобилке пользователь тапает сам.
  if (bestVideo && !mobile) {
    activateVideo(bestVideo);
    return;
  }

  // Активное видео ставим на паузу, когда оно ушло из зоны видимости.
  if (activeVideo) {
    const rect = activeVideo.getBoundingClientRect();
    const visibleTop = Math.max(0, rect.top);
    const visibleBottom = Math.min(viewportHeight, rect.bottom);
    const visibleRatio = Math.max(0, visibleBottom - visibleTop) / Math.max(1, rect.height);

    if (visibleRatio < 0.12) {
      activeVideo.pause();
      activeVideo = null;
    }
  }
}

function requestPlaybackUpdate() {
  if (playbackFrame !== null) return;
  playbackFrame = window.requestAnimationFrame(updateActiveVideo);
}

// MOBILE REEL SWIPES
// Карточка следует за пальцем во время жеста, затем доводится короткой
// ease-out анимацией. Свайп вниз на первой карточке уводит к hero,
// свайп вверх на последней — к низу страницы.
const mobileWorkGrid = document.querySelector(".work-grid");
const mobileWorkSlots = Array.from(document.querySelectorAll(".work-slot"));
const mobileWorksSection = document.getElementById("works");

let swipeStartX = 0;
let swipeStartY = 0;
let swipeStartScrollY = 0;
let swipeStartIndex = 0;
let swipeStartTime = 0;
let swipeTracking = false;
let swipeMoved = false;
let currentDragOffset = 0;
let slideScrollFrame = null;

function getClosestWorkIndex() {
  const centerY = window.innerHeight / 2;
  let closestIndex = 0;
  let closestDistance = Infinity;

  mobileWorkSlots.forEach((slot, index) => {
    const rect = slot.getBoundingClientRect();
    const distance = Math.abs((rect.top + rect.bottom) / 2 - centerY);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  return closestIndex;
}

function resetGridTransform() {
  if (mobileWorkGrid) mobileWorkGrid.style.transform = "";
}

function animateScrollTo(targetY) {
  if (slideScrollFrame !== null) {
    window.cancelAnimationFrame(slideScrollFrame);
    slideScrollFrame = null;
  }

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  targetY = Math.max(0, Math.min(maxScroll, targetY));

  const startY = window.scrollY;
  const distance = targetY - startY;
  const startedAt = performance.now();
  const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 280;

  function step(now) {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);

    window.scrollTo(0, startY + distance * eased);

    if (progress < 1) {
      slideScrollFrame = window.requestAnimationFrame(step);
    } else {
      slideScrollFrame = null;
      requestPlaybackUpdate();
    }
  }

  slideScrollFrame = window.requestAnimationFrame(step);
}

function animateToWorkIndex(index) {
  const slot = mobileWorkSlots[index];
  if (!slot) return;

  const rect = slot.getBoundingClientRect();
  const targetY = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
  animateScrollTo(targetY);
}

if (mobileWorkGrid) {
  mobileWorkGrid.addEventListener("touchstart", (event) => {
    if (!mobileMode.matches || event.touches.length !== 1) return;
    if (event.target.closest(".video-volume")) return;

    // Прерываем текущую анимацию — новый жест перехватывает управление.
    if (slideScrollFrame !== null) {
      window.cancelAnimationFrame(slideScrollFrame);
      slideScrollFrame = null;
    }
    resetGridTransform();

    const touch = event.touches[0];
    swipeStartX = touch.clientX;
    swipeStartY = touch.clientY;
    swipeStartScrollY = window.scrollY;
    swipeStartIndex = getClosestWorkIndex();
    swipeStartTime = performance.now();
    swipeTracking = true;
    swipeMoved = false;
    currentDragOffset = 0;
  }, { passive: true });

  mobileWorkGrid.addEventListener("touchmove", (event) => {
    if (!swipeTracking || !mobileMode.matches || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - swipeStartX;
    const deltaY = touch.clientY - swipeStartY;

    // Порог 10px (было 5): мелкий джиттер при тапе не должен глушить клик.
    if (Math.abs(deltaY) > 10 && Math.abs(deltaY) > Math.abs(deltaX)) {
      if (event.cancelable) event.preventDefault();
      swipeMoved = true;

      const maxDrag = window.innerHeight * 0.65;
      const clamped = Math.max(-maxDrag, Math.min(maxDrag, deltaY));
      currentDragOffset = clamped;
      mobileWorkGrid.style.transform = `translateY(${clamped}px)`;
    }
  }, { passive: false });

  mobileWorkGrid.addEventListener("touchend", (event) => {
    if (!swipeTracking || !mobileMode.matches) return;
    swipeTracking = false;

    const touch = event.changedTouches[0];
    const deltaX = touch ? touch.clientX - swipeStartX : 0;
    const deltaY = touch ? touch.clientY - swipeStartY : 0;
    const elapsed = Math.max(1, performance.now() - swipeStartTime);
    const distance = Math.abs(deltaY);
    const velocity = distance / elapsed;
    const dragOffset = currentDragOffset;

    // Сбрасываем transform и «фиксируем» его в скролл — анимация стартует
    // с той точки, где палец отпустили, без визуального скачка.
    resetGridTransform();
    currentDragOffset = 0;

    const direction = deltaY < 0 ? 1 : -1;
    const isAtStart = swipeStartIndex === 0;
    const isAtEnd = swipeStartIndex === mobileWorkSlots.length - 1;
    const isBoundaryExit =
      (direction < 0 && isAtStart) || (direction > 0 && isAtEnd);

    // На границах порог ниже (24px), чтобы даже медленный драг выводил
    // из секции works. Для обычных карточек — 40px или чёткий flick.
    const effectiveDistance = isBoundaryExit ? 24 : 40;

    const isSwipe =
      swipeMoved &&
      Math.abs(deltaY) > Math.abs(deltaX) &&
      (distance >= effectiveDistance || velocity >= 0.30);

    if (!isSwipe) {
      if (dragOffset !== 0) animateToWorkIndex(swipeStartIndex);
      return;
    }

    if (dragOffset !== 0) {
      window.scrollTo(0, swipeStartScrollY - dragOffset);
    }

    // Свайп вниз на первой карточке — выход к hero.
    if (direction < 0 && isAtStart) {
      const worksTop = mobileWorksSection
        ? mobileWorksSection.getBoundingClientRect().top + window.scrollY
        : 0;
      animateScrollTo(Math.max(0, worksTop - window.innerHeight));
      return;
    }

    // Свайп вверх на последней карточке — скролл к низу страницы.
    if (direction > 0 && isAtEnd) {
      animateScrollTo(document.documentElement.scrollHeight - window.innerHeight);
      return;
    }

    const targetIndex = Math.max(
      0,
      Math.min(mobileWorkSlots.length - 1, swipeStartIndex + direction)
    );
    animateToWorkIndex(targetIndex);
  }, { passive: true });

  mobileWorkGrid.addEventListener("touchcancel", () => {
    swipeTracking = false;
    swipeMoved = false;
    currentDragOffset = 0;
    resetGridTransform();
  }, { passive: true });
}

window.addEventListener("scroll", requestPlaybackUpdate, { passive: true });
window.addEventListener("resize", requestPlaybackUpdate, { passive: true });
window.addEventListener("orientationchange", () => {
  window.setTimeout(requestPlaybackUpdate, 150);
}, { passive: true });

requestPlaybackUpdate();

// PAUSE WHEN SWITCHING TABS

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    videos.forEach((video) => video.pause());
    activeVideo = null;
  } else {
    requestPlaybackUpdate();
  }
});


// PAUSE WHEN LEAVING WORKS

const worksSection = document.getElementById("works");

if (worksSection) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          videos.forEach((video) => video.pause());
          activeVideo = null;
        }
      });
    },
    { threshold: 0.05 }
  );

  sectionObserver.observe(worksSection);
}