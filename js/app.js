/* ==========================================================================
   LÓGICA PRINCIPAL DE WILL COMICS
   ========================================================================== */
const appState = {
  products: [],
  filtered: [],
  carousel: [],
  carouselIndex: 0,
  carouselTimer: null
};

let toastTimeout = null;
function showToast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2600);
}

/* --- MARCA Y FOOTER --- */
function renderBranding() {
  document.title = `${CONFIG.STORE_NAME} | Tienda de Cómics y Coleccionables`;

  if (CONFIG.LOGO_URL) {
    document.getElementById('brandContainer').innerHTML = `
      <img class="brand-logo" src="${formatDriveImage(CONFIG.LOGO_URL, 'w400')}" alt="${escapeHtml(CONFIG.STORE_NAME)}" />
      <span class="brand-fallback">${escapeHtml(CONFIG.STORE_NAME.toUpperCase())}</span>
    `;
  }

  document.getElementById('footerLinks').innerHTML = `
    <a href="${CONFIG.FACEBOOK_URL}" target="_blank" rel="noopener">Facebook</a>
    <a href="https://wa.me/${CONFIG.WHATSAPP_NUMBER}" target="_blank" rel="noopener">WhatsApp</a>
    <a href="mailto:${CONFIG.EMAIL_ADDRESS}">Correo</a>
  `;
}

/* --- CARRETE DE NOVEDADES --- */
function renderCarousel() {
  const track = document.getElementById('carouselTrack');
  const dots = document.getElementById('carouselDots');

  if (!appState.carousel.length) {
    document.getElementById('novedades').style.display = 'none';
    return;
  }

  track.innerHTML = appState.carousel.map(slide => {
    const imgUrl = formatDriveImage(slide.Link_Imagen, 'w1200');
    const isOffer = String(slide.Etiqueta).toUpperCase().includes('OFERTA');
    return `
      <div
        class="carousel-slide"
        style="background-image: url('${imgUrl}')"
        data-product-id="${escapeHtml(slide.ID_Producto)}"
      >
        <div class="carousel-caption">
          ${slide.Etiqueta ? `<span class="carousel-tag ${isOffer ? 'tag-oferta' : ''}">${escapeHtml(slide.Etiqueta)}</span>` : ''}
          <h2>${escapeHtml(slide.Titulo)}</h2>
          <p>${escapeHtml(slide.Subtitulo)}</p>
        </div>
      </div>
    `;
  }).join('');

  dots.innerHTML = appState.carousel.map((_, idx) => `
    <button class="carousel-dot ${idx === 0 ? 'active' : ''}" data-slide="${idx}" aria-label="Ir al slide ${idx + 1}"></button>
  `).join('');

  startCarouselAutoplay();
}

function goToSlide(index) {
  const total = appState.carousel.length;
  if (!total) return;
  appState.carouselIndex = (index + total) % total;
  document.getElementById('carouselTrack').style.transform = `translateX(-${appState.carouselIndex * 100}%)`;
  document.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === appState.carouselIndex);
  });
}

function startCarouselAutoplay() {
  clearInterval(appState.carouselTimer);
  if (appState.carousel.length > 1) {
    appState.carouselTimer = setInterval(() => goToSlide(appState.carouselIndex + 1), 5500);
  }
}

/* --- FILTROS Y GRILLA --- */
function populateSelect(selectId, field, defaultLabel) {
  const select = document.getElementById(selectId);
  const values = [...new Set(appState.products.map(p => p[field]).filter(Boolean))].sort();
  select.innerHTML = `<option value="">${defaultLabel}</option>` +
    values.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join('');
}

function applyFilters() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const category = document.getElementById('categoryFilter').value;
  const publisher = document.getElementById('publisherFilter').value;
  const offersOnly = document.getElementById('offersOnlyFilter').checked;

  appState.filtered = appState.products.filter(item => {
    const matchesQuery = !query || [
      item.Titulo, item.Editorial, item.Categoria, item.Numero, item.Sinopsis
    ].some(v => String(v || '').toLowerCase().includes(query));

    const matchesCat = !category || item.Categoria === category;
    const matchesPub = !publisher || item.Editorial === publisher;
    const matchesOffer = !offersOnly || Boolean(item.Precio_Oferta);

    return matchesQuery && matchesCat && matchesPub && matchesOffer;
  });

  const hasFilters = Boolean(query || category || publisher || offersOnly);
  document.getElementById('resetFiltersBtn').style.display = hasFilters ? 'inline' : 'none';
  document.getElementById('resultsCount').textContent =
    `${appState.filtered.length} ${appState.filtered.length === 1 ? 'producto' : 'productos'}`;

  renderGrid();
}

function renderGrid() {
  const grid = document.getElementById('productGrid');
  if (!appState.filtered.length) {
    grid.innerHTML = '<div class="state-box">No encontramos cómics con esos filtros.</div>';
    return;
  }

  grid.innerHTML = appState.filtered.map(item => {
    const imgUrl = formatDriveImage(item.Link_Imagen);
    const hasOffer = Boolean(item.Precio_Oferta && item.Precio_Oferta < item.Precio);
    const discountPct = hasOffer ? Math.round((1 - item.Precio_Oferta / item.Precio) * 100) : 0;
    const safeId = escapeHtml(item.ID);

    return `
      <article class="card">
        <div class="card-cover-wrap" data-action="detail" data-id="${safeId}">
          <img
            class="card-cover"
            src="${imgUrl}"
            alt="${escapeHtml(item.Titulo)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
          />
          ${item.Condicion ? `<span class="card-tag">${escapeHtml(item.Condicion)}</span>` : ''}
          ${hasOffer ? `<span class="discount-badge">-${discountPct}%</span>` : ''}
        </div>

        <div class="card-body">
          <div class="card-meta">
            ${escapeHtml(item.Editorial || '')}${item.Numero ? ` · ${escapeHtml(item.Numero)}` : ''}
          </div>
          <h3 class="card-title" data-action="detail" data-id="${safeId}">
            ${escapeHtml(item.Titulo)}
          </h3>

          <div class="price-block">
            ${hasOffer
              ? `<span class="price-current is-offer">${formatPrice(item.Precio_Oferta)}</span>
                 <span class="price-old">${formatPrice(item.Precio)}</span>`
              : `<span class="price-current">${formatPrice(item.Precio)}</span>`
            }
          </div>

          <div class="card-actions">
            <button class="btn btn-primary" data-action="add" data-id="${safeId}">
              Agregar al carrito
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

/* --- MODAL DE DETALLE CON GALERÍA DE IMÁGENES --- */
function openProductModal(id) {
  const item = appState.products.find(p => String(p.ID) === String(id));
  if (!item) return;

  const images = (item.Imagenes && item.Imagenes.length)
    ? item.Imagenes.map(url => formatDriveImage(url, 'w800'))
    : [formatDriveImage(item.Link_Imagen, 'w800')];

  const hasOffer = Boolean(item.Precio_Oferta && item.Precio_Oferta < item.Precio);

  document.getElementById('modalTitle').textContent = item.Titulo;
  document.getElementById('modalContent').innerHTML = `
    <div>
      <img
        id="modalMainImg"
        class="gallery-main"
        src="${images[0]}"
        alt="${escapeHtml(item.Titulo)}"
        onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
      />
      ${images.length > 1 ? `
        <div class="gallery-thumbs">
          ${images.map((src, idx) => `
            <img
              class="gallery-thumb ${idx === 0 ? 'active' : ''}"
              src="${src}"
              data-thumb-src="${src}"
              alt="Vista ${idx + 1}"
              onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
            />
          `).join('')}
        </div>
      ` : ''}
    </div>

    <div>
      <div class="price-block" style="margin-top:0;padding-top:0;margin-bottom:0.5rem;">
        ${hasOffer
          ? `<span class="price-current is-offer" style="font-size:1.5rem;">${formatPrice(item.Precio_Oferta)}</span>
             <span class="price-old" style="font-size:1rem;">${formatPrice(item.Precio)}</span>`
          : `<span class="price-current" style="font-size:1.5rem;">${formatPrice(item.Precio)}</span>`
        }
        <small style="color:var(--color-text-muted);font-weight:700;">${CONFIG.CURRENCY_CODE}</small>
      </div>

      <ul class="specs-list">
        <li><span>Editorial</span>${escapeHtml(item.Editorial || '-')}</li>
        <li><span>Categoría</span>${escapeHtml(item.Categoria || '-')}</li>
        <li><span>Número / Tomo</span>${escapeHtml(item.Numero || '-')}</li>
        <li><span>Idioma</span>${escapeHtml(item.Idioma || '-')}</li>
        <li><span>Condición</span>${escapeHtml(item.Condicion || '-')}</li>
        <li><span>Disponibles</span>${item.Stock > 0 ? item.Stock : 'Consultar'}</li>
      </ul>

      <p style="font-size:0.92rem;color:var(--color-text-muted);margin-bottom:1.1rem;">
        ${escapeHtml(item.Sinopsis || 'Sin sinopsis disponible.')}
      </p>

      <button class="btn btn-primary" data-action="add-from-modal" data-id="${escapeHtml(item.ID)}">
        Agregar al carrito
      </button>
    </div>
  `;

  document.getElementById('overlay').classList.add('open');
  document.getElementById('productModal').classList.add('open');
}

function closeAllOverlays() {
  document.getElementById('overlay').classList.remove('open');
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('productModal').classList.remove('open');
}

/* --- EVENTOS --- */
function bindEvents() {
  document.getElementById('searchInput').addEventListener('input', applyFilters);
  document.getElementById('categoryFilter').addEventListener('change', applyFilters);
  document.getElementById('publisherFilter').addEventListener('change', applyFilters);
  document.getElementById('offersOnlyFilter').addEventListener('change', applyFilters);

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('categoryFilter').value = '';
    document.getElementById('publisherFilter').value = '';
    document.getElementById('offersOnlyFilter').checked = false;
    applyFilters();
  });

  document.getElementById('carouselPrev').addEventListener('click', () => {
    goToSlide(appState.carouselIndex - 1);
    startCarouselAutoplay();
  });
  document.getElementById('carouselNext').addEventListener('click', () => {
    goToSlide(appState.carouselIndex + 1);
    startCarouselAutoplay();
  });
  document.getElementById('carouselDots').addEventListener('click', e => {
    const dot = e.target.closest('.carousel-dot');
    if (dot) {
      goToSlide(Number(dot.dataset.slide));
      startCarouselAutoplay();
    }
  });
  document.getElementById('carouselTrack').addEventListener('click', e => {
    const slide = e.target.closest('.carousel-slide');
    if (slide && slide.dataset.productId) {
      openProductModal(slide.dataset.productId);
    }
  });

  document.getElementById('productGrid').addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const { action, id } = target.dataset;
    const product = appState.products.find(p => String(p.ID) === String(id));
    if (action === 'add' && product) Cart.add(product);
    if (action === 'detail') openProductModal(id);
  });

  document.getElementById('modalContent').addEventListener('click', e => {
    const thumb = e.target.closest('.gallery-thumb');
    if (thumb) {
      document.getElementById('modalMainImg').src = thumb.dataset.thumbSrc;
      document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      return;
    }

    const addBtn = e.target.closest('[data-action="add-from-modal"]');
    if (addBtn) {
      const product = appState.products.find(p => String(p.ID) === String(addBtn.dataset.id));
      if (product) {
        Cart.add(product);
        closeAllOverlays();
        document.getElementById('overlay').classList.add('open');
        document.getElementById('cartDrawer').classList.add('open');
      }
    }
  });

  document.getElementById('cartItems').addEventListener('click', e => {
    const btn = e.target.closest('[data-cart-action]');
    if (!btn) return;
    const { cartAction, id } = btn.dataset;
    if (cartAction === 'inc') Cart.updateQty(id, 1);
    if (cartAction === 'dec') Cart.updateQty(id, -1);
    if (cartAction === 'remove') Cart.updateQty(id, -9999);
  });

  document.getElementById('openCartBtn').addEventListener('click', () => {
    document.getElementById('overlay').classList.add('open');
    document.getElementById('cartDrawer').classList.add('open');
  });
  document.getElementById('closeCartBtn').addEventListener('click', closeAllOverlays);
  document.getElementById('closeModalBtn').addEventListener('click', closeAllOverlays);
  document.getElementById('overlay').addEventListener('click', closeAllOverlays);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllOverlays(); });

  document.getElementById('checkoutWhatsApp').addEventListener('click', () => Cart.checkoutWhatsApp());
  document.getElementById('checkoutFacebook').addEventListener('click', () => Cart.checkoutFacebook());
  document.getElementById('checkoutEmail').addEventListener('click', () => Cart.checkoutEmail());
  document.getElementById('clearCartBtn').addEventListener('click', () => Cart.clear());
}

/* --- INICIALIZACIÓN --- */
async function initApp() {
  renderBranding();
  Cart.init();
  bindEvents();

  try {
    const data = await fetchStoreData();
    appState.products = data.products;
    appState.carousel = data.carousel;

    renderCarousel();
    populateSelect('categoryFilter', 'Categoria', 'Todas las categorías');
    populateSelect('publisherFilter', 'Editorial', 'Todas las editoriales');
    applyFilters();
  } catch (err) {
    console.error(err);
    document.getElementById('productGrid').innerHTML = `
      <div class="state-box">
        No se pudo conectar con Google Sheets.<br/>
        Verifica que tu Apps Script esté publicado como "Cualquier persona".
      </div>`;
    document.getElementById('resultsCount').textContent = 'Error de conexión';
  }
}

initApp();
