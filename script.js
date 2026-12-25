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

const mobileMode = window.matchMedia("(max-width: 720px)");
let activeVideo = null;

// Отключаем автоматическое воспроизведение
videos.forEach((video) => {
  video.autoplay = false;
  video.removeAttribute("autoplay");
  video.pause();
});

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
    volumeSlider.style.setProperty("--volume", `${effectiveVolume * 100}%`);
  }

  // Запуск только по нажатию кнопки
  async function togglePlay() {
    if (video.paused) {
      videos.forEach((otherVideo) => {
        if (otherVideo !== video) {
          otherVideo.pause();
        }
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

// MOBILE SHORTS / REELS FEED
const page = document.querySelector(".page");
const hero = document.querySelector(".hero");
const workSlots = Array.from(document.querySelectorAll(".work-slot"));
const mobileSlides = [hero, ...workSlots].filter(Boolean);

let activeSlideIndex = 0;
let touchStartY = 0;
let touchStartX = 0;
let touchStartTime = 0;
let trackingTouch = false;
let verticalGesture = false;

function isMobileFeed() {
  return mobileMode.matches && page;
}

function slideTop(element) {
  const pageRect = page.getBoundingClientRect();

  return (
    element.getBoundingClientRect().top -
    pageRect.top +
    page.scrollTop
  );
}

function nearestSlideIndex() {
  if (!page || !mobileSlides.length) return 0;

  const current = page.scrollTop;
  let nearest = 0;
  let distance = Infinity;

  mobileSlides.forEach((slide, index) => {
    const nextDistance = Math.abs(slideTop(slide) - current);

    if (nextDistance < distance) {
      distance = nextDistance;
      nearest = index;
    }
  });

  return nearest;
}

function goToSlide(index) {
  if (!isMobileFeed()) return;

  const safeIndex = Math.max(
    0,
    Math.min(mobileSlides.length - 1, index)
  );

  activeSlideIndex = safeIndex;

  const target = mobileSlides[safeIndex];

  page.scrollTo({
    top: slideTop(target),
    behavior: "smooth"
  });
}

if (page && mobileSlides.length) {
  page.addEventListener("touchstart", (event) => {
    if (!isMobileFeed() || event.touches.length !== 1) return;

    const target = event.target;

    if (target.closest("button, input, a, .video-controls")) {
      trackingTouch = false;
      return;
    }

    const touch = event.touches[0];

    touchStartY = touch.clientY;
    touchStartX = touch.clientX;
    touchStartTime = performance.now();

    trackingTouch = true;
    verticalGesture = false;

    activeSlideIndex = nearestSlideIndex();
  }, { passive: true });

  page.addEventListener("touchmove", (event) => {
    if (!trackingTouch || event.touches.length !== 1) return;

    const touch = event.touches[0];

    const deltaY = touch.clientY - touchStartY;
    const deltaX = touch.clientX - touchStartX;

    if (
      !verticalGesture &&
      Math.abs(deltaY) > 7 &&
      Math.abs(deltaY) > Math.abs(deltaX) * 1.15
    ) {
      verticalGesture = true;
    }

    if (verticalGesture) {
      event.preventDefault();
    }
  }, { passive: false });

  page.addEventListener("touchend", (event) => {
    if (!trackingTouch) return;

    trackingTouch = false;

    if (!verticalGesture) return;

    const changed = event.changedTouches[0];

    const deltaY = changed.clientY - touchStartY;
    const elapsed = Math.max(
      1,
      performance.now() - touchStartTime
    );

    const velocity = Math.abs(deltaY) / elapsed;

    if (Math.abs(deltaY) >= 24 || velocity >= 0.22) {
      const direction = deltaY < 0 ? 1 : -1;

      goToSlide(nearestSlideIndex() + direction);
    }

    verticalGesture = false;
  }, { passive: true });

  page.addEventListener("touchcancel", () => {
    trackingTouch = false;
    verticalGesture = false;
  }, { passive: true });
}

// ВАЖНО: при перелистывании видео не запускаются.
// Любой переход останавливает все ролики.
let observedActiveSlot = null;

if (
  page &&
  workSlots.length &&
  "IntersectionObserver" in window
) {
  const slideObserver = new IntersectionObserver((entries) => {
    if (!isMobileFeed()) return;

    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visible || visible.target === observedActiveSlot) return;

    observedActiveSlot = visible.target;

    videos.forEach((video) => video.pause());

    activeVideo = null;
  }, {
    root: page,
    threshold: [0.6, 0.75, 0.9]
  });

  workSlots.forEach((slot) => {
    slideObserver.observe(slot);
  });
}

// SCROLL SYNCHRONIZATION
let playbackFrame = null;

function requestPlaybackUpdate() {
  if (playbackFrame !== null) return;

  playbackFrame = window.requestAnimationFrame(() => {
    playbackFrame = null;

    if (isMobileFeed()) {
      activeSlideIndex = nearestSlideIndex();
    }
  });
}

window.addEventListener("scroll", requestPlaybackUpdate, {
  passive: true
});

if (page) {
  page.addEventListener("scroll", requestPlaybackUpdate, {
    passive: true
  });
}

window.addEventListener("resize", requestPlaybackUpdate, {
  passive: true
});

window.addEventListener("orientationchange", () => {
  window.setTimeout(requestPlaybackUpdate, 180);
}, { passive: true });

// PAUSE WHEN SWITCHING TABS
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    videos.forEach((video) => video.pause());
    activeVideo = null;
  } else {
    observedActiveSlot = null;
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