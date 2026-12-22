const SVG_NS = 'http://www.w3.org/2000/svg';

function makeSvg(size, strokeWidth, childrenSpecs) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(strokeWidth));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const [tag, attrs] of childrenSpecs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, String(value));
    }
    svg.appendChild(node);
  }

  return svg;
}

export function createSearchIcon(size = 15) {
  return makeSvg(size, 2, [
    ['circle', { cx: 11, cy: 11, r: 8 }],
    ['path', { d: 'm21 21-4.3-4.3' }],
  ]);
}

export function createResetIcon(size = 14) {
  return makeSvg(size, 2, [
    ['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }],
    ['path', { d: 'M3 3v5h5' }],
  ]);
}

export function createPlusIcon(size = 14) {
  return makeSvg(size, 2, [
    ['path', { d: 'M5 12h14' }],
    ['path', { d: 'M12 5v14' }],
  ]);
}

export function createCheckIcon(size = 13, strokeWidth = 2.3) {
  return makeSvg(size, strokeWidth, [['path', { d: 'M20 6 9 17l-5-5' }]]);
}

export function createArrowRightIcon(size = 14) {
  return makeSvg(size, 2, [
    ['path', { d: 'M5 12h14' }],
    ['path', { d: 'm12 5 7 7-7 7' }],
  ]);
}

export function createCartIcon(size = 16) {
  return makeSvg(size, 2, [
    ['circle', { cx: 8, cy: 21, r: 1 }],
    ['circle', { cx: 19, cy: 21, r: 1 }],
    ['path', { d: 'M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12' }],
  ]);
}

export function createCloseIcon(size = 16) {
  return makeSvg(size, 2, [
    ['path', { d: 'M18 6 6 18' }],
    ['path', { d: 'm6 6 12 12' }],
  ]);
}

export function createCopyIcon(size = 14) {
  return makeSvg(size, 2, [
    ['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
    ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
  ]);
}

export function createTrashIcon(size = 14) {
  return makeSvg(size, 2, [
    ['path', { d: 'M3 6h18' }],
    ['path', { d: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6' }],
    ['path', { d: 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' }],
    ['line', { x1: 10, x2: 10, y1: 11, y2: 17 }],
    ['line', { x1: 14, x2: 14, y1: 11, y2: 17 }],
  ]);
}
