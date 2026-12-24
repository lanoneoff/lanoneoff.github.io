// Копирование email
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

// Основные ссылки на сетку, карточки и видео
const workGrid = document.querySelector(".work-grid");
const cards = Array.from(document.querySelectorAll(".work-card"));
const videos = Array.from(document.querySelectorAll(".work-video"));

function getCardCenterLeft(card) {
  if (!workGrid || !card) return 0;
  const gridRect = workGrid.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const rawLeft =
    workGrid.scrollLeft +
    (cardRect.left - gridRect.left) -
    (gridRect.width - cardRect.width) / 2;
  const maxLeft = Math.max(0, workGrid.scrollWidth - workGrid.clientWidth);
  return Math.min(maxLeft, Math.max(0, rawLeft));
}

function scrollCardToCenter(card, behavior = "smooth") {
  if (!workGrid || !card) return;
  workGrid.scrollTo({
    left: getCardCenterLeft(card),
    behavior
  });
}

// Переход к работам и наверх
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-scroll]");
  if (!link) return;

  const selector = link.getAttribute("data-scroll");
  if (!selector || !selector.startsWith("#")) return;

  const isMobile = window.matchMedia("(max-width: 720px)").matches;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const target = document.querySelector(selector);
  if (!target) return;

  event.preventDefault();

  target.scrollIntoView({
    behavior: reduceMotion ? "instant" : "smooth",
    block: "start"
  });

  if (selector === "#works" && isMobile && workGrid && cards[0]) {
    requestAnimationFrame(() => {
      scrollCardToCenter(cards[0], "instant");
    });
  }
});

// Подсветка курсора на ПК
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

  window.addEventListener(
    "pointermove",
    (event) => {
      lastX = `${event.clientX}px`;
      lastY = `${event.clientY}px`;
      if (rafId === null) {
        rafId = requestAnimationFrame(flushPointer);
      }
    },
    { passive: true }
  );
}

// Кэшированные SVG-иконки звука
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

// Управление роликами
cards.forEach((card, index) => {
  const frame = card.querySelector(".frame");
  const video = card.querySelector(".work-video");
  const toggleButton = card.querySelector(".video-toggle");
  const muteButton = card.querySelector(".video-mute");
  const volumeSlider = card.querySelector(".video-volume");

  if (!video || !toggleButton || !muteButton || !volumeSlider) return;

  const videoNumber = index + 1;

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

  let lastVolume = 0.5;
  video.volume = lastVolume;
  let lastIconMuted = null;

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
      try {
        card.classList.add("is-loading");
        if (video.readyState === 0) video.load();
        await video.play();
      } catch {
        // Игнорируем отказ воспроизведения
      } finally {
        card.classList.remove("is-loading");
      }
    } else {
      video.pause();
    }
  }

  toggleButton.addEventListener("click", togglePlay);

  video.addEventListener("waiting", () => card.classList.add("is-loading"));
  video.addEventListener("canplay", () => card.classList.remove("is-loading"));
  video.addEventListener("playing", () => {
    card.classList.remove("is-loading");
    updatePlaybackUI();
  });

  video.addEventListener("play", () => {
    videos.forEach((otherVideo) => {
      if (otherVideo !== video && !otherVideo.paused) otherVideo.pause();
    });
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

// Точки-индикаторы под горизонтальной каруселью на мобилке
if (workGrid && cards.length > 1) {
  const dotsWrap = document.createElement("div");
  dotsWrap.className = "work-dots";
  dotsWrap.setAttribute("aria-label", "Video navigation");

  let activeIndex = 0;

  function setActiveDot(index) {
    activeIndex = index;
    dots.forEach((dot, i) => dot.classList.toggle("is-active", i === index));
  }

  const dots = cards.map((card, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = index === 0 ? "work-dot is-active" : "work-dot";
    dot.setAttribute("aria-label", `Go to video ${index + 1}`);
    dot.addEventListener("click", () => {
      setActiveDot(index);
      scrollCardToCenter(card, "smooth");
    });
    dotsWrap.appendChild(dot);
    return dot;
  });

  workGrid.insertAdjacentElement("afterend", dotsWrap);

  function syncCarouselStartOnLoad() {
    if (!window.matchMedia("(max-width: 720px)").matches) return;
    if (workGrid.scrollLeft > 2) return;
    scrollCardToCenter(cards[0], "instant");
    setActiveDot(0);
  }

  window.addEventListener("load", syncCarouselStartOnLoad, { once: true });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) syncCarouselStartOnLoad();
  });

  let lastWidth = window.innerWidth;
  window.addEventListener(
    "resize",
    () => {
      const currentWidth = window.innerWidth;
      if (Math.abs(currentWidth - lastWidth) < 40) return;
      lastWidth = currentWidth;
      if (!window.matchMedia("(max-width: 720px)").matches) return;
      scrollCardToCenter(cards[activeIndex] || cards[0], "instant");
    },
    { passive: true }
  );

  let rafDots = null;
  workGrid.addEventListener(
    "scroll",
    () => {
      if (rafDots !== null) return;
      rafDots = requestAnimationFrame(() => {
        rafDots = null;
        const gridRect = workGrid.getBoundingClientRect();
        const gridCenter = gridRect.left + gridRect.width / 2;
        let closestIndex = 0;
        let minDist = Infinity;

        cards.forEach((card, index) => {
          const cardRect = card.getBoundingClientRect();
          const cardCenter = cardRect.left + cardRect.width / 2;
          const dist = Math.abs(cardCenter - gridCenter);
          if (dist < minDist) {
            minDist = dist;
            closestIndex = index;
          }
        });

        setActiveDot(closestIndex);
      });
    },
    { passive: true }
  );
}

// Пауза при уходе из кадра
if ("IntersectionObserver" in window) {
  const pauseObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (entry.intersectionRatio < 0.25 && !video.paused) {
          video.pause();
        }
      });
    },
    { threshold: [0, 0.25] }
  );

  videos.forEach((video) => pauseObserver.observe(video));
}

// Пауза при переходе в другую вкладку или приложение
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    videos.forEach((video) => {
      if (!video.paused) video.pause();
    });
  }
});