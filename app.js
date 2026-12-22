const SUMMARY_URL =
  "https://raw.githubusercontent.com/filzabuana/upptime/main/history/summary.json";

const APP_META = {
  "resiskom-fmipa-untan": {
    desc: "Website resmi Jurusan Rekayasa Sistem Komputer FMIPA Untan.",
    icon: "globe",
    logo: "./logos/resiskom-untan.webp",
    logoLight: true,
  },
  "lab-resiskom": {
    desc: "Portal laboratorium praktikum, perangkat keras, dan riset IoT.",
    icon: "cpu",
    logo: "./logos/lab-resiskom.png",
    logoDark: true,
  },
  "layanan-resiskom": {
    desc: "Pusat layanan administrasi, surat, dan kebutuhan akademik mahasiswa.",
    icon: "file-text",
    logo: "./logos/layanan-resiskom.webp",
    logoLight: true,
  },
  "faq-resiskom": {
    desc: "Pusat informasi, panduan, dan pertanyaan yang sering diajukan.",
    icon: "help-circle",
    logo: "./logos/faq-resiskom.webp",
    logoLight: true,
  },
  "simta-untan": {
    name: "SIMTA+",
    desc: "Sistem Informasi Manajemen Tugas Akhir mahasiswa Untan.",
    icon: "graduation-cap",
    logo: "./logos/simta.svg",
  },
  "jadwal-seminar-resiskom": {
    desc: "Informasi jadwal seminar proposal, hasil, dan sidang skripsi.",
    icon: "calendar",
    logo: "./logos/jadwal-seminar.webp",
    logoLight: true,
  },
};

const HIDDEN_SLUGS = new Set(["app-resiskom-testing"]);

const FORCED_OFFLINE_SLUGS = new Set([
  "layanan-resiskom",
  "faq-resiskom",
  "jadwal-seminar-resiskom",
]);

const FALLBACK_SITES = [
  { name: "Resiskom FMIPA Untan", url: "https://resiskom.fmipa.untan.ac.id", slug: "resiskom-fmipa-untan", status: "unknown" },
  { name: "Lab Resiskom", url: "https://lab.resiskom.id", slug: "lab-resiskom", status: "unknown" },
  { name: "Layanan Resiskom", url: "https://layanan.resiskom.id", slug: "layanan-resiskom", status: "unknown" },
  { name: "FAQ Resiskom", url: "https://faq.resiskom.id", slug: "faq-resiskom", status: "unknown" },
  { name: "SIMTA+", url: "https://simta.untan.ac.id", slug: "simta-untan", status: "unknown" },
  { name: "Jadwal Seminar Resiskom", url: "https://jadwalseminar.resiskom.id", slug: "jadwal-seminar-resiskom", status: "unknown" },
];

const ICON_PATHS = {
  globe: [
    '<circle cx="12" cy="12" r="10"/>',
    '<path d="M2 12h20"/>',
    '<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  ],
  cpu: [
    '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    '<rect x="9" y="9" width="6" height="6"/>',
    '<path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/>',
  ],
  "file-text": [
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>',
    '<polyline points="14 2 14 8 20 8"/>',
    '<line x1="16" y1="13" x2="8" y2="13"/>',
    '<line x1="16" y1="17" x2="8" y2="17"/>',
    '<line x1="10" y1="9" x2="8" y2="9"/>',
  ],
  "help-circle": [
    '<circle cx="12" cy="12" r="10"/>',
    '<path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>',
    '<line x1="12" y1="17" x2="12.01" y2="17"/>',
  ],
  "graduation-cap": [
    '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/>',
    '<path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  ],
  calendar: [
    '<rect x="3" y="4" width="18" height="18" rx="2"/>',
    '<line x1="16" y1="2" x2="16" y2="6"/>',
    '<line x1="8" y1="2" x2="8" y2="6"/>',
    '<line x1="3" y1="10" x2="21" y2="10"/>',
  ],
  flask: [
    '<path d="M9 3h6M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/>',
    '<path d="M7 15h10"/>',
  ],
};

const portalGrid = document.getElementById("portal-grid");
const summaryOnline = document.getElementById("summary-online");
const summaryOfflineWrap = document.getElementById("summary-offline-wrap");
const summaryOffline = document.getElementById("summary-offline");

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

function normalizeStatus(status) {
  const val = String(status || "").toLowerCase();
  if (val === "up") return "online";
  if (val === "degraded") return "degraded";
  if (val === "down") return "offline";
  return "unknown";
}

function getStatusLabel(status) {
  if (status === "online") return "Online";
  if (status === "degraded") return "Gangguan";
  if (status === "offline") return "Offline";
  return "Memeriksa";
}

function createIconSvg(iconName) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const shapes = ICON_PATHS[iconName] || ICON_PATHS.globe;
  svg.innerHTML = shapes.join("");
  return svg;
}

function createPortalCard(site) {
  const status = normalizeStatus(site.status);
  const meta = APP_META[site.slug] || {
    desc: "Layanan dan aplikasi Jurusan Rekayasa Sistem Komputer.",
    icon: "globe",
    logo: null,
  };

  const card = document.createElement("a");
  card.className = "portal-card";
  card.href = site.url || "#";
  card.target = "_blank";
  card.rel = "noopener noreferrer";

  const top = document.createElement("div");
  top.className = "card-top";

  const iconWrap = document.createElement("div");
  iconWrap.className = "card-icon";
  if (meta.logo) {
    if (meta.logoDark) {
      iconWrap.classList.add("has-logo-dark");
    } else if (meta.logoLight) {
      iconWrap.classList.add("has-logo-light");
    }
    const img = document.createElement("img");
    img.src = meta.logo;
    img.alt = `Ikon ${meta.name || site.name || site.slug}`;
    img.loading = "lazy";
    img.addEventListener("error", () => {
      iconWrap.classList.remove("has-logo-dark", "has-logo-light");
      iconWrap.replaceChildren(createIconSvg(meta.icon));
    });
    iconWrap.append(img);
  } else {
    iconWrap.append(createIconSvg(meta.icon));
  }

  const badge = document.createElement("span");
  badge.className = `card-status is-${status}`;
  const dot = document.createElement("span");
  dot.className = `status-dot is-${status}`;
  dot.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.textContent = getStatusLabel(status);
  badge.append(dot, label);

  top.append(iconWrap, badge);

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = meta.name || site.name || site.slug || "Layanan";

  const desc = document.createElement("p");
  desc.className = "card-desc";
  desc.textContent = meta.desc;

  body.append(title, desc);

  const footer = document.createElement("div");
  footer.className = "card-footer";

  const domain = document.createElement("span");
  domain.className = "card-domain";
  domain.textContent = String(site.url || "").replace(/^https?:\/\//, "");

  const cta = document.createElement("span");
  cta.className = "card-cta";
  cta.textContent = "Buka ↗";

  footer.append(domain, cta);
  card.append(top, body, footer);
  return card;
}

function renderSites(sites) {
  const fragment = document.createDocumentFragment();
  sites.forEach((site) => {
    fragment.append(createPortalCard(site));
  });
  portalGrid.replaceChildren(fragment);

  const onlineCount = sites.filter((s) => normalizeStatus(s.status) === "online").length;
  const offlineCount = sites.filter((s) => normalizeStatus(s.status) === "offline").length;
  const knownCount = sites.filter((s) => normalizeStatus(s.status) !== "unknown").length;

  summaryOnline.textContent = knownCount === 0 ? String(sites.length) : String(onlineCount);
  if (offlineCount > 0) {
    summaryOffline.textContent = String(offlineCount);
    summaryOfflineWrap.hidden = false;
  } else {
    summaryOfflineWrap.hidden = true;
  }
}

async function loadPortal() {
  try {
    const response = await fetch(`${SUMMARY_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Data kosong");
    }
    const visibleSites = data
      .filter((site) => !HIDDEN_SLUGS.has(site.slug))
      .map(applySiteOverrides);
    if (visibleSites.length === 0) {
      throw new Error("Data kosong");
    }
    renderSites(visibleSites);
  } catch {
    renderSites(FALLBACK_SITES.map(applySiteOverrides));
  }
}

loadPortal();
