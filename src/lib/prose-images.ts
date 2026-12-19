/**
 * Prose Image Enhancements (ported from MarkPage):
 * 1. Editorial Breakout — standalone large landscape/square images gently extend
 *    symmetrically beyond the prose column, respecting viewport margins,
 *    desktop TOC clearance, and natural image dimensions.
 * 2. Interactive Lightbox — click any article image to inspect it in a full-viewport
 *    overlay with click/wheel zoom, drag-to-pan, keyboard shortcuts, and gallery nav.
 */

interface LightboxCopy {
  preview: string;
  close: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  prevImage: string;
  nextImage: string;
}

const LIGHTBOX_COPY: Record<'en' | 'zh-CN' | 'zh-HK', LightboxCopy> = {
  'zh-CN': {
    preview: '放大预览图片',
    close: '关闭预览 (Esc)',
    zoomIn: '放大 (+)',
    zoomOut: '缩小 (-)',
    resetZoom: '恢复适应屏幕 (0)',
    prevImage: '上一张 (←)',
    nextImage: '下一张 (→)',
  },
  'zh-HK': {
    preview: '放大預覽圖片',
    close: '關閉預覽 (Esc)',
    zoomIn: '放大 (+)',
    zoomOut: '縮小 (-)',
    resetZoom: '恢復適應螢幕 (0)',
    prevImage: '上一張 (←)',
    nextImage: '下一張 (→)',
  },
  en: {
    preview: 'Zoom image',
    close: 'Close preview (Esc)',
    zoomIn: 'Zoom in (+)',
    zoomOut: 'Zoom out (-)',
    resetZoom: 'Reset zoom (0)',
    prevImage: 'Previous image (←)',
    nextImage: 'Next image (→)',
  },
};

function getLightboxCopy(): LightboxCopy {
  const siteLang =
    document.documentElement.dataset.siteLang ||
    document.documentElement.lang ||
    'en';
  if (siteLang === 'zh-CN') return LIGHTBOX_COPY['zh-CN'];
  if (siteLang === 'zh-HK') return LIGHTBOX_COPY['zh-HK'];
  const lower = siteLang.toLowerCase();
  if (lower.startsWith('zh-hk') || lower.startsWith('zh-tw') || lower.startsWith('zh-hant')) {
    return LIGHTBOX_COPY['zh-HK'];
  }
  if (lower.startsWith('zh')) {
    return LIGHTBOX_COPY['zh-CN'];
  }
  return LIGHTBOX_COPY.en;
}

const AUTO_FILENAME_ALT_RE =
  /^(?:(?:image|img|screenshot|screen\s*shot|pasted|clipboard|photo|pic|capture|wx_camera|mmexport|wechatimg)[_\-\s\d.]*|[a-z0-9_-]{1,3})(?:\.(?:png|jpe?g|webp|gif|avif|bmp))?$/i;

function getImageCaption(img: HTMLImageElement): string {
  const figure = img.closest('figure');
  const figcaption = figure?.querySelector('figcaption');
  const figText = figcaption?.textContent?.trim();
  if (figText) return figText;

  const title = img.getAttribute('title')?.trim();
  if (title) return title;

  const alt = img.getAttribute('alt')?.trim();
  if (alt && !AUTO_FILENAME_ALT_RE.test(alt)) {
    return alt;
  }
  return '';
}

function isStandaloneParagraph(p: HTMLElement, img: HTMLImageElement): boolean {
  for (const node of Array.from(p.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent ?? '').trim().length > 0) return false;
      continue;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (el === img) continue;
      if (el.tagName === 'BR') continue;
      if (
        el.tagName === 'A' &&
        el.contains(img) &&
        el.querySelectorAll('img').length === 1 &&
        (el.textContent ?? '').trim().length === 0
      ) {
        continue;
      }
      return false;
    }
  }
  return true;
}

function isStandaloneFigure(figure: HTMLElement, img: HTMLImageElement): boolean {
  if (figure.querySelectorAll('img').length !== 1) return false;
  return figure.contains(img);
}

/**
 * Returns the element to widen (`<figure>` or `<img>`) if this image is a
 * standalone block image directly inside the article prose column.
 */
function getBreakoutTarget(article: HTMLElement, img: HTMLImageElement): HTMLElement | null {
  if (img.closest('table, blockquote, li, pre, code, h1, h2, h3, h4, h5, h6')) {
    return null;
  }

  const parent = img.parentElement;
  if (!parent) return null;

  if (parent === article) {
    return img;
  }

  if (
    parent.tagName === 'P' &&
    parent.parentElement === article &&
    isStandaloneParagraph(parent, img)
  ) {
    return img;
  }

  if (
    parent.tagName === 'A' &&
    parent.parentElement?.tagName === 'P' &&
    parent.parentElement.parentElement === article &&
    isStandaloneParagraph(parent.parentElement, img)
  ) {
    return img;
  }

  if (
    parent.tagName === 'FIGURE' &&
    parent.parentElement === article &&
    isStandaloneFigure(parent, img)
  ) {
    return parent;
  }

  return null;
}

function isZoomableCandidate(img: HTMLImageElement): boolean {
  if (!img.getAttribute('src')) return false;
  if (img.closest('a')) return false;
  if (img.getAttribute('aria-hidden') === 'true') return false;
  if (!img.complete || img.naturalWidth === 0) return false;
  return img.naturalWidth >= 48 || img.naturalHeight >= 48;
}

function clearBreakout(el: HTMLElement): void {
  if (el.hasAttribute('data-breakout')) {
    el.removeAttribute('data-breakout');
  }
  if (el.style.getPropertyValue('--prose-img-outset')) {
    el.style.removeProperty('--prose-img-outset');
  }
}

interface BreakoutRoom {
  proseWidth: number;
  maxSymmetricRoom: number;
  idealOutset: number;
}

function measureBreakoutRoom(article: HTMLElement): BreakoutRoom {
  const proseRect = article.getBoundingClientRect();
  const proseWidth = proseRect.width;
  const viewportWidth = document.documentElement.clientWidth;

  let maxSymmetricRoom = 0;

  if (proseWidth > 0 && viewportWidth > 0) {
    const edgeGutter = viewportWidth >= 1024 ? 32 : 16;
    const leftRoom = Math.max(0, proseRect.left - edgeGutter);

    const stage = article.closest('.article-stage');
    const tocEl = stage?.querySelector<HTMLElement>('.article-toc-rail');

    let rightSafeEdge = viewportWidth - edgeGutter;
    if (tocEl) {
      const tocStyle = window.getComputedStyle(tocEl);
      const tocRect = tocEl.getBoundingClientRect();
      if (tocStyle.display !== 'none' && tocRect.width > 0) {
        rightSafeEdge = Math.min(rightSafeEdge, tocRect.left - 20);
      }
    }

    const rightRoom = Math.max(0, rightSafeEdge - proseRect.right);
    maxSymmetricRoom = Math.floor(Math.min(leftRoom, rightRoom));
  }

  // Editorial breakout: ~40% wider total (120px–168px per side) when space permits
  const idealOutset = Math.min(168, Math.max(120, Math.round(proseWidth * 0.2)));

  return { proseWidth, maxSymmetricRoom, idealOutset };
}

function clearTableBreakout(el: HTMLElement): void {
  if (el.hasAttribute('data-breakout')) {
    el.removeAttribute('data-breakout');
  }
  if (el.style.getPropertyValue('--prose-table-outset')) {
    el.style.removeProperty('--prose-table-outset');
  }
}

/**
 * Enhances standalone wide Markdown tables inside an article `.prose` container
 * with symmetric editorial breakout matching wide prose images, respecting
 * viewport margins and desktop TOC clearance while preserving horizontal scroll.
 */
export function enhanceProseTables(article: HTMLElement): () => void {
  let layoutRaf: number | null = null;
  let disposed = false;

  const updateTables = (): void => {
    if (disposed) return;

    const { proseWidth, maxSymmetricRoom, idealOutset } = measureBreakoutRoom(article);

    // Ensure every direct table is wrapped in .table-wrap
    Array.from(article.querySelectorAll<HTMLTableElement>(':scope > table')).forEach((table) => {
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.parentNode?.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    const wraps = Array.from(article.querySelectorAll<HTMLElement>(':scope > .table-wrap'));
    for (const wrap of wraps) {
      const table = wrap.querySelector<HTMLTableElement>('table');
      if (!table || proseWidth <= 0 || maxSymmetricRoom < 12) {
        clearTableBreakout(wrap);
        continue;
      }

      // Measure cleanly at base prose width inside the same frame (no flash)
      clearTableBreakout(wrap);

      const firstRow = table.tHead?.rows[0] ?? table.rows[0];
      const colCount = firstRow?.cells.length ?? 0;
      const borderOverhead = 2;

      const baseScrollWidth = table.scrollWidth;
      const prevWidth = table.style.width;
      table.style.width = 'max-content';
      const maxContentWidth = Math.ceil(table.getBoundingClientRect().width);
      table.style.width = prevWidth;

      let targetWidth = proseWidth;
      if (baseScrollWidth + borderOverhead > proseWidth + 12) {
        targetWidth = Math.max(baseScrollWidth, maxContentWidth) + borderOverhead;
      } else if (
        (colCount >= 4 && maxContentWidth + borderOverhead > proseWidth + 24) ||
        (colCount >= 3 && maxContentWidth + borderOverhead > proseWidth + 80)
      ) {
        targetWidth = maxContentWidth + borderOverhead;
      }

      const neededOutset = Math.ceil((targetWidth - proseWidth) / 2);
      const outset = Math.min(idealOutset, maxSymmetricRoom, neededOutset);
      if (outset >= 12) {
        wrap.style.setProperty('--prose-table-outset', `${outset}px`);
        wrap.dataset.breakout = 'true';
      }
    }
  };

  const scheduleUpdate = (): void => {
    if (disposed || layoutRaf !== null) return;
    layoutRaf = window.requestAnimationFrame(() => {
      layoutRaf = null;
      updateTables();
    });
  };

  window.addEventListener('resize', scheduleUpdate, { passive: true });

  let resizeObserver: ResizeObserver | null = null;
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(article);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleUpdate).catch(() => {});
  }

  updateTables();
  scheduleUpdate();

  return () => {
    disposed = true;
    if (layoutRaf !== null) {
      window.cancelAnimationFrame(layoutRaf);
      layoutRaf = null;
    }
    window.removeEventListener('resize', scheduleUpdate);
    resizeObserver?.disconnect();
  };
}

/**
 * Enhances all images inside an article `.prose` container with:
 * - Smart symmetric editorial breakout beyond the prose column
 * - Click / keyboard lightbox zoom preview
 */
export function enhanceProseImages(article: HTMLElement): () => void {
  const boundImgs = new WeakSet<HTMLImageElement>();
  const loadHandlers = new Map<HTMLImageElement, () => void>();
  let layoutRaf: number | null = null;
  let disposed = false;

  const updateImages = (): void => {
    if (disposed) return;

    const images = Array.from(article.querySelectorAll<HTMLImageElement>('img'));
    const copy = getLightboxCopy();

    const { proseWidth, maxSymmetricRoom, idealOutset } = measureBreakoutRoom(article);

    for (const img of images) {
      if (!boundImgs.has(img)) {
        boundImgs.add(img);
        if (!img.complete || img.naturalWidth === 0) {
          const onLoad = () => {
            img.removeEventListener('load', onLoad);
            loadHandlers.delete(img);
            scheduleUpdate();
          };
          loadHandlers.set(img, onLoad);
          img.addEventListener('load', onLoad, { once: true });
        }
      }

      const breakoutTarget = getBreakoutTarget(article, img);
      if (breakoutTarget) {
        img.dataset.standalone = 'true';
      } else {
        img.removeAttribute('data-standalone');
      }

      // Mark zoomable images
      if (isZoomableCandidate(img)) {
        img.dataset.zoomable = 'true';
        if (!img.hasAttribute('tabindex')) {
          img.tabIndex = 0;
        }
        img.setAttribute('role', 'button');
        const caption = getImageCaption(img);
        img.setAttribute('aria-label', caption ? `${copy.preview}: ${caption}` : copy.preview);
      } else {
        img.removeAttribute('data-zoomable');
        if (img.getAttribute('role') === 'button') {
          img.removeAttribute('role');
        }
        if (img.hasAttribute('tabindex')) {
          img.removeAttribute('tabindex');
        }
      }

      // Evaluate breakout geometry
      if (!breakoutTarget) {
        clearBreakout(img);
        continue;
      }

      if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0 || proseWidth <= 0) {
        clearBreakout(breakoutTarget);
        continue;
      }

      const aspectRatio = img.naturalWidth / img.naturalHeight;
      // Avoid blowing up tall portrait screenshots to awkward heights
      const isTooTallPortrait = aspectRatio < 0.85;
      const maxNaturalOutset = Math.floor((img.naturalWidth - proseWidth) / 2);

      if (isTooTallPortrait || maxNaturalOutset < 12 || maxSymmetricRoom < 12) {
        clearBreakout(breakoutTarget);
        continue;
      }

      const outset = Math.min(idealOutset, maxSymmetricRoom, maxNaturalOutset);
      if (outset >= 12) {
        breakoutTarget.style.setProperty('--prose-img-outset', `${outset}px`);
        breakoutTarget.dataset.breakout = 'true';
      } else {
        clearBreakout(breakoutTarget);
      }
    }
  };

  const scheduleUpdate = (): void => {
    if (disposed || layoutRaf !== null) return;
    layoutRaf = window.requestAnimationFrame(() => {
      layoutRaf = null;
      updateImages();
    });
  };

  const getZoomableImages = (): HTMLImageElement[] =>
    Array.from(article.querySelectorAll<HTMLImageElement>('img[data-zoomable="true"]'));

  const openForImage = (img: HTMLImageElement): void => {
    const zoomable = getZoomableImages();
    const index = zoomable.indexOf(img);
    if (index === -1) return;
    openImageLightbox(zoomable, index);
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    if (!target || target.tagName !== 'IMG') return;
    const img = target as HTMLImageElement;
    if (img.dataset.zoomable !== 'true') return;
    if (img.closest('a')) return;
    event.preventDefault();
    openForImage(img);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target as HTMLElement | null;
    if (!target || target.tagName !== 'IMG') return;
    const img = target as HTMLImageElement;
    if (img.dataset.zoomable !== 'true') return;
    event.preventDefault();
    openForImage(img);
  };

  article.addEventListener('click', onClick);
  article.addEventListener('keydown', onKeyDown);

  const onResize = () => scheduleUpdate();
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('nipao:langchange', onResize);

  let resizeObserver: ResizeObserver | null = null;
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(article);
  }

  updateImages();
  scheduleUpdate();

  return () => {
    disposed = true;
    if (layoutRaf !== null) {
      window.cancelAnimationFrame(layoutRaf);
      layoutRaf = null;
    }
    article.removeEventListener('click', onClick);
    article.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('nipao:langchange', onResize);
    resizeObserver?.disconnect();
    loadHandlers.forEach((handler, img) => {
      img.removeEventListener('load', handler);
    });
    loadHandlers.clear();
  };
}

// ============================================================================
// Interactive Lightbox Singleton
// ============================================================================

let activeCloseLightbox: (() => void) | null = null;

function createSvgIcon(paths: string, size = 16): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = paths;
  return svg;
}

const ICONS = {
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  zoomIn:
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 11h6"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
};

export function openImageLightbox(images: HTMLImageElement[], startIndex: number): void {
  if (images.length === 0) return;

  if (activeCloseLightbox) {
    activeCloseLightbox();
  }

  const copy = getLightboxCopy();
  const prevFocused = document.activeElement as HTMLElement | null;
  let currentIndex = Math.max(0, Math.min(images.length - 1, startIndex));

  // Lock page scroll without layout shift
  const prevBodyOverflow = document.body.style.overflow;
  const prevBodyPaddingRight = document.body.style.paddingRight;
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.overflow = 'hidden';
  if (scrollbarWidth > 0) {
    document.body.style.paddingRight = `${scrollbarWidth}px`;
  }

  // Build Lightbox DOM
  const overlay = document.createElement('div');
  overlay.className = 'article-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', copy.preview);
  overlay.tabIndex = -1;

  const stage = document.createElement('div');
  stage.className = 'article-lightbox-stage';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'article-lightbox-media';

  const imgEl = document.createElement('img');
  imgEl.className = 'article-lightbox-img';
  imgEl.draggable = false;
  mediaWrap.appendChild(imgEl);

  const bottomDock = document.createElement('div');
  bottomDock.className = 'article-lightbox-dock';

  const captionEl = document.createElement('div');
  captionEl.className = 'article-lightbox-caption';
  captionEl.hidden = true;

  const toolbar = document.createElement('div');
  toolbar.className = 'article-lightbox-toolbar';

  const counterEl = document.createElement('span');
  counterEl.className = 'article-lightbox-counter';
  const counterDivider = document.createElement('span');
  counterDivider.className = 'article-lightbox-divider';
  counterDivider.setAttribute('aria-hidden', 'true');
  if (images.length <= 1) {
    counterEl.hidden = true;
    counterDivider.hidden = true;
  }

  const makeBtn = (
    iconSvg: string,
    label: string,
    className = 'article-lightbox-btn'
  ): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-label', label);
    btn.title = label;
    btn.appendChild(createSvgIcon(iconSvg, 16));
    return btn;
  };

  const zoomOutBtn = makeBtn(ICONS.zoomOut, copy.zoomOut);
  const zoomResetBtn = document.createElement('button');
  zoomResetBtn.type = 'button';
  zoomResetBtn.className = 'article-lightbox-zoom-readout';
  zoomResetBtn.setAttribute('aria-label', copy.resetZoom);
  zoomResetBtn.title = copy.resetZoom;
  zoomResetBtn.textContent = '100%';
  const zoomInBtn = makeBtn(ICONS.zoomIn, copy.zoomIn);

  const divider = document.createElement('span');
  divider.className = 'article-lightbox-divider';
  divider.setAttribute('aria-hidden', 'true');

  const closeBtn = makeBtn(ICONS.close, copy.close);

  toolbar.appendChild(counterEl);
  toolbar.appendChild(counterDivider);
  toolbar.appendChild(zoomOutBtn);
  toolbar.appendChild(zoomResetBtn);
  toolbar.appendChild(zoomInBtn);
  toolbar.appendChild(divider);
  toolbar.appendChild(closeBtn);

  bottomDock.appendChild(captionEl);
  bottomDock.appendChild(toolbar);

  stage.appendChild(mediaWrap);
  stage.appendChild(bottomDock);

  const prevBtn = makeBtn(
    ICONS.prev,
    copy.prevImage,
    'article-lightbox-nav article-lightbox-nav--prev'
  );
  const nextBtn = makeBtn(
    ICONS.next,
    copy.nextImage,
    'article-lightbox-nav article-lightbox-nav--next'
  );
  if (images.length <= 1) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
  }

  overlay.appendChild(stage);
  overlay.appendChild(prevBtn);
  overlay.appendChild(nextBtn);
  document.body.appendChild(overlay);

  // Zoom & Pan State
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let maxZoom = 3;
  let baseWidth = 0;
  let baseHeight = 0;
  let isDragging = false;
  let didDrag = false;
  let pointerId: number | null = null;
  let pointerDownOnBackdrop = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginTx = 0;
  let dragOriginTy = 0;
  let isClosed = false;

  const measureBaseSize = (): void => {
    const rect = imgEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && scale > 0) {
      baseWidth = rect.width / scale;
      baseHeight = rect.height / scale;
      const srcImg = images[currentIndex];
      const natW = imgEl.naturalWidth || srcImg?.naturalWidth || baseWidth;
      const natH = imgEl.naturalHeight || srcImg?.naturalHeight || baseHeight;
      const nativeRatio = Math.max(natW / baseWidth, natH / baseHeight);
      maxZoom = Math.max(2.5, Math.min(6, Math.ceil(nativeRatio * 10) / 10));
    }
  };

  const clampTranslation = (
    nextScale: number,
    nextTx: number,
    nextTy: number
  ): [number, number] => {
    if (nextScale <= 1.001) return [0, 0];
    const scaledW = baseWidth * nextScale;
    const scaledH = baseHeight * nextScale;
    const maxOffsetX = Math.max(0, (scaledW - window.innerWidth) / 2 + 64);
    const maxOffsetY = Math.max(0, (scaledH - window.innerHeight) / 2 + 64);
    return [
      Math.max(-maxOffsetX, Math.min(maxOffsetX, nextTx)),
      Math.max(-maxOffsetY, Math.min(maxOffsetY, nextTy)),
    ];
  };

  const applyTransform = (animate = false): void => {
    imgEl.classList.toggle('article-lightbox-img--animating', animate);
    imgEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;

    const zoomed = scale > 1.01;
    overlay.dataset.zoomed = zoomed ? 'true' : 'false';
    overlay.dataset.dragging = isDragging ? 'true' : 'false';

    zoomResetBtn.textContent = `${Math.round(scale * 100)}%`;
    zoomOutBtn.disabled = scale <= 1.001;
    zoomInBtn.disabled = scale >= maxZoom - 0.01;
  };

  const setZoom = (
    targetScale: number,
    focalClientX?: number,
    focalClientY?: number,
    animate = false
  ): void => {
    measureBaseSize();
    const clampedScale = Math.max(1, Math.min(maxZoom, targetScale));
    if (clampedScale <= 1.01) {
      scale = 1;
      tx = 0;
      ty = 0;
      applyTransform(animate);
      return;
    }

    let nextTx = tx;
    let nextTy = ty;

    if (focalClientX !== undefined && focalClientY !== undefined && scale > 0) {
      const imgRect = imgEl.getBoundingClientRect();
      const originX = imgRect.left + imgRect.width / 2 - tx;
      const originY = imgRect.top + imgRect.height / 2 - ty;
      const offsetX = focalClientX - originX;
      const offsetY = focalClientY - originY;
      const ratio = clampedScale / scale;
      nextTx = offsetX - (offsetX - tx) * ratio;
      nextTy = offsetY - (offsetY - ty) * ratio;
    } else if (scale > 0) {
      const ratio = clampedScale / scale;
      nextTx = tx * ratio;
      nextTy = ty * ratio;
    }

    scale = clampedScale;
    [tx, ty] = clampTranslation(scale, nextTx, nextTy);
    applyTransform(animate);
  };

  const toggleSmartZoom = (clientX?: number, clientY?: number): void => {
    measureBaseSize();
    if (scale > 1.05) {
      setZoom(1, undefined, undefined, true);
    } else {
      const smartTarget = Math.max(1.85, Math.min(maxZoom, 2.5));
      setZoom(smartTarget, clientX, clientY, true);
    }
  };

  const renderCurrentImage = (): void => {
    const source = images[currentIndex];
    if (!source) return;

    scale = 1;
    tx = 0;
    ty = 0;
    isDragging = false;
    imgEl.src = source.currentSrc || source.src;
    imgEl.alt = source.alt || '';
    applyTransform(false);

    if (images.length > 1) {
      counterEl.textContent = `${currentIndex + 1} / ${images.length}`;
      prevBtn.disabled = currentIndex === 0;
      nextBtn.disabled = currentIndex === images.length - 1;
    }

    const caption = getImageCaption(source);
    if (caption) {
      captionEl.textContent = caption;
      captionEl.hidden = false;
    } else {
      captionEl.textContent = '';
      captionEl.hidden = true;
    }

    window.requestAnimationFrame(() => {
      if (!isClosed) {
        measureBaseSize();
        applyTransform(false);
      }
    });
  };

  const stepImage = (delta: number): void => {
    const next = currentIndex + delta;
    if (next < 0 || next >= images.length) return;
    currentIndex = next;
    renderCurrentImage();
  };

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const delta = Math.max(-120, Math.min(120, event.deltaY));
    const sensitivity = event.ctrlKey ? 0.01 : 0.0025;
    const factor = Math.exp(-delta * sensitivity);
    setZoom(scale * factor, event.clientX, event.clientY, false);
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    if (event.target !== imgEl) return;
    pointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOriginTx = tx;
    dragOriginTy = ty;
    didDrag = false;
    if (scale > 1.01) {
      isDragging = true;
      imgEl.setPointerCapture(event.pointerId);
      applyTransform(false);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (pointerId !== event.pointerId) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 4) {
      didDrag = true;
    }
    if (!isDragging || scale <= 1.01) return;
    measureBaseSize();
    [tx, ty] = clampTranslation(scale, dragOriginTx + dx, dragOriginTy + dy);
    applyTransform(false);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (pointerId !== event.pointerId) return;
    if (isDragging && imgEl.hasPointerCapture(event.pointerId)) {
      imgEl.releasePointerCapture(event.pointerId);
    }
    isDragging = false;
    pointerId = null;
    applyTransform(false);

    if (!didDrag && event.target === imgEl) {
      toggleSmartZoom(event.clientX, event.clientY);
    }
  };

  const isBackdropTarget = (target: EventTarget | null): boolean =>
    target === stage || target === mediaWrap;

  const onStagePointerDown = (event: PointerEvent): void => {
    pointerDownOnBackdrop = isBackdropTarget(event.target);
  };

  const onStageClick = (event: MouseEvent): void => {
    if (isBackdropTarget(event.target) && pointerDownOnBackdrop && !didDrag) {
      close();
    }
    pointerDownOnBackdrop = false;
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (isClosed) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setZoom(scale * 1.35, undefined, undefined, true);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      setZoom(scale / 1.35, undefined, undefined, true);
    } else if (event.key === '0') {
      event.preventDefault();
      setZoom(1, undefined, undefined, true);
    } else if (event.key === 'ArrowLeft' && images.length > 1) {
      event.preventDefault();
      stepImage(-1);
    } else if (event.key === 'ArrowRight' && images.length > 1) {
      event.preventDefault();
      stepImage(1);
    }
  };

  const onWindowResize = (): void => {
    if (isClosed) return;
    measureBaseSize();
    [tx, ty] = clampTranslation(scale, tx, ty);
    applyTransform(false);
  };

  zoomInBtn.addEventListener('click', () => setZoom(scale * 1.4, undefined, undefined, true));
  zoomOutBtn.addEventListener('click', () => setZoom(scale / 1.4, undefined, undefined, true));
  zoomResetBtn.addEventListener('click', () => setZoom(1, undefined, undefined, true));
  closeBtn.addEventListener('click', () => close());
  prevBtn.addEventListener('click', () => stepImage(-1));
  nextBtn.addEventListener('click', () => stepImage(1));

  stage.addEventListener('pointerdown', onStagePointerDown);
  stage.addEventListener('click', onStageClick);
  overlay.addEventListener('wheel', onWheel, { passive: false });
  imgEl.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('resize', onWindowResize, { passive: true });
  imgEl.addEventListener('load', () => {
    if (!isClosed) {
      measureBaseSize();
      applyTransform(false);
    }
  });

  const cleanup = (): void => {
    overlay.removeEventListener('wheel', onWheel);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('resize', onWindowResize);
    document.body.style.overflow = prevBodyOverflow;
    document.body.style.paddingRight = prevBodyPaddingRight;
    overlay.remove();
    if (activeCloseLightbox === close) {
      activeCloseLightbox = null;
    }
    if (prevFocused && typeof prevFocused.focus === 'function') {
      try {
        prevFocused.focus({ preventScroll: true });
      } catch {
        // Ignore focus errors if element was detached.
      }
    }
  };

  const close = (): void => {
    if (isClosed) return;
    isClosed = true;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      cleanup();
      return;
    }
    overlay.dataset.closing = 'true';
    window.setTimeout(cleanup, 160);
  };

  activeCloseLightbox = close;
  renderCurrentImage();

  window.requestAnimationFrame(() => {
    if (!isClosed) {
      overlay.dataset.open = 'true';
      overlay.focus({ preventScroll: true });
    }
  });
}
