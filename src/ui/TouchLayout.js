const controls = {
  'btn-mobile-pause': 'Pause', 'touch-steer-pad': 'Steering',
  'touch-autorun': 'Auto-run', 'touch-brake': 'Brake',
  'touch-haak': 'Boost', 'touch-nitro': 'Nitro', 'touch-jump': 'Jump',
};
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Snap to the nearest free edge when a control would cover another.
// This also handles a saved landscape layout on a narrower screen.
export function fitButton(cx, cy, w, h, bounds, occupied) {
  const x = clamp(cx - w / 2, bounds.left, bounds.right - w);
  const y = clamp(cy - h / 2, bounds.top, bounds.bottom - h);
  const xs = [x], ys = [y];
  for (const r of occupied) {
    xs.push(r.x - w - 6, r.x + r.w + 6);
    ys.push(r.y - h - 6, r.y + r.h + 6);
  }
  let best = { x, y, w, h }, distance = Infinity;
  for (const a of xs) for (const b of ys) {
    if (a < bounds.left || b < bounds.top || a + w > bounds.right + .01 || b + h > bounds.bottom + .01) continue;
    const d = (x-a)**2 + (y-b)**2;
    if (d >= distance || occupied.some(r => a < r.x+r.w+5 && a+w+5 > r.x && b < r.y+r.h+5 && b+h+5 > r.y)) continue;
    best = {x:a, y:b, w, h};
    if (!d) return best;
    distance = d;
  }
  return best;
}

export function setupTouchLayout(settings) {
  const editor = document.getElementById('layout-editor');
  const surface = document.getElementById('layout-surface');
  const size = document.getElementById('layout-size');
  const pad = document.getElementById('touch-controls');
  const live = {}, preview = {};
  let draft, selected, drag, boxes;
  const ids = Object.keys(controls);
  const zoom = (layout, id) => clamp(Number(layout[id]?.size) || 1, .8, 1.65);

  function place(nodes, layout, moving) {
    // The editor shares the actual control geometry and safe-area insets.
    const bounds = surface.getBoundingClientRect();
    const placed = {};
    const occupied = [];
    const scale = Number(settings.get('touchScale')) || 1;
    const left = bounds.left, right = bounds.right, bottom = bounds.bottom;
    const geometry = {};
    for (const id of ids) {
      const node = nodes[id];
      const s = scale * zoom(layout, id);
      geometry[id] = {s, w:node.offsetWidth*s, h:node.offsetHeight*s};
    }
    const defaults = {
      'btn-mobile-pause': [right, bounds.top],
      'touch-steer-pad': [left, bottom],
      'touch-autorun': [left, bottom - geometry['touch-steer-pad'].h - 9],
      'touch-brake': [left + geometry['touch-autorun'].w + 9, bottom - geometry['touch-steer-pad'].h - 9],
      'touch-haak': [right, bottom],
      'touch-nitro': [right - geometry['touch-haak'].w - 12, bottom],
      'touch-jump': [right - 4, bottom - geometry['touch-haak'].h - 10],
    };
    const order = moving ? [...ids.filter(id => id !== moving), moving] : ids;
    for (const id of order) {
      const node = nodes[id], saved = layout[id];
      const {s, w, h} = geometry[id];
      const [x, y] = defaults[id];
      const pause = id === 'btn-mobile-pause';
      const cx = Number.isFinite(saved?.x) ? saved.x * innerWidth : x + (x < innerWidth/2 ? w/2 : -w/2);
      const cy = Number.isFinite(saved?.y) ? saved.y * innerHeight : y + (pause ? h/2 : -h/2);
      const minY = bounds.top + (pause && cx >= right - 66 ? 0 : Math.min(101, innerHeight * .33));
      const box = fitButton(cx, cy, w, h, { left, right, top:minY, bottom }, occupied);
      placed[id] = box;
      occupied.push(box);
      node.style.left = (box.x + (w - w/s)/2) + 'px';
      node.style.top = (box.y + (h - h/s)/2) + 'px';
      node.style.setProperty('--btn-scale', String(s));
    }
    return placed;
  }

  function apply() {
    if (editor.open) {
      drag = null;
      boxes = place(preview, draft);
      return;
    }
    if (!pad.classList.contains('hidden')) place(live, settings.get('touchLayout') || {});
  }

  function select(id) {
    selected = id;
    for (const key of ids) preview[key].classList.toggle('selected', id === key);
    document.getElementById('layout-name').textContent = controls[id];
    size.value = Math.round(zoom(draft, id) * 100);
    document.getElementById('layout-percent').textContent = size.value + '%';
  }

  function adjust(x, y, s) {
    draft[selected] = {x:x/innerWidth, y:y/innerHeight, size:s};
    boxes = place(preview, draft, selected);
    const box = boxes[selected];
    draft[selected].x = (box.x + box.w/2)/innerWidth;
    draft[selected].y = (box.y + box.h/2)/innerHeight;
  }

  for (const id of ids) {
    const original = live[id] = document.getElementById(id);
    original.classList.add('layout-button');
    const node = preview[id] = original.cloneNode(true);
    node.removeAttribute('id');
    node.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
    node.classList.remove('hidden');
    node.tabIndex = 0;
    node.setAttribute('aria-label', controls[id]);
    if (id === 'touch-steer-pad') {
      node.setAttribute('role', 'group');
      node.querySelectorAll('button').forEach(n => n.tabIndex = -1);
    }
    editor.appendChild(node);
    node.addEventListener('focus', () => select(id));
    node.addEventListener('pointerdown', event => {
      if (drag || event.button !== 0) return;
      event.preventDefault();
      select(id);
      if (node.setPointerCapture) {
        try { node.setPointerCapture(event.pointerId); } catch {}
      }
      const b = boxes[id];
      drag = {pointer:event.pointerId, dx:b.x + b.w/2 - event.clientX, dy:b.y + b.h/2 - event.clientY};
    });
    node.addEventListener('pointermove', e => {
      if (e.pointerId !== drag?.pointer || id !== selected) return;
      adjust(e.clientX + drag.dx, e.clientY + drag.dy, zoom(draft, id));
    });
    const endDrag = e => { if (drag?.pointer === e.pointerId) drag = null; };
    node.addEventListener('pointerup', endDrag);
    node.addEventListener('pointercancel', endDrag);
    node.addEventListener('lostpointercapture', endDrag);
    node.addEventListener('keydown', e => {
      const dir = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowDown:[0,1], ArrowUp:[0,-1]}[e.key];
      if (!dir) return;
      e.preventDefault();
      const b = boxes[id];
      adjust(b.x + b.w/2 + dir[0]*8, b.y + b.h/2 + dir[1]*8, zoom(draft, id));
    });
  }

  // Measure safe insets even when the editor dialog is closed.
  document.body.appendChild(surface);
  size.addEventListener('input', () => {
    const b = boxes[selected];
    adjust(b.x + b.w/2, b.y + b.h/2, Number(size.value)/100);
    select(selected);
  });
  editor.querySelector('[data-edit=reset]').onclick = () => {
    draft = {};
    select('touch-jump');
    apply();
  };
  editor.querySelector('[data-edit=cancel]').onclick = () => editor.close();
  editor.querySelector('[data-edit=save]').onclick = () => {
    settings.set('touchLayout', draft);
    editor.close();
    apply();
  };
  editor.addEventListener('close', () => {
    document.body.classList.remove('editing-layout');
    drag = null;
  });
  return {
    apply,
    open() {
      draft = { ...settings.get('touchLayout') };
      document.body.classList.add('editing-layout');
      editor.showModal();
      select('touch-jump');
      apply();
    },
  };
}
