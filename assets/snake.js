// 20 by 14 cells. A direction takes effect on the next clock tick.
export function snake(ctx) {
  let body = [
      [9, 7],
      [8, 7],
      [7, 7],
    ],
    target = [14, 7],
    dir = [1, 0],
    pending = dir,
    state = 'ready',
    last = 0;
  const ways = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const cell = ([x, y]) => ctx.fillRect(51 + x * 28, 66 + y * 28, 24, 24);
  function advance() {
    dir = pending;
    const [x, y] = [body[0][0] + dir[0], body[0][1] + dir[1]];
    const eating = x === target[0] && y === target[1];
    if (
      x < 0 ||
      y < 0 ||
      x >= 20 ||
      y >= 14 ||
      body.slice(0, eating ? body.length : -1).some(([a, b]) => a === x && b === y)
    ) {
      state = 'over';
      return;
    }
    body.unshift([x, y]);
    if (!eating) body.pop();
    else if (body.length === 280) state = 'won';
    else
      do {
        target = [Math.floor(Math.random() * 20), Math.floor(Math.random() * 14)];
      } while (body.some(([a, b]) => a === target[0] && b === target[1]));
  }
  return {
    get running() {
      return state === 'running';
    },
    get finished() {
      return state === 'over' || state === 'won';
    },
    turn(key) {
      if (this.finished) return;
      const next = ways[key];
      if (!next || (next[0] === -dir[0] && next[1] === -dir[1])) return;
      pending = next;
      state = 'running';
    },
    pause(force = false) {
      if (!this.finished) state = state === 'running' || force ? 'pause' : 'running';
    },
    paint(now) {
      if (this.running && now - last > Math.max(90, 240 - (body.length - 3) * 7)) {
        last = now;
        advance();
      }
      ctx.clearRect(0, 0, 660, 518);
      ctx.fillStyle = '#071c10';
      ctx.fillRect(0, 0, 660, 518);
      ctx.strokeStyle = '#64df8d';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 61, 567, 398);
      ctx.fillStyle = '#9cffae';
      ctx.textAlign = 'center';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('YILAN   /   ' + (body.length - 3), 330, 45);
      body.forEach(cell);
      ctx.fillStyle = '#f6fc84';
      cell(target);
      ctx.fillStyle = '#caffcb';
      ctx.font = 'bold 23px monospace';
      ctx.fillText(
        {
          ready: 'Yön tuşu veya kaydır',
          pause: 'Devam etmek için dokun',
          running: 'Dokunarak duraklat',
          over: 'Bitti · Çıkmak için dokun',
          won: 'Kazandın!',
        }[state],
        330,
        494,
      );
    },
  };
}
