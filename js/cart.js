/* ==========================================================================
   CARRITO DE COMPRAS + 3 MÉTODOS DE CIERRE (WhatsApp, Facebook Inbox, Correo)
   ========================================================================== */
const Cart = {
  items: [],

  init() {
    try {
      this.items = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || [];
    } catch {
      this.items = [];
    }
    this.render();
  },

  save() {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.items));
    this.render();
  },

  add(product) {
    const unitPrice = product.Precio_Oferta || product.Precio;
    const existing = this.items.find(i => String(i.ID) === String(product.ID));

    if (existing) {
      existing.qty += 1;
    } else {
      this.items.push({
        ID: product.ID,
        Titulo: product.Titulo,
        Numero: product.Numero || '',
        Precio: Number(unitPrice) || 0,
        Link_Imagen: product.Link_Imagen || '',
        qty: 1
      });
    }
    this.save();
    showToast(`Agregado: ${product.Titulo}`);
  },

  updateQty(id, delta) {
    const item = this.items.find(i => String(i.ID) === String(id));
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      this.items = this.items.filter(i => String(i.ID) !== String(id));
    }
    this.save();
  },

  clear() {
    this.items = [];
    this.save();
  },

  getTotal() {
    return this.items.reduce((sum, i) => sum + i.Precio * i.qty, 0);
  },

  buildOrderText() {
    const lines = [
      `Hola ${CONFIG.STORE_NAME}, quiero realizar el siguiente pedido:`,
      ''
    ];
    this.items.forEach(item => {
      const subtotal = item.Precio * item.qty;
      const label = item.Numero ? `${item.Titulo} (${item.Numero})` : item.Titulo;
      lines.push(`• ${item.qty}x ${label} — ${formatPrice(subtotal)}`);
    });
    lines.push('');
    lines.push(`Total estimado: ${formatPrice(this.getTotal())} ${CONFIG.CURRENCY_CODE}`);
    lines.push('¿Me confirmas disponibilidad y formas de pago/envío?');
    return lines.join('\n');
  },

  checkoutWhatsApp() {
    if (!this.items.length) return showToast('Tu carrito está vacío.');
    const text = this.buildOrderText();
    const url = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  },

  async checkoutFacebook() {
    if (!this.items.length) return showToast('Tu carrito está vacío.');
    const text = this.buildOrderText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('¡Pedido copiado! Pégalo en el chat de Facebook.');
    } catch {
      showToast('Abriendo Facebook Inbox...');
    }
    setTimeout(() => {
      window.open(CONFIG.FACEBOOK_INBOX_URL || CONFIG.FACEBOOK_URL, '_blank', 'noopener,noreferrer');
    }, 600);
  },

  checkoutEmail() {
    if (!this.items.length) return showToast('Tu carrito está vacío.');
    const subject = `Nuevo pedido - ${CONFIG.STORE_NAME}`;
    const body = this.buildOrderText();
    window.location.href = `mailto:${CONFIG.EMAIL_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  },

  render() {
    const totalItems = this.items.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById('cartCount').textContent = totalItems;
    document.getElementById('cartTotal').textContent = formatPrice(this.getTotal());

    const container = document.getElementById('cartItems');
    if (!this.items.length) {
      container.innerHTML = `
        <div class="state-box">
          <strong>¡No te rindas!</strong><br/>
          Aún no agregas cómics a tu carrito.
        </div>`;
      return;
    }

    container.innerHTML = this.items.map(item => `
      <div class="cart-item">
        <img
          class="cart-item-img"
          src="${formatDriveImage(item.Link_Imagen, 'w200')}"
          alt="${escapeHtml(item.Titulo)}"
          onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"
        />
        <div>
          <div class="cart-item-title">${escapeHtml(item.Titulo)}</div>
          <div class="cart-item-price">${formatPrice(item.Precio)} c/u</div>
          <div class="qty-controls">
            <button class="qty-btn" data-cart-action="dec" data-id="${escapeHtml(item.ID)}">-</button>
            <span>${item.qty}</span>
            <button class="qty-btn" data-cart-action="inc" data-id="${escapeHtml(item.ID)}">+</button>
          </div>
        </div>
        <button class="remove-btn" data-cart-action="remove" data-id="${escapeHtml(item.ID)}">Quitar</button>
      </div>
    `).join('');
  }
};
