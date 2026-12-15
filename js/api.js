/* ==========================================================================
   CONEXIÓN CON GOOGLE APPS SCRIPT Y UTILIDADES DE IMÁGENES
   ========================================================================== */
const FALLBACK_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">
      <rect width="400" height="600" fill="#1B65A6"/>
      <text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" fill="#F7B500" font-family="sans-serif" font-size="28" font-weight="800">WILL COMICS</text>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="14">Portada no disponible</text>
    </svg>`
  );

function formatDriveImage(url, size = 'w600') {
  if (!url || typeof url !== 'string') return FALLBACK_IMAGE;
  const cleanUrl = url.trim();
  if (!cleanUrl) return FALLBACK_IMAGE;

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/
  ];

  for (const regex of patterns) {
    const match = cleanUrl.match(regex);
    if (match && match[1]) {
      return `https://drive.google.com/thumbnail?id=${match[1]}&sz=${size}`;
    }
  }
  return cleanUrl;
}

function formatPrice(amount) {
  const num = Number(amount) || 0;
  return `${CONFIG.CURRENCY_SYMBOL}${num.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function fetchStoreData() {
  const response = await fetch(CONFIG.API_URL);
  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}`);
  }
  const data = await response.json();
  if (data.status === 'error') {
    throw new Error(data.message || 'Error en Apps Script');
  }
  return {
    products: Array.isArray(data.products) ? data.products : [],
    carousel: Array.isArray(data.carousel) ? data.carousel : []
  };
}
