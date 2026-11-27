"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";

// Fallback swatches when the colors list is left empty.
const FALLBACK_COLORS = ["#FFFFFF", "#FFFFFF"];
// A cleared row flashes white this many times before it collapses away.
const CLEAR_BLINKS = 2;
const BLINK_MS = 90;

// The seven tetromino shapes, each a list of [col, row] cells in its spawn rotation.
const SHAPES: Array<Array<[number, number]>> = [
  [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
  ], // I
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ], // J
  [
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ], // L
  [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ], // S
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ], // Z
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ], // T
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ], // O
];

// Seeded PRNG so a board of a given size always plays out consistently
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

import { parseRgba255 } from "@/core/utils/webglUtils";

function parseColor(color: string): [number, number, number, number] {
  return parseRgba255(color, [255, 255, 255, 1]);
}

const rgba = (c: [number, number, number, number], alpha = 1) =>
  `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${c[3] * alpha})`;

export interface PixelTetrisProps {
  boardColor?: string;
  colors?: string[];
  movement?: number;
  cellSize?: number;
  mobileCellSize?: number;
  gap?: number;
  rounded?: number;
  dropSpeed?: number;
  maxStackHeight?: number;
  mobileMaxStackHeight?: number;
  prefillRows?: number;
  mobilePrefillRows?: number;
  style?: CSSProperties;
  className?: string;
  active?: boolean;
}

interface Piece {
  shape: number;
  cells: Array<[number, number]>;
  color: number;
  col: number;
  row: number;
  startCol: number;
  startRow: number;
  targetCol: number;
  targetRow: number;
}

/**
 * OriginKit-inspired Pixel Tetris canvas engine.
 * Pre-populates the bottom rows to present an active mid-game appearance,
 * and maintains the stack capped at a controlled height without overflowing upwards.
 */
export function PixelTetris({
  boardColor = "transparent",
  colors = ["#FFFFFF", "#FFFFFF"],
  movement = 4,
  cellSize = 20,
  mobileCellSize,
  gap = 1,
  rounded = 20,
  dropSpeed = 2,
  maxStackHeight = 6,
  mobileMaxStackHeight,
  prefillRows = 5,
  mobilePrefillRows,
  style,
  className,
  active = true,
}: PixelTetrisProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stableColors = useMemo(
    () => (colors && colors.length ? colors : FALLBACK_COLORS),
    [colors],
  );

  useEffect(() => {
    const canvasEl = canvasRef.current;
    const containerEl = containerRef.current;
    if (!canvasEl || !containerEl) return;
    const context = canvasEl.getContext("2d");
    if (!context) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = context;

    const boardRGB = parseColor(boardColor);
    const source = stableColors;
    const blockRGB = source.map(parseColor);

    const rand = mulberry32(0x7e7415);
    const dropEvery = 1000 / Math.max(1, dropSpeed * 4);
    const wander = Math.min(10, Math.max(0, movement)) / 10;

    let activeMaxStack = maxStackHeight;
    let activePrefill = prefillRows;

    let alive = true;
    let isIntersecting = false;
    let raf = 0;
    let last = 0;
    let dropAcc = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let cellW = 0;
    let cellH = 0;
    let pitchX = 0;
    let pitchY = 0;
    let cellRadius = 0;
    let grid: number[] = [];
    let piece: Piece | null = null;
    let clearing: number[] = [];
    let clearMs = 0;

    const at = (col: number, row: number) => grid[row * cols + col];

    function rotate(shape: number, turns: number): Array<[number, number]> {
      let cells = SHAPES[shape].map(([c, r]) => [c, r] as [number, number]);
      for (let t = 0; t < turns; t++) {
        let maxRow = 0;
        for (const [, r] of cells) maxRow = Math.max(maxRow, r);
        cells = cells.map(([c, r]) => [maxRow - r, c] as [number, number]);
      }
      let minC = Infinity;
      let minR = Infinity;
      for (const [c, r] of cells) {
        minC = Math.min(minC, c);
        minR = Math.min(minR, r);
      }
      return cells.map(([c, r]) => [c - minC, r - minR] as [number, number]);
    }

    function fits(cells: Array<[number, number]>, col: number, row: number) {
      for (const [c, r] of cells) {
        const gc = col + c;
        const gr = row + r;
        if (gc < 0 || gc >= cols || gr >= rows) return false;
        if (gr >= 0 && at(gc, gr) !== -1) return false;
      }
      return true;
    }

    function landing(cells: Array<[number, number]>, col: number): number {
      if (!fits(cells, col, 0)) return -1;
      let row = 0;
      while (fits(cells, col, row + 1)) row++;
      return row;
    }

    function score(cells: Array<[number, number]>, col: number, row: number) {
      const test = grid.slice();
      for (const [c, r] of cells) {
        const gr = row + r;
        if (gr >= 0) test[gr * cols + (col + c)] = 1;
      }

      let lines = 0;
      for (let r = 0; r < rows; r++) {
        let full = true;
        for (let c = 0; c < cols; c++) {
          if (test[r * cols + c] === -1) {
            full = false;
            break;
          }
        }
        if (full) lines++;
      }

      let aggHeight = 0;
      let holes = 0;
      let bump = 0;
      let prevTop = -1;
      const targetMaxHeight = Math.min(maxStackHeight, Math.floor(rows * 0.58));

      for (let c = 0; c < cols; c++) {
        let top = rows;
        for (let r = 0; r < rows; r++) {
          if (test[r * cols + c] !== -1) {
            top = r;
            break;
          }
        }
        const height = rows - top;
        aggHeight += height;

        // Heavy penalty if stack exceeds target height threshold
        if (height > targetMaxHeight) {
          aggHeight += (height - targetMaxHeight) * 25.0;
        }

        for (let r = top + 1; r < rows; r++) {
          if (test[r * cols + c] === -1) holes++;
        }
        if (prevTop >= 0) bump += Math.abs(top - prevTop);
        prevTop = top;
      }

      return lines * 6.0 - aggHeight * 0.6 - holes * 3.5 - bump * 0.3;
    }

    function spawn() {
      const shape = Math.floor(rand() * SHAPES.length);
      let bestCells: Array<[number, number]> | null = null;
      let bestCol = 0;
      let bestRow = 0;
      let bestScore = -Infinity;

      for (let turn = 0; turn < 4; turn++) {
        const cells = rotate(shape, turn);
        let width = 0;
        for (const [c] of cells) width = Math.max(width, c);
        for (let col = 0; col + width < cols; col++) {
          const row = landing(cells, col);
          if (row < 0) continue;
          const s = score(cells, col, row);
          if (s > bestScore) {
            bestScore = s;
            bestCells = cells;
            bestCol = col;
            bestRow = row;
          }
        }
      }

      // If ceiling is reached, reset and rebuild prefilled base
      if (!bestCells) {
        populateGrid();
        piece = null;
        return;
      }

      let startRow = 0;
      let width = 0;
      for (const [c, r] of bestCells) {
        startRow = Math.max(startRow, r);
        width = Math.max(width, c);
      }
      startRow = -1 - startRow;
      const maxCol = cols - 1 - width;
      const swing = Math.round((rand() * 2 - 1) * wander * cols);
      const startCol = Math.min(maxCol, Math.max(0, bestCol + swing));
      const color = blockRGB.length > 1 ? Math.floor(rand() * blockRGB.length) : 0;
      piece = {
        shape,
        cells: bestCells,
        color,
        col: startCol,
        row: startRow,
        startCol,
        startRow,
        targetCol: bestCol,
        targetRow: bestRow,
      };
    }

    function lock() {
      if (!piece) return;
      for (const [c, r] of piece.cells) {
        const gr = piece.row + r;
        const gc = piece.col + c;
        if (gr >= 0 && gr < rows && gc >= 0 && gc < cols) {
          grid[gr * cols + gc] = piece.color;
        }
      }
      piece = null;

      // Collect completed lines
      const full: number[] = [];
      for (let r = 0; r < rows; r++) {
        let solid = true;
        for (let c = 0; c < cols; c++) {
          if (grid[r * cols + c] === -1) {
            solid = false;
            break;
          }
        }
        if (solid) full.push(r);
      }

      // Height capping safeguard: if stack climbs above activeMaxStack, clear top overflow
      const targetMaxHeight = Math.min(activeMaxStack, Math.floor(rows * 0.58));
      const ceilingRow = rows - targetMaxHeight;
      for (let r = 0; r < ceilingRow; r++) {
        for (let c = 0; c < cols; c++) {
          grid[r * cols + c] = -1;
        }
      }

      if (full.length) {
        clearing = full;
        clearMs = CLEAR_BLINKS * BLINK_MS * 2;
      }
    }

    function collapse() {
      const gone = new Set(clearing);
      const next = new Array(cols * rows).fill(-1);
      let write = rows - 1;
      for (let r = rows - 1; r >= 0; r--) {
        if (gone.has(r)) continue;
        for (let c = 0; c < cols; c++) {
          next[write * cols + c] = grid[r * cols + c];
        }
        write--;
      }
      grid = next;
      clearing = [];
    }

    /** Pre-populates the bottom rows with realistic mid-game clusters and holes */
    function populateGrid() {
      grid = new Array(cols * rows).fill(-1);
      const fillCount = Math.min(activePrefill, Math.floor(rows * 0.5));
      for (let r = rows - fillCount; r < rows; r++) {
        const depth = rows - 1 - r;
        const density = 0.88 - depth * 0.12;
        for (let c = 0; c < cols; c++) {
          if (rand() < density) {
            grid[r * cols + c] = 0;
          }
        }
        // Guarantee empty holes per prefilled row
        const numHoles = Math.max(2, Math.floor(cols / 8));
        for (let h = 0; h < numHoles; h++) {
          const hole = (Math.floor(rand() * cols) + h * Math.floor(cols / numHoles)) % cols;
          grid[r * cols + hole] = -1;
        }
      }
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    function build() {
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      const isNarrow = w < 768;
      dpr = isNarrow ? 1 : Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const activeCellSize = isNarrow
        ? (mobileCellSize ?? (cellSize > 12 ? 10 : cellSize))
        : cellSize;
      activeMaxStack = isNarrow
        ? (mobileMaxStackHeight ?? (cellSize > 12 ? 9 : maxStackHeight))
        : maxStackHeight;
      activePrefill = isNarrow
        ? (mobilePrefillRows ?? (cellSize > 12 ? 7 : prefillRows))
        : prefillRows;

      const pitch = activeCellSize + gap;
      cols = Math.max(6, Math.floor((w + gap) / pitch));
      rows = Math.max(6, Math.floor((h + gap) / pitch));
      cellW = Math.max(1, (w - gap * (cols - 1)) / cols);
      cellH = Math.max(1, (h - gap * (rows - 1)) / rows);
      pitchX = cellW + gap;
      pitchY = cellH + gap;

      cellRadius =
        (Math.min(cellW, cellH) / 2) *
        (Math.min(20, Math.max(0, rounded)) / 20);

      populateGrid();
      piece = null;
      clearing = [];
      clearMs = 0;
      spawn();
      draw();
    }

    function tilePath(col: number, row: number) {
      const x = col * pitchX;
      const y = row * pitchY;
      if (cellRadius > 0 && typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, cellW, cellH, cellRadius);
      } else {
        ctx.rect(x, y, cellW, cellH);
      }
    }

    function colorFor(index: number): [number, number, number, number] {
      return blockRGB[index] ?? blockRGB[0];
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      // Board grid dots/cells (only draw when board color has visible opacity)
      if (boardRGB[3] > 0) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) tilePath(c, r);
        }
        ctx.fillStyle = rgba(boardRGB, 1);
        ctx.fill();
      }

      const flashing = clearing.length > 0 ? new Set(clearing) : null;
      const lit = clearMs > 0 && Math.floor(clearMs / BLINK_MS) % 2 === 0;

      // Batch locked blocks by palette color (typically 1-2 draw calls instead of 200+)
      for (let colorIdx = 0; colorIdx < blockRGB.length; colorIdx++) {
        let hasColorCells = false;
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          if (lit && flashing?.has(r)) continue;
          for (let c = 0; c < cols; c++) {
            const cellColor = grid[r * cols + c];
            const normalized = cellColor < blockRGB.length ? cellColor : 0;
            if (cellColor !== -1 && normalized === colorIdx) {
              tilePath(c, r);
              hasColorCells = true;
            }
          }
        }
        if (hasColorCells) {
          ctx.fillStyle = rgba(colorFor(colorIdx), 1);
          ctx.fill();
        }
      }

      if (lit && flashing) {
        let hasLitCells = false;
        ctx.beginPath();
        for (const r of flashing) {
          for (let c = 0; c < cols; c++) {
            if (grid[r * cols + c] !== -1) {
              tilePath(c, r);
              hasLitCells = true;
            }
          }
        }
        if (hasLitCells) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
          ctx.fill();
        }
      }

      // Falling piece (single batched path)
      if (piece) {
        let hasPieceCells = false;
        ctx.beginPath();
        for (const [c, r] of piece.cells) {
          const gr = piece.row + r;
          if (gr < 0) continue;
          tilePath(piece.col + c, gr);
          hasPieceCells = true;
        }
        if (hasPieceCells) {
          ctx.fillStyle = rgba(colorFor(piece.color), 1);
          ctx.fill();
        }
      }
    }

    let lastBlinkLit = false;

    function loop(time: number) {
      if (!alive || !active) return;
      if (typeof document !== "undefined" && document.hidden) {
        last = 0;
        return;
      }
      const dt = last ? Math.min(time - last, 200) : 0;
      last = time;

      if (prefersReduced) {
        draw();
        return;
      }

      if (isIntersecting) {
        if (clearMs > 0) {
          clearMs -= dt;
          let dirty = false;
          if (clearMs <= 0) {
            clearMs = 0;
            collapse();
            spawn();
            lastBlinkLit = false;
            dirty = true;
          } else {
            const lit = Math.floor(clearMs / BLINK_MS) % 2 === 0;
            if (lit !== lastBlinkLit) {
              lastBlinkLit = lit;
              dirty = true;
            }
          }
          if (dirty) draw();
          raf = requestAnimationFrame(loop);
          return;
        }

        let dirty = false;
        if (piece) {
          dropAcc += dt;
          while (dropAcc >= dropEvery && piece) {
            dropAcc -= dropEvery;
            dirty = true;
            if (piece.row < piece.targetRow) {
              piece.row++;
              const span = piece.targetRow - piece.startRow;
              const prog = span > 0 ? (piece.row - piece.startRow) / span : 1;
              piece.col = Math.round(
                piece.startCol + (piece.targetCol - piece.startCol) * prog,
              );
            } else {
              piece.col = piece.targetCol;
              lock();
            }
          }
        } else {
          spawn();
          dirty = true;
        }

        if (dirty) draw();
        raf = requestAnimationFrame(loop);
      }
    }

    build();

    let built = `${canvas.clientWidth}x${canvas.clientHeight}`;
    const ro = new ResizeObserver(() => {
      const size = `${canvas.clientWidth}x${canvas.clientHeight}`;
      if (size === built) return;
      built = size;
      build();
    });
    ro.observe(canvas);

    const hasIntersectionObserver = typeof IntersectionObserver !== "undefined";
    isIntersecting = !hasIntersectionObserver;
    const io = hasIntersectionObserver
      ? new IntersectionObserver(
          ([entry]) => {
            const wasIntersecting = isIntersecting;
            isIntersecting = entry.isIntersecting;
            if (!wasIntersecting && isIntersecting && alive && active && !document.hidden) {
              last = performance.now();
              cancelAnimationFrame(raf);
              raf = requestAnimationFrame(loop);
            }
          },
          { threshold: 0.05 },
        )
      : null;

    if (io) {
      io.observe(containerEl);
    }

    const onVisibilityChange = () => {
      if (!alive) return;
      if (document.hidden) {
        cancelAnimationFrame(raf);
        last = 0;
      } else if (active && isIntersecting) {
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(loop);
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    if (active && isIntersecting && (typeof document === "undefined" || !document.hidden)) {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      if (io) io.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };

  }, [
    active,
    boardColor,
    stableColors,
    movement,
    cellSize,
    mobileCellSize,
    gap,
    rounded,
    dropSpeed,
    maxStackHeight,
    mobileMaxStackHeight,
    prefillRows,
    mobilePrefillRows,
  ]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        overflow: "hidden",
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        role="presentation"
        aria-hidden="true"
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}

export default PixelTetris;
