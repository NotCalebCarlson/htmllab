    /**
     * Labyrinth Studio - Maze Generator, Solver & Play Engine
     */

    // --- Palettes & Color Schemes ---
    const THEMES = {
      neon: {
        bg: '#090d16',
        wall: '#1e293b',
        path: '#0f172a',
        current: '#ec4899',
        visited: '#131d33',
        solution: '#f59e0b',
        player: '#38bdf8',
        playerTrail: '#0284c733',
        start: '#10b981',
        end: '#f43f5e',
        wallStroke: '#334155'
      },
      classic: {
        bg: '#ffffff',
        wall: '#000000',
        path: '#f8fafc',
        current: '#64748b',
        visited: '#ffffff',
        solution: '#ef4444',
        player: '#2563eb',
        playerTrail: '#93c5fd55',
        start: '#059669',
        end: '#dc2626',
        wallStroke: '#000000'
      },
      forest: {
        bg: '#051b11',
        wall: '#134e4a',
        path: '#062d1f',
        current: '#fcd34d',
        visited: '#0a3827',
        solution: '#fbbf24',
        player: '#34d399',
        playerTrail: '#05966933',
        start: '#10b981',
        end: '#e11d48',
        wallStroke: '#0f766e'
      },
      blueprint: {
        bg: '#0f2b46',
        wall: '#60a5fa',
        path: '#0a1d30',
        current: '#fde047',
        visited: '#0e253d',
        solution: '#fb923c',
        player: '#38bdf8',
        playerTrail: '#0284c733',
        start: '#4ade80',
        end: '#f87171',
        wallStroke: '#3b82f6'
      }
    };

    // --- State Management ---
    const state = {
      cols: 25,
      rows: 25,
      cellSize: 20,
      algo: 'dfs',
      theme: 'neon',
      animated: true,
      speedLevel: 4, // 1 to 5
      grid: [],
      isGenerating: false,
      animationTimer: null,
      showSolution: false,
      solutionPath: [],
      // Player / Interactive Play
      isPlaying: false,
      playerPos: { x: 0, y: 0 },
      playerPath: [{ x: 0, y: 0 }],
      playerMoves: 0,
      startTime: null,
      elapsedInterval: null
    };

    // --- DOM Elements ---
    const canvas = document.getElementById('mazeCanvas');
    const ctx = canvas.getContext('2d');
    const colsInput = document.getElementById('colsInput');
    const rowsInput = document.getElementById('rowsInput');
    const cellSizeInput = document.getElementById('cellSizeInput');
    const colsVal = document.getElementById('colsVal');
    const rowsVal = document.getElementById('rowsVal');
    const cellSizeVal = document.getElementById('cellSizeVal');
    const gridDimensionsLabel = document.getElementById('gridDimensionsLabel');
    const animateToggle = document.getElementById('animateToggle');
    const speedInput = document.getElementById('speedInput');
    const speedLabel = document.getElementById('speedLabel');
    const speedControlGroup = document.getElementById('speedControlGroup');
    const toggleSolutionBtn = document.getElementById('toggleSolutionBtn');
    const solutionBtnText = document.getElementById('solutionBtnText');
    const quickRegenBtn = document.getElementById('quickRegenBtn');
    const regenerateSeedBtn = document.getElementById('regenerateSeedBtn');
    const playToggleBtn = document.getElementById('playToggleBtn');
    const playToggleText = document.getElementById('playToggleText');
    const gameplayBanner = document.getElementById('gameplayBanner');
    const playerMoveCount = document.getElementById('playerMoveCount');
    const resetPlayerPosBtn = document.getElementById('resetPlayerPosBtn');
    const winModal = document.getElementById('winModal');
    const winMoveCount = document.getElementById('winMoveCount');
    const winPlayAgainBtn = document.getElementById('winPlayAgainBtn');
    const winNextMazeBtn = document.getElementById('winNextMazeBtn');
    const statusText = document.getElementById('statusText');
    const statCells = document.getElementById('statCells');
    const statSteps = document.getElementById('statSteps');
    const statTime = document.getElementById('statTime');
    const exportPngBtn = document.getElementById('exportPngBtn');
    const exportSvgBtn = document.getElementById('exportSvgBtn');
    const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');
    const algoDescription = document.getElementById('algoDescription');
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    const toastIcon = document.getElementById('toastIcon');

    // --- Cell Structure ---
    class Cell {
      constructor(c, r) {
        this.c = c; // column (x)
        this.r = r; // row (y)
        // Walls: Top, Right, Bottom, Left
        this.walls = [true, true, true, true];
        this.visited = false;
      }
    }

    // --- Initialize Grid ---
    function initGrid(cols, rows) {
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push(new Cell(c, r));
        }
        grid.push(row);
      }
      return grid;
    }

    function index(c, r) {
      if (c < 0 || r < 0 || c >= state.cols || r >= state.rows) return null;
      return state.grid[r][c];
    }

    // Remove wall between cell A and cell B
    function removeWalls(a, b) {
      const dx = a.c - b.c;
      if (dx === 1) { // b is to the left of a
        a.walls[3] = false;
        b.walls[1] = false;
      } else if (dx === -1) { // b is to the right of a
        a.walls[1] = false;
        b.walls[3] = false;
      }
      const dy = a.r - b.r;
      if (dy === 1) { // b is above a
        a.walls[0] = false;
        b.walls[2] = false;
      } else if (dy === -1) { // b is below a
        a.walls[2] = false;
        b.walls[0] = false;
      }
    }

    // --- Disjoint Set (Union-Find) for Kruskal's ---
    class DisjointSet {
      constructor(size) {
        this.parent = new Int32Array(size);
        for (let i = 0; i < size; i++) this.parent[i] = i;
      }
      find(i) {
        if (this.parent[i] === i) return i;
        this.parent[i] = this.find(this.parent[i]);
        return this.parent[i];
      }
      union(i, j) {
        const rootI = this.find(i);
        const rootJ = this.find(j);
        if (rootI !== rootJ) {
          this.parent[rootI] = rootJ;
          return true;
        }
        return false;
      }
    }

    // --- Generation Algorithms ---

    // 1. Recursive Backtracking Generator (Yields state for animation)
    function* generateDFS() {
      const current = state.grid[0][0];
      current.visited = true;
      const stack = [current];

      while (stack.length > 0) {
        const curr = stack[stack.length - 1];
        const neighbors = [];

        // Check top, right, bottom, left
        const dirs = [
          { c: curr.c, r: curr.r - 1 },
          { c: curr.c + 1, r: curr.r },
          { c: curr.c, r: curr.r + 1 },
          { c: curr.c - 1, r: curr.r }
        ];

        for (const d of dirs) {
          const n = index(d.c, d.r);
          if (n && !n.visited) neighbors.push(n);
        }

        if (neighbors.length > 0) {
          const next = neighbors[Math.floor(Math.random() * neighbors.length)];
          removeWalls(curr, next);
          next.visited = true;
          stack.push(next);
          yield { current: next };
        } else {
          stack.pop();
          yield { current: curr };
        }
      }
    }

    // 2. Randomized Kruskal's Generator
    function* generateKruskal() {
      const edges = [];
      const cols = state.cols;
      const rows = state.rows;
      const ds = new DisjointSet(cols * rows);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c < cols - 1) edges.push({ c1: c, r1: r, c2: c + 1, r2: r });
          if (r < rows - 1) edges.push({ c1: c, r1: r, c2: c, r2: r + 1 });
        }
      }

      // Shuffle edges
      for (let i = edges.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [edges[i], edges[j]] = [edges[j], edges[i]];
      }

      for (const edge of edges) {
        const id1 = edge.r1 * cols + edge.c1;
        const id2 = edge.r2 * cols + edge.c2;

        if (ds.union(id1, id2)) {
          const cell1 = state.grid[edge.r1][edge.c1];
          const cell2 = state.grid[edge.r2][edge.c2];
          cell1.visited = true;
          cell2.visited = true;
          removeWalls(cell1, cell2);
          yield { current: cell2 };
        }
      }

      // Mark all cells visited
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          state.grid[r][c].visited = true;
        }
      }
    }

    // 3. Randomized Prim's Generator
    function* generatePrim() {
      const cols = state.cols;
      const rows = state.rows;
      const frontier = [];

      const start = state.grid[0][0];
      start.visited = true;

      function addFrontier(cell) {
        const dirs = [
          { c: cell.c, r: cell.r - 1 },
          { c: cell.c + 1, r: cell.r },
          { c: cell.c, r: cell.r + 1 },
          { c: cell.c - 1, r: cell.r }
        ];
        for (const d of dirs) {
          const neighbor = index(d.c, d.r);
          if (neighbor && !neighbor.visited && !frontier.some(f => f.cell === neighbor)) {
            frontier.push({ cell: neighbor, from: cell });
          }
        }
      }

      addFrontier(start);

      while (frontier.length > 0) {
        const randIdx = Math.floor(Math.random() * frontier.length);
        const { cell, from } = frontier.splice(randIdx, 1)[0];

        if (!cell.visited) {
          cell.visited = true;
          removeWalls(cell, from);
          addFrontier(cell);
          yield { current: cell };
        }
      }
    }

    // --- Shortest Path Solver (Breadth-First Search) ---
    function solveBFS() {
      const cols = state.cols;
      const rows = state.rows;
      const start = state.grid[0][0];
      const target = state.grid[rows - 1][cols - 1];

      const queue = [start];
      const visited = new Set();
      const parentMap = new Map();

      visited.add(`0,0`);

      while (queue.length > 0) {
        const curr = queue.shift();
        if (curr === target) break;

        // Accessible neighbors without wall in between
        const neighbors = [];
        // Top: walls[0] === false
        if (!curr.walls[0]) {
          const n = index(curr.c, curr.r - 1);
          if (n) neighbors.push(n);
        }
        // Right: walls[1] === false
        if (!curr.walls[1]) {
          const n = index(curr.c + 1, curr.r);
          if (n) neighbors.push(n);
        }
        // Bottom: walls[2] === false
        if (!curr.walls[2]) {
          const n = index(curr.c, curr.r + 1);
          if (n) neighbors.push(n);
        }
        // Left: walls[3] === false
        if (!curr.walls[3]) {
          const n = index(curr.c - 1, curr.r);
          if (n) neighbors.push(n);
        }

        for (const n of neighbors) {
          const key = `${n.c},${n.r}`;
          if (!visited.has(key)) {
            visited.add(key);
            parentMap.set(key, curr);
            queue.push(n);
          }
        }
      }

      // Reconstruct path
      const path = [];
      let currKey = `${target.c},${target.r}`;
      if (!parentMap.has(currKey) && (start !== target)) {
        return []; // No path found
      }

      let currCell = target;
      while (currCell) {
        path.push({ c: currCell.c, r: currCell.r });
        if (currCell.c === 0 && currCell.r === 0) break;
        currCell = parentMap.get(`${currCell.c},${currCell.r}`);
      }

      return path.reverse();
    }

    // --- Master Render Function ---
    function draw(highlightCell = null) {
      const theme = THEMES[state.theme];
      const sz = state.cellSize;
      const w = state.cols * sz;
      const h = state.rows * sz;

      // Match canvas coordinate system
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Fill background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, w, h);

      // Draw Cells & Floor
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const cell = state.grid[r][c];
          const x = c * sz;
          const y = r * sz;

          if (cell.visited) {
            ctx.fillStyle = theme.visited;
            ctx.fillRect(x, y, sz, sz);
          }
        }
      }

      // Draw Solution Path if active
      if (state.showSolution && state.solutionPath.length > 0) {
        ctx.strokeStyle = theme.solution;
        ctx.lineWidth = Math.max(3, sz * 0.28);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        state.solutionPath.forEach((pt, idx) => {
          const px = pt.c * sz + sz / 2;
          const py = pt.r * sz + sz / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Draw Player Trail
      if (state.playerPath.length > 1) {
        ctx.strokeStyle = theme.playerTrail;
        ctx.lineWidth = Math.max(2, sz * 0.22);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        state.playerPath.forEach((pt, idx) => {
          const px = pt.x * sz + sz / 2;
          const py = pt.y * sz + sz / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Draw Generator Head Highlight
      if (highlightCell) {
        ctx.fillStyle = theme.current;
        ctx.fillRect(highlightCell.c * sz + 1, highlightCell.r * sz + 1, sz - 2, sz - 2);
      }

      // Draw Start & Goal Markers
      const pad = Math.max(3, sz * 0.2);
      // Start Marker (Top-Left)
      ctx.fillStyle = theme.start;
      ctx.beginPath();
      ctx.roundRect(pad, pad, sz - pad * 2, sz - pad * 2, sz * 0.25);
      ctx.fill();

      // Goal Marker (Bottom-Right)
      const goalX = (state.cols - 1) * sz + pad;
      const goalY = (state.rows - 1) * sz + pad;
      ctx.fillStyle = theme.end;
      ctx.beginPath();
      ctx.roundRect(goalX, goalY, sz - pad * 2, sz - pad * 2, sz * 0.25);
      ctx.fill();

      // Draw Player Token
      if (state.isPlaying) {
        const px = state.playerPos.x * sz + sz / 2;
        const py = state.playerPos.y * sz + sz / 2;
        const radius = (sz / 2) * 0.65;

        // Player Outer Glow / Ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, radius * 1.35, 0, Math.PI * 2);
        ctx.fillStyle = theme.player + '33';
        ctx.fill();

        // Player Core
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = theme.player;
        ctx.shadowColor = theme.player;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      // Draw Walls (Lines)
      ctx.strokeStyle = theme.wallStroke;
      ctx.lineWidth = Math.max(1.5, Math.floor(sz * 0.12));
      ctx.lineCap = 'square';
      ctx.beginPath();

      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const cell = state.grid[r][c];
          const x = c * sz;
          const y = r * sz;

          // Top wall
          if (cell.walls[0]) {
            ctx.moveTo(x, y);
            ctx.lineTo(x + sz, y);
          }
          // Right wall
          if (cell.walls[1]) {
            ctx.moveTo(x + sz, y);
            ctx.lineTo(x + sz, y + sz);
          }
          // Bottom wall
          if (cell.walls[2]) {
            ctx.moveTo(x + sz, y + sz);
            ctx.lineTo(x, y + sz);
          }
          // Left wall
          if (cell.walls[3]) {
            ctx.moveTo(x, y + sz);
            ctx.lineTo(x, y);
          }
        }
      }
      ctx.stroke();
    }

    // --- Generation Execution Coordinator ---
    function generateMaze() {
      if (state.animationTimer) {
        cancelAnimationFrame(state.animationTimer);
        state.animationTimer = null;
      }

      // Reset Player & Solver
      state.isGenerating = true;
      state.solutionPath = [];
      state.playerPos = { x: 0, y: 0 };
      state.playerPath = [{ x: 0, y: 0 }];
      state.playerMoves = 0;
      playerMoveCount.textContent = '0';
      winModal.classList.add('hidden');

      // Initialize brand new grid
      state.grid = initGrid(state.cols, state.rows);

      // Setup algorithm generator
      let generator;
      if (state.algo === 'dfs') generator = generateDFS();
      else if (state.algo === 'kruskal') generator = generateKruskal();
      else if (state.algo === 'prim') generator = generatePrim();

      updateStatus("Generating maze...", "bg-indigo-400");

      const t0 = performance.now();
      if (!state.animated) {
        // Run instantly in tight loop
        let res = generator.next();
        while (!res.done) {
          res = generator.next();
        }
        finishGeneration(t0);
      } else {
        // Determine batching based on speed setting
        // Level 1 = 1 step per frame, Level 5 = 120 steps per frame
        const speedBatches = [1, 4, 15, 40, 140];
        const batchSize = speedBatches[state.speedLevel - 1] || 15;

        function step() {
          let lastYield = null;
          for (let i = 0; i < batchSize; i++) {
            const nextVal = generator.next();
            if (nextVal.done) {
              finishGeneration(t0);
              return;
            }
            lastYield = nextVal.value;
          }
          draw(lastYield ? lastYield.current : null);
          state.animationTimer = requestAnimationFrame(step);
        }
        state.animationTimer = requestAnimationFrame(step);
      }
    }

    function finishGeneration(startTime) {
      state.isGenerating = false;
      const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
      statTime.textContent = `${elapsed}s`;

      // Solve path for display & stats
      state.solutionPath = solveBFS();
      statSteps.textContent = state.solutionPath.length > 0 ? state.solutionPath.length : 'N/A';
      statCells.textContent = state.cols * state.rows;

      updateStatus("Ready", "bg-emerald-400");
      draw();
      showToast("Maze generated successfully!");
    }

    function updateStatus(text, dotColorClass) {
      statusText.textContent = text;
      const dot = document.querySelector('#statusBadge span:first-child');
      if (dot) {
        dot.className = `w-2 h-2 rounded-full ${dotColorClass} animate-pulse`;
      }
    }

    // --- Interactive Player Movement ---
    function movePlayer(dx, dy) {
      if (!state.isPlaying || state.isGenerating) return;

      const currentCell = index(state.playerPos.x, state.playerPos.y);
      if (!currentCell) return;

      // Validate walls
      // dx === 0, dy === -1 => Up => check walls[0]
      // dx === 1, dy === 0  => Right => check walls[1]
      // dx === 0, dy === 1  => Down => check walls[2]
      // dx === -1, dy === 0 => Left => check walls[3]
      let canMove = false;
      if (dx === 0 && dy === -1 && !currentCell.walls[0]) canMove = true;
      if (dx === 1 && dy === 0 && !currentCell.walls[1]) canMove = true;
      if (dx === 0 && dy === 1 && !currentCell.walls[2]) canMove = true;
      if (dx === -1 && dy === 0 && !currentCell.walls[3]) canMove = true;

      if (canMove) {
        state.playerPos.x += dx;
        state.playerPos.y += dy;
        state.playerMoves++;
        playerMoveCount.textContent = state.playerMoves;
        state.playerPath.push({ x: state.playerPos.x, y: state.playerPos.y });

        draw();

        // Check if reached goal
        if (state.playerPos.x === state.cols - 1 && state.playerPos.y === state.rows - 1) {
          handleWin();
        }
      }
    }

    function handleWin() {
      winMoveCount.textContent = state.playerMoves;
      winModal.classList.remove('hidden');
      showToast("🏆 Congratulations! Maze Solved!");
    }

    function togglePlayMode(forceState = null) {
      const willPlay = forceState !== null ? forceState : !state.isPlaying;
      state.isPlaying = willPlay;

      if (state.isPlaying) {
        playToggleBtn.classList.replace('bg-emerald-600', 'bg-amber-600');
        playToggleBtn.classList.replace('hover:bg-emerald-500', 'hover:bg-amber-500');
        playToggleText.textContent = 'Exit Play';
        gameplayBanner.classList.remove('opacity-0');
        document.getElementById('canvasViewport').focus();
        showToast("Use Arrow Keys or WASD to navigate!");
      } else {
        playToggleBtn.classList.replace('bg-amber-600', 'bg-emerald-600');
        playToggleBtn.classList.replace('hover:bg-amber-500', 'hover:bg-emerald-500');
        playToggleText.textContent = 'Play Maze';
        gameplayBanner.classList.add('opacity-0');
        winModal.classList.add('hidden');
      }
      draw();
    }

    function resetPlayerPosition() {
      state.playerPos = { x: 0, y: 0 };
      state.playerPath = [{ x: 0, y: 0 }];
      state.playerMoves = 0;
      playerMoveCount.textContent = '0';
      winModal.classList.add('hidden');
      draw();
    }

    // --- SVG Vector Export Generator ---
    function generateSvgString() {
      const theme = THEMES[state.theme];
      const sz = state.cellSize;
      const w = state.cols * sz;
      const h = state.rows * sz;
      const strokeW = Math.max(1.5, Math.floor(sz * 0.12));

      let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      svg += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n`;
      svg += `  <rect width="100%" height="100%" fill="${theme.bg}"/>\n`;

      // Visited cell backgrounds
      svg += `  <g id="cells" fill="${theme.visited}">\n`;
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          if (state.grid[r][c].visited) {
            svg += `    <rect x="${c * sz}" y="${r * sz}" width="${sz}" height="${sz}"/>\n`;
          }
        }
      }
      svg += `  </g>\n`;

      // Solution path
      if (state.showSolution && state.solutionPath.length > 0) {
        const points = state.solutionPath.map(pt => `${pt.c * sz + sz / 2},${pt.r * sz + sz / 2}`).join(' ');
        svg += `  <polyline points="${points}" fill="none" stroke="${theme.solution}" stroke-width="${Math.max(3, sz * 0.28)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
      }

      // Start and End nodes
      const pad = Math.max(3, sz * 0.2);
      svg += `  <rect x="${pad}" y="${pad}" width="${sz - pad * 2}" height="${sz - pad * 2}" rx="${sz * 0.25}" fill="${theme.start}"/>\n`;
      svg += `  <rect x="${(state.cols - 1) * sz + pad}" y="${(state.rows - 1) * sz + pad}" width="${sz - pad * 2}" height="${sz - pad * 2}" rx="${sz * 0.25}" fill="${theme.end}"/>\n`;

      // Wall segments
      svg += `  <g id="walls" stroke="${theme.wallStroke}" stroke-width="${strokeW}" stroke-linecap="square">\n`;
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const cell = state.grid[r][c];
          const x = c * sz;
          const y = r * sz;
          if (cell.walls[0]) svg += `    <line x1="${x}" y1="${y}" x2="${x + sz}" y2="${y}"/>\n`;
          if (cell.walls[1]) svg += `    <line x1="${x + sz}" y1="${y}" x2="${x + sz}" y2="${y + sz}"/>\n`;
          if (cell.walls[2]) svg += `    <line x1="${x + sz}" y1="${y + sz}" x2="${x}" y2="${y + sz}"/>\n`;
          if (cell.walls[3]) svg += `    <line x1="${x}" y1="${y + sz}" x2="${x}" y2="${y}"/>\n`;
        }
      }
      svg += `  </g>\n`;
      svg += `</svg>`;

      return svg;
    }

    // --- Export Functions ---
    function exportPNG() {
      try {
        const link = document.createElement('a');
        link.download = `maze-${state.cols}x${state.rows}-${state.algo}.png`;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("PNG exported successfully!");
      } catch (e) {
        showToast("Export failed: " + e.message, true);
      }
    }

    function exportSVG() {
      try {
        const svgString = generateSvgString();
        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `maze-${state.cols}x${state.rows}-${state.algo}.svg`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast("Vector SVG exported successfully!");
      } catch (e) {
        showToast("Export failed: " + e.message, true);
      }
    }

    // --- Toast Helper ---
    let toastTimeout;
    function showToast(message, isError = false) {
      clearTimeout(toastTimeout);
      toastMsg.textContent = message;
      toastIcon.className = isError ? 'fa-solid fa-triangle-exclamation text-rose-400' : 'fa-solid fa-circle-check text-emerald-400';
      toast.classList.remove('opacity-0', 'translate-y-3');
      toastTimeout = setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-3');
      }, 3000);
    }

    // --- Event Handlers & Listeners ---

    // Algo Selection
    const algoDescriptions = {
      dfs: "Recursive Backtracking: Yields deep paths with high branching complexity and long corridors.",
      kruskal: "Randomized Kruskal's: Minimal spanning tree structure with a uniform, branchy texture.",
      prim: "Randomized Prim's: Radiates outward with multiple short dead-ends and a maze-like dense spread."
    };

    document.querySelectorAll('.algo-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.algo-btn').forEach(b => {
          b.className = 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-slate-800/80 text-slate-300 border-slate-700/60 hover:border-slate-600';
        });
        const target = e.currentTarget;
        target.className = 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-indigo-600/20 text-indigo-300 border-indigo-500/50';
        state.algo = target.getAttribute('data-algo');
        algoDescription.textContent = algoDescriptions[state.algo];
        generateMaze();
      });
    });

    // Theme Selection
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.theme-btn').forEach(b => {
          b.classList.remove('border-indigo-500/50', 'bg-slate-800/80');
          b.classList.add('border-slate-700/60', 'bg-slate-800/40');
        });
        const target = e.currentTarget;
        target.classList.add('border-indigo-500/50', 'bg-slate-800/80');
        target.classList.remove('border-slate-700/60', 'bg-slate-800/40');
        state.theme = target.getAttribute('data-theme');
        draw();
      });
    });

    // Sliders
    colsInput.addEventListener('input', (e) => {
      const v = parseInt(e.target.value);
      state.cols = v;
      colsVal.textContent = v;
      gridDimensionsLabel.textContent = `${v} × ${state.rows}`;
    });
    colsInput.addEventListener('change', generateMaze);

    rowsInput.addEventListener('input', (e) => {
      const v = parseInt(e.target.value);
      state.rows = v;
      rowsVal.textContent = v;
      gridDimensionsLabel.textContent = `${state.cols} × ${v}`;
    });
    rowsInput.addEventListener('change', generateMaze);

    cellSizeInput.addEventListener('input', (e) => {
      const v = parseInt(e.target.value);
      state.cellSize = v;
      cellSizeVal.textContent = `${v}px`;
      draw();
    });

    // Animate & Speed
    animateToggle.addEventListener('change', (e) => {
      state.animated = e.target.checked;
      speedControlGroup.style.opacity = state.animated ? '1' : '0.4';
      speedControlGroup.style.pointerEvents = state.animated ? 'auto' : 'none';
    });

    const speedLabels = ['Slow', 'Normal', 'Fast', 'Super', 'Instant-Sync'];
    speedInput.addEventListener('input', (e) => {
      state.speedLevel = parseInt(e.target.value);
      speedLabel.textContent = speedLabels[state.speedLevel - 1];
    });

    // Actions
    quickRegenBtn.addEventListener('click', generateMaze);
    regenerateSeedBtn.addEventListener('click', generateMaze);

    toggleSolutionBtn.addEventListener('click', () => {
      state.showSolution = !state.showSolution;
      solutionBtnText.textContent = state.showSolution ? 'Hide Route' : 'Show Route';
      toggleSolutionBtn.classList.toggle('bg-amber-500/20', state.showSolution);
      toggleSolutionBtn.classList.toggle('border-amber-500/40', state.showSolution);
      draw();
    });

    playToggleBtn.addEventListener('click', () => togglePlayMode());
    resetPlayerPosBtn.addEventListener('click', resetPlayerPosition);

    winPlayAgainBtn.addEventListener('click', () => {
      resetPlayerPosition();
    });

    winNextMazeBtn.addEventListener('click', () => {
      generateMaze();
    });

    exportPngBtn.addEventListener('click', exportPNG);
    exportSvgBtn.addEventListener('click', exportSVG);

    resetDefaultsBtn.addEventListener('click', () => {
      state.cols = 25;
      state.rows = 25;
      state.cellSize = 20;
      state.algo = 'dfs';
      state.theme = 'neon';
      state.animated = true;
      state.speedLevel = 4;
      colsInput.value = 25;
      rowsInput.value = 25;
      cellSizeInput.value = 20;
      speedInput.value = 4;
      animateToggle.checked = true;
      colsVal.textContent = '25';
      rowsVal.textContent = '25';
      cellSizeVal.textContent = '20px';
      gridDimensionsLabel.textContent = '25 × 25';
      speedLabel.textContent = 'Fast';
      generateMaze();
    });

    // Keyboard Navigation Listener
    window.addEventListener('keydown', (e) => {
      // Prevent page scrolling on arrow keys while active
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'];
      if (keys.includes(e.key)) {
        if (!state.isPlaying) {
          togglePlayMode(true);
        }
        e.preventDefault();
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            movePlayer(0, -1);
            break;
          case 'ArrowDown':
          case 's':
          case 'S':
            movePlayer(0, 1);
            break;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            movePlayer(-1, 0);
            break;
          case 'ArrowRight':
          case 'd':
          case 'D':
            movePlayer(1, 0);
            break;
        }
      }
    });

    // Mobile D-Pad Touch Listeners
    document.getElementById('btnUp').addEventListener('click', () => { if (!state.isPlaying) togglePlayMode(true); movePlayer(0, -1); });
    document.getElementById('btnDown').addEventListener('click', () => { if (!state.isPlaying) togglePlayMode(true); movePlayer(0, 1); });
    document.getElementById('btnLeft').addEventListener('click', () => { if (!state.isPlaying) togglePlayMode(true); movePlayer(-1, 0); });
    document.getElementById('btnRight').addEventListener('click', () => { if (!state.isPlaying) togglePlayMode(true); movePlayer(1, 0); });

    // Initial startup
    window.onload = function () {
      generateMaze();
    };
