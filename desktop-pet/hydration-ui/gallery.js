(() => {
  'use strict';

  const namespace = 'http://www.w3.org/2000/svg';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const initialAmount = 0;
  let goal = 2000;
  let cup = 250;
  let canUndo = false;
  let stateReceived = false;
  let readError = false;
  const pulses = [];
  const definitions = {
    panel: {
      outline: 'M31 0 H233 Q264 0 264 31 V233 Q264 264 233 264 H31 Q0 264 0 233 V31 Q0 0 31 0 Z',
      colors: ['var(--water-start, var(--full-water-start))', 'var(--water-middle, var(--full-water-middle))', 'var(--water-end, var(--full-water-end))']
    },
    drop: {
      outline: 'M120 12 C111 37 50 89 50 132 C50 177 80 207 120 207 C160 207 190 177 190 132 C190 89 129 37 120 12 Z',
      colors: ['var(--water-start, #b0e7f6)', 'var(--water-middle, #6dbde3)', 'var(--water-end, #4b85bf)']
    },
    glass: {
      outline: 'M61 46 Q120 38 179 46 L170 181 Q168 200 149 202 L91 202 Q72 200 70 181 Z',
      colors: ['var(--water-start, #b3e8fa)', 'var(--water-middle, #73bcdf)', 'var(--water-end, #558cb8)']
    },
    whale: {
      outline: 'M54 99 C73 69 126 71 158 94 C173 106 178 125 187 131 C205 125 215 112 216 95 C231 103 234 123 225 137 C241 145 238 161 229 170 C216 158 204 157 192 166 C171 201 97 207 53 184 C15 164 19 121 54 99 Z',
      colors: ['var(--water-start, #b3dfe8)', 'var(--water-middle, #77b8d2)', 'var(--water-end, #568ba8)']
    },
    sprout: {
      outline: 'M69 111 Q120 103 171 111 L166 184 Q166 200 150 201 L90 201 Q74 200 74 184 Z',
      colors: ['var(--water-start, #c9e8d9)', 'var(--water-middle, #8fbea8)', 'var(--water-end, #6f9f94)']
    },
    ball: { colors: ['var(--water-start, #96daf4)', 'var(--water-middle, #60b1e1)', 'var(--water-end, #4978bf)'] }
  };
  const liquidSettings = {
    panel: { periods: [10, -14, 8], wavelength: 1, amplitude: 1, impact: .78, delay: .14 },
    ball: { periods: [11, -13, 7], wavelength: 1, amplitude: 1, impact: .65, delay: 0 },
    drop: { periods: [9, -11, 6], wavelength: 1.1, amplitude: 1.05, impact: .56, delay: 0 },
    glass: { periods: [7, -10, 5.4], wavelength: 1.45, amplitude: .85, impact: .68, delay: .22 },
    whale: { periods: [13, -17, 9], wavelength: .78, amplitude: .8, impact: .55, delay: 0 },
    sprout: { periods: [12, -16, 10], wavelength: 1.15, amplitude: .58, impact: .25, delay: .18 }
  };
  let amount = initialAmount;
  let fill = initialAmount / goal;
  let velocity = 0;
  let lastFrame = 0;
  let visibleTime = 0;
  let frameId = 0;
  let visibleScenes = [];

  function element(tag, attributes) {
    const node = document.createElementNS(namespace, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function gradient(id, type, attributes, stops) {
    const node = element(type, { id, ...attributes });
    for (const [offset, color, opacity] of stops) {
      node.append(element('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }));
    }
    return node;
  }

  function decorate(shape, subject) {
    if (shape === 'drop') {
      subject.append(element('path', {
        d: 'M83 98 C68 119 68 140 78 154', fill: 'none', stroke: 'var(--shape-glint)',
        'stroke-width': 5, 'stroke-linecap': 'round', opacity: '.6'
      }));
    }
    if (shape === 'glass') {
      subject.append(element('ellipse', {
        cx: 120, cy: 46, rx: 59, ry: 7, fill: 'var(--shape-glass)',
        stroke: 'var(--shape-stroke)', 'stroke-width': 1.3
      }));
      subject.append(element('path', {
        d: 'M81 67 L88 178', stroke: 'var(--shape-glint)', 'stroke-width': 5,
        'stroke-linecap': 'round', opacity: '.53'
      }));
      subject.append(element('path', {
        d: 'M104 191 Q120 194 146 191', fill: 'none', stroke: 'var(--shape-glint)',
        'stroke-width': 2, opacity: '.65'
      }));
    }
    if (shape === 'whale') {
      subject.append(element('path', {
        class: 'whale-fin', d: 'M96 166 Q117 158 130 180 Q116 183 106 181 Z',
        fill: 'var(--water-end, #5e93af)', opacity: '.65'
      }));
      subject.append(element('path', {
        class: 'whale-mouth', d: 'M43 152 Q55 157 64 149', fill: 'none', stroke: 'var(--shape-eye)',
        'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: '.8'
      }));
      subject.append(element('ellipse', {
        class: 'whale-eye', cx: 57, cy: 132, rx: 3.3, ry: 4.5, fill: 'var(--shape-eye)'
      }));
      subject.append(element('path', {
        class: 'whale-blowhole', d: 'M103 82 Q107 79.5 111 82', fill: 'none',
        stroke: 'var(--water-end, #568ba8)', 'stroke-width': 1.5,
        'stroke-linecap': 'round', opacity: '.65'
      }));
      createSpout(subject);
    }
    if (shape === 'sprout') createPlant(subject);

  }

  function createSpout(subject) {
    const id = `whale-spray-${document.querySelectorAll('.whale-spout').length}`;
    subject.ownerSVGElement.querySelector('defs').append(gradient(id, 'linearGradient', { x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
      ['0%', 'var(--water-middle, #77b8d2)', .58],
      ['30%', 'var(--water-start, #b3dfe8)', .9],
      ['55%', '#effbff', .95],
      ['100%', 'var(--water-middle, #77b8d2)', .82]
    ]));
    const spout = element('g', { class: 'whale-spout', 'data-origin': '107 81' });
    for (let index = 0; index < 12; index++) {
      const burst = element('g', { class: 'whale-burst', opacity: 0 });
      const clip = element('clipPath', { id: `${id}-neck-${index}`, clipPathUnits: 'userSpaceOnUse' });
      clip.append(element('rect', { class: 'whale-neck-clip', x: -30, y: -55, width: 60, height: 55 }));
      const defs = element('defs', {});
      defs.append(clip);
      burst.append(defs, element('path', {
        class: 'whale-jet',
        d: 'M-1.8 0 C-1.5 -12 -2 -25 -7 -33 C-11 -39 -16 -41 -20 -37 C-23 -35 -24 -39 -21 -42 C-15 -49 -8 -42 -4 -35 C-5 -41 -1 -47 3 -45 C8 -43 2 -38 2 -33 C6 -39 13 -41 18 -37 C22 -34 23 -30 20 -29 C17 -28 16 -35 12 -34 C7 -32 6 -25 4 -19 C2 -12 1.8 -6 1.8 0 Z',
        fill: `url(#${id})`, stroke: 'var(--water-middle, #77b8d2)', 'stroke-width': .35,
        'clip-path': `url(#${id}-neck-${index})`
      }));
      burst.append(element('path', {
        class: 'whale-spout-glint', d: 'M.1 -4 Q.5 -24 -3 -32', fill: 'none', stroke: '#effbff',
        'stroke-width': .65, 'stroke-linecap': 'round', 'clip-path': `url(#${id}-neck-${index})`
      }));
      for (let droplet = 0; droplet < 6; droplet++) {
        burst.append(element('ellipse', {
          class: 'whale-spray-drop', fill: `url(#${id})`, rx: 1.25, ry: 1.9,
          opacity: 0
        }));
      }
      spout.append(burst);
    }
    subject.prepend(spout);
  }

  function createPlant(subject) {
    const roots = element('path', {
      class: 'plant-roots',
      d: 'M120 180 C111 182 114 188 108 193 M120 182 C130 184 126 190 132 194 M120 181 Q117 190 121 197 M114 187 L109 188 M127 188 L131 189',
      fill: 'none', stroke: '#c5dfcf', 'stroke-width': 1.2, 'stroke-linecap': 'round', opacity: '.7'
    });
    const stem = element('path', {
      class: 'plant-stem', fill: 'none', stroke: 'var(--stem)',
      'stroke-width': 2.8, 'stroke-linecap': 'round'
    });
    subject.append(roots, stem);
    const leafSlots = [
      { side: -1, y: 111, size: .95, spread: 0, start: 0, end: .22, seed: true },
      { side: 1, y: 106, size: .9, spread: 8, start: 0, end: .22, seed: true },
      { side: -1, y: 99, size: .95, spread: 10, start: .23, end: .5 },
      { side: 1, y: 91, size: .8, spread: 24, start: .23, end: .5 },
      { side: -1, y: 79, size: .74, spread: -5, start: .48, end: .72 },
      { side: 1, y: 65, size: .5, spread: -20, start: .48, end: .72 }
    ];
    for (const slot of leafSlots) {
      const leaf = element('g', {
        class: 'plant-leaf', 'data-side': slot.side, 'data-y': slot.y,
        'data-size': slot.size, 'data-spread': slot.spread,
        'data-start': slot.start, 'data-end': slot.end
      });
      leaf.append(element('path', {
        d: slot.seed ? 'M0 0 Q-8 -2 -23 -8' : 'M0 0 Q-10 -4 -29 -18',
        fill: 'none', stroke: 'var(--stem)',
        'stroke-width': 1.3, 'stroke-linecap': 'round'
      }));
      leaf.append(element('path', {
        d: slot.seed
          ? 'M-5 -3 C-15 2 -29 -2 -33 -11 C-25 -18 -11 -14 -5 -3 Z'
          : 'M-9 -5 Q-18 -1 -25 -7 L-31 -6 L-30 -12 L-36 -15 L-33 -19 L-38 -26 L-29 -26 L-26 -30 L-22 -25 L-16 -26 L-16 -20 Q-8 -18 -9 -5 Z',
        fill: slot.side < 0 ? 'var(--leaf-b)' : 'var(--leaf-a)'
      }));
      if (!slot.seed) leaf.append(element('path', {
        d: 'M-9 -5 Q-7 -14 -16 -16 Q-20 -9 -9 -5 M-12 -7 Q-18 3 -24 -2 Q-23 -9 -12 -7',
        fill: slot.side < 0 ? 'var(--leaf-b)' : 'var(--leaf-a)'
      }));
      leaf.append(element('path', {
        d: slot.seed ? 'M-9 -5 L-28 -10' : 'M-9 -5 L-30 -21',
        fill: 'none', stroke: 'var(--stem)',
        'stroke-width': .85, 'stroke-linecap': 'round', opacity: '.6'
      }));
      subject.append(leaf);
    }
    const bud = element('g', { class: 'plant-bud' });
    bud.append(element('path', {
      d: 'M0 1 Q-5 -1 -3 -6 Q1 -5 0 1', fill: 'var(--leaf-b)'
    }));
    bud.append(element('path', {
      d: 'M0 1 Q-1 -5 4 -7 Q6 -2 0 1', fill: 'var(--leaf-a)'
    }));
    subject.append(bud);
    const truss = element('path', {
      class: 'plant-truss', fill: 'none', stroke: 'var(--stem)',
      'stroke-width': 1.6, 'stroke-linecap': 'round'
    });
    subject.append(truss);
    const flower = element('g', { class: 'plant-flower' });
    for (let index = 0; index < 5; index++) {
      flower.append(element('path', {
        d: 'M0 1 C-2 -3 -5 -8 0 -12 C4 -9 3 -3 0 1 Z',
        fill: index % 2 ? '#f1cb64' : '#eabb4b',
        transform: `rotate(${index * 72})`
      }));
    }
    flower.append(element('circle', { cx: 0, cy: 0, r: 2.8, fill: '#ce923b' }));
    const fruit = element('g', { class: 'plant-fruit' });
    fruit.append(element('path', {
      class: 'plant-tomato',
      d: 'M0 2 C-11 -1 -14 10 -8 18 C-4 24 7 23 11 16 C16 7 9 -1 0 2 Z',
      fill: '#df826d'
    }));
    fruit.append(element('path', {
      class: 'plant-calyx',
      d: 'M0 -2 L-4 -5 L-3 0 L-10 -1 L-5 5 L0 2 L5 6 L5 1 L11 1 L4 -2 L4 -6 Z',
      fill: '#639471'
    }));
    fruit.append(element('path', {
      d: 'M-6 7 Q-9 11 -6 15', fill: 'none', stroke: '#fff5d8',
      'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: '.55'
    }));
    subject.append(flower, fruit);
    subject.append(element('path', {
      d: 'M84 125 L88 180', stroke: 'var(--shape-glint)', 'stroke-width': 4,
      'stroke-linecap': 'round', opacity: '.5'
    }));
  }

  const ballSource = window.EmotionBall.config.get('02').raw;
  window.EmotionBall.config.register({
    ...ballSource, id: '50', name: '喝水预览', group: 'custom', antics: false, anims: [], pool: [0]
  });

  function createScene(card, index) {
    const shape = card.dataset.shape;
    const definition = definitions[shape];
    let engine, svg, subject, outline;
    if (shape === 'ball') {
      engine = window.EmotionBall.create(card.querySelector('.character'), {
        emotion: '50', fallbackId: '50', shape: 'blob', color: '#eeebe4', eyeColor: '#1a1a1a',
        idle: false, autostart: false, lite: false, label: '球球喝水进度'
      });
      svg = engine.ball.svg;
      outline = svg.querySelector('.eb-head');
      subject = outline.parentElement;
    } else {
      svg = element('svg', {
        viewBox: shape === 'panel' ? '0 0 264 264' : '0 0 240 220', 'aria-hidden': 'true'
      });
      svg.append(element('defs', {}));
      subject = element('g', { class: 'shape-subject' });
      if (shape !== 'panel') {
        svg.append(element('ellipse', {
          cx: 120, cy: 207, rx: shape === 'whale' ? 82 : 45, ry: 4,
          fill: 'var(--shape-shadow)'
        }));
      }
      svg.append(subject);
      card.querySelector('.shape-stage').append(svg);
      outline = element('path', {
        d: definition.outline, fill: shape === 'panel' ? 'none' : 'var(--shape-glass)',
        stroke: shape === 'panel' ? 'none' : 'var(--shape-stroke)', 'stroke-width': 1.5
      });
      subject.append(outline);
    }
    const box = outline.getBBox();
    const defs = svg.querySelector('defs');
    const clipId = `liquid-clip-${index}`;
    const fillId = `liquid-fill-${index}`;
    const shadeId = `liquid-shade-${index}`;
    const surfaceId = `liquid-surface-${index}`;
    const clip = element('clipPath', { id: clipId, clipPathUnits: 'userSpaceOnUse' });
    clip.append(element('path', { d: outline.getAttribute('d') }));
    const surfaceClip = element('clipPath', { id: surfaceId, clipPathUnits: 'userSpaceOnUse' });
    const surface = element('path', {});
    surfaceClip.append(surface);
    defs.append(clip, surfaceClip);
    defs.append(gradient(fillId, 'linearGradient', { x1: '0%', y1: '0%', x2: '14%', y2: '100%' }, [
      ['0%', definition.colors[0], 1], ['47%', definition.colors[1], 1], ['100%', definition.colors[2], 1]
    ]));
    defs.append(gradient(shadeId, 'radialGradient', { cx: '33%', cy: '25%', r: '80%' }, [
      ['0%', '#fff', .35], ['56%', '#fff', 0], ['100%', '#1a435e', .15]
    ]));
    const water = element('g', { 'clip-path': `url(#${clipId})`, class: 'water-body' });
    const back = element('path', { fill: definition.colors[0], opacity: '.4' });
    const middle = element('path', { fill: definition.colors[1], opacity: '.55' });
    const front = element('path', { fill: `url(#${fillId})`, class: 'water-front' });
    const foam = element('path', {
      fill: 'none', stroke: 'var(--water-foam-color, ' + (shape === 'sprout' ? '#effff5' : '#e2fbff') + ')',
      'stroke-width': 1, opacity: '.68', class: 'water-foam'
    });
    const highlights = element('g', { 'clip-path': `url(#${surfaceId})`, opacity: '.09' });
    if (shape === 'panel') {
      const blurId = `liquid-light-blur-${index}`;
      const blur = element('filter', { id: blurId, x: '-15%', y: '-15%', width: '130%', height: '130%' });
      blur.append(element('feGaussianBlur', { stdDeviation: 2.8 }));
      defs.append(blur);
      highlights.setAttribute('filter', `url(#${blurId})`);
      highlights.setAttribute('opacity', '.055');
      for (const x of [28, 86, 159, 220]) {
        highlights.append(element('path', {
          d: `M${x} -5 L${x + 32} 270 L${x + 47} 270 L${x + 6} -5 Z`, fill: '#fff'
        }));
      }
    }
    water.append(back, middle, front, highlights, foam);
    const bubbles = [.2, .48, .73, .84].slice(0, shape === 'panel' ? 4 : 3).map((anchor, bubbleIndex) => {
      const node = element('circle', {
        fill: 'none', stroke: '#f3fbff', 'stroke-width': .7, class: 'water-bubble'
      });
      water.append(node);
      return { node, anchor, phase: bubbleIndex * .31, period: 6.3 + bubbleIndex * .9 };
    });
    const shade = element('path', { d: outline.getAttribute('d'), fill: `url(#${shadeId})` });
    if (shape === 'panel') outline.after(water);
    else outline.after(water, shade);
    decorate(shape, subject);
    const pour = shape === 'panel' ? element('g', { class: 'water-pour' }) : null;
    const pourDrops = [];
    if (pour) {
      for (let index = 0; index < 24; index++) {
        const drop = element('ellipse', { fill: '#a1dbed', opacity: '0' });
        pour.append(drop);
        pourDrops.push(drop);
      }
      svg.append(pour);
    }
    const cardTop = card.getBoundingClientRect().top;
    const readouts = shape === 'panel' ? [...card.querySelectorAll('.value, .unit, .goal, h2, .add')].map(node => ({
      node,
      y: node.getBoundingClientRect().top - cardTop + node.getBoundingClientRect().height / 2,
      light: (getComputedStyle(node).color.match(/[\d.]+/g) || ['29', '42', '61']).slice(0, 3).map(Number),
      original: node.classList.contains('value') ? [237, 240, 244]
        : node.classList.contains('add') ? [237, 245, 252] : [192, 199, 210]
    })) : [];
    return {
      card, shape, box, engine, subject, water, back, middle, front, foam, surface, highlights, bubbles,
      eyes: [...card.querySelectorAll('.eb-eye, .whale-eye')],
      fin: card.querySelector('.whale-fin'),
      whaleEye: card.querySelector('.whale-eye'), mouth: card.querySelector('.whale-mouth'),
      bursts: [...card.querySelectorAll('.whale-burst')].map(group => ({
        group, jet: group.querySelector('.whale-jet'), glint: group.querySelector('.whale-spout-glint'),
        clip: group.querySelector('.whale-neck-clip'), drops: [...group.querySelectorAll('.whale-spray-drop')]
      })),
      plant: shape === 'sprout' ? {
        stem: card.querySelector('.plant-stem'), roots: card.querySelector('.plant-roots'),
        leaves: [...card.querySelectorAll('.plant-leaf')], flower: card.querySelector('.plant-flower'),
        fruit: card.querySelector('.plant-fruit'), truss: card.querySelector('.plant-truss'),
        tomato: card.querySelector('.plant-tomato'), bud: card.querySelector('.plant-bud'),
        caption: card.parentElement.querySelector('figcaption')
      } : null,
      outline, clipShape: clip.firstElementChild, shade,
      character: card.querySelector('.character'), readouts, pourDrops, settings: liquidSettings[shape]
    };
  }

  const scenes = [...document.querySelectorAll('.card')].map(createScene);
  function measureReadouts() {
    for (const scene of scenes) {
      const cardBounds = scene.card.getBoundingClientRect();
      if (!cardBounds.width || !cardBounds.height) continue;
      const amount = scene.card.querySelector('.amount');
      const value = amount.querySelector('.value');
      const unit = amount.querySelector('.unit');
      // Restore the size-specific font before measuring so a smaller previous
      // readout does not persist when the value or visible card size changes.
      value.style.removeProperty('font-size');
      const available = amount.getBoundingClientRect().width - unit.getBoundingClientRect().width
        - (parseFloat(getComputedStyle(amount).columnGap) || 0);
      const width = value.getBoundingClientRect().width;
      if (available > 0 && width > available) {
        const fontSize = parseFloat(getComputedStyle(value).fontSize);
        value.style.fontSize = `${Math.floor(fontSize * available / width * 100) / 100}px`;
      }
      for (const readout of scene.readouts) {
        const bounds = readout.node.getBoundingClientRect();
        readout.y = (bounds.top - cardBounds.top + bounds.height / 2) * 264 / cardBounds.height;
      }
    }
  }
  const layouts = new ResizeObserver(measureReadouts);
  scenes.forEach(scene => layouts.observe(scene.card));
  // CSS-hidden settings and cards do not emit visibilitychange; observe their viewport intersection too.
  const intersections = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const scene = scenes.find(item => item.card === entry.target);
      scene.intersecting = entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0;
    }
    syncVisibility();
  });
  const selection = new MutationObserver(syncVisibility);
  for (const scene of scenes) {
    scene.intersecting = false;
    intersections.observe(scene.card);
    selection.observe(scene.card, { attributes: true, attributeFilter: ['class'] });
  }

  function stopDrawing() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    lastFrame = 0;
    fill = targetFill();
    velocity = 0;
    pulses.length = 0;
  }

  function requestDraw() {
    if (!visibleScenes.length || document.hidden) return;
    if (reducedMotion.matches) { stopDrawing(); paint(); }
    else if (!frameId) frameId = requestAnimationFrame(draw);
  }

  function syncVisibility() {
    const previouslyVisible = visibleScenes.length > 0;
    visibleScenes = document.hidden || !stateReceived || readError ? [] : scenes.filter(scene =>
      scene.intersecting && scene.card.classList.contains('is-selected') &&
      scene.card.getClientRects().length > 0 && getComputedStyle(scene.card).visibility === 'visible');
    if (!visibleScenes.length) { stopDrawing(); return; }
    if (!previouslyVisible) { stopDrawing(); paint(); }
    requestDraw();
  }

  function targetFill(next = amount) {
    return Math.max(0, Math.min(1, next / (goal || next + 500)));
  }

  function snapshot() {
    return { amount, goal, cup, canUndo };
  }

  function smoothstep(start, end, value) {
    const unit = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return unit * unit * (3 - 2 * unit);
  }

  function makeWave(scene, layer, close) {
    const { box, settings } = scene;
    const boundaryDamping = Math.min(1, Math.max(0, fill) * 14, Math.max(0, 1 - fill) * 14);
    const level = box.y + box.height * (1 - Math.max(0, Math.min(1, fill)));
    const amplitude = Math.min(5.2, Math.max(2, box.height * .022)) * boundaryDamping * settings.amplitude;
    const periods = settings.periods;
    const phases = [1.1, 2.7, 0];
    const points = [];
    for (let x = box.x - 24; x <= box.x + box.width + 32; x += 8) {
      const unit = (x - box.x) / box.width;
      const phase = visibleTime * Math.PI * 2 / periods[layer] + phases[layer];
      let displacement = Math.sin(unit * Math.PI * 2 * settings.wavelength + phase) * amplitude;
      displacement += Math.sin(unit * Math.PI * 3.2 - phase * .6) * amplitude * .22;
      for (const pulse of pulses) {
        const age = Math.max(0, visibleTime - pulse.time - settings.delay);
        const distance = Math.abs(unit - settings.impact);
        const travel = age * .76;
        const envelope = (1 - Math.exp(-age / .055)) * Math.exp(-age / .85);
        const packet = Math.exp(-Math.pow((distance - travel) / (.1 + age * .06), 2));
        displacement += pulse.direction * envelope * packet * Math.cos((distance - travel) * 14) *
          amplitude * 1.6 * Math.cos(layer * .3);
      }
      points.push({ x, y: level + displacement + (layer - 1) * boundaryDamping * 1.4 });
    }
    const commands = [`M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1];
      const to = points[index];
      const previous = points[Math.max(0, index - 2)];
      const next = points[Math.min(points.length - 1, index + 1)];
      commands.push(`C${(from.x + (to.x - previous.x) / 6).toFixed(2)} ${(from.y + (to.y - previous.y) / 6).toFixed(2)} ` +
        `${(to.x - (next.x - from.x) / 6).toFixed(2)} ${(to.y - (next.y - from.y) / 6).toFixed(2)} ${to.x.toFixed(2)} ${to.y.toFixed(2)}`);
    }
    if (close) commands.push(`L${points.at(-1).x} ${box.y + box.height + 24} L${points[0].x} ${box.y + box.height + 24} Z`);
    return commands.join(' ');
  }

  function responseSignal(frequency, decay, delay = 0) {
    if (reducedMotion.matches) return 0;
    return pulses.reduce((sum, pulse) => {
      const age = Math.max(0, visibleTime - pulse.time - delay);
      return sum + pulse.direction * Math.sin(age * frequency) *
        (1 - Math.exp(-age / .06)) * Math.exp(-age / decay);
    }, 0);
  }

  function renderPlant(plant) {
    const growth = Math.max(0, Math.min(1, fill));
    const response = responseSignal(6.5, .55, .12);
    const breeze = reducedMotion.matches ? 0 : Math.sin(visibleTime * .7) * .7;
    const bend = response * 1.5 + breeze;
    const stemTop = 104 - 50 * smoothstep(.18, .78, growth);
    plant.stem.setAttribute('d', `M120 183 C118 145 ${(120 + bend).toFixed(3)} 112 ${(120 + bend).toFixed(3)} ${stemTop.toFixed(3)}`);
    const stemX = y => {
      let lower = 0, upper = 1;
      for (let index = 0; index < 12; index++) {
        const t = (lower + upper) / 2, u = 1 - t;
        const pointY = u * u * u * 183 + 3 * u * u * t * 145 + 3 * u * t * t * 112 + t * t * t * stemTop;
        if (pointY > y) lower = t;
        else upper = t;
      }
      const t = (lower + upper) / 2, u = 1 - t;
      return u * u * u * 120 + 3 * u * u * t * 118 + (3 * u * t * t + t * t * t) * (120 + bend);
    };
    for (const node of plant.leaves) {
      const { side, y, size, spread, start, end } = node.dataset;
      const progress = smoothstep(Number(start), Number(end), growth);
      const opening = Number(start) === 0 ? .42 + progress * .58 : progress;
      const leafScale = Number(size) * opening;
      const attachmentY = Math.max(Number(y), stemTop + 3);
      const attachment = stemX(attachmentY);
      const angle = Number(side) * (Number(spread) + (1 - opening) * 22 + response * 3 + breeze * .8);
      node.setAttribute('transform', `translate(${attachment.toFixed(3)} ${attachmentY.toFixed(3)}) rotate(${angle.toFixed(3)}) scale(${(-Number(side) * leafScale).toFixed(5)} ${leafScale.toFixed(5)})`);
      node.setAttribute('opacity', opening > 0 ? Math.min(1, opening * 3).toFixed(4) : '0');
      node.dataset.growth = opening.toFixed(4);
    }
    plant.bud.setAttribute('transform', `translate(${(120 + bend).toFixed(3)} ${stemTop.toFixed(3)})`);
    const bloom = smoothstep(.57, .75, growth);
    const fruit = smoothstep(.8, .98, growth);
    const branch = smoothstep(.52, .7, growth);
    const branchX = stemX(78);
    const crownX = branchX + 33 * branch;
    const crownY = 78 - 12 * branch;
    plant.truss.setAttribute('d', `M${branchX.toFixed(3)} 78 Q${(branchX + 21 * branch).toFixed(3)} ${(78 - 25 * branch).toFixed(3)} ${crownX.toFixed(3)} ${crownY.toFixed(3)}`);
    plant.truss.setAttribute('opacity', branch.toFixed(4));
    plant.flower.setAttribute('transform', `translate(${crownX.toFixed(3)} ${crownY.toFixed(3)}) scale(${bloom.toFixed(5)})`);
    plant.flower.setAttribute('opacity', (bloom * (1 - smoothstep(0, .45, fruit))).toFixed(4));
    plant.fruit.setAttribute('transform', `translate(${crownX.toFixed(3)} ${crownY.toFixed(3)}) scale(${fruit.toFixed(5)})`);
    plant.fruit.setAttribute('opacity', fruit.toFixed(4));
    const ripe = smoothstep(.9, 1, growth);
    const unripe = [139, 178, 113], mature = [223, 119, 97];
    plant.tomato.setAttribute('fill', `rgb(${unripe.map((channel, index) => Math.round(channel + (mature[index] - channel) * ripe)).join(' ')})`);
    const stage = fruit > .5 ? '结果' : bloom > .35 ? '开花' : growth >= .27 ? '长叶' : '萌芽';
    const caption = `水培小番茄 · ${stage}`;
    if (plant.caption.textContent !== caption) plant.caption.textContent = caption;
    plant.stem.dataset.root = '120 183';
    plant.flower.dataset.growth = bloom.toFixed(4);
    plant.fruit.dataset.growth = fruit.toFixed(4);
  }

  function renderSpout(scene) {
    const sourceX = 107, sourceY = 81;
    const particles = [
      [-18, -38, -14, -14, 1.4], [-8, -43, -5, -21, 1],
      [7, -38, 8, -17, 1.6], [18, -32, 12, -10, .9],
      [-3, -43, -2, -24, 1.15], [12, -35, 9, -18, .75]
    ];
    for (let index = 0; index < scene.bursts.length; index++) {
      const { group, jet, glint, clip, drops } = scene.bursts[index];
      const pulse = pulses[index];
      const age = pulse ? visibleTime - pulse.time - .1 : -1;
      const active = !reducedMotion.matches && pulse?.direction > 0 && age >= 0 && age < 1.35;
      group.setAttribute('opacity', active ? '1' : '0');
      group.dataset.active = String(active);
      if (!active) continue;
      const height = .96 * smoothstep(0, .26, age);
      const spread = .22 + .78 * smoothstep(.08, .32, age);
      const jetOpacity = .92 * smoothstep(0, .07, age) * (1 - smoothstep(.42, .65, age));
      const transform = `translate(${sourceX} ${sourceY}) scale(${spread.toFixed(4)} ${height.toFixed(4)})`;
      jet.setAttribute('transform', transform);
      jet.setAttribute('opacity', jetOpacity.toFixed(4));
      glint.setAttribute('transform', transform);
      glint.setAttribute('opacity', (jetOpacity * .8).toFixed(4));
      clip.setAttribute('height', (55 - 30 * smoothstep(.55, .75, age)).toFixed(3));
      for (let droplet = 0; droplet < drops.length; droplet++) {
        const node = drops[droplet];
        const time = age - .27 - droplet * .035;
        if (time <= 0 || time > .75) {
          node.setAttribute('opacity', '0');
          continue;
        }
        const [startX, startY, speedX, speedY, radius] = particles[droplet];
        const x = sourceX + startX + speedX * time;
        const y = sourceY + (startY + speedY * time + 90 * time * time) * .96;
        const fallSpeed = speedY + 180 * time;
        const opacity = .9 * smoothstep(0, .05, time) * (1 - smoothstep(.42, .75, time));
        node.setAttribute('cx', x.toFixed(3));
        node.setAttribute('cy', y.toFixed(3));
        node.setAttribute('rx', String(radius));
        node.setAttribute('ry', (radius * (1 + Math.min(.55, Math.abs(fallSpeed) / 130))).toFixed(3));
        node.setAttribute('transform', `rotate(${(-Math.atan2(speedX, fallSpeed) * 180 / Math.PI).toFixed(2)} ${x.toFixed(3)} ${y.toFixed(3)})`);
        node.setAttribute('opacity', opacity.toFixed(4));
      }
    }
  }

  function renderResponse(scene) {
    const { shape, box, subject, character, fin, plant, eyes } = scene;
    if (shape === 'drop') {
      const elastic = Math.max(-.6, Math.min(.8, responseSignal(12, .43)));
      const swell = elastic * 6;
      const outline = `M120 12 C111 37 ${50 - swell} 89 ${50 - swell} 132 C${50 - swell} 177 80 207 120 207 C160 207 ${190 + swell} 177 ${190 + swell} 132 C${190 + swell} 89 129 37 120 12 Z`;
      scene.outline.setAttribute('d', outline);
      scene.clipShape.setAttribute('d', outline);
      scene.shade.setAttribute('d', outline);
    }
    if (shape === 'whale') {
      const roll = responseSignal(5.5, .65);
      const paddle = responseSignal(10, .6, .08);
      subject.setAttribute('transform', `rotate(${(-roll * 2.4).toFixed(3)} ${box.x + box.width * .7} ${box.y + box.height * .85})`);
      fin.setAttribute('transform', `rotate(${(-paddle * 18).toFixed(3)} 100 169)`);
      renderSpout(scene);
    }
    if (shape === 'sprout') renderPlant(plant);
    if (shape === 'ball') {
      const breathe = responseSignal(7, .46);
      character.style.transformOrigin = '50% 94.2%';
      character.style.transform = `scale(${(1 + breathe * .024).toFixed(5)}, ${(1 - breathe * .025).toFixed(5)})`;
    }
    let blink = 0;
    if (!reducedMotion.matches) {
      for (const pulse of pulses) {
        const age = visibleTime - pulse.time;
        if (age < .23) blink = Math.max(blink, Math.pow(Math.sin(age / .23 * Math.PI), 4));
      }
    }
    for (const eye of eyes) eye.style.opacity = (1 - blink * .95).toFixed(4);
  }

  function renderPour(scene, level) {
    if (!scene.pourDrops.length) return;
    const { shape, settings, box } = scene;
    const origin = shape === 'panel' ? 54 : shape === 'sprout' ? 96 : 24;
    for (let index = 0; index < scene.pourDrops.length; index++) {
      const pulse = pulses[Math.floor(index / 2)];
      const node = scene.pourDrops[index];
      const age = pulse ? visibleTime - pulse.time - (index % 2) * .075 : -1;
      const progress = age / (settings.delay + .05);
      if (reducedMotion.matches || !pulse || pulse.direction < 0 || progress <= 0 || progress >= 1 || level <= origin + 5) {
        node.setAttribute('opacity', '0');
        continue;
      }
      const fall = progress * progress;
      const opacity = .75 * smoothstep(0, .16, progress) * (1 - smoothstep(.8, 1, progress));
      node.setAttribute('cx', (box.x + box.width * settings.impact).toFixed(3));
      node.setAttribute('cy', (origin + (level - origin - 2) * fall).toFixed(3));
      node.setAttribute('rx', '1.4');
      node.setAttribute('ry', (2.3 - fall * .6).toFixed(3));
      node.setAttribute('opacity', opacity.toFixed(4));
    }
  }

  function paint() {
    const clampedFill = Math.max(0, Math.min(1, fill));
    for (const scene of visibleScenes) {
      const { back, middle, front, foam, surface, water, highlights, box, bubbles, card } = scene;
      const frontPath = makeWave(scene, 2, true);
      back.setAttribute('d', makeWave(scene, 0, true));
      middle.setAttribute('d', makeWave(scene, 1, true));
      front.setAttribute('d', frontPath);
      surface.setAttribute('d', frontPath);
      foam.setAttribute('d', makeWave(scene, 2, false));
      water.style.visibility = clampedFill <= .0001 ? 'hidden' : 'visible';
      highlights.setAttribute('transform', `translate(${(Math.sin(visibleTime * .28) * 3).toFixed(3)} 0)`);
      const level = box.y + box.height * (1 - clampedFill);
      if (scene.shape === 'whale') {
        for (const [node, y, attribute] of [[scene.whaleEye,132,'fill'],[scene.mouth,152,'stroke']]) {
          const submerged = 1 - smoothstep(y - 4, y + 4, level);
          const light = card.classList.contains('dark') ? [190,220,232] : [40,65,81];
          const dark = card.classList.contains('dark') ? [24,46,64] : light;
          node.setAttribute(attribute, `rgb(${light.map((channel,index)=>Math.round(channel+(dark[index]-channel)*submerged)).join(' ')})`);
        }
      }
      for (const { node, y, original, light } of scene.readouts) {
        const weight = 1 - smoothstep(y - 7, y + 7, level);
        const ink = [25, 52, 74];
        const lightInk = node.classList.contains('value') ? [20, 48, 69] : [44, 73, 93];
        node.style.color = card.classList.contains('dark')
          ? `rgb(${original.map((channel, index) => Math.round(channel + (ink[index] - channel) * weight)).join(' ')})`
          : `rgb(${light.map((channel, index) => Math.round(channel + (lightInk[index] - channel) * weight)).join(' ')})`;
      }
      const depth = Math.max(0, box.y + box.height - level - 12);
      for (const bubble of bubbles) {
        const cycle = reducedMotion.matches ? bubble.phase : (visibleTime / bubble.period + bubble.phase) % 1;
        const opacity = .46 * smoothstep(0, .17, cycle) * (1 - smoothstep(.78, 1, cycle)) * Math.min(1, depth / 18);
        bubble.node.setAttribute('cx', (box.x + box.width * bubble.anchor + Math.sin(visibleTime * .8 + bubble.phase * 9) * 1.1).toFixed(3));
        bubble.node.setAttribute('cy', (box.y + box.height - 5 - cycle * depth).toFixed(3));
        bubble.node.setAttribute('r', (1.05 + cycle * .65).toFixed(3));
        bubble.node.setAttribute('opacity', opacity.toFixed(4));
      }
      card.dataset.fill = clampedFill.toFixed(5);
      card.dataset.velocity = velocity.toFixed(6);
      renderResponse(scene);
      renderPour(scene, level);
    }
  }

  function draw(now) {
    frameId = 0;
    if (!visibleScenes.length || document.hidden) { stopDrawing(); return; }
    const delta = lastFrame ? Math.min(.05, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    visibleTime += delta;
    const target = targetFill();
    if (reducedMotion.matches) {
      fill = target;
      velocity = 0;
      pulses.length = 0;
    } else {
      const steps = Math.max(1, Math.ceil(delta / .012));
      const step = delta / steps;
      for (let index = 0; index < steps; index++) {
        velocity += ((target - fill) * 110 - velocity * 18) * step;
        fill += velocity * step;
      }
      if (Math.abs(target - fill) < .00004 && Math.abs(velocity) < .0003) {
        fill = target;
        velocity = 0;
      }
      while (pulses.length && visibleTime - pulses[0].time > 2.8) pulses.shift();
    }
    paint();
    requestDraw();
  }

  function updateReadings() {
    for (const { card, shape } of scenes) {
      card.querySelector('.value').textContent = readError ? '—' : shape === 'panel' ? amount.toLocaleString('en-US') : (amount / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
      const target = card.querySelector('.goal');
      if (!target.querySelector('.goal-number')) {
        target.innerHTML = '<span class="goal-label">目标</span> <span class="goal-number">2 L</span><span class="goal-status" hidden>小目标达成啦<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.5 2.6 8.2C-.8 4.8 4.3.4 8 4c3.7-3.6 8.8.8 5.4 4.2Z"/></svg></span>';
      }
      const complete = Boolean(!readError && goal && amount >= goal);
      target.querySelector('.goal-label').hidden = !goal || complete;
      target.querySelector('.goal-number').textContent = goal ? `${goal / 1000} L` : '不设目标';
      target.querySelector('.goal-number').hidden = complete;
      target.querySelector('.goal-status').hidden = !complete;
      target.classList.toggle('is-complete', complete);
      target.title = goal ? `每日目标 ${goal.toLocaleString('en-US')} mL` : '不设置每日目标';
      target.setAttribute('aria-label', !goal ? '不设置每日目标' : complete ? `小目标达成啦，每日目标 ${goal} 毫升` : `每日目标 ${goal} 毫升`);
      const add = card.querySelector('.add');
      const quantity = add.querySelector('.add-quantity');
      if (quantity) quantity.textContent = String(cup);
      add.setAttribute('aria-label', `记录 ${cup} mL`);
      card.dataset.amount = String(amount);
    }
    measureReadouts();
    document.dispatchEvent(new CustomEvent('hydration:change', { detail: snapshot() }));
  }

  function changeAmount(next, direction) {
    amount = next;
    if (!reducedMotion.matches && visibleScenes.length && !document.hidden) {
      pulses.push({ time: visibleTime, direction });
      if (pulses.length > 12) pulses.shift();
    } else stopDrawing();
    updateReadings();
    requestDraw();
  }

  function reset(next) {
    amount = next;
    fill = targetFill(next);
    velocity = 0;
    pulses.length = 0;
    updateReadings();
    paint();
  }

  for (const button of document.querySelectorAll('.add')) {
    button.addEventListener('click', async () => {
      const result = await window.HydrationUI.action('add');
      if (result.ok) document.querySelector('#announcement').textContent = `已记录 ${result.state.cup} 毫升，今日共 ${result.state.total} 毫升`;
    });
  }
  window.HydrationUI.onState(state => {
    const previous = amount;
    const first = !stateReceived;
    stateReceived = true;
    readError = Boolean(state.readError);
    goal = state.goal;
    cup = state.cup;
    canUndo = Boolean(state.lastId) && !state.readError;
    for (const { card } of scenes) {
      card.classList.toggle('dark', state.appearance === 'dark');
      card.classList.toggle('light', state.appearance !== 'dark');
    }
    if (first || state.day !== document.body.dataset.day) reset(state.total);
    else if (previous !== state.total) changeAmount(state.total, state.total > previous ? 1 : -1);
    else { updateReadings(); paint(); requestDraw(); }
    document.body.dataset.day = state.day;
    syncVisibility();
  });
  document.addEventListener('visibilitychange', syncVisibility);
  reducedMotion.addEventListener('change', () => {
    stopDrawing();
    syncVisibility();
  });
  window.addEventListener('pagehide', () => {
    stopDrawing();
    intersections.disconnect();
    layouts.disconnect();
    selection.disconnect();
    scenes.forEach(scene => scene.engine?.destroy());
  }, { once: true });
  window.HydrationView = Object.freeze({ getState: snapshot });
  updateReadings();
  syncVisibility();
})();
