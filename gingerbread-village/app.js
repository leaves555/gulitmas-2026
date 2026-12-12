(() => {
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const fill = document.getElementById("sparkle-fill");
  const pctEl = document.getElementById("sparkle-pct");
  const statsEl = document.getElementById("stats");
  const sparkLayer = document.getElementById("spark-layer");
  const btnShake = document.getElementById("btn-shake");
  const btnFireworks = document.getElementById("btn-fireworks");
  const btnSound = document.getElementById("btn-sound");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0;
  let height = 0;
  let soundOn = true;
  let sparkle = 0;
  let fireworks = 0;
  let shake = 0; // extra snow turbulence, decays over time
  const lit = new Set();
  const towers = document.querySelectorAll(".tower");

  let audioCtx = null;
  function chime(freq = 523.25, dur = 0.2) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function updateHUD() {
    const pct = Math.min(100, Math.round(sparkle));
    fill.style.width = `${pct}%`;
    pctEl.textContent = `${pct}%`;
    statsEl.textContent = `Lit: ${lit.size}/${towers.length} · Fireworks: ${fireworks}`;
  }

  function addSparkle(n) {
    const before = sparkle;
    sparkle = Math.min(100, sparkle + n);
    updateHUD();
    if (before < 100 && sparkle >= 100) {
      toast.textContent = "100% Skyline Sparkle! Grand finale fireworks!";
      for (let i = 0; i < 4; i++) setTimeout(() => burst(), i * 250);
    }
  }

  function burst(x, y) {
    if (reduceMotion) return;
    const rect = sparkLayer.getBoundingClientRect();
    const cx = x ?? rect.width * (0.2 + Math.random() * 0.6);
    const cy = y ?? rect.height * (0.15 + Math.random() * 0.3);
    const colors = ["#ff6bd6", "#5ce1e6", "#ffd166", "#ff5a00"];
    for (let i = 0; i < 18; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      const ang = (i / 18) * Math.PI * 2;
      const dist = 50 + Math.random() * 60;
      s.style.left = `${cx}px`;
      s.style.top = `${cy}px`;
      s.style.background = colors[i % colors.length];
      s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      s.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
      sparkLayer.appendChild(s);
      setTimeout(() => s.remove(), 1200);
    }
  }

  const notes = [440, 523.25, 587.33, 659.25, 783.99];
  towers.forEach((el, idx) => {
    const activate = () => {
      const first = !el.classList.contains("lit");
      el.classList.add("lit");
      lit.add(el.dataset.name);
      chime(notes[idx % notes.length]);
      toast.textContent = `${el.dataset.name}: ${el.dataset.note}`;
      addSparkle(first ? 15 : 2);
    };
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  btnShake.addEventListener("click", () => {
    if (btnShake.disabled) return;
    shake = 12;
    chime(329.63, 0.3);
    toast.textContent = "Snowglobe shaken! Blizzard swirling!";
    addSparkle(5);
    btnShake.disabled = true;
    setTimeout(() => { btnShake.disabled = false; }, 2000);
  });

  btnFireworks.addEventListener("click", () => {
    fireworks += 1;
    burst();
    chime(880, 0.25);
    toast.textContent = "Fireworks over the skyline!";
    addSparkle(8);
  });

  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });

  let flakes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    flakes = Array.from({ length: Math.min(140, Math.floor(width / 9)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2,
      s: 0.5 + Math.random() * 1.1,
    }));
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    if (reduceMotion) return;
    ctx.fillStyle = "rgba(247, 243, 255, 0.75)";
    for (const f of flakes) {
      f.y += f.s + shake * 0.4;
      f.x += 0.2 + (shake ? (Math.random() - 0.5) * shake : 0);
      if (f.y > height) { f.y = -4; f.x = Math.random() * width; }
      if (f.x > width) f.x = 0;
      if (f.x < 0) f.x = width;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    shake = Math.max(0, shake - 0.08);
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  tick();
  updateHUD();
})();
