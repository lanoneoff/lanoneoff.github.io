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

// SCROLL BUTTONS
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-scroll]");
  if (!link) return;

  const selector = link.getAttribute("data-scroll");
  if (!selector || !selector.startsWith("#")) return;

  const isMobile = window.matchMedia("(max-width: 720px)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // На мобилках кнопка WORKS ведёт сразу к первому видео
  const target =
    selector === "#works" && isMobile
      ? document.querySelector("#work-1")
      : document.querySelector(selector);
  if (!target) return;

  event.preventDefault();
  target.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start"
  });
});

// CURSOR LIGHT
const cursorGlow = document.getElementById("cursorGlow");
const gridLit = document.getElementById("gridLit");
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
  speaker.setAttribute("d", "M11 5 6.5 9H3.5v6h3L11 19V5z");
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
const cards = Array.from(document.querySelectorAll(".work-card"));
const videos = Array.from(document.querySelectorAll(".work-video"));
// Запрещаем автоматический запуск: воспроизведение — только по нажатию.
videos.forEach((video) => {
  video.autoplay = false;
  video.removeAttribute("autoplay");
  video.pause();
});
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
    if (!progressFill || !video.duration || Number.isNaN(video.duration)) return;
    const pct = Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100));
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
    volumeSlider.style.setProperty("--volume", `${effectiveVolume * 100}%`);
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

// MOBILE FEED — single, predictable slide navigation
// Mobile scroll is controlled in one place. There is no competing scroll-snap.
const page = document.querySelector(".page");
const hero = document.querySelector(".hero");
const workSlots = Array.from(document.querySelectorAll(".work-slot"));
const mobileSlides = [hero, ...workSlots].filter(Boolean);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let activeSlideIndex = 0;
let touchGesture = null;
let suppressVideoClickUntil = 0;
let settleTimer = null;
let resizeTimer = null;

function isMobileFeed() {
  return Boolean(page && mobileMode.matches && mobileSlides.length);
}

function getSlideTop(slide) {
  const pageRect = page.getBoundingClientRect();
  return slide.getBoundingClientRect().top - pageRect.top + page.scrollTop;
}

function getNearestSlideIndex() {
  if (!page || !mobileSlides.length) return 0;

  const viewportCenter = page.scrollTop + page.clientHeight / 2;
  let nearestIndex = 0;
  let nearestDistance = Infinity;

  mobileSlides.forEach((slide, index) => {
    const top = getSlideTop(slide);
    const center = top + slide.getBoundingClientRect().height / 2;
    const distance = Math.abs(center - viewportCenter);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
}

function pauseAllVideos() {
  videos.forEach((video) => video.pause());
  activeVideo = null;
}

function goToSlide(index, behavior) {
  if (!isMobileFeed()) return;

  const nextIndex = Math.max(0, Math.min(mobileSlides.length - 1, index));
  const changed = nextIndex !== activeSlideIndex;
  activeSlideIndex = nextIndex;

  // Leaving a video slide pauses playback. A new slide never autoplays.
  if (changed) pauseAllVideos();

  const targetTop = getSlideTop(mobileSlides[nextIndex]);
  page.scrollTo({
    top: targetTop,
    behavior: behavior || (prefersReducedMotion.matches ? "auto" : "smooth")
  });
}

function settleAfterScroll() {
  if (!isMobileFeed()) return;

  window.clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => {
    const nearestIndex = getNearestSlideIndex();

    if (nearestIndex !== activeSlideIndex) {
      activeSlideIndex = nearestIndex;
      pauseAllVideos();
    }

    // Also pause a playing video if it is no longer visible enough.
    if (activeVideo && !activeVideo.paused) {
      const rect = activeVideo.getBoundingClientRect();
      const pageRect = page.getBoundingClientRect();
      const visibleTop = Math.max(rect.top, pageRect.top);
      const visibleBottom = Math.min(rect.bottom, pageRect.bottom);
      const visibleHeight = Math.max(0, visibleBottom - visibleTop);
      const visibleRatio = visibleHeight / Math.max(1, rect.height);
      const videoSlotIndex = workSlots.indexOf(activeVideo.closest(".work-slot")) + 1;

      if (visibleRatio < 0.2 || videoSlotIndex !== activeSlideIndex) {
        pauseAllVideos();
      }
    }
  }, 130);
}

if (page && mobileSlides.length) {
  // Initial state is derived from the actual scroll position.
  activeSlideIndex = getNearestSlideIndex();

  page.addEventListener("touchstart", (event) => {
    if (!isMobileFeed() || event.touches.length !== 1) {
      touchGesture = null;
      return;
    }

    const target = event.target;
    // Keep taps on video, audio and navigation controls working normally.
    if (target.closest("button:not(.video-toggle), input, a, .video-controls")) {
      touchGesture = null;
      return;
    }

    const touch = event.touches[0];
    touchGesture = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      startIndex: getNearestSlideIndex(),
      startedOnVideoToggle: Boolean(target.closest(".video-toggle")),
      isVertical: false
    };
  }, { passive: true });

  page.addEventListener("touchmove", (event) => {
    if (!touchGesture || event.touches.length !== 1) return;

    const touch = event.touches[0];
    const deltaX = touch.clientX - touchGesture.startX;
    const deltaY = touch.clientY - touchGesture.startY;

    if (
      !touchGesture.isVertical &&
      Math.abs(deltaY) > 6 &&
      Math.abs(deltaY) > Math.abs(deltaX) * 1.12
    ) {
      touchGesture.isVertical = true;
    }

    // Stop native free-scrolling once this is clearly a vertical page swipe.
    if (touchGesture.isVertical) event.preventDefault();
  }, { passive: false });

  page.addEventListener("touchend", (event) => {
    if (!touchGesture) return;

    const gesture = touchGesture;
    touchGesture = null;
    if (!gesture.isVertical || !event.changedTouches.length) return;

    const touch = event.changedTouches[0];
    const deltaY = touch.clientY - gesture.startY;
    const elapsed = Math.max(1, performance.now() - gesture.startTime);
    const velocity = Math.abs(deltaY) / elapsed;

    // A short, light flick is enough to change exactly one slide.
    const isSwipe = Math.abs(deltaY) >= 14 || velocity >= 0.1;
    const direction = deltaY < 0 ? 1 : -1;
    const nextIndex = isSwipe ? gesture.startIndex + direction : gesture.startIndex;

    // A swipe on the full-frame play button must not be interpreted as a tap.
    if (isSwipe && gesture.startedOnVideoToggle) {
      suppressVideoClickUntil = performance.now() + 450;
    }
    goToSlide(nextIndex);
  }, { passive: true });

  page.addEventListener("touchcancel", () => {
    touchGesture = null;
  }, { passive: true });

  // Prevent the synthetic click that some mobile browsers send after a swipe.
  document.addEventListener("click", (event) => {
    if (performance.now() > suppressVideoClickUntil) return;
    const toggle = event.target.closest && event.target.closest(".video-toggle");
    if (!toggle) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  page.addEventListener("scroll", settleAfterScroll, { passive: true });

  // Re-align the same slide after rotation or a real viewport-size change.
  window.addEventListener("resize", () => {
    if (!isMobileFeed()) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      goToSlide(activeSlideIndex, "auto");
    }, 100);
  }, { passive: true });

  window.addEventListener("orientationchange", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (isMobileFeed()) goToSlide(activeSlideIndex, "auto");
    }, 180);
  }, { passive: true });
}

// Desktop playback remains click-to-play; scrolling away pauses the active video.
let desktopPlaybackFrame = null;
function checkDesktopPlayback() {
  desktopPlaybackFrame = null;
  if (mobileMode.matches || !activeVideo || activeVideo.paused || document.hidden) return;

  const rect = activeVideo.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const visibleTop = Math.max(0, rect.top);
  const visibleBottom = Math.min(viewportHeight, rect.bottom);
  const visibleRatio = Math.max(0, visibleBottom - visibleTop) / Math.max(1, rect.height);

  if (visibleRatio < 0.2) pauseAllVideos();
}

function requestDesktopPlaybackCheck() {
  if (desktopPlaybackFrame !== null) return;
  desktopPlaybackFrame = window.requestAnimationFrame(checkDesktopPlayback);
}

window.addEventListener("scroll", requestDesktopPlaybackCheck, { passive: true });
window.addEventListener("resize", requestDesktopPlaybackCheck, { passive: true });

// Pause everything when the tab is hidden. Returning never starts playback by itself.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseAllVideos();
});

// Leaving the works section pauses playback on both desktop and mobile.
const worksSection = document.getElementById("works");
if (worksSection && "IntersectionObserver" in window) {
  const worksObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => !entry.isIntersecting)) {
      if (activeVideo && !activeVideo.paused) pauseAllVideos();
    }
  }, { threshold: 0.01 });

  worksObserver.observe(worksSection);
}
