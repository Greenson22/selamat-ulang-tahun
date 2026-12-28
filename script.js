(() => {
  const TARGET_POPS = 10;
  const COLORS = [
    "#e84a5f",
    "#f6ae2d",
    "#2ec4b6",
    "#5b7cfa",
    "#ff8fa3",
    "#7bd389"
  ];
  const FACE_IMAGES = [
    "assets/Lala/senyum.png",
    "assets/Lala/tertawa.png",
    "assets/Lala/kaget.png",
    "assets/Lala/sedih.png"
  ];
  const CLARA_WISHES = [
    "Soli Deo Gloria, Clara!",
    "Kiranya kasih karunia menyertaimu, Lala.",
    "Bertumbuh dalam iman dan firman, Vik Lala.",
    "Tuhan setia di usia 25, Nci Lala.",
    "Hidup bagi kemuliaan Tuhan, Clara.",
    "Jangan ngantuk dulu yah Vik Lala",
    "Diberkati untuk menjadi berkat, Vik Lala.",
    "Sukacita penuh dalam Kristus, Nci Lala.",
    "Kiranya hikmat Tuhan memimpinmu, Clara.",
    "Anugerah Tuhan selalu cukup, Lala."
  ];
  const WISH_SYMBOLS = ["✦", "✝", "✿", "★", "♡", "☕", "✧", "♪", "❖", "❀"];

  const balloonLayer = document.getElementById("balloon-layer");
  const hud = document.getElementById("hud");
  const poppedCountEl = document.getElementById("popped-count");
  const targetCountEl = document.getElementById("target-count");
  const progressFillEl = document.getElementById("progress-fill");
  const hintEl = document.getElementById("hint");
  const greetingOverlay = document.getElementById("greeting-overlay");
  const welcomeOverlay = document.getElementById("welcome-overlay");
  const btnStart = document.getElementById("btn-start");
  const envelopeStage = document.getElementById("envelope-stage");
  const btnReplay = document.getElementById("btn-replay");
  const btnSound = document.getElementById("btn-sound");
  const btnMusicBoost = document.getElementById("btn-music-boost");
  const bgMusic = document.getElementById("bg-music");
  const characterLeft = document.querySelector(".character-left");
  const characterRight = document.querySelector(".character-right");
  const fxCanvas = document.getElementById("fx-canvas");
  const ctx = fxCanvas.getContext("2d");

  let poppedCount = 0;
  let gameFinished = false;
  let soundEnabled = true;
  let spawnTimer = null;
  let audioCtx = null;
  let particles = [];
  let rafId = null;
  let bgMusicStarted = false;
  let bgFadeTimer = null;
  let musicBoosted = false;
  const BG_START_TIME = 28;
  const BG_TARGET_VOLUME = 0.35;
  const BG_BOOST_VOLUME = 1;

  targetCountEl.textContent = String(TARGET_POPS);

  // Preloader: muat semua gambar & audio sebelum intro ditampilkan
  const loadingOverlay = document.getElementById("loading-overlay");
  const loadingBarFill = document.getElementById("loading-bar-fill");
  const loadingPercent = document.getElementById("loading-percent");
  const loadingStatus = document.getElementById("loading-status");

  const PRELOAD_IMAGES = [
    "assets/Lala/full_body.png",
    "assets/Lala/full_body_jaket.png",
    ...FACE_IMAGES
  ];

  function preloadAssets() {
    if (!loadingOverlay) return;
    const total = PRELOAD_IMAGES.length + (bgMusic ? 1 : 0);
    let loaded = 0;
    let finished = false;

    const updateProgress = (label) => {
      loaded += 1;
      const pct = Math.min(100, Math.round((loaded / total) * 100));
      if (loadingBarFill) loadingBarFill.style.width = `${pct}%`;
      if (loadingPercent) loadingPercent.textContent = `${pct}%`;
      if (loadingStatus && label) loadingStatus.textContent = label;
    };

    const finishLoading = () => {
      if (finished) return;
      finished = true;
      if (loadingBarFill) loadingBarFill.style.width = "100%";
      if (loadingPercent) loadingPercent.textContent = "100%";
      if (loadingStatus) loadingStatus.textContent = "Siap! Selamat ulang tahun Clara ✨";
      setTimeout(() => {
        loadingOverlay.classList.add("is-hidden");
        setTimeout(() => {
          loadingOverlay.setAttribute("hidden", "");
        }, 560);
      }, 320);
    };

    const tasks = PRELOAD_IMAGES.map((src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        updateProgress("Memuat foto spesial untuk Clara...");
        resolve();
      };
      img.onerror = () => {
        updateProgress("Menyiapkan elemen kejutan...");
        resolve();
      };
      img.src = src;
    }));

    if (bgMusic) {
      tasks.push(new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          updateProgress("Menyiapkan musik ulang tahun...");
          resolve();
        };
        if (bgMusic.readyState >= 3) {
          done();
          return;
        }
        bgMusic.addEventListener("canplaythrough", done, { once: true });
        bgMusic.addEventListener("loadeddata", done, { once: true });
        bgMusic.addEventListener("error", done, { once: true });
        bgMusic.load();
        // Batas waktu aman untuk audio di koneksi lambat / browser mobile
        setTimeout(done, 4000);
      }));
    }

    // Batas waktu maksimal agar user tidak tertahan selamanya
    const safetyTimer = setTimeout(finishLoading, 10000);
    Promise.all(tasks).then(() => {
      clearTimeout(safetyTimer);
      finishLoading();
    });
  }

  preloadAssets();

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.floor(window.innerWidth * dpr);
    fxCanvas.height = Math.floor(window.innerHeight * dpr);
    fxCanvas.style.width = `${window.innerWidth}px`;
    fxCanvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function fadeInBgMusic(durationMs = 6000) {
    if (!bgMusic || !soundEnabled) return;
    clearInterval(bgFadeTimer);
    bgMusic.volume = 0;
    const steps = 60;
    const stepMs = durationMs / steps;
    const increment = BG_TARGET_VOLUME / steps;
    let currentStep = 0;

    bgFadeTimer = setInterval(() => {
      if (!soundEnabled || bgMusic.paused) {
        clearInterval(bgFadeTimer);
        return;
      }
      currentStep += 1;
      bgMusic.volume = Math.min(BG_TARGET_VOLUME, currentStep * increment);
      if (currentStep >= steps) {
        clearInterval(bgFadeTimer);
      }
    }, stepMs);
  }

  function setMusicBoost(boosted) {
    musicBoosted = boosted;
    if (btnMusicBoost) {
      btnMusicBoost.classList.toggle("is-boosted", boosted);
      btnMusicBoost.setAttribute("aria-pressed", String(boosted));
    }
    if (bgMusic && soundEnabled) {
      clearInterval(bgFadeTimer);
      if (!bgMusicStarted) {
        startBgMusic();
      }
      bgMusic.volume = boosted ? BG_BOOST_VOLUME : BG_TARGET_VOLUME;
    }
  }

  function startBgMusic() {
    if (!bgMusic || !soundEnabled || bgMusicStarted) return;
    if (loadingOverlay && !loadingOverlay.hasAttribute("hidden")) return;
    try {
      const seekAndPlay = () => {
        if (bgMusic.currentTime < BG_START_TIME) {
          bgMusic.currentTime = BG_START_TIME;
        }
        bgMusic.volume = musicBoosted ? BG_BOOST_VOLUME : 0;
        const p = bgMusic.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            bgMusicStarted = true;
            if (!musicBoosted) {
              fadeInBgMusic(6000);
            }
          }).catch(() => {
            // Menunggu interaksi pengguna jika autoplay diblokir browser
          });
        } else {
          bgMusicStarted = true;
          if (!musicBoosted) {
            fadeInBgMusic(6000);
          }
        }
      };

      if (bgMusic.readyState >= 1) {
        seekAndPlay();
      } else {
        bgMusic.addEventListener("loadedmetadata", seekAndPlay, { once: true });
        bgMusic.load();
      }
    } catch {
      // Abaikan jika browser memblokir pemutaran audio
    }
  }

  function unlockBgMusicOnGesture() {
    if (!bgMusicStarted) {
      startBgMusic();
    }
  }

  document.addEventListener("pointerdown", unlockBgMusicOnGesture, { once: false });
  document.addEventListener("keydown", unlockBgMusicOnGesture, { once: false });

  // Goyangan ritmis untuk dua karakter full body kiri & kanan saat backsound diputar
  // (Tidak memakai createMediaElementSource agar output <audio> tidak pernah ter-mute oleh CORS/autoplay browser)
  let smoothBeat = 0;
  let danceStartMs = performance.now();

  function animateCharactersToBeat(nowMs) {
    if (characterLeft && characterRight) {
      const isPlaying = bgMusic && !bgMusic.paused && soundEnabled;
      const t = (nowMs - danceStartMs) / 1000;
      const energy = isPlaying
        ? Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.9)), 2) * 0.65
        : 0;

      smoothBeat += (energy - smoothBeat) * 0.2;
      const bounce = isPlaying ? Math.max(0, smoothBeat - 0.05) * 26 : 0;
      const scaleY = isPlaying ? 1 + smoothBeat * 0.065 : 1;
      const scaleX = isPlaying ? 1 - smoothBeat * 0.028 : 1;
      const sway = isPlaying
        ? Math.sin(t * Math.PI * 1.9) * (3 + smoothBeat * 4.5)
        : Math.sin(t * 1.4) * 0.8;

      characterLeft.style.transform = `translate3d(0, ${-bounce.toFixed(2)}px, 0) rotate(${sway.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      characterRight.style.transform = `translate3d(0, ${-(bounce * 0.92).toFixed(2)}px, 0) rotate(${(-sway).toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
    }
    requestAnimationFrame(animateCharactersToBeat);
  }

  requestAnimationFrame(animateCharactersToBeat);

  function playPopSound() {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.085);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // Abaikan jika browser memblokir audio otomatis
    }
  }

  function playWinChord() {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const now = audioCtx.currentTime + i * 0.09;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
      });
    } catch {
      // Abaikan jika browser memblokir audio otomatis
    }
  }

  function speakWish(text) {
    if (!soundEnabled || !("speechSynthesis" in window)) return;
    try {
      const cleanText = text.replace(/[^\p{L}\p{N}\s.,!?-]/gu, "").trim();
      if (!cleanText) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "id-ID";
      utterance.rate = 1.05;
      utterance.pitch = 1.1;

      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
      if (idVoice) {
        utterance.voice = idVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Abaikan jika browser tidak mendukung atau memblokir speech synthesis
    }
  }

  function showPopWish(x, y, index, color) {
    const wishText = CLARA_WISHES[index % CLARA_WISHES.length];
    const symbol = WISH_SYMBOLS[index % WISH_SYMBOLS.length];

    const wish = document.createElement("div");
    wish.className = "pop-wish";
    wish.style.setProperty("--wish-color", color || "#e84a5f");

    const iconEl = document.createElement("span");
    iconEl.className = "pop-wish-icon";
    iconEl.setAttribute("aria-hidden", "true");
    iconEl.textContent = symbol;

    const textEl = document.createElement("span");
    textEl.textContent = wishText;

    wish.appendChild(iconEl);
    wish.appendChild(textEl);

    const padX = Math.min(130, window.innerWidth * 0.34);
    const clampedX = Math.min(window.innerWidth - padX, Math.max(padX, x));
    const clampedY = Math.min(window.innerHeight - 64, Math.max(96, y));

    wish.style.left = `${clampedX}px`;
    wish.style.top = `${clampedY}px`;
    document.body.appendChild(wish);

    wish.addEventListener("animationend", (ev) => {
      if (ev.target === wish && ev.animationName === "wish-float") {
        wish.remove();
      }
    });
    speakWish(wishText);
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.2 + Math.random() * 4.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: 4 + Math.random() * 5,
        color,
        alpha: 1,
        gravity: 0.16,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.25,
        shape: "circle"
      });
    }
    ensureFxLoop();
  }

  function spawnConfettiBurst() {
    const count = 90;
    const width = window.innerWidth;
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      const x = fromLeft ? width * 0.15 : width * 0.85;
      const y = window.innerHeight * 0.55;
      const speed = 5 + Math.random() * 8;
      const angle = fromLeft
        ? -Math.PI / 2 + 0.15 + Math.random() * 0.7
        : -Math.PI / 2 - 0.15 - Math.random() * 0.7;

      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 1,
        gravity: 0.18,
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        shape: "rect"
      });
    }
    ensureFxLoop();
  }

  function ensureFxLoop() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(updateFx);
  }

  function updateFx() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.vr;
      p.alpha -= p.shape === "rect" ? 0.008 : 0.025;

      if (p.alpha <= 0 || p.y > window.innerHeight + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === "rect") {
        ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(updateFx);
    } else {
      rafId = null;
    }
  }

  function updateHud() {
    poppedCountEl.textContent = String(poppedCount);
    const pct = Math.min(100, (poppedCount / TARGET_POPS) * 100);
    progressFillEl.style.width = `${pct}%`;
  }

  function finishGame() {
    gameFinished = true;
    clearInterval(spawnTimer);
    spawnTimer = null;

    hud.classList.add("is-hidden");
    playWinChord();
    spawnConfettiBurst();

    // Pecahkan sisa balon secara lembut
    const remaining = balloonLayer.querySelectorAll(".balloon:not(.is-popped)");
    remaining.forEach((b, idx) => {
      setTimeout(() => {
        b.classList.add("is-popped");
        setTimeout(() => b.remove(), 220);
      }, idx * 45);
    });

    setTimeout(() => {
      greetingOverlay.hidden = false;
      requestAnimationFrame(() => {
        setTimeout(() => {
          if (envelopeStage) envelopeStage.classList.add("is-open");
        }, 140);
      });
      btnReplay.focus();
    }, 2900);
  }

  // Formasi balon teratur: jalur merata + gelombang lengkung (arch) yang rapi
  let formationIndex = 0;

  function createBalloon(slotOverride = null, waveOffset = 0) {
    if (gameFinished) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "balloon is-rising";
    btn.setAttribute("aria-label", "Pecahkan balon");

    const isMobile = window.innerWidth < 520;
    const lanes = isMobile ? 4 : 6;
    const slot = slotOverride !== null ? slotOverride : formationIndex % lanes;
    const currentIdx = formationIndex++;

    const size = isMobile ? 84 : 100;
    const color = COLORS[currentIdx % COLORS.length];
    const faceSrc = FACE_IMAGES[currentIdx % FACE_IMAGES.length];

    // Bagi lebar layar menjadi jalur merata di tengah (jauh dari tepi karakter)
    const sidePad = isMobile ? 14 : Math.min(110, window.innerWidth * 0.08);
    const usableWidth = Math.max(size, window.innerWidth - sidePad * 2 - size);
    const step = lanes > 1 ? usableWidth / (lanes - 1) : 0;
    const left = sidePad + slot * step;

    // Sedikit efek lengkung (V/arch) lewat perbedaan durasi yang halus
    const center = (lanes - 1) / 2;
    const distFromCenter = Math.abs(slot - center) / Math.max(1, center);
    const duration = 7.4 + distFromCenter * 0.75 + waveOffset;
    const sway = 8;
    const swayDuration = 3.2;

    btn.style.setProperty("--size", `${size}px`);
    btn.style.setProperty("--color", color);
    btn.style.setProperty("--duration", `${duration}s`);
    btn.style.setProperty("--sway", `${sway}px`);
    btn.style.setProperty("--sway-duration", `${swayDuration}s`);
    btn.style.left = `${left}px`;

    const body = document.createElement("div");
    body.className = "balloon-body";

    const windowEl = document.createElement("div");
    windowEl.className = "balloon-window";
    const faceImg = document.createElement("img");
    faceImg.className = "balloon-face";
    faceImg.src = faceSrc;
    faceImg.alt = "";
    faceImg.draggable = false;
    windowEl.appendChild(faceImg);
    body.appendChild(windowEl);

    const string = document.createElement("div");
    string.className = "balloon-string";
    string.style.setProperty("--string-duration", `${1.3 + Math.random() * 1.1}s`);
    btn.appendChild(body);
    btn.appendChild(string);

    const handlePop = (ev) => {
      if (gameFinished || btn.classList.contains("is-popped")) return;
      ev.preventDefault();

      if (musicBoosted) {
        setMusicBoost(false);
      }

      const rect = body.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      btn.classList.add("is-popped");
      playPopSound();
      spawnParticles(cx, cy, color, 14);
      showPopWish(cx, cy, poppedCount, color);

      poppedCount += 1;
      updateHud();

      setTimeout(() => btn.remove(), 220);

      if (poppedCount >= TARGET_POPS) {
        finishGame();
      }
    };

    btn.addEventListener("pointerdown", handlePop);
    btn.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        handlePop(ev);
      }
    });

    btn.addEventListener("animationend", (ev) => {
      if (ev.animationName === "rise") {
        btn.remove();
      }
    });

    balloonLayer.appendChild(btn);
  }

  function startGame() {
    gameFinished = false;
    poppedCount = 0;
    balloonLayer.innerHTML = "";
    greetingOverlay.hidden = true;
    if (envelopeStage) envelopeStage.classList.remove("is-open");
    hud.classList.remove("is-hidden");
    hintEl.classList.remove("is-faded");
    updateHud();

    // Gelombang awal: muncul berurutan dalam formasi gelombang melengkung
    formationIndex = 0;
    const isMobile = window.innerWidth < 520;
    const lanes = isMobile ? 4 : 6;
    const spawnFormationRow = () => {
      for (let i = 0; i < lanes; i++) {
        setTimeout(() => createBalloon(i), i * 210);
      }
    };

    spawnFormationRow();
    clearInterval(spawnTimer);
    spawnTimer = setInterval(() => {
      if (balloonLayer.childElementCount < (isMobile ? 12 : 18)) {
        spawnFormationRow();
      }
    }, 2600);
  }

  if (btnStart && welcomeOverlay) {
    btnStart.addEventListener("click", () => {
      welcomeOverlay.hidden = true;
      startBgMusic();
    });
  }

  btnReplay.addEventListener("click", startGame);

  if (btnMusicBoost) {
    btnMusicBoost.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setMusicBoost(true);
    });
  }

  btnSound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (!soundEnabled) {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (bgMusic) {
        clearInterval(bgFadeTimer);
        bgMusic.pause();
      }
    } else if (bgMusic) {
      bgMusicStarted = false;
      startBgMusic();
    }
    btnSound.setAttribute("aria-pressed", String(soundEnabled));
    btnSound.textContent = soundEnabled ? "Suara: Aktif" : "Suara: Nonaktif";
  });

  startBgMusic();
  startGame();
})();
