(function (root) {
    "use strict";

    /**
     * Pure JavaScript ISO/IEC 18004 QR Code Generator (Byte mode, Versions 1-40, EC Level L).
     * Works 100% offline with zero external dependencies and renders to <canvas> or matrix.
     */

    // Each entry: [ecCodewordsPerBlock, group1Blocks, group1DataCw, group2Blocks, group2DataCw]
    const RS_BLOCKS_L = [
        null,
        [7, 1, 19, 0, 0],     // v1
        [10, 1, 34, 0, 0],    // v2
        [15, 1, 55, 0, 0],    // v3
        [20, 1, 80, 0, 0],    // v4
        [26, 1, 108, 0, 0],   // v5
        [18, 2, 68, 0, 0],    // v6
        [20, 2, 78, 0, 0],    // v7
        [24, 2, 97, 0, 0],    // v8
        [30, 2, 116, 0, 0],   // v9
        [18, 2, 68, 2, 69],   // v10
        [20, 4, 81, 0, 0],    // v11
        [24, 2, 92, 2, 93],   // v12
        [26, 4, 107, 0, 0],   // v13
        [30, 3, 115, 1, 116], // v14
        [22, 5, 87, 1, 88],   // v15
        [24, 5, 98, 1, 99],   // v16
        [28, 1, 107, 5, 108], // v17
        [30, 5, 120, 1, 121], // v18
        [28, 3, 113, 4, 114], // v19
        [28, 3, 107, 5, 108], // v20
        [28, 4, 116, 4, 117], // v21
        [28, 2, 111, 7, 112], // v22
        [30, 4, 121, 5, 122], // v23
        [30, 6, 117, 4, 118], // v24
        [26, 8, 106, 4, 107], // v25
        [28, 10, 114, 2, 115],// v26
        [30, 8, 122, 4, 123], // v27
        [30, 3, 117, 10, 118],// v28
        [30, 7, 116, 7, 117], // v29
        [30, 5, 115, 10, 116],// v30
        [30, 13, 115, 3, 116],// v31
        [30, 17, 115, 0, 0],  // v32
        [30, 17, 115, 1, 116],// v33
        [30, 13, 115, 6, 116],// v34
        [30, 12, 121, 7, 122],// v35
        [30, 6, 121, 14, 122],// v36
        [30, 17, 122, 4, 123],// v37
        [30, 4, 122, 18, 123],// v38
        [30, 20, 117, 4, 118],// v39
        [30, 19, 118, 6, 119] // v40
    ];

    const ALIGNMENT_POSITIONS = [
        [],
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ];

    // GF(256) with primitive polynomial 0x11D
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (function initGf() {
        let x = 1;
        for (let i = 0; i < 255; i += 1) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i += 1) {
            GF_EXP[i] = GF_EXP[i - 255];
        }
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGeneratorPoly(degree) {
        let poly = [1];
        for (let i = 0; i < degree; i += 1) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = GF_EXP[i];
            for (let j = 0; j < poly.length; j += 1) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsComputeEc(data, ecCount) {
        const gen = rsGeneratorPoly(ecCount);
        const res = new Uint8Array(ecCount);
        for (let i = 0; i < data.length; i += 1) {
            const factor = data[i] ^ res[0];
            for (let j = 0; j < ecCount - 1; j += 1) {
                res[j] = res[j + 1];
            }
            res[ecCount - 1] = 0;
            if (factor !== 0) {
                for (let j = 0; j < ecCount; j += 1) {
                    res[j] ^= gfMul(gen[j + 1], factor);
                }
            }
        }
        return res;
    }

    function getBchFormatBits(ecLevelBits, maskPattern) {
        const data = ((ecLevelBits & 0x3) << 3) | (maskPattern & 0x7);
        let d = data << 10;
        const poly = 0x537;
        for (let i = 14; i >= 10; i -= 1) {
            if (d & (1 << i)) {
                d ^= poly << (i - 10);
            }
        }
        return ((data << 10) | d) ^ 0x5412;
    }

    function getBchVersionBits(version) {
        let d = version << 12;
        const poly = 0x1f25;
        for (let i = 17; i >= 12; i -= 1) {
            if (d & (1 << i)) {
                d ^= poly << (i - 12);
            }
        }
        return (version << 12) | d;
    }

    function chooseVersion(byteLength) {
        for (let v = 1; v <= 40; v += 1) {
            const [, g1Count, g1Data, g2Count, g2Data] = RS_BLOCKS_L[v];
            const totalDataCw = g1Count * g1Data + g2Count * g2Data;
            const charCountBits = v <= 9 ? 8 : 16;
            const totalBitsNeeded = 4 + charCountBits + byteLength * 8;
            if (totalBitsNeeded <= totalDataCw * 8) {
                return v;
            }
        }
        throw new Error(`Text too long for QR code (${byteLength} bytes; max 2953 bytes).`);
    }

    function encodeDataCodewords(bytes, version) {
        const [ecPerBlock, g1Count, g1Data, g2Count, g2Data] = RS_BLOCKS_L[version];
        const totalDataCw = g1Count * g1Data + g2Count * g2Data;
        const charCountBits = version <= 9 ? 8 : 16;

        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i -= 1) {
                bits.push((val >>> i) & 1);
            }
        };

        // Byte mode = 0100
        pushBits(0x4, 4);
        pushBits(bytes.length, charCountBits);
        for (let i = 0; i < bytes.length; i += 1) {
            pushBits(bytes[i], 8);
        }

        // Terminator (up to 4 zero bits)
        const maxBits = totalDataCw * 8;
        const termLen = Math.min(4, maxBits - bits.length);
        for (let i = 0; i < termLen; i += 1) bits.push(0);

        // Pad to byte boundary
        while (bits.length % 8 !== 0) bits.push(0);

        // Convert to bytes and pad with 0xEC, 0x11
        const dataCw = [];
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let j = 0; j < 8; j += 1) {
                b = (b << 1) | bits[i + j];
            }
            dataCw.push(b);
        }
        let padToggle = 0;
        while (dataCw.length < totalDataCw) {
            dataCw.push(padToggle === 0 ? 0xec : 0x11);
            padToggle ^= 1;
        }

        // Split into RS blocks & interleave
        const dataBlocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let i = 0; i < g1Count; i += 1) {
            const blk = dataCw.slice(offset, offset + g1Data);
            offset += g1Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsComputeEc(blk, ecPerBlock));
        }
        for (let i = 0; i < g2Count; i += 1) {
            const blk = dataCw.slice(offset, offset + g2Data);
            offset += g2Data;
            dataBlocks.push(blk);
            ecBlocks.push(rsComputeEc(blk, ecPerBlock));
        }

        const interleaved = [];
        const maxDataLen = Math.max(g1Data, g2Data);
        for (let col = 0; col < maxDataLen; col += 1) {
            for (let b = 0; b < dataBlocks.length; b += 1) {
                if (col < dataBlocks[b].length) {
                    interleaved.push(dataBlocks[b][col]);
                }
            }
        }
        for (let col = 0; col < ecPerBlock; col += 1) {
            for (let b = 0; b < ecBlocks.length; b += 1) {
                interleaved.push(ecBlocks[b][col]);
            }
        }
        return interleaved;
    }

    function buildBaseMatrix(version) {
        const size = 17 + version * 4;
        const grid = Array.from({ length: size }, () => new Int8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

        const setFunc = (r, c, dark) => {
            if (r < 0 || c < 0 || r >= size || c >= size) return;
            grid[r][c] = dark ? 1 : 0;
            isFunc[r][c] = 1;
        };

        const placeFinder = (top, left) => {
            for (let dr = -1; dr <= 7; dr += 1) {
                for (let dc = -1; dc <= 7; dc += 1) {
                    const r = top + dr;
                    const c = left + dc;
                    if (r < 0 || c < 0 || r >= size || c >= size) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const dark = inOuter && (
                        dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
                        (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
                    );
                    setFunc(r, c, dark);
                }
            }
        };

        placeFinder(0, 0);
        placeFinder(0, size - 7);
        placeFinder(size - 7, 0);

        // Timing patterns
        for (let i = 8; i < size - 8; i += 1) {
            const dark = i % 2 === 0;
            if (!isFunc[6][i]) setFunc(6, i, dark);
            if (!isFunc[i][6]) setFunc(i, 6, dark);
        }

        // Alignment patterns (only skip positions overlapping the 3 finder patterns)
        const pos = ALIGNMENT_POSITIONS[version];
        for (let i = 0; i < pos.length; i += 1) {
            for (let j = 0; j < pos.length; j += 1) {
                const r = pos[i];
                const c = pos[j];
                if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 8) || (r >= size - 8 && c <= 8)) {
                    continue;
                }
                for (let dr = -2; dr <= 2; dr += 1) {
                    for (let dc = -2; dc <= 2; dc += 1) {
                        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                        setFunc(r + dr, c + dc, dark);
                    }
                }
            }
        }

        // Reserve format info cells & dark module
        for (let i = 0; i < 9; i += 1) {
            if (i !== 6) {
                if (!isFunc[8][i]) setFunc(8, i, false);
                if (!isFunc[i][8]) setFunc(i, 8, false);
            }
        }
        for (let i = 0; i < 8; i += 1) {
            setFunc(8, size - 1 - i, false);
            if (i < 7) setFunc(size - 1 - i, 8, false);
        }
        setFunc(size - 8, 8, true);

        // Version info (versions >= 7)
        if (version >= 7) {
            const vBits = getBchVersionBits(version);
            for (let i = 0; i < 18; i += 1) {
                const dark = ((vBits >>> i) & 1) === 1;
                const a = Math.floor(i / 3);
                const b = (i % 3) + size - 11;
                setFunc(a, b, dark);
                setFunc(b, a, dark);
            }
        }

        return { size, grid, isFunc };
    }

    function placeCodewords(size, grid, isFunc, codewords) {
        let bitIdx = 0;
        const totalBits = codewords.length * 8;
        let up = true;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let step = 0; step < size; step += 1) {
                const r = up ? size - 1 - step : step;
                for (let offset = 0; offset < 2; offset += 1) {
                    const c = right - offset;
                    if (isFunc[r][c]) continue;
                    let bit = 0;
                    if (bitIdx < totalBits) {
                        const byteVal = codewords[bitIdx >>> 3];
                        bit = (byteVal >>> (7 - (bitIdx & 7))) & 1;
                        bitIdx += 1;
                    }
                    grid[r][c] = bit;
                }
            }
            up = !up;
        }
    }

    function maskMatches(mask, r, c) {
        switch (mask) {
            case 0: return (r + c) % 2 === 0;
            case 1: return r % 2 === 0;
            case 2: return c % 3 === 0;
            case 3: return (r + c) % 3 === 0;
            case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
            case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
            case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
            case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
            default: return false;
        }
    }

    function applyFormatBits(grid, size, mask) {
        // EC Level L = 01
        const fmt = getBchFormatBits(0x1, mask);
        for (let i = 0; i < 15; i += 1) {
            const dark = ((fmt >>> i) & 1) === 1 ? 1 : 0;
            if (i < 6) grid[i][8] = dark;
            else if (i < 8) grid[i + 1][8] = dark;
            else grid[size - 15 + i][8] = dark;

            if (i < 8) grid[8][size - 1 - i] = dark;
            else if (i < 9) grid[8][15 - i] = dark;
            else grid[8][14 - i] = dark;
        }
        grid[size - 8][8] = 1;
    }

    function computePenalty(grid, size) {
        let penalty = 0;

        // Rule 1: 5+ consecutive same-color modules in row/col
        for (let r = 0; r < size; r += 1) {
            let runColor = grid[r][0];
            let runLen = 1;
            for (let c = 1; c < size; c += 1) {
                if (grid[r][c] === runColor) {
                    runLen += 1;
                } else {
                    if (runLen >= 5) penalty += 3 + (runLen - 5);
                    runColor = grid[r][c];
                    runLen = 1;
                }
            }
            if (runLen >= 5) penalty += 3 + (runLen - 5);
        }
        for (let c = 0; c < size; c += 1) {
            let runColor = grid[0][c];
            let runLen = 1;
            for (let r = 1; r < size; r += 1) {
                if (grid[r][c] === runColor) {
                    runLen += 1;
                } else {
                    if (runLen >= 5) penalty += 3 + (runLen - 5);
                    runColor = grid[r][c];
                    runLen = 1;
                }
            }
            if (runLen >= 5) penalty += 3 + (runLen - 5);
        }

        // Rule 2: 2x2 blocks
        for (let r = 0; r < size - 1; r += 1) {
            for (let c = 0; c < size - 1; c += 1) {
                const v = grid[r][c];
                if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
                    penalty += 3;
                }
            }
        }

        // Rule 3: 1:1:3:1:1 finder-like pattern with 4 light modules on either side
        const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
        const patB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
        for (let r = 0; r < size; r += 1) {
            for (let c = 0; c <= size - 11; c += 1) {
                let mA = true;
                let mB = true;
                for (let k = 0; k < 11; k += 1) {
                    if (grid[r][c + k] !== patA[k]) mA = false;
                    if (grid[r][c + k] !== patB[k]) mB = false;
                }
                if (mA || mB) penalty += 40;
            }
        }
        for (let c = 0; c < size; c += 1) {
            for (let r = 0; r <= size - 11; r += 1) {
                let mA = true;
                let mB = true;
                for (let k = 0; k < 11; k += 1) {
                    if (grid[r + k][c] !== patA[k]) mA = false;
                    if (grid[r + k][c] !== patB[k]) mB = false;
                }
                if (mA || mB) penalty += 40;
            }
        }

        // Rule 4: dark module ratio deviation from 50%
        let darkCount = 0;
        for (let r = 0; r < size; r += 1) {
            for (let c = 0; c < size; c += 1) {
                if (grid[r][c] === 1) darkCount += 1;
            }
        }
        const percent = (darkCount * 100) / (size * size);
        const k = Math.floor(Math.abs(percent - 50) / 5);
        penalty += k * 10;

        return penalty;
    }

    function toMatrix(text) {
        const str = String(text || "");
        const bytes = new TextEncoder().encode(str);
        const version = chooseVersion(bytes.length);
        const codewords = encodeDataCodewords(bytes, version);
        const { size, grid, isFunc } = buildBaseMatrix(version);
        placeCodewords(size, grid, isFunc, codewords);

        let bestMask = 0;
        let bestPenalty = Infinity;
        let bestGrid = null;

        for (let mask = 0; mask < 8; mask += 1) {
            const candidate = grid.map((row) => new Int8Array(row));
            for (let r = 0; r < size; r += 1) {
                for (let c = 0; c < size; c += 1) {
                    if (!isFunc[r][c] && maskMatches(mask, r, c)) {
                        candidate[r][c] ^= 1;
                    }
                }
            }
            applyFormatBits(candidate, size, mask);
            const p = computePenalty(candidate, size);
            if (p < bestPenalty) {
                bestPenalty = p;
                bestMask = mask;
                bestGrid = candidate;
            }
        }

        return {
            version,
            size,
            mask: bestMask,
            byteLength: bytes.length,
            modules: bestGrid
        };
    }

    function renderToCanvas(canvas, text, options) {
        const opts = options || {};
        const targetPx = Math.max(160, Number(opts.size) || 240);
        const quiet = Number.isFinite(opts.margin) ? Math.max(4, opts.margin) : 4;
        const fg = opts.darkColor || "#000000";
        const bg = opts.lightColor || "#ffffff";

        const qr = toMatrix(text);
        const totalModules = qr.size + quiet * 2;
        const scale = Math.max(3, Math.floor(targetPx / totalModules));
        const pxSize = totalModules * scale;

        canvas.width = pxSize;
        canvas.height = pxSize;
        if (canvas.style) {
            const maxDisplay = Number(opts.maxDisplayPx) || 240;
            const displaySize = pxSize <= maxDisplay ? pxSize : maxDisplay;
            canvas.style.width = `${displaySize}px`;
            canvas.style.height = `${displaySize}px`;
        }
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, pxSize, pxSize);
        ctx.fillStyle = fg;

        for (let r = 0; r < qr.size; r += 1) {
            for (let c = 0; c < qr.size; c += 1) {
                if (qr.modules[r][c] === 1) {
                    ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                }
            }
        }
        return qr;
    }

    root.QrCodeGenerator = {
        toMatrix,
        renderToCanvas
    };
})(typeof globalThis !== "undefined" ? globalThis : window);
