const byId = (id) => document.getElementById(id);
const { clips, images } = JSON.parse(byId('data').textContent);
const units = [...new Set(clips.map((c) => c.unit))];
const unit = byId('unit');
const menu = byId('clip');
const canvas = byId('canvas');
const slider = byId('slider');
const strip = byId('strip');
const drawings = new Map();
const title = (text) =>
  text.replace(/(^|[- ])([a-z])/g, (_, gap, c) => (gap ? ' ' : '') + c.toUpperCase());
const fixed = (value) => value.toFixed(1);
let direction = 'right';
let clip;
let index;
let started;
let timer;

byId('count').textContent =
  units.length + ' units & effects / ' + Object.keys(images).length + ' drawings';
for (const name of units) {
  unit.add(new Option(title(name), name));
}
for (const [name, data] of Object.entries(images)) {
  const img = new Image();
  img.src = 'data:image/png;base64,' + data;
  img.onload = () => {
    if (clip?.frames[index]?.image === name) {
      paint();
    }
  };
  drawings.set(name, img);
}

function selectUnit() {
  const labels = new Set(clips.filter((c) => c.unit === unit.value).map((c) => c.label));
  menu.replaceChildren(...Array.from(labels, (label) => new Option(title(label), label)));
  selectClip();
}

function selectClip() {
  stop();
  clip = clips.find(
    (c) => c.unit === unit.value && c.label === menu.value && c.direction === direction,
  );
  slider.max = clip.frames.length - 1;
  for (const id of ['left', 'right']) {
    byId(id).setAttribute('aria-pressed', String(direction === id));
  }
  strip.replaceChildren();
  for (const i of clip.changes) {
    const f = clip.frames[i];
    const button = document.createElement('button');
    const label = Math.round(f.ms) + ' ms';
    if (f.image) {
      const img = drawings.get(f.image).cloneNode();
      img.alt = f.image;
      if (f.mirrored) {
        img.style.transform = 'scaleX(-1)';
      }
      button.append(img);
    } else {
      button.append('Blank');
    }
    button.append(label);
    button.title = f.pose + ' · ' + label;
    button.onclick = () => seek(i);
    strip.append(button);
  }
  byId('sheet').href = clip.sheet;
  byId('json').href =
    'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(clip, null, 2));
  byId('json').download = clip.id + '.json';
  byId('metrics').textContent =
    'Largest backward step ' +
    fixed(clip.reverse) +
    ' · Largest rise ' +
    fixed(clip.rise) +
    ' world units';
  show(0);
}

function paint() {
  const f = clip.frames[index];
  const ctx = canvas.getContext('2d');
  const w = (canvas.width = Math.round(canvas.clientWidth * devicePixelRatio));
  const h = (canvas.height = Math.round(canvas.clientHeight * devicePixelRatio));
  const last = clip.frames.at(-1);
  const follow = byId('track').checked;
  const distance = follow ? clip.travel : 0;
  const offset = (distance * f.ms) / last.ms;
  const bounds = follow ? clip.tracked : clip.bounds;
  const scale = Math.min(w / Math.max(58, bounds.width + 16), h / Math.max(48, bounds.height + 12));
  const x = (v) => Math.round(w / 2 + (v - bounds.left - bounds.width / 2 - offset) * scale);
  const y = (v) => Math.round(h / 2 + (v - bounds.top - bounds.height / 2) * scale);
  const floor = Math.max(...clip.frames.map((frame) => frame.lowest ?? 0));
  const line = (x1, y1, x2, y2, color, width = 1) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width * devicePixelRatio;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  if (byId('guides').checked) {
    const gap = 8 * scale;
    for (let i = x(0) % gap; i < w; i += gap) {
      line(i, 0, i, h, '#ffffff0d');
    }
    for (let i = y(floor) % gap; i < h; i += gap) {
      line(0, i, w, i, '#ffffff0d');
    }
    if (floor) {
      line(0, y(floor), w, y(floor), '#6cf0d1');
    }
  }
  ctx.imageSmoothingEnabled = false;
  function sprite(frame, opacity) {
    if (!frame?.image) {
      return;
    }
    const source = drawings.get(frame.image);
    if (!source.complete) {
      return;
    }
    const shift = (distance * (f.ms - frame.ms)) / last.ms;
    const left = x(frame.left + shift);
    const right = x(frame.left + shift + frame.width);
    const top = y(frame.top);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(frame.mirrored ? right : left, top);
    if (frame.mirrored) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, 0, 0, right - left, y(frame.top + frame.height) - top);
    ctx.restore();
  }
  const change = clip.changes.findLastIndex((i) => i <= index);
  if (byId('ghost').checked && change > 0) {
    sprite(clip.frames[clip.changes[change - 1]], 0.3);
  }
  sprite(f, 1);
  if (!f.image) {
    ctx.fillStyle = '#cecbe2';
    ctx.font = 16 * devicePixelRatio + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Blank pose', w / 2, h / 2);
  } else if (byId('guides').checked) {
    ctx.setLineDash([4 * devicePixelRatio, 4 * devicePixelRatio]);
    line(x(f.crown), 0, x(f.crown), h, '#ffffff80');
    ctx.setLineDash([]);
    for (const [a, b] of f.contacts) {
      line(x(a), y(f.lowest), x(b), y(f.lowest), '#ffdf53', 3);
    }
  }
}

function show(next) {
  index = next;
  slider.value = index;
  const f = clip.frames[index];
  const end = clip.frames.at(-1).ms;
  byId('time').textContent = Math.round(f.ms) + ' / ' + Math.round(end) + ' ms';
  byId('number').textContent = 'Sample ' + (index + 1) + ' / ' + clip.frames.length;
  byId('file').textContent = f.image ? f.image + '.png' : 'Blank';
  byId('info').textContent = f.image
    ? f.pose +
      ' · x ' +
      fixed(f.left) +
      ' · y ' +
      fixed(f.top) +
      ' · ' +
      f.width +
      ' × ' +
      f.height +
      ' · center ' +
      fixed(f.center) +
      ' · bottom ' +
      fixed(f.lowest)
    : f.pose;
  const source = byId('source');
  source.hidden = !f.image;
  if (f.image) {
    source.href = drawings.get(f.image).src;
    source.download = f.image.split('/').at(-1) + '.png';
  }
  byId('sample').hidden = !f.file;
  if (f.file) {
    byId('sample').href = f.file;
  }
  const active = clip.changes.findLastIndex((i) => i <= index);
  for (const [i, button] of Array.from(strip.children).entries()) {
    button.setAttribute('aria-pressed', String(i === active));
  }
  paint();
}

function stop() {
  cancelAnimationFrame(timer);
  timer = undefined;
  byId('play').textContent = 'Play';
}

function seek(at) {
  stop();
  show(Math.max(0, Math.min(clip.frames.length - 1, at)));
}

function play() {
  if (timer !== undefined) {
    stop();
    return;
  }
  if (index === clip.frames.length - 1) {
    show(0);
  }
  const speed = Number(byId('speed').value);
  started = performance.now() - clip.frames[index].ms / speed;
  const end = clip.frames.at(-1).ms;
  byId('play').textContent = 'Pause';
  function tick(now) {
    const elapsed = Math.max(0, (now - started) * speed);
    if (elapsed >= end && !byId('loop').checked) {
      seek(clip.frames.length - 1);
      return;
    }
    const at = Math.floor(((elapsed % end) / end) * (clip.frames.length - 1));
    if (index !== at) {
      show(at);
    }
    timer = requestAnimationFrame(tick);
  }
  timer = requestAnimationFrame(tick);
}

unit.onchange = selectUnit;
menu.onchange = selectClip;
for (const id of ['left', 'right']) {
  byId(id).onclick = () => {
    direction = id;
    selectClip();
  };
}
for (const id of ['guides', 'ghost', 'track']) {
  byId(id).onchange = paint;
}
byId('speed').onchange = () => {
  if (timer !== undefined) {
    stop();
    play();
  }
};
byId('play').onclick = play;
byId('prev').onclick = () => seek(index - 1);
byId('next').onclick = () => seek(index + 1);
slider.oninput = () => seek(Number(slider.value));
window.addEventListener('keydown', (event) => {
  if (event.target.matches('select,input')) {
    return;
  }
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    seek(index + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
window.addEventListener('resize', paint);
selectUnit();
