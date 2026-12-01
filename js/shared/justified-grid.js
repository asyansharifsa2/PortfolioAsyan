// js/shared/justified-grid.js
// Google Photos / Flickr style Justified Row Layout:
// - 100% full-width left-to-right
// - Zero cropping & zero white bars
// - Balanced row breaks so no row ever shrinks too small

const _observedContainers = new WeakMap();

export function layoutJustifiedGrid(container, itemsMeta, opts = {}) {
  const { targetHeight = 310, gap = 16 } = opts;
  if (!container || !itemsMeta.length) return;

  // Auto-relayout if container width changes after CSS/fonts/scrollbar settle
  _observedContainers.set(container, { itemsMeta, opts });
  if (!container._justifiedRO && typeof ResizeObserver !== 'undefined') {
    container._justifiedRO = new ResizeObserver(() => {
      const latest = _observedContainers.get(container);
      if (latest) _computeRows(container, latest.itemsMeta, latest.opts);
    });
    container._justifiedRO.observe(container);
  }

  requestAnimationFrame(() => _computeRows(container, itemsMeta, { targetHeight, gap }));
}

function _computeRows(container, itemsMeta, { targetHeight = 310, gap = 16 } = {}) {
  if (!container || !itemsMeta.length) return;

  const containerStyle = window.getComputedStyle(container);
  const padLeft = parseFloat(containerStyle.paddingLeft) || 0;
  const padRight = parseFloat(containerStyle.paddingRight) || 0;
  const maxWidth = Math.floor(container.clientWidth - padLeft - padRight) - 2;
  if (maxWidth <= 0) return;

  const isMobile = window.innerWidth <= 560;
  const idealH = isMobile ? 220 : targetHeight;
  const maxPerRow = isMobile ? 2 : 6;

  let row = [];
  let rowWidthSum = 0;

  const flushRow = (isLastRow) => {
    if (!row.length) return;
    const totalGap = gap * (row.length - 1);
    const availableW = maxWidth - totalGap;
    let scale = availableW / rowWidthSum;

    // Never stretch the last row awkwardly
    if (isLastRow && scale > 1.25) {
      scale = 1;
    }

    const rowH = Math.floor(idealH * scale);
    let usedW = 0;
    row.forEach((entry, idx) => {
      let w;
      if (isLastRow && scale === 1) {
        w = Math.floor(entry.idealW);
      } else if (idx === row.length - 1) {
        w = Math.max(100, availableW - usedW);
      } else {
        w = Math.floor(entry.idealW * scale);
      }
      usedW += w;

      entry.el.style.width = `${w}px`;
      entry.el.style.height = `${rowH}px`;
    });

    row = [];
    rowWidthSum = 0;
  };

  itemsMeta.forEach((item) => {
    const ratio = item.ratio || 1;
    const idealW = idealH * ratio;
    const nextGap = row.length > 0 ? gap : 0;

    // Break early if adding this item would shrink the row too much or exceed max items per row
    if (row.length > 0 && (rowWidthSum + nextGap + idealW * 0.55 > maxWidth || row.length >= maxPerRow)) {
      flushRow(false);
    }

    row.push({ el: item.el, idealW });
    rowWidthSum += idealW;
  });

  flushRow(true);
}
