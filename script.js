
"use strict";

/* =================================
   EMAIL COPY
================================= */

const emailBtn = document.getElementById("copyEmailBtn");

if (emailBtn) {
  const label = emailBtn.querySelector(".btn-label");
  let feedbackTimeout;

  emailBtn.addEventListener("click", async () => {
    const email = emailBtn.dataset.email;

    try {
      await navigator.clipboard.writeText(email);

      label.textContent = "Copied!";
      emailBtn.classList.add("copied");

      clearTimeout(feedbackTimeout);

      feedbackTimeout = setTimeout(() => {
        label.textContent = "Email";
        emailBtn.classList.remove("copied");
      }, 2000);

    } catch {
      window.location.href = `mailto:${email}`;
      label.textContent = "Opening email";
    }
  });
}


/* =================================
   SCROLL LINKS
================================= */

document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-scroll]");

  if (!link) return;

  const selector = link.getAttribute("data-scroll");

  if (!selector || !selector.startsWith("#")) return;

  const target = document.querySelector(selector);

  if (!target) return;

  event.preventDefault();

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  target.scrollIntoView({
    behavior: reduceMotion ? "instant" : "smooth",
    block: "start"
  });
});


/* =================================
   CURSOR LIGHT EFFECT
================================= */

const cursorGlow = document.getElementById("cursorGlow");
const gridLit = document.getElementById("gridLit");

const canHover = window.matchMedia(
  "(hover: hover) and (pointer: fine)"
).matches;

if (canHover) {
  let rafId = null;
  let lastX = "-500px";
  let lastY = "-500px";

  window.addEventListener("pointermove", (event) => {
    lastX = `${event.clientX}px`;
    lastY = `${event.clientY}px`;

    if (rafId !== null) return;

    rafId = requestAnimationFrame(() => {
      rafId = null;

      [cursorGlow, gridLit].forEach((element) => {
        if (!element) return;

        element.style.setProperty("--mx", lastX);
        element.style.setProperty("--my", lastY);
      });
    });
  }, { passive: true });
}


/* =================================
   VIDEO ELEMENTS
================================= */

const workGrid = document.getElementById("workGrid");

const cards = Array.from(
  document.querySelectorAll(".work-card")
);

const videos = Array.from(
  document.querySelectorAll(".work-video")
);

const mobileMode = window.matchMedia(
  "(max-width: 720px)"
);

let activeVideo = null;


/* =================================
   SOUND ICONS
================================= */

function createSoundIcon(muted) {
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
    const wave1 = document.createElementNS(ns, "path");

    wave1.setAttribute("d", "M15 9a4.5 4.5 0 0 1 0 6");

    const wave2 = document.createElementNS(ns, "path");

    wave2.setAttribute("d", "M17.8 6.5a8 8 0 0 1 0 11");

    svg.append(wave1, wave2);
  }

  return svg;
}


/* =================================
   VIDEO INITIALIZATION
================================= */

cards.forEach((card, index) => {
  const video = card.querySelector(".work-video");
  const toggle = card.querySelector(".video-toggle");
  const mute = card.querySelector(".video-mute");
  const volume = card.querySelector(".video-volume");
  const progress = card.querySelector(".video-progress-fill");

  if (!video || !toggle || !mute || !volume) return;

  let lastVolume = 0.5;

  video.volume = lastVolume;
  video.muted = true;

  function updatePlayButton() {
    const paused = video.paused;

    toggle.setAttribute(
      "aria-label",
      `${paused ? "Play" : "Pause"} video ${index + 1}`
    );

    card.classList.toggle("is-playing", !paused);
  }

  function updateSound() {
    const silent = video.muted || video.volume === 0;

    mute.replaceChildren(createSoundIcon(silent));

    mute.setAttribute(
      "aria-label",
      `${silent ? "Unmute" : "Mute"} video ${index + 1}`
    );

    volume.value = silent ? 0 : video.volume;

    volume.style.setProperty(
      "--volume",
      `${video.volume * 100}%`
    );
  }

  function updateProgress() {
    if (!video.duration || !Number.isFinite(video.duration)) {
      return;
    }

    const percent = Math.min(
      100,
      (video.currentTime / video.duration) * 100
    );

    if (progress) {
      progress.style.width = `${percent}%`;
    }
  }

  async function playVideo() {
    try {
      await video.play();
    } catch (error) {
      console.warn("Video playback failed:", error);
    }
  }

  function pauseVideo() {
    if (!video.paused) {
      video.pause();
    }
  }

  /* Play / pause */

  toggle.addEventListener("click", async () => {
    if (video.paused) {
      videos.forEach((other) => {
        if (other !== video) {
          other.pause();
        }
      });

      activeVideo = video;

      await playVideo();
    } else {
      pauseVideo();
    }
  });

  /* Mute / unmute */

  mute.addEventListener("click", () => {
    if (video.muted || video.volume === 0) {
      video.volume = lastVolume || 0.5;
      video.muted = false;
    } else {
      lastVolume = video.volume;
      video.muted = true;
    }

    updateSound();
  });

  /* Desktop volume */

  volume.addEventListener("input", () => {
    const value = Number(volume.value);

    video.volume = value;
    video.muted = value === 0;

    if (value > 0) {
      lastVolume = value;
    }

    updateSound();
  });

  /* Video events */

  video.addEventListener("play", () => {
    videos.forEach((other) => {
      if (other !== video) {
        other.pause();
      }
    });

    activeVideo = video;

    updatePlayButton();
  });

  video.addEventListener("pause", updatePlayButton);

  video.addEventListener("volumechange", updateSound);

  video.addEventListener("timeupdate", updateProgress);

  video.addEventListener("ended", updatePlayButton);

  updatePlayButton();
  updateSound();
});


/* =================================
   REELS AUTO PLAY
================================= */

function pauseAllExcept(currentVideo) {
  videos.forEach((video) => {
    if (video !== currentVideo && !video.paused) {
      video.pause();
    }
  });
}

async function activateVideo(video) {
  if (document.hidden) return;

  if (activeVideo === video && !video.paused) return;

  pauseAllExcept(video);

  activeVideo = video;

  // Autoplay is muted to comply with
  // mobile browser autoplay policies.
  video.muted = true;

  try {
    await video.play();
  } catch (error) {
    // If autoplay is blocked, the play button
    // remains available to the visitor.
    console.warn("Autoplay unavailable:", error);
  }
}


/* =================================
   INTERSECTION OBSERVER
================================= */

let videoObserver = null;

function setupVideoObserver() {
  if (videoObserver) {
    videoObserver.disconnect();
  }

  const isMobile = mobileMode.matches;

  videoObserver = new IntersectionObserver(
    (entries) => {
      const visibleEntries = entries
        .filter((entry) => entry.isIntersecting)
        .sort(
          (a, b) =>
            b.intersectionRatio - a.intersectionRatio
        );

      const bestEntry = visibleEntries[0];

      if (!bestEntry) return;

      const video = bestEntry.target;

      if (bestEntry.intersectionRatio >= 0.65) {
        activateVideo(video);
      }
    },
    {
      root: isMobile ? workGrid : null,
      threshold: [0, 0.25, 0.5, 0.65, 0.8, 1]
    }
  );

  videos.forEach((video) => {
    videoObserver.observe(video);
  });
}

setupVideoObserver();


/* =================================
   RESPONSIVE MODE CHANGE
================================= */

mobileMode.addEventListener("change", () => {
  setupVideoObserver();
});


/* =================================
   PAUSE WHEN TAB IS HIDDEN
================================= */

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    videos.forEach((video) => video.pause());

    activeVideo = null;
  } else {
    // Observer will detect the visible video again.
    setupVideoObserver();
  }
});


/* =================================
   PAUSE WHEN LEAVING WORKS SECTION
================================= */

const worksSection = document.getElementById("works");

if (worksSection && "IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          videos.forEach((video) => video.pause());

          activeVideo = null;
        }
      });
    },
    {
      threshold: 0.05
    }
  );

  sectionObserver.observe(worksSection);
}
