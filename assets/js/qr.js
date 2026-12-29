/* ==========================================================================
   Zero-dependency QR Code generator (Model 2, ECC L, byte mode, versions 1–10)
   Sirf UPI payment URI ke liye — koi external API / CDN nahi.
   Algorithm: Kazuhiko Arase's "QR Code Generator for JavaScript" (MIT License),
   compact local port. Exposes: window.KASP.makeQrSvg(text, px)
   ========================================================================== */
(function () {
  "use strict";
  window.KASP = window.KASP || {};

  // ECC L: [count, totalCodewords, dataCodewords] per version
  const RS_L = [
    null,
    [1, 26, 19],
    [1, 44, 34],
    [1, 70, 55],
    [1, 100, 80],
    [1, 134, 108],
    [2, 86, 68],
    [2, 98, 78],
    [2, 121, 97],
    [2, 146, 116],
    [2, 86, 68, 2, 87, 69]
  ];
  const ALIGN = [
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];
  const G15 = 0x537, G15_MASK = 0x5412, G18 = 0x1F25;
  const PAD0 = 0xEC, PAD1 = 0x11;

  function bchDigit(d) {
    let n = 0;
    while (d !== 0) { n++; d >>>= 1; }
    return n;
  }
  function bchTypeInfo(data) {
    let d = data << 10;
    while (bchDigit(d) - bchDigit(G15) >= 0) d ^= G15 << (bchDigit(d) - bchDigit(G15));
    return ((data << 10) | d) ^ G15_MASK;
  }
  function bchTypeNumber(data) {
    let d = data << 12;
    while (bchDigit(d) - bchDigit(G18) >= 0) d ^= G18 << (bchDigit(d) - bchDigit(G18));
    return (data << 12) | d;
  }
  function gfMul(a, b) {
    let p = 0;
    for (let i = 7; i >= 0; i--) {
      p = (p << 1) ^ ((p >>> 7) * 0x11D);
      p ^= ((b >>> i) & 1) * a;
    }
    return p;
  }
  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      let root = 1; // α^i in GF(256)
      for (let k = 0; k < i; k++) root = gfMul(root, 2);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }
  function rsRemainder(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const rem = new Array(ecLen).fill(0);
    for (const b of data) {
      const factor = b ^ rem[0];
      rem.shift(); rem.push(0);
      for (let i = 0; i < ecLen; i++) rem[i] ^= gfMul(gen[i + 1], factor);
    }
    return rem;
  }
  function maskFn(mask, i, j) {
    switch (mask) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
      case 5: return (i * j) % 2 + (i * j) % 3 === 0;
      case 6: return ((i * j) % 2 + (i * j) % 3) % 2 === 0;
      default: return ((i * j) % 3 + (i + j) % 2) % 2 === 0;
    }
  }
  function getLostPoint(m, size) {
    let lost = 0;
    // level 1: adjacent same-color runs
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        let sameCount = 0, dark = m[i][j];
        for (let r = -1; r <= 1; r++) {
          if (i + r < 0 || size <= i + r) continue;
          for (let c = -1; c <= 1; c++) {
            if (j + c < 0 || size <= j + c) continue;
            if (r === 0 && c === 0) continue;
            if (dark === m[i + r][j + c]) sameCount++;
          }
        }
        if (sameCount > 5) lost += 3 + sameCount - 5;
      }
    }
    // level 2: finder-like patterns in rows & columns
    const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    for (let i = 0; i < size; i++) for (let j = 0; j <= size - 11; j++) {
      let rowHit = true, colHit = true;
      for (let k = 0; k < 11; k++) {
        if (m[i][j + k] !== !!pat[k]) rowHit = false;
        if (m[j + k][i] !== !!pat[k]) colHit = false;
      }
      if (rowHit) lost += 40;
      if (colHit) lost += 40;
    }
    // level 3: dark ratio balance
    let darkCount = 0;
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) if (m[i][j]) darkCount++;
    const ratio = Math.abs(darkCount * 100 / (size * size) - 50) / 5;
    lost += Math.floor(ratio) * 10;
    return lost;
  }

  function makeMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = -1, blocks = [];
    for (let v = 1; v <= 10; v++) {
      const spec = RS_L[v];
      const dataCap = spec.reduce((a, _, k) => k % 3 === 2 ? a + spec[k - 2] * spec[k] : a, 0);
      const countBits = v < 10 ? 8 : 16;
      const maxBytes = Math.floor((dataCap * 8 - 4 - countBits) / 8);
      if (bytes.length <= maxBytes) { ver = v; blocks = spec; break; }
    }
    if (ver < 0) throw new Error("QR payload too large");

    const size = ver * 4 + 17;
    const m = Array.from({ length: size }, () => new Array(size).fill(null));

    const probe = (row, col) => {
      for (let r = -1; r <= 7; r++) {
        if (row + r < 0 || size <= row + r) continue;
        for (let c = -1; c <= 7; c++) {
          if (col + c < 0 || size <= col + c) continue;
          m[row + r][col + c] =
            (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
            (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        }
      }
    };
    probe(0, 0); probe(0, size - 7); probe(size - 7, 0);

    const pos = ALIGN[ver - 1];
    for (const r of pos) for (const c of pos) {
      if (m[r][c] !== null) continue;
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        m[r + dr][c + dc] =
          dr === -2 || dr === 2 || dc === -2 || dc === 2 || (dr === 0 && dc === 0);
      }
    }
    for (let i = 8; i < size - 8; i++) {
      if (m[i][6] === null) m[i][6] = i % 2 === 0;
      if (m[6][i] === null) m[6][i] = i % 2 === 0;
    }

    // Type info (ECC L = 1)
    const setTypeInfo = (mask, active) => {
      const bits = active ? bchTypeInfo((1 << 3) | mask) : 0;
      for (let i = 0; i < 15; i++) {
        const mod = active && ((bits >>> i) & 1) === 1;
        if (i < 6) m[i][8] = mod;
        else if (i < 8) m[i + 1][8] = mod;
        else m[size - 15 + i][8] = mod;
      }
      for (let i = 0; i < 15; i++) {
        const mod = active && ((bits >>> i) & 1) === 1;
        if (i < 8) m[8][size - i - 1] = mod;
        else if (i < 9) m[8][15 - i - 1 + 1] = mod;
        else m[8][15 - i - 1] = mod;
      }
      m[size - 8][8] = active;
    };
    setTypeInfo(0, false); // reserve format modules before data placement
    m[size - 8][8] = true;
    if (ver >= 7) {
      const vBits = bchTypeNumber(ver);
      for (let i = 0; i < 18; i++) {
        m[Math.floor(i / 3)][i % 3 + size - 11] = ((vBits >>> i) & 1) === 1;
        m[i % 3 + size - 11][Math.floor(i / 3)] = ((vBits >>> i) & 1) === 1;
      }
    }

    // Bit buffer: byte mode
    const bitBuf = [];
    const put = (num, len) => { for (let i = len - 1; i >= 0; i--) bitBuf.push((num >>> i) & 1); };
    put(0b0100, 4);
    put(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) put(b, 8);

    const cap = blocks.reduce((a, _, k) => k % 3 === 2 ? a + blocks[k - 2] * blocks[k] : a, 0);
    if (bitBuf.length + 4 <= cap * 8) put(0, 4);
    while (bitBuf.length % 8 !== 0) put(0, 1);
    const raw = [];
    for (let i = 0; i < bitBuf.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bitBuf[i + j];
      raw.push(b);
    }
    for (let p = 0xEC; raw.length < cap; p ^= 0xEC ^ 0x11) raw.push(p);

    // RS blocks + interleaving
    const dBlocks = [], eBlocks = [];
    let off = 0;
    for (let k = 0; k < blocks.length; k += 3) {
      const cnt = blocks[k], total = blocks[k + 1], dc = blocks[k + 2];
      for (let n = 0; n < cnt; n++) {
        const chunk = raw.slice(off, off + dc);
        off += dc;
        dBlocks.push(chunk);
        eBlocks.push(rsRemainder(chunk, total - dc));
      }
    }
    const codewords = [];
    const maxD = Math.max(...dBlocks.map(b => b.length));
    for (let c = 0; c < maxD; c++) for (const b of dBlocks) if (c < b.length) codewords.push(b[c]);
    const maxE = Math.max(...eBlocks.map(b => b.length));
    for (let c = 0; c < maxE; c++) for (const b of eBlocks) if (c < b.length) codewords.push(b[c]);

    // Data placement with best mask (null = reserved function module)
    const base = m.map(row => row.slice());
    let bestMask = 0, bestLoss = Infinity, bestM = null;
    for (let mask = 0; mask < 8; mask++) {
      const cand = base.map(row => row.slice());
      let idx = 0, row = size - 1, dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col -= 1;
        while (true) {
          for (let c = 0; c < 2; c++) {
            const x = col - c;
            if (cand[row][x] === null) {
              let dark = idx < codewords.length * 8 &&
                ((codewords[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1;
              idx++;
              if (maskFn(mask, row, x)) dark = !dark;
              cand[row][x] = dark;
            }
          }
          row += dir;
          if (row < 0 || size <= row) { row -= dir; dir = -dir; break; }
        }
      }
      setTypeInfo(mask, true); // writes into m; copy format modules onto cand
      for (let i = 0; i < 15; i++) {
        const r1 = i < 6 ? i : (i < 8 ? i + 1 : size - 15 + i);
        cand[r1][8] = m[r1][8];
        const c2 = i < 8 ? size - i - 1 : (i < 9 ? 7 : 15 - i - 1);
        cand[8][c2] = m[8][c2];
      }
      cand[size - 8][8] = m[size - 8][8];
      const loss = getLostPoint(cand, size);
      if (loss < bestLoss) { bestLoss = loss; bestMask = mask; bestM = cand; }
    }
    setTypeInfo(bestMask, true);
    for (let i = 0; i < 15; i++) {
      const r1 = i < 6 ? i : (i < 8 ? i + 1 : size - 15 + i);
      bestM[r1][8] = m[r1][8];
      const c2 = i < 8 ? size - i - 1 : (i < 9 ? 7 : 15 - i - 1);
      bestM[8][c2] = m[8][c2];
    }
    bestM[size - 8][8] = m[size - 8][8];
    return { matrix: bestM, size, version: ver, mask: bestMask };
  }

  window.KASP.makeQrSvg = function (text, px) {
    const { matrix: m, size } = makeMatrix(text);
    const q = 4, dim = size + 2 * q;
    const rects = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (m[r][c]) rects.push('<rect x="' + (c + q) + '" y="' + (r + q) + '" width="1" height="1"/>');
    }
    const outPx = px || 160;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + ' ' + dim +
      '" width="' + outPx + '" height="' + outPx +
      '" shape-rendering="crispEdges" role="img" aria-label="UPI भुगतान QR कोड"><rect width="' + dim + '" height="' + dim +
      '" fill="#fff"/><g fill="#0d0507">' + rects.join('') + '</g></svg>';
  };
})();
