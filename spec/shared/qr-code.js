  // Draws a QR code as a picture. Bytes, error level M, up to version 20.
  /** Text to rows of true and false. Null when it is too long. */
  const qrSquares = (text) => {
    const data = [...new TextEncoder().encode(text)], EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
    const raw = (v) => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return Math.floor(n / 8); };
    let v = 1;
    while (v <= 20 && (raw(v) - EC[v] * BLOCKS[v]) * 8 < 4 + (v < 10 ? 8 : 16) + data.length * 8) v++;
    if (v > 20) return null;
    const room = raw(v) - EC[v] * BLOCKS[v], bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
    put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach((b) => put(b, 8)); put(0, Math.min(4, room * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const words = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((s, b) => s << 1 | b, 0));
    for (let i = 0; words.length < room; i++) words.push(i % 2 ? 17 : 236);
    const mul = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 285; z ^= (b >> i & 1) * a; } return z; };
    const gen = Array(EC[v]).fill(0); gen[EC[v] - 1] = 1;
    for (let i = 0, r = 1; i < EC[v]; i++) { for (let j = 0; j < EC[v]; j++) { gen[j] = mul(gen[j], r); if (j + 1 < EC[v]) gen[j] ^= gen[j + 1]; } r = mul(r, 2); }
    const n = BLOCKS[v], short = Math.floor(room / n), longs = room % n, parts = [], checks = [];
    for (let i = 0, k = 0; i < n; i++) { const part = words.slice(k, k += short + (i >= n - longs ? 1 : 0)), rest = Array(EC[v]).fill(0); for (const b of part) { const f = b ^ rest.shift(); rest.push(0); gen.forEach((g, j) => { rest[j] ^= mul(g, f); }); } parts.push(part); checks.push(rest); }
    const all = [];
    for (let i = 0; i <= short; i++) parts.forEach((p) => i < p.length && all.push(p[i]));
    for (let i = 0; i < EC[v]; i++) checks.forEach((c) => all.push(c[i]));
    const size = v * 4 + 17, grid = Array.from({ length: size }, () => Array(size)), fixed = Array.from({ length: size }, () => Array(size).fill(false));
    const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { grid[y][x] = !!on; fixed[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [a, b] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); set(a + i, b + j, d !== 2 && d !== 4); }
    if (v > 1) { const many = Math.floor(v / 7) + 2, gap = Math.ceil((v * 4 + 4) / (many * 2 - 2)) * 2, at = [6]; for (let p = size - 7; at.length < many; p -= gap) at.splice(1, 0, p); at.forEach((a, i) => at.forEach((b, j) => { if (i + j === 0 || i === 0 && j === many - 1 || j === 0 && i === many - 1) return; for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
    const format = (mask) => {
      let r = mask; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 1335;
      const f = (mask << 10 | r) ^ 21522, bit = (i) => f >> i & 1;
      for (let i = 0; i < 6; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, 1);
    };
    format(0);
    if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 7973; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = size - 11 + i % 3, y = Math.floor(i / 3); set(x, y, b >> i & 1); set(y, x, b >> i & 1); } }
    let k = 0;
    for (let right = size - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let i = 0; i < size; i++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - i : i; if (!fixed[y][x] && k < all.length * 8) { grid[y][x] = !!(all[k >> 3] >> 7 - (k & 7) & 1); k++; } } }
    const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = (m) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASK[m](x, y) === 0) grid[y][x] = !grid[y][x]; };
    const cost = () => {
      let sum = 0, dark = 0;
      for (const turned of [0, 1]) for (let y = 0; y < size; y++) { let run = 0, was = null, line = ""; for (let x = 0; x < size; x++) { const c = turned ? grid[x][y] : grid[y][x]; line += c ? 1 : 0; if (c === was) { run++; if (run === 5) sum += 3; else if (run > 5) sum++; } else { run = 1; was = c; } if (!turned && c) dark++; } for (const p of ["10111010000", "00001011101"]) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) sum += 40; }
      for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) sum += 3;
      return sum + Math.floor(Math.abs(dark / size / size * 20 - 10)) * 10;
    };
    let best = 0, low = Infinity;
    for (let m = 0; m < 8; m++) { flip(m); format(m); const c = cost(); if (c < low) { low = c; best = m; } flip(m); }
    flip(best); format(best);
    return grid;
  };
  const qrPicture = (text) => { const grid = qrSquares(text); return grid && art("", `0 0 ${grid.length} ${grid.length}`, `<path fill="currentColor" shape-rendering="crispEdges" d="${grid.map((row, y) => row.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : "").join("")).join("")}"/>`); };
