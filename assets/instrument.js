const tau = Math.PI * 2;
const { cos, sin } = Math;
const $ = (s) => document.querySelector(s);
const limit = (n, min, max) => Math.max(min, Math.min(n, max));
export const angleFor = (position, end) => (end ? (position / end) * 275 - 137.5 : 0);

// Render directly into the glass. The outer shell never needs a WebGL context.
export function mountScope({ select, stop, end, announce }) {
  const device = $('.instrument'),
    screen = $('#screen'),
    glass = $('#crt'),
    ctx = glass.getContext('2d');
  const dial = $('#dial');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = end,
    active = '',
    power = true,
    visible = true,
    level = 1,
    rate = reduced.matches ? 0 : 2;
  let time = 0,
    last = -1000,
    frame = 0,
    game = null;
  const speeds = [0, 0.4, 1, 1.9],
    gains = [0.7, 1, 1.2];
  const grid = document.createElement('canvas');
  grid.width = 660;
  grid.height = 518;
  const g = grid.getContext('2d');
  const glassTint = g.createRadialGradient(330, 259, 20, 330, 259, 355);
  glassTint.addColorStop(0, '#072514');
  glassTint.addColorStop(1, '#010902');
  g.fillStyle = glassTint;
  g.fillRect(0, 0, 660, 518);
  g.strokeStyle = 'rgba(114,225,151,.22)';
  g.lineWidth = 1.35;
  for (let x = 30; x < 660; x += 60) {
    g.beginPath();
    g.moveTo(x, 28);
    g.lineTo(x, 490);
    g.stroke();
  }
  for (let y = 19; y < 518; y += 60) {
    g.beginPath();
    g.moveTo(18, y);
    g.lineTo(642, y);
    g.stroke();
  }
  g.fillStyle = '#71e89880';
  for (let x = 30; x < 650; x += 12) g.fillRect(x, 254, 1.6, 10);
  for (let y = 19; y < 500; y += 12) g.fillRect(325, y, 10, 1.6);
  for (let x = 90; x <= 570; x += 120)
    for (let y = 79; y < 500; y += 120) {
      g.fillRect(x - 6, y, 13, 1.7);
      g.fillRect(x, y - 6, 1.7, 13);
    }
  function trace(t) {
    ctx.clearRect(0, 0, 660, 518);
    ctx.drawImage(grid, 0, 0);
    ctx.save();
    ctx.translate(330, 259);
    ctx.scale(1, gains[level]);
    const path = new Path2D();
    const stroke = (x, y, first) => (first ? path.moveTo(x, y) : path.lineTo(x, y));
    if (active === '2012') {
      for (let j = 0; j < 7; j++)
        for (let i = 0; i <= 230; i++) {
          const x = i * 2.62 - 301;
          stroke(x, (115 - j * 11) * sin(x / 52 + t * 2 + j * 0.19) * cos(x / 146 + t * 0.25), !i);
        }
    } else if (active === '2014') {
      for (let j = 0; j < 7; j++)
        for (let i = 0; i <= 220; i++) {
          const a = (i * tau) / 220;
          stroke((227 - j * 5) * sin(3 * a + t * 0.56 + j * 0.02), (167 - j * 4) * sin(2 * a), !i);
        }
    } else if (active === '2021') {
      for (let j = 0; j < 13; j++) {
        const a = j * 0.072 + t * 0.33,
          radius = 75 + j * 8;
        for (let i = 0; i <= 4; i++) {
          const b = (i * Math.PI) / 2 + a;
          stroke(radius * cos(b) * 1.15, radius * sin(b), !i);
        }
      }
    } else if (active === '2022') {
      // Coffee cup: cup, handle, saucer and three live steam traces.
      for (let k = 0; k < 3; k++) {
        const y = k * 3;
        path.moveTo(-122, -26 + y);
        path.bezierCurveTo(-110, 158 + y, 70, 158 + y, 82, -26 + y);
        path.ellipse(-20, -26 + y, 102, 15, 0, Math.PI * 2, Math.PI * 3);
        path.moveTo(81, -10 + y);
        path.bezierCurveTo(167, -33 + y, 151, 70 + y, 47, 69 + y);
        path.moveTo(152, 118 + y);
        path.ellipse(-20, 118 + y, 172, 14, 0, 0, tau);
        for (let j = -1; j <= 1; j++)
          for (let i = 0; i <= 90; i++) {
            const p = i / 90;
            stroke(j * 52 - 20 + (6 + p * 8) * sin(p * 6 + t * 2 + j * 0.9) + k * 3, -50 - p * 105, !i);
          }
      }
    } else if (active === '2024') {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++)
          for (let i = 0; i <= 140; i++) {
            const a = (i * tau) / 140,
              r = (j * tau) / 3 + t * 0.15;
            const x = (192 + k * 6) * cos(a),
              y = (58 + k * 3) * sin(a);
            stroke(x * cos(r) - y * sin(r), x * sin(r) + y * cos(r), !i);
          }
      path.moveTo(354 - 330, 0);
      path.arc(0, 0, 24, 0, tau);
    } else if (active === '2025') {
      for (let j = 0; j <= 25; j++)
        for (let i = 0; i <= 115; i++) {
          const x = (i / 115 - 0.5) * 520,
            y = (j - 12) * 12;
          const dist = Math.hypot(x, y);
          const h = cos(dist * 0.032 - t * 1.35) * Math.exp(-dist / 155) * 99;
          stroke(x * 0.94 - y * 0.26, y * 0.82 + 21 - h - 46 * cos(x * 0.021 + t * 0.5) * sin(j / 9), !i);
        }
    } else {
      // A moving XY trace with phase-shifted passes and a slow precession.
      for (let j = 0; j < 19; j++) {
        const q = j / 18 - 0.5;
        for (let i = 0; i <= 185; i++) {
          const a = (i * tau) / 185;
          const phase = t * 0.52 + q * 1.02;
          const r = 145 + 54 * cos(a * 3 + phase) + q * 28;
          const x = r * cos(a * 2 + 0.4) + 42 * cos(a + phase);
          const y = r * sin(a * 2 + 0.4) + 49 * sin(a + phase);
          stroke(1.11 * x - 0.08 * y, 0.815 * y + 0.08 * x, !i);
        }
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(44,245,116,.085)';
    ctx.stroke(path);
    ctx.lineWidth = 3.9;
    ctx.strokeStyle = 'rgba(78,255,144,.27)';
    ctx.stroke(path);
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = '#84ffa7';
    ctx.stroke(path);
    ctx.restore();
    ctx.font = '500 22px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#90f8ab';
    ctx.fillText('CH ' + String(current + 1).padStart(2, '0'), 50, 60);
    ctx.textAlign = 'right';
    ctx.fillText(active || 'X–Y', 608, 60);
    ctx.textAlign = 'left';
    ctx.fillText(['0.5', '1.0', '2.0'][level] + ' V', 50, 467);
    ctx.textAlign = 'right';
    ctx.fillText(['HOLD', '2 ms', '1 ms', '0.5 ms'][rate], 608, 467);
  }
  function render(now) {
    frame = 0;
    if (!power || !visible || document.hidden) return;
    if (game) {
      game.paint(now);
    } else if (now - last >= 40) {
      time += Math.min(65, now - last) * 0.001 * speeds[rate];
      last = now;
      trace(time);
    }
    if (game?.running || (!game && rate)) frame = requestAnimationFrame(render);
  }
  function redraw() {
    cancelAnimationFrame(frame);
    if (!power) return;
    last = performance.now();
    if (!game && visible && !document.hidden) trace(time);
    frame = requestAnimationFrame(render);
  }
  function setPower(on) {
    power = on;
    device.classList.toggle('off', !on);
    $('#power').setAttribute('aria-pressed', on);
    $('#power').title = on ? 'Ekranı kapat' : 'Ekranı aç';
    screen.setAttribute('aria-label', on ? 'Osiloskopta Yılan oyununu aç' : 'Ekranı aç');
    if (!on) quit();
    else if (!game) screen.title = 'Yılan oyna';
    redraw();
  }
  function quit() {
    game = null;
    device.classList.remove('gaming');
    screen.style.touchAction = '';
    screen.title = power ? 'Yılan oyna' : 'Ekranı aç';
    if (power) screen.setAttribute('aria-label', 'Osiloskopta Yılan oyununu aç');
    redraw();
  }
  $('#power').onclick = () => setPower(!power);
  $('#gain').onclick = () => {
    if (game) quit();
    level = (level + 1) % gains.length;
    $('#gain').style.setProperty('--turn', (level - 1) * 48 + 'deg');
    setPower(true);
  };
  function setSpeed(n) {
    rate = n;
    $('#speed').style.setProperty('--turn', (rate - 2) * 42 + 'deg');
    redraw();
  }
  $('#speed').onclick = () => {
    if (game) quit();
    setSpeed((rate + 1) % 4);
    setPower(true);
  };
  reduced.addEventListener('change', () => setSpeed(reduced.matches ? 0 : 2));
  setSpeed(rate);
  function visibility() {
    if (!visible || document.hidden) {
      game?.pause(true);
      cancelAnimationFrame(frame);
    } else redraw();
  }
  document.addEventListener('visibilitychange', visibility);
  new IntersectionObserver(
    ([item]) => {
      visible = item.isIntersecting;
      visibility();
    },
    { threshold: 0.05 },
  ).observe(device);
  let pointer = null;
  dial.setAttribute('aria-valuemax', end);
  dial.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    dial.setPointerCapture(e.pointerId);
    pointer = { x: e.clientX, y: e.clientY, start: current, moved: false };
    dial.classList.add('dragging');
    stop();
  };
  dial.onpointermove = (e) => {
    if (!pointer || !dial.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - pointer.x,
      dy = pointer.y - e.clientY;
    if (Math.hypot(dx, dy) < 4 && !pointer.moved) return;
    pointer.moved = true;
    const distance = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    const step = Math.max(12, Math.min(50, (dial.clientWidth * 1.55) / end));
    const n = limit(pointer.start + Math.round(distance / step), 0, end);
    if (n !== current) select(n);
  };
  dial.onpointerup = (e) => {
    if (pointer && !pointer.moved) select((current + 1) % (end + 1));
    pointer = null;
    dial.classList.remove('dragging');
  };
  dial.onlostpointercapture = () => {
    pointer = null;
    dial.classList.remove('dragging');
  };
  dial.onclick = (e) => {
    if (!e.detail) select((current + 1) % (end + 1));
  };
  dial.onkeydown = (e) => {
    const next = {
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      Home: 0,
      End: end,
      Enter: (current + 1) % (end + 1),
      ' ': (current + 1) % (end + 1),
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    select(limit(next, 0, end));
  };
  let swipe;
  screen.onclick = async () => {
    if (!power) {
      setPower(true);
      return;
    }
    if (game) {
      if (game.finished) quit();
      else {
        game.pause();
        redraw();
      }
      return;
    }
    stop();
    try {
      const { snake } = await import('./snake.js');
      if (!power || game) return;
      game = snake(ctx);
      device.classList.add('gaming');
      screen.style.touchAction = 'none';
      screen.title = 'Duraklat veya devam et';
      screen.setAttribute('aria-label', 'Yılan oyunu. Yön tuşlarıyla oyna, Escape ile çık.');
      screen.focus({ preventScroll: true });
      redraw();
      announce('Yön tuşlarıyla veya ekranda kaydırarak oyna. Çıkmak için Esc ya da güç düğmesi.');
    } catch {
      announce('Oyun yüklenemedi.');
    }
  };
  screen.onkeydown = (e) => {
    if (!game) return;
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      quit();
    }
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      game.turn(e.key);
      redraw();
    }
  };
  screen.onblur = () => {
    if (game) {
      game.pause(true);
      redraw();
    }
  };
  screen.ontouchstart = (e) => {
    swipe = e.touches[0];
  };
  screen.addEventListener(
    'touchend',
    (e) => {
      if (!game || !swipe) return;
      const dx = e.changedTouches[0].clientX - swipe.clientX,
        dy = e.changedTouches[0].clientY - swipe.clientY;
      if (Math.hypot(dx, dy) > 8) {
        e.preventDefault();
        game.turn(
          'Arrow' + (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'Left' : 'Right') : dy < 0 ? 'Up' : 'Down'),
        );
        redraw();
      }
    },
    { passive: false },
  );
  return (position, year) => {
    current = position;
    active = year;
    dial.setAttribute('aria-valuenow', position);
    dial.setAttribute('aria-valuetext', year || 'Bugün');
    dial.style.setProperty('--turn', angleFor(position, end) + 'deg');
    if (game) quit();
    setPower(true);
  };
}
