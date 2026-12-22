const SUMMARY_URL =
  "https://raw.githubusercontent.com/filzabuana/upptime/main/history/summary.json";
const LAST_UPDATED_URL =
  "https://raw.githubusercontent.com/filzabuana/upptime/main/history/last-updated.json";
const COMMIT_URL =
  "https://api.github.com/repos/filzabuana/upptime/commits?path=history/summary.json&per_page=1";
const AUTO_REFRESH_MS = 60_000;
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Kustomisasi portal tiap aplikasi berdasarkan slug di Upptime.
 * Isi properti `logo` dengan path gambar lokal (mis. "./logos/lab.png")
 * jika ingin memakai logo khusus. Jika null, ikon komputer/IoT bawaan akan tampil.
 */
const APP_META = {
  "resiskom-fmipa-untan": {
    desc: "Website resmi Jurusan Rekayasa Sistem Komputer FMIPA Untan.",
    logo: "../logos/resiskom-untan.webp",
  },
  "lab-resiskom": {
    desc: "Portal laboratorium praktikum, perangkat keras, dan riset IoT.",
    logo: "../logos/lab-resiskom.png",
  },
  "layanan-resiskom": {
    desc: "Pusat layanan administrasi, surat, dan kebutuhan akademik mahasiswa.",
    logo: "../logos/layanan-resiskom.webp",
  },
  "faq-resiskom": {
    desc: "Pusat informasi, panduan, dan pertanyaan yang sering diajukan.",
    logo: "../logos/faq-resiskom.webp",
  },
  "simta-untan": {
    name: "SIMTA+",
    desc: "Sistem Informasi Manajemen Tugas Akhir mahasiswa Untan.",
    logo: "../logos/simta.svg",
  },
  "jadwal-seminar-resiskom": {
    desc: "Informasi jadwal seminar proposal, hasil, dan sidang skripsi.",
    logo: "../logos/jadwal-seminar.webp",
  },
};

const HIDDEN_SLUGS = new Set(["app-resiskom-testing"]);

const FORCED_OFFLINE_SLUGS = new Set([
  "layanan-resiskom",
  "faq-resiskom",
  "jadwal-seminar-resiskom",
]);

function applySiteOverrides(site) {
  if (FORCED_OFFLINE_SLUGS.has(site.slug)) {
    return {
      ...site,
      status: "down",
      time: null,
      uptime: null,
    };
  }
  return site;
}

const elements = {
  bgCanvas: document.getElementById("bg-canvas"),
  pulseCanvas: document.getElementById("pulse-canvas"),
  overallPill: document.getElementById("overall-pill"),
  overallText: document.getElementById("overall-text"),
  lastUpdated: document.getElementById("last-updated"),
  statTotal: document.getElementById("stat-total"),
  statUp: document.getElementById("stat-up"),
  appsGrid: document.getElementById("apps-grid"),
};

let currentHealthState = "loading";
let signalWidgets = [];
let lastSummaryRaw = null;

function normalizeStatus(status) {
  const value = String(status || "").toLowerCase();
  if (value === "up") return "up";
  if (value === "degraded") return "degraded";
  return "down";
}

function getStatusLabel(status) {
  if (status === "up") return "ONLINE";
  if (status === "degraded") return "DEGRADED";
  return "OFFLINE";
}

function formatDateTime(date = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function createFallbackSvg() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("class", "app-logo-fallback");
  svg.setAttribute("aria-hidden", "true");

  const rect = document.createElementNS(svgNS, "rect");
  rect.setAttribute("x", "3");
  rect.setAttribute("y", "4");
  rect.setAttribute("width", "18");
  rect.setAttribute("height", "12");
  rect.setAttribute("rx", "2");
  rect.setAttribute("stroke", "currentColor");
  rect.setAttribute("stroke-width", "1.7");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", "M8 20h8M12 16v4M7 10h2l1.5-2.5L13 12l1.5-2H17");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.7");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");

  svg.append(rect, path);
  return svg;
}

function drawSignalCanvas(canvas, status, responseTime, tick = 0) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  let activeBars = 0;
  let activeColor = "#f43f5e";

  if (status === "up") {
    activeColor = "#22c55e";
    if (responseTime <= 400) activeBars = 5;
    else if (responseTime <= 900) activeBars = 4;
    else if (responseTime <= 1800) activeBars = 3;
    else activeBars = 2;
  } else if (status === "degraded") {
    activeColor = "#f59e0b";
    activeBars = 2;
  } else {
    activeBars = 1;
  }

  const totalBars = 5;
  const gap = 3;
  const barW = 4;

  for (let i = 0; i < totalBars; i += 1) {
    const wave = REDUCED_MOTION ? 0 : Math.sin(tick * 0.08 + i * 0.9) * 1.4;
    const baseH = 5 + i * 3;
    const barH = Math.max(3, Math.min(h - 1, baseH + (i < activeBars ? wave : 0)));
    const x = i * (barW + gap);
    const y = h - barH;
    ctx.fillStyle = i < activeBars ? activeColor : "rgba(127, 149, 176, 0.22)";
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 1.5);
    ctx.fill();
  }
}

function createAppCard(site, index) {
  const status = normalizeStatus(site.status);
  const meta = APP_META[site.slug] || {
    desc: "Aplikasi dan layanan jaringan Rekayasa Sistem Komputer.",
    logo: null,
  };

  const card = document.createElement("a");
  card.className = `app-card is-${status}`;
  card.style.setProperty("--card-index", String(index));
  card.href = site.url || "#";
  card.target = "_blank";
  card.rel = "noopener noreferrer";

  const head = document.createElement("div");
  head.className = "app-card-head";

  const logoWrap = document.createElement("div");
  logoWrap.className = "app-logo-wrap";

  if (meta.logo) {
    const img = document.createElement("img");
    img.className = "app-logo-img";
    img.src = meta.logo;
    img.alt = `Logo ${site.name || site.slug}`;
    img.loading = "lazy";
    img.addEventListener("error", () => {
      logoWrap.replaceChildren(createFallbackSvg());
    });
    logoWrap.append(img);
  } else {
    logoWrap.append(createFallbackSvg());
  }

  const badge = document.createElement("span");
  badge.className = `app-status-badge is-${status}`;

  const dot = document.createElement("span");
  dot.className = "badge-dot";
  dot.setAttribute("aria-hidden", "true");

  const statusText = document.createElement("span");
  statusText.textContent = getStatusLabel(status);
  badge.append(dot, statusText);

  head.append(logoWrap, badge);

  const body = document.createElement("div");
  body.className = "app-body";

  const title = document.createElement("h3");
  title.className = "app-title";
  title.textContent = meta.name || site.name || site.slug || "Aplikasi";

  const desc = document.createElement("p");
  desc.className = "app-desc";
  desc.textContent = meta.desc;

  const domain = document.createElement("p");
  domain.className = "app-domain";
  domain.textContent = String(site.url || "").replace(/^https?:\/\//, "");

  body.append(title, desc, domain);

  const footer = document.createElement("div");
  footer.className = "app-footer";

  const metrics = document.createElement("div");
  metrics.className = "app-metrics";

  const latencyItem = document.createElement("div");
  latencyItem.className = "metric-item has-tip";
  latencyItem.dataset.tip = "Waktu rata-rata server merespons permintaan HTTP saat dicek oleh monitor (semakin kecil semakin cepat).";
  const latK = document.createElement("span");
  latK.className = "metric-k";
  latK.textContent = "RESPON";
  const latV = document.createElement("span");
  latV.className = "metric-v";
  latV.textContent = typeof site.time === "number" && site.time > 0 ? `${Math.round(site.time)}ms` : "—";
  latencyItem.append(latK, latV);

  const uptimeItem = document.createElement("div");
  uptimeItem.className = "metric-item has-tip";
  uptimeItem.dataset.tip = "Persentase ketersediaan layanan yang berhasil merespons permintaan HTTP tanpa gangguan.";
  const upK = document.createElement("span");
  upK.className = "metric-k";
  upK.textContent = "UPTIME";
  const upV = document.createElement("span");
  upV.className = "metric-v";
  upV.textContent = site.uptime || "—";
  uptimeItem.append(upK, upV);

  metrics.append(latencyItem, uptimeItem);

  const signalCanvas = document.createElement("canvas");
  signalCanvas.className = "card-signal";
  signalCanvas.width = 34;
  signalCanvas.height = 18;
  signalCanvas.setAttribute("aria-hidden", "true");
  const responseMs = Number(site.time || 0);
  drawSignalCanvas(signalCanvas, status, responseMs, 0);
  signalWidgets.push({ canvas: signalCanvas, status, responseMs });

  const openHint = document.createElement("span");
  openHint.className = "open-hint";
  openHint.textContent = "Buka ↗";

  footer.append(metrics, signalCanvas, openHint);

  card.append(head, body, footer);
  return card;
}

function updateSummary(sites) {
  const total = sites.length;
  const upCount = sites.filter((s) => normalizeStatus(s.status) === "up").length;
  const downCount = total - upCount;

  elements.statTotal.textContent = String(total);
  elements.statUp.textContent = String(upCount);

  elements.overallPill.classList.remove("is-loading", "is-up", "is-down", "is-degraded");

  if (total === 0) {
    currentHealthState = "degraded";
    elements.overallPill.classList.add("is-degraded");
    elements.overallText.textContent = "BELUM ADA DATA";
  } else if (downCount === 0) {
    currentHealthState = "up";
    elements.overallPill.classList.add("is-up");
    elements.overallText.textContent = "OPERASIONAL";
  } else {
    currentHealthState = "down";
    elements.overallPill.classList.add("is-down");
    elements.overallText.textContent = `${downCount} OFFLINE`;
  }
}

async function fetchUpptimeTimestamp() {
  try {
    const res = await fetch(`${LAST_UPDATED_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const payload = await res.json();
      if (payload?.updatedAt) {
        elements.lastUpdated.textContent = formatDateTime(new Date(payload.updatedAt));
        return;
      }
    }

    const commitRes = await fetch(COMMIT_URL, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!commitRes.ok) {
      throw new Error(`HTTP ${commitRes.status}`);
    }

    const commits = await commitRes.json();
    const isoDate = commits?.[0]?.commit?.committer?.date;
    if (isoDate) {
      elements.lastUpdated.textContent = formatDateTime(new Date(isoDate));
    }
  } catch {
    if (elements.lastUpdated.textContent === "Menghubungkan...") {
      elements.lastUpdated.textContent = "Tidak tersedia";
    }
  }
}

async function fetchStatus() {
  try {
    const response = await fetch(`${SUMMARY_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const rawText = await response.text();
    const data = JSON.parse(rawText);
    if (!Array.isArray(data)) {
      throw new Error("Format JSON tidak valid");
    }

    lastSummaryRaw = rawText;
    fetchUpptimeTimestamp();

    const visibleSites = data
      .filter((site) => !HIDDEN_SLUGS.has(site.slug))
      .map(applySiteOverrides);
    updateSummary(visibleSites);
    signalWidgets = [];

    const fragment = document.createDocumentFragment();
    visibleSites.forEach((site, index) => {
      fragment.append(createAppCard(site, index));
    });
    elements.appsGrid.replaceChildren(fragment);
  } catch (error) {
    currentHealthState = "degraded";
    elements.overallPill.classList.remove("is-loading", "is-up", "is-down");
    elements.overallPill.classList.add("is-degraded");
    elements.overallText.textContent = "KONEKSI GAGAL";
    elements.lastUpdated.textContent = `Error: ${error.message}`;

    if (elements.appsGrid.children.length === 0 || elements.appsGrid.querySelector(".loading-panel")) {
      const panel = document.createElement("div");
      panel.className = "loading-panel";
      panel.textContent = `Gagal memuat summary.json (${error.message}). Pastikan workflow Upptime sudah berjalan.`;
      elements.appsGrid.replaceChildren(panel);
    }
  }
}

function initBackgroundCanvas() {
  const canvas = elements.bgCanvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let nodes = [];
  let packets = [];
  let pulses = [];
  const pointer = { x: -9999, y: -9999 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(56, Math.max(24, Math.floor((width * height) / 26000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      r: 1.5 + Math.random() * 1.5,
    }));
    packets = [];
    pulses = [];
  }

  function drawGrid() {
    const step = 48;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  function renderFrame() {
    ctx.clearRect(0, 0, width, height);
    drawGrid();

    if (!REDUCED_MOTION && nodes.length > 1) {
      if (packets.length < 18 && Math.random() < 0.14) {
        const a = Math.floor(Math.random() * nodes.length);
        const b = Math.floor(Math.random() * nodes.length);
        if (a !== b && Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y) < 180) {
          packets.push({ from: a, to: b, t: 0, speed: 0.015 + Math.random() * 0.02 });
        }
      }
      if (pulses.length < 5 && Math.random() < 0.03) {
        const n = nodes[Math.floor(Math.random() * nodes.length)];
        pulses.push({ x: n.x, y: n.y, r: 2, alpha: 0.45 });
      }
    }

    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      if (!REDUCED_MOTION) {
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > width) a.vx *= -1;
        if (a.y < 0 || a.y > height) a.vy *= -1;
      }

      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 155) {
          const alpha = (1 - dist / 155) * 0.24;
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      const pDist = Math.hypot(a.x - pointer.x, a.y - pointer.y);
      if (pDist < 185) {
        const alpha = (1 - pDist / 185) * 0.48;
        ctx.strokeStyle = `rgba(34, 197, 94, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = packets.length - 1; i >= 0; i -= 1) {
      const p = packets[i];
      const n1 = nodes[p.from];
      const n2 = nodes[p.to];
      p.t += p.speed;
      if (p.t >= 1 || !n1 || !n2) {
        packets.splice(i, 1);
        continue;
      }
      const px = n1.x + (n2.x - n1.x) * p.t;
      const py = n1.y + (n2.y - n1.y) * p.t;
      ctx.fillStyle = "#38bdf8";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    for (let i = pulses.length - 1; i >= 0; i -= 1) {
      const ring = pulses[i];
      ring.r += 0.9;
      ring.alpha *= 0.965;
      if (ring.alpha < 0.02) {
        pulses.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(56, 189, 248, ${ring.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!REDUCED_MOTION) {
      requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  resize();
  renderFrame();
}

function initPulseCanvas() {
  const canvas = elements.pulseCanvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let phase = 0;
  let scanX = 0;
  let tick = 0;

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const color =
      currentHealthState === "up"
        ? "#22c55e"
        : currentHealthState === "down"
          ? "#f43f5e"
          : "#38bdf8";

    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x += 2) {
      const y = h / 2 + Math.cos((x / w) * Math.PI * 3 - phase * 0.7) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let x = 0; x < w; x += 2) {
      const t = (x / w) * Math.PI * 4 + phase;
      const envelope = Math.sin((x / w) * Math.PI);
      const y = h / 2 + Math.sin(t) * Math.cos(t * 0.5) * 9.5 * envelope;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (!REDUCED_MOTION) {
      ctx.strokeStyle = "rgba(230, 241, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(scanX, 0);
      ctx.lineTo(scanX, h);
      ctx.stroke();

      scanX = (scanX + 1.4) % w;
      phase += 0.085;
      tick += 1;

      if (tick % 3 === 0) {
        for (const wgt of signalWidgets) {
          drawSignalCanvas(wgt.canvas, wgt.status, wgt.responseMs, tick);
        }
      }

      requestAnimationFrame(draw);
    }
  }

  draw();
}

initBackgroundCanvas();
initPulseCanvas();
fetchStatus();
setInterval(fetchStatus, AUTO_REFRESH_MS);
