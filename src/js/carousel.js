/**
 * Carruseles de vestidos - CELINA VESTIDOS
 * -----------------------------------------
 * Este script busca todos los elementos con [data-carousel-category],
 * toma los datos de la categoría correspondiente desde window.vestidosData
 * (definido en vestidos-data.js), renderiza las cards con un template string,
 * y agrega la lógica de carrusel: flechas prev/next, dots, swipe táctil y
 * recálculo responsive (4 cards por vista en desktop, 2 en mobile).
 */

(function () {
  'use strict';

  // Orden lógico de talles para mostrar siempre en el mismo orden dentro de cada carrusel.
  const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];

  /**
   * Un vestido "tiene" imagen secundaria sólo si la clave imagenSecundaria
   * viene presente en el JSON con un valor no vacío. Si el vestido no tiene
   * una segunda foto, simplemente no se incluye esa clave en vestidos-data.js
   * (o se deja como "" / null) y acá se detecta para no intentar mostrarla.
   */
  function tieneImagenSecundaria(item) {
    return typeof item.imagenSecundaria === 'string' && item.imagenSecundaria.trim().length > 0;
  }

  /**
   * Devuelve cuántas cards se muestran por "página" del carrusel según el ancho de pantalla.
   * Coincide con el grid original: grid-cols-2 (mobile) / md:grid-cols-4 (desktop).
   */
  function getItemsPerView() {
    return window.innerWidth >= 768 ? 4 : 2;
  }

  /**
   * Renderiza los swatches de color de un vestido.
   * colorHex puede ser un string único o un array de hex.
   * nombreColor puede venir como "Azul / Nude" -> se separa por "/" para
   * asociar cada nombre con su hex correspondiente, en el mismo orden.
   */
  function renderSwatches(item) {
    const hexes = Array.isArray(item.colorHex) ? item.colorHex : [item.colorHex];
    const nombres = String(item.nombreColor || '')
      .split('/')
      .map((n) => n.trim())
      .filter(Boolean);

    return hexes
      .map((hex, i) => {
        const nombre = nombres[i] || nombres[0] || item.nombreColor || '';
        return `
          <div class="relative swatch-container group/swatch cursor-pointer">
            <div class="w-4 h-4 rounded-full border border-outline/20" style="background-color:${hex};"></div>
            <span class="swatch-tooltip absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-on-surface text-surface text-[10px] uppercase tracking-tighter opacity-0 transition-all duration-300 pointer-events-none whitespace-nowrap">${nombre}</span>
          </div>`;
      })
      .join('');
  }

  /**
   * Renderiza únicamente los talles que el vestido efectivamente tiene en
   * "tallasDisponibles" (sin mostrar casilleros vacíos/deshabilitados para
   * los talles que no aplican a ese vestido en particular).
   */
  function renderTallas(item) {
    // Dedupe (por si el JSON trae talles repetidos) y ordena según SIZE_ORDER.
    const propias = new Set(item.tallasDisponibles || []);
    const tallas = SIZE_ORDER.filter((s) => propias.has(s));

    return tallas
      .map((talla) => {
        const clases =
          'w-8 h-8 flex items-center justify-center border border-on-surface text-[11px] font-bold';
        return `<span class="${clases}">${talla}</span>`;
      })
      .join('');
  }

  /**
   * Template string principal: arma el markup de una card de producto
   * a partir de un objeto del JSON.
   */
  function renderCard(item) {
    const conSecundaria = tieneImagenSecundaria(item);

    const secundariaMarkup = conSecundaria
      ? `<img alt="${item.nombreVestido} Alternate" loading="lazy"
            class="secondary-img absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            src="${item.imagenSecundaria}">`
      : '';

    return `
      <div class="carousel-card product-card group cursor-pointer flex flex-col gap-4 px-2 box-border">
        <div class="image-frame relative aspect-[3/4] overflow-hidden bg-surface-container">
          <img alt="${item.nombreVestido}" loading="lazy"
            class="primary-img absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            src="${item.imagenPrincipal}">
          ${secundariaMarkup}
        </div>
        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <h3 class="font-body-md text-body-md uppercase tracking-tight text-on-surface">${item.nombreVestido}</h3>
            <div class="flex gap-2 items-center">
              ${renderSwatches(item)}
            </div>
          </div>
          <div class="flex gap-2 flex-wrap">
            ${renderTallas(item)}
          </div>
          <a href="${item.mensajeWhatsapp}" target="_blank" rel="noopener"
            class="bg-on-surface text-surface py-2 px-4 text-label-sm uppercase tracking-widest hover:bg-primary transition-colors flex items-center justify-center gap-2">
            Consultar WhatsApp
          </a>
        </div>
      </div>`;
  }

  /**
   * Inicializa un carrusel individual: renderiza las cards, calcula el ancho
   * de cada una según itemsPerView, arma los dots y conecta los eventos.
   */
  function setupCarousel(wrapperSection) {
    const carouselEl = wrapperSection.querySelector('[data-carousel-category]');
    const category = carouselEl.dataset.carouselCategory;
    const items = (window.vestidosData && window.vestidosData[category]) || [];

    if (!items.length) {
      console.warn(`No se encontraron vestidos para la categoría "${category}"`);
      return;
    }

    const track = carouselEl.querySelector('.carousel-track');
    track.innerHTML = items.map((item) => renderCard(item)).join('');

    const prevBtn = wrapperSection.querySelector('.carousel-prev');
    const nextBtn = wrapperSection.querySelector('.carousel-next');
    const dotsContainer = wrapperSection.querySelector('.carousel-dots');
    const cards = Array.from(track.children);

    let itemsPerView = getItemsPerView();
    let totalPages = Math.max(1, Math.ceil(items.length / itemsPerView));
    let currentPage = 0;

    function applyCardWidths() {
      itemsPerView = getItemsPerView();
      totalPages = Math.max(1, Math.ceil(items.length / itemsPerView));
      if (currentPage > totalPages - 1) currentPage = totalPages - 1;
      const widthPct = 100 / itemsPerView;
      cards.forEach((card) => {
        card.style.flex = `0 0 ${widthPct}%`;
        card.style.maxWidth = `${widthPct}%`;
      });
    }

    function renderDots() {
      dotsContainer.innerHTML = '';
      // Si sólo hay una página, no mostramos dots.
      if (totalPages <= 1) return;
      for (let i = 0; i < totalPages; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Ir a la página ${i + 1}`);
        dot.className = dotClasses(i === currentPage);
        dot.addEventListener('click', () => goToPage(i));
        dotsContainer.appendChild(dot);
      }
    }

    function dotClasses(active) {
      return (
        'h-2 rounded-full transition-all duration-300 ' +
        (active ? 'w-6 bg-on-surface' : 'w-2 bg-outline-variant hover:bg-on-surface/50')
      );
    }

    function updateDots() {
      Array.from(dotsContainer.children).forEach((dot, i) => {
        dot.className = dotClasses(i === currentPage);
      });
    }

    // Las flechas quedan siempre habilitadas: el carrusel es circular
    // (al llegar al final, "next" vuelve a la primera página y viceversa).
    function updateArrows() {
      prevBtn.disabled = false;
      nextBtn.disabled = false;
      prevBtn.classList.remove('opacity-30', 'cursor-not-allowed');
      nextBtn.classList.remove('opacity-30', 'cursor-not-allowed');
    }

    function goToPage(page, animate = true) {
      currentPage = Math.max(0, Math.min(page, totalPages - 1));
      // Importante: usamos píxeles (basados en el ancho visible del carrusel)
      // en lugar de porcentaje, porque un % en translateX es relativo al
      // ancho total del track (que es más largo que el contenedor), no al
      // ancho de una sola "página".
      const pageWidth = carouselEl.clientWidth;
      track.style.transition = animate ? 'transform 0.5s ease' : 'none';
      track.style.transform = `translateX(-${currentPage * pageWidth}px)`;
      updateDots();
      updateArrows();
    }

    function layout() {
      applyCardWidths();
      renderDots();
      goToPage(currentPage, false);
    }

    // Navegación circular: si estás en la última página y avanzás, volvés a
    // la primera ("da la vuelta"); si estás en la primera y retrocedés,
    // saltás a la última.
    prevBtn.addEventListener('click', () => {
      const destino = currentPage <= 0 ? totalPages - 1 : currentPage - 1;
      goToPage(destino);
    });
    nextBtn.addEventListener('click', () => {
      const destino = currentPage >= totalPages - 1 ? 0 : currentPage + 1;
      goToPage(destino);
    });

    // Swipe táctil para mobile.
    let touchStartX = 0;
    track.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.touches[0].clientX;
      },
      { passive: true }
    );
    track.addEventListener(
      'touchend',
      (e) => {
        const diff = touchStartX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) {
          const avanza = diff > 0;
          const destino = avanza
            ? (currentPage >= totalPages - 1 ? 0 : currentPage + 1)
            : (currentPage <= 0 ? totalPages - 1 : currentPage - 1);
          goToPage(destino);
        }
      },
      { passive: true }
    );

    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(layout, 150);
    });

    layout();
  }

  function initAll() {
    document.querySelectorAll('[data-carousel-category]').forEach((carouselEl) => {
      // El wrapper (section .relative) contiene el carrusel + flechas + dots.
      const wrapperSection = carouselEl.closest('.relative') || carouselEl.parentElement;
      setupCarousel(wrapperSection);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
