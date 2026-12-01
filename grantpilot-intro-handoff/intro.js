(() => {
  const init = () => {
    const intro = document.getElementById("grantpilot-intro");
    const video = document.getElementById("grantpilot-intro-video");
    const controls = document.getElementById("grantpilot-intro-controls");
    const playButton = document.getElementById("grantpilot-intro-play");
    const skipButton = document.getElementById("grantpilot-intro-skip");

    if (!intro || !video || !controls || !playButton || !skipButton) return;

    let finished = false;

    const closeIntro = () => {
      if (finished) return;
      finished = true;
      video.pause();
      intro.setAttribute("aria-hidden", "true");
      controls.hidden = true;
      intro.classList.add("is-exiting");
      document.body.style.overflow = "";
      window.dispatchEvent(new CustomEvent("grantpilot:intro-complete"));
      window.setTimeout(() => intro.remove(), 700);
    };

    const skipIntro = () => closeIntro();

    const playWithSound = () => {
      if (finished) return;
      video.pause();
      try { video.currentTime = 0; } catch (_) {}
      video.muted = false;
      video.volume = 0.32;
      video.play().then(() => {
        playButton.hidden = true;
      }).catch(() => {
        video.muted = true;
        playButton.hidden = false;
      });
    };

    skipButton.addEventListener("click", skipIntro);
    playButton.addEventListener("click", playWithSound);
    video.addEventListener("ended", closeIntro, { once: true });
    video.addEventListener("error", () => {
      playButton.hidden = false;
      playButton.textContent = "Continue to GrantPilot";
      playButton.onclick = closeIntro;
    }, { once: true });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      closeIntro();
      return;
    }

    video.muted = true;
    video.loop = false;
    video.play().then(() => {
      playButton.hidden = false;
    }).catch(() => {
      playButton.hidden = false;
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
