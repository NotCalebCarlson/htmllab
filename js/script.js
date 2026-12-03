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
      gridCols: 25,
      gridRows: 25,
      cellSize: 20,
      algo: 'dfs',
      theme: 'neon',
      animated: true,
      speedLevel: 4, // 1 to 5
      growingWeights: {
        forward: 10,
        left: 2,
        right: 1,
        teeRight: 1,
        teeLeft: 1,
        tee: 1,
        cross: 1,
        dead: 1
      },
      minimumPathLength: 100,
      allowOrphans: false,
      currentSeed: null,
      random: Math.random,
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
    const mazeSvg = document.getElementById('mazeSvg');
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
    const startLegend = document.getElementById('startLegend');
    const currentSeedValue = document.getElementById('currentSeedValue');
    const mazeNameInput = document.getElementById('mazeNameInput');
    const saveMazeBtn = document.getElementById('saveMazeBtn');
    const savedMazeSelect = document.getElementById('savedMazeSelect');
    const loadMazeBtn = document.getElementById('loadMazeBtn');
    const deleteMazeBtn = document.getElementById('deleteMazeBtn');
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

    function getMazeEndpoints() {
      // Growing Hall keeps a one-cell outer wall; the other algorithms use corner cells.
      if (state.algo === 'growing') {
        return {
          start: { x: 1, y: 1 },
          end: { x: state.gridCols - 2, y: state.gridRows - 2 }
        };
      }
      return {
        start: { x: 0, y: 0 },
        end: { x: state.gridCols - 1, y: state.gridRows - 1 }
      };
    }

    function updateGridDimensions() {
      // Its lattice alternates wall and hall cells, so each UI cell expands to two plus one.
      state.gridCols = state.algo === 'growing' ? state.cols * 2 + 1 : state.cols;
      state.gridRows = state.algo === 'growing' ? state.rows * 2 + 1 : state.rows;
    }

    function createSeededRandom(seed) {
      // Reusing a seed reproduces the same choices across maze generations.
      let value = seed >>> 0;
      return function () {
        value += 0x6D2B79F5;
        let result = value;
        result = Math.imul(result ^ (result >>> 15), result | 1);
        result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
        return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
      };
    }

    function createRandomSeed() {
      if (window.crypto?.getRandomValues) {
        return window.crypto.getRandomValues(new Uint32Array(1))[0];
      }
      return (Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0;
    }

    function getGridMetrics() {
      const cols = state.gridCols;
      const rows = state.gridRows;
      const sz = state.cellSize;
      // Keep Growing Hall's thin-wall/thick-hall pattern within the requested canvas size.
      const wallWidth = (state.cols * sz) / (11 * state.cols + 1);
      const wallHeight = (state.rows * sz) / (11 * state.rows + 1);
      const colWidths = Array.from({ length: cols }, (_, c) =>
        state.algo === 'growing' ? (c % 2 === 0 ? wallWidth : wallWidth * 10) : sz
      );
      const rowHeights = Array.from({ length: rows }, (_, r) =>
        state.algo === 'growing' ? (r % 2 === 0 ? wallHeight : wallHeight * 10) : sz
      );
      const xPositions = [0];
      const yPositions = [0];
      for (const width of colWidths) xPositions.push(xPositions[xPositions.length - 1] + width);
      for (const height of rowHeights) yPositions.push(yPositions[yPositions.length - 1] + height);
      return {
        cols, rows, colWidths, rowHeights, xPositions, yPositions,
        width: Math.round(xPositions[cols]),
        height: Math.round(yPositions[rows])
      };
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
      if (c < 0 || r < 0 || c >= state.gridCols || r >= state.gridRows) return null;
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
        // Flatten the tree during lookup to speed up later connectivity checks.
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
          const next = neighbors[Math.floor(state.random() * neighbors.length)];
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
      const cols = state.gridCols;
      const rows = state.gridRows;
      const ds = new DisjointSet(cols * rows);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c < cols - 1) edges.push({ c1: c, r1: r, c2: c + 1, r2: r });
          if (r < rows - 1) edges.push({ c1: c, r1: r, c2: c, r2: r + 1 });
        }
      }

      // Shuffle edges
      for (let i = edges.length - 1; i > 0; i--) {
        const j = Math.floor(state.random() * (i + 1));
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
      const cols = state.gridCols;
      const rows = state.gridRows;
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
        const randIdx = Math.floor(state.random() * frontier.length);
        const { cell, from } = frontier.splice(randIdx, 1)[0];

        if (!cell.visited) {
          cell.visited = true;
          removeWalls(cell, from);
          addFrontier(cell);
          yield { current: cell };
        }
      }
    }

    // 4. Growing Hall Generator: direct browser-side translation of maze_solver.py.
    function* generateGrowingHall() {
      const width = state.gridCols;
      const height = state.gridRows;
      const makeCell = (x, y) => ({
        coord: [x, y],
        pathLength: null,
        type: null,
        wallRef: null
      });
      // This reference maze uses [x][y], unlike the renderer's [row][column] grid.
      const maze = Array.from({ length: width }, (_, x) =>
        Array.from({ length: height }, (_, y) => makeCell(x, y))
      );
      let nextWallId = 0;

      function makeWall(coordinate = null, isMaster = false) {
        return {
          id: ++nextWallId,
          isMaster,
          siblingCells: coordinate ? [coordinate] : []
        };
      }

      function mergeWalls(target, other) {
        // Merge smaller wall groups into larger ones while keeping cell references current.
        if (target.siblingCells.length < other.siblingCells.length) {
          mergeWalls(other, target);
          return;
        }
        if (target === other) throw new Error('Maze wall merged into itself.');
        if (target.isMaster && other.isMaster) {
          throw new Error('The two master maze walls cannot be merged.');
        }
        if (other.isMaster) target.isMaster = true;
        for (const [x, y] of other.siblingCells) {
          target.siblingCells.push([x, y]);
          maze[x][y].wallRef = target;
        }
      }

      function getWindow(x, y) {
        // Shape checks use a 3x3 neighborhood oriented in the hall's travel direction.
        return [
          maze[x - 1].slice(y - 1, y + 2),
          maze[x].slice(y - 1, y + 2),
          maze[x + 1].slice(y - 1, y + 2)
        ];
      }

      function rotateWindow(window, rotations) {
        for (let turn = 0; turn < rotations; turn++) {
          window = [
            [window[0][2], window[1][2], window[2][2]],
            [window[0][1], window[1][1], window[2][1]],
            [window[0][0], window[1][0], window[2][0]]
          ];
        }
        return window;
      }

      function sameWallOrMasters(a, b) {
        // A shared wall group signals a closure that could trap or reconnect a hall.
        return a.wallRef === b.wallRef ||
          Boolean(a.wallRef && b.wallRef && a.wallRef.isMaster && b.wallRef.isMaster);
      }

      function canGoForward(w) {
        if (w[1][0].type === 'Wall') return false;
        if (w[2][1].type !== 'Wall' && sameWallOrMasters(w[2][2], w[2][0])) return false;
        if (w[0][1].type !== 'Wall' && sameWallOrMasters(w[0][2], w[0][0])) return false;
        return true;
      }

      function canGoRight(w) {
        if (w[2][1].type === 'Wall') return false;
        if (w[1][0].type !== 'Wall' && sameWallOrMasters(w[0][0], w[2][0])) return false;
        if (w[0][1].type !== 'Wall' && sameWallOrMasters(w[0][2], w[0][0])) return false;
        if ((w[0][1].type !== 'Wall' || w[1][0].type !== 'Wall') &&
            sameWallOrMasters(w[0][2], w[2][0])) return false;
        return true;
      }

      function canGoLeft(w) {
        if (w[0][1].type === 'Wall') return false;
        if (w[1][0].type !== 'Wall' && sameWallOrMasters(w[0][0], w[2][0])) return false;
        if (w[2][1].type !== 'Wall' && sameWallOrMasters(w[2][2], w[2][0])) return false;
        if ((w[1][0].type !== 'Wall' || w[2][1].type !== 'Wall') &&
            sameWallOrMasters(w[0][0], w[2][2])) return false;
        return true;
      }

      function canGoTeeRight(w) {
        return w[1][0].type !== 'Wall' && w[2][1].type !== 'Wall' &&
          (w[0][1].type === 'Wall' || !sameWallOrMasters(w[0][0], w[0][2]));
      }

      function canGoTeeLeft(w) {
        return w[1][0].type !== 'Wall' && w[0][1].type !== 'Wall' &&
          (w[2][1].type === 'Wall' || !sameWallOrMasters(w[2][0], w[2][2]));
      }

      function canGoTee(w) {
        return w[0][1].type !== 'Wall' && w[2][1].type !== 'Wall' &&
          (w[1][0].type === 'Wall' || !sameWallOrMasters(w[0][0], w[2][0]));
      }

      function canGoCross(w) {
        return w[1][0].type !== 'Wall' &&
          w[0][1].type !== 'Wall' && w[2][1].type !== 'Wall';
      }

      function canGoDead(w) {
        if (w[0][1].type !== 'Wall' && sameWallOrMasters(w[0][0], w[0][2])) return false;
        if (w[1][0].type !== 'Wall' && sameWallOrMasters(w[0][0], w[2][0])) return false;
        if (w[2][1].type !== 'Wall' && sameWallOrMasters(w[2][0], w[2][2])) return false;
        if ((w[0][1].type !== 'Wall' || w[1][0].type !== 'Wall' || w[2][1].type !== 'Wall') &&
            (w[0][2].wallRef === w[2][2].wallRef ||
             [w[0][2], w[2][2], w[0][0], w[2][0]].filter(cell => cell.wallRef?.isMaster).length >= 2)) {
          return false;
        }
        return true;
      }

      function createChoicePriorities() {
        const remaining = [
          ['Forward', state.growingWeights.forward],
          ['Left', state.growingWeights.left],
          ['Right', state.growingWeights.right],
          ['Tee Right', state.growingWeights.teeRight],
          ['Tee Left', state.growingWeights.teeLeft],
          ['Tee', state.growingWeights.tee],
          ['Cross', state.growingWeights.cross],
          ['Dead', state.growingWeights.dead]
        ].filter(([, weight]) => weight > 0);
        const priorities = [];

        // Build a weighted random ordering so blocked choices can fall through to the next.
        while (remaining.length > 0) {
          const spread = remaining.reduce((sum, [, weight]) => sum + weight, 0);
          let pick = state.random() * spread;
          let pointer = 0;
          while (pointer < remaining.length - 1 && pick >= remaining[pointer][1]) {
            pick -= remaining[pointer][1];
            pointer++;
          }
          priorities.push(remaining[pointer][0]);
          remaining.splice(pointer, 1);
        }
        return priorities;
      }

      function getRotation(center, edge) {
        // Rotation values match the quarter-turns applied by rotateWindow above.
        const xDiff = edge.coord[0] - center.coord[0];
        const yDiff = edge.coord[1] - center.coord[1];
        if (yDiff === 1) return 2;
        if (xDiff === -1) return 1;
        if (xDiff === 1) return 3;
        if (yDiff === -1) return 0;
        throw new Error('Unable to determine maze hallway direction.');
      }

      function mergeIntoWall(w, x, y, adjacentA, adjacentB) {
        const cell = w[x][y];
        if (cell.type === 'Wall') return;
        cell.type = 'Wall';
        cell.wallRef = makeWall(cell.coord);
        mergeWalls(w[adjacentA[0]][adjacentA[1]].wallRef, cell.wallRef);
        mergeWalls(cell.wallRef, w[adjacentB[0]][adjacentB[1]].wallRef);
      }

      function syncMazeToGrid(centerX = null, centerY = null) {
        // Copy only the changed neighborhood during animation; do a full sync at completion.
        const minX = centerX === null ? 0 : Math.max(0, centerX - 2);
        const maxX = centerX === null ? state.gridCols : Math.min(state.gridCols, centerX + 3);
        const minY = centerY === null ? 0 : Math.max(0, centerY - 2);
        const maxY = centerY === null ? state.gridRows : Math.min(state.gridRows, centerY + 3);

        for (let x = minX; x < maxX; x++) {
          for (let y = minY; y < maxY; y++) {
            const cell = state.grid[y][x];
            const refCell = x < width && y < height ? maze[x][y] : null;
            cell.visited = Boolean(refCell &&
              ['Hall', 'Start', 'End'].includes(refCell.type));
            cell.walls = [true, true, true, true];
            for (const [dx, dy, wall] of [
              [0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]
            ]) {
              const neighbor = index(x + dx, y + dy);
              if (neighbor) neighbor.walls[(wall + 2) % 4] = true;
            }
          }
        }
        for (let y = minY; y < maxY; y++) {
          for (let x = minX; x < maxX; x++) {
            const cell = state.grid[y][x];
            if (!cell.visited) continue;
            for (const [dx, dy, wall] of [
              [0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]
            ]) {
              const neighbor = index(x + dx, y + dy);
              if (!neighbor?.visited) continue;
              cell.walls[wall] = false;
              neighbor.walls[(wall + 2) % 4] = false;
            }
          }
        }
      }

      // Boundary wall groups identify the two seeded fronts and anchor orphan cleanup.
      const masterWalls = [makeWall(null, true), makeWall(null, true)];
      const topWall = masterWalls[1];
      const bottomWall = masterWalls[0];
      for (let x = 0; x < width; x++) {
        maze[x][0].type = 'Wall';
        maze[x][0].wallRef = topWall;
        topWall.siblingCells.push([x, 0]);
        maze[x][height - 1].type = 'Wall';
        maze[x][height - 1].wallRef = bottomWall;
        bottomWall.siblingCells.push([x, height - 1]);
      }
      for (let y = 0; y < height - 2; y++) {
        maze[0][y + 1].type = 'Wall';
        maze[0][y + 1].wallRef = bottomWall;
        bottomWall.siblingCells.push([0, y + 1]);
        maze[width - 1][y + 1].type = 'Wall';
        maze[width - 1][y + 1].wallRef = topWall;
        topWall.siblingCells.push([width - 1, y + 1]);
      }
      for (let y = 0; y < (height - 3) / 2; y++) {
        for (let x = 0; x < (width - 3) / 2; x++) {
          const px = x * 2 + 2;
          const py = y * 2 + 2;
          maze[px][py].type = 'Wall';
          maze[px][py].wallRef = makeWall(maze[px][py].coord);
        }
      }

      maze[1][1].type = 'Start';
      maze[1][1].pathLength = 1;
      maze[width - 2][height - 2].type = 'End';
      maze[width - 2][height - 2].pathLength = 1;
      // A FIFO queue lets both endpoint fronts and any later branches grow in turn.
      const growingHalls = [[1, 1, 3], [width - 2, height - 2, 1]];

      while (growingHalls.length > 0) {
        const [x, y, rotation] = growingHalls.shift();
        let w = rotateWindow(getWindow(x, y), rotation);
        if (w[1][1].type === 'Hall') continue;
        if (w[1][1].type !== 'Start' && w[1][1].type !== 'End') w[1][1].type = 'Hall';

        let priorities = createChoicePriorities();
        const allowed = {
          Forward: canGoForward(w),
          Right: canGoRight(w),
          Left: canGoLeft(w),
          'Tee Right': canGoTeeRight(w),
          'Tee Left': canGoTeeLeft(w),
          Tee: canGoTee(w),
          Cross: canGoCross(w),
          Dead: canGoDead(w)
        };
        priorities = priorities.filter(choice => allowed[choice]);

        const currentPathLength = w[1][1].pathLength;
        if (currentPathLength < state.minimumPathLength &&
            priorities.some(choice => ['Forward', 'Right', 'Left'].includes(choice))) {
          // Favor straight turns until the minimum length, postponing branch shapes.
          priorities = priorities.filter(choice =>
            !['Tee Right', 'Tee Left', 'Tee', 'Cross', 'Dead'].includes(choice)
          );
        }
        if (priorities.length === 0) continue;

        const choice = priorities[0];
        let continuations = [];
        // Each shape opens a different set of neighboring cells and queues its new fronts.
        switch (choice) {
          case 'Forward':
            mergeIntoWall(w, 0, 1, [0, 0], [0, 2]);
            mergeIntoWall(w, 2, 1, [2, 0], [2, 2]);
            continuations = ['Forward'];
            w[1][0].pathLength = currentPathLength + 1;
            w[1][0].type = 'Hall';
            break;
          case 'Right':
            mergeIntoWall(w, 0, 1, [0, 0], [0, 2]);
            mergeIntoWall(w, 1, 0, [0, 0], [2, 0]);
            continuations = ['Right'];
            w[2][1].pathLength = currentPathLength + 1;
            w[2][1].type = 'Hall';
            break;
          case 'Left':
            mergeIntoWall(w, 2, 1, [2, 0], [2, 2]);
            mergeIntoWall(w, 1, 0, [0, 0], [2, 0]);
            continuations = ['Left'];
            w[0][1].pathLength = currentPathLength + 1;
            w[0][1].type = 'Hall';
            break;
          case 'Tee Right':
            mergeIntoWall(w, 0, 1, [0, 0], [0, 2]);
            continuations = ['Right', 'Forward'];
            w[1][0].pathLength = 0;
            w[2][1].pathLength = 0;
            w[1][0].type = 'Hall';
            w[2][1].type = 'Hall';
            break;
          case 'Tee Left':
            mergeIntoWall(w, 2, 1, [2, 0], [2, 2]);
            continuations = ['Left', 'Forward'];
            w[1][0].pathLength = 0;
            w[0][1].pathLength = 0;
            w[1][0].type = 'Hall';
            w[0][1].type = 'Hall';
            break;
          case 'Tee':
            mergeIntoWall(w, 1, 0, [0, 0], [2, 0]);
            continuations = ['Left', 'Right'];
            w[0][1].pathLength = 0;
            w[2][1].pathLength = 0;
            w[0][1].type = 'Hall';
            w[2][1].type = 'Hall';
            break;
          case 'Cross':
            continuations = ['Right', 'Left', 'Forward'];
            w[1][0].pathLength = 0;
            w[0][1].pathLength = 0;
            w[2][1].pathLength = 0;
            w[1][0].type = 'Hall';
            w[0][1].type = 'Hall';
            w[2][1].type = 'Hall';
            break;
          case 'Dead':
            mergeIntoWall(w, 2, 1, [2, 0], [2, 2]);
            mergeIntoWall(w, 0, 1, [0, 0], [0, 2]);
            mergeIntoWall(w, 1, 0, [0, 0], [2, 0]);
            break;
        }

        const center = w[1][1];
        for (const continuation of continuations) {
          let edge;
          if (continuation === 'Forward') edge = w[1][0];
          else if (continuation === 'Right') edge = w[2][1];
          else edge = w[0][1];
          const nextX = edge.coord[0] - (center.coord[0] - edge.coord[0]);
          const nextY = edge.coord[1] - (center.coord[1] - edge.coord[1]);
          const next = maze[nextX][nextY];
          next.pathLength = edge.pathLength + 1;
          growingHalls.push([nextX, nextY, getRotation(center, edge)]);
        }
        syncMazeToGrid(center.coord[0], center.coord[1]);
        // Return every queued front so the animation shows each active path head.
        yield {
          current: state.grid[center.coord[1]][center.coord[0]],
          heads: growingHalls.map(([headX, headY]) => state.grid[headY][headX])
        };
      }

      if (!state.allowOrphans) {
        // Join leftover wall components to the main boundary groups to avoid isolated areas.
        const masterIds = [maze[0][1].wallRef.id, maze[0][0].wallRef.id];
        for (let x = 2; x < width - 1; x += 2) {
          for (let y = 2; y < height - 1; y += 2) {
            const cell = maze[x][y];
            if (masterIds.includes(cell.wallRef.id)) continue;
            const options = [
              [maze[x + 1][y], maze[x + 2][y]],
              [maze[x - 1][y], maze[x - 2][y]],
              [maze[x][y + 1], maze[x][y + 2]],
              [maze[x][y - 1], maze[x][y - 2]]
            ].filter(([, target]) => masterIds.includes(target.wallRef?.id));
            if (options.length === 0) continue;
            const [connector, target] = options[Math.floor(state.random() * options.length)];
            connector.type = 'Wall';
            if (!connector.wallRef) connector.wallRef = makeWall(connector.coord);
            mergeWalls(connector.wallRef, target.wallRef);
            mergeWalls(cell.wallRef, connector.wallRef);
          }
        }
      }

      syncMazeToGrid();
    }

    // --- Shortest Path Solver (Breadth-First Search) ---
    function solveBFS() {
      const cols = state.gridCols;
      const rows = state.gridRows;
      const endpoints = getMazeEndpoints();
      const start = state.grid[endpoints.start.y][endpoints.start.x];
      const target = state.grid[endpoints.end.y][endpoints.end.x];

      // Breadth-first traversal finds a shortest route because every move costs one cell.
      const queue = [start];
      const visited = new Set();
      const parentMap = new Map();

      visited.add(`${start.c},${start.r}`);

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
        if (currCell.c === start.c && currCell.r === start.r) break;
        currCell = parentMap.get(`${currCell.c},${currCell.r}`);
      }

      return path.reverse();
    }

    // --- Master Render Function ---
    function draw(highlightCell = null) {
      const theme = THEMES[state.theme];
      const sz = state.cellSize;
      const metrics = getGridMetrics();
      const { cols, rows, colWidths, rowHeights, xPositions, yPositions } = metrics;
      const w = metrics.width;
      const h = metrics.height;

      if (state.algo === 'growing') {
        canvas.hidden = true;
        mazeSvg.classList.remove('hidden');
        renderGrowingSvg(highlightCell);
        return;
      }
      canvas.hidden = false;
      mazeSvg.classList.add('hidden');

      // Match canvas coordinate system
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Fill background
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, w, h);

      // Draw Growing Hall walls; other algorithms use the background as their floor.
      if (state.algo === 'growing') {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = state.grid[r][c];
            const x = xPositions[c];
            const y = yPositions[r];
            if (!cell.visited) {
              ctx.fillStyle = theme.wall;
              ctx.fillRect(x, y, colWidths[c], rowHeights[r]);
            }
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
          const px = xPositions[pt.c] + colWidths[pt.c] / 2;
          const py = yPositions[pt.r] + rowHeights[pt.r] / 2;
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
          const px = xPositions[pt.x] + colWidths[pt.x] / 2;
          const py = yPositions[pt.y] + rowHeights[pt.y] / 2;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Draw Generator Head Highlight
      if (highlightCell) {
        ctx.fillStyle = theme.current;
        const x = xPositions[highlightCell.c];
        const y = yPositions[highlightCell.r];
        ctx.fillRect(x + 1, y + 1, colWidths[highlightCell.c] - 2, rowHeights[highlightCell.r] - 2);
      }

      // Draw Start & Goal Markers
      const endpoints = getMazeEndpoints();
      const startX = xPositions[endpoints.start.x];
      const startY = yPositions[endpoints.start.y];
      const startWidth = colWidths[endpoints.start.x];
      const startHeight = rowHeights[endpoints.start.y];
      const startPad = Math.min(startWidth, startHeight) * 0.2;
      ctx.fillStyle = theme.start;
      ctx.beginPath();
      ctx.roundRect(startX + startPad, startY + startPad,
        startWidth - startPad * 2, startHeight - startPad * 2, Math.min(startWidth, startHeight) * 0.25);
      ctx.fill();

      const goalX = xPositions[endpoints.end.x];
      const goalY = yPositions[endpoints.end.y];
      const goalWidth = colWidths[endpoints.end.x];
      const goalHeight = rowHeights[endpoints.end.y];
      const goalPad = Math.min(goalWidth, goalHeight) * 0.2;
      ctx.fillStyle = theme.end;
      ctx.beginPath();
      ctx.roundRect(goalX + goalPad, goalY + goalPad,
        goalWidth - goalPad * 2, goalHeight - goalPad * 2, Math.min(goalWidth, goalHeight) * 0.25);
      ctx.fill();

      // Draw Player Token
      if (state.isPlaying) {
        const px = xPositions[state.playerPos.x] + colWidths[state.playerPos.x] / 2;
        const py = yPositions[state.playerPos.y] + rowHeights[state.playerPos.y] / 2;
        const radius = Math.min(colWidths[state.playerPos.x], rowHeights[state.playerPos.y]) * 0.325;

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
      if (state.algo !== 'growing') {
        ctx.strokeStyle = theme.wallStroke;
        ctx.lineWidth = Math.max(1, Math.floor(sz * 0.12));
        ctx.lineCap = 'square';
        ctx.beginPath();

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = state.grid[r][c];
            const x = xPositions[c];
            const y = yPositions[r];
            const right = xPositions[c + 1];
            const bottom = yPositions[r + 1];

            if (cell.walls[0]) {
              ctx.moveTo(x, y);
              ctx.lineTo(right, y);
            }
            if (cell.walls[1]) {
              ctx.moveTo(right, y);
              ctx.lineTo(right, bottom);
            }
            if (cell.walls[2]) {
              ctx.moveTo(right, bottom);
              ctx.lineTo(x, bottom);
            }
            if (cell.walls[3]) {
              ctx.moveTo(x, bottom);
              ctx.lineTo(x, y);
            }
          }
        }
        ctx.stroke();
      }
    }

    // --- Generation Execution Coordinator ---
    function generateMaze(options = {}) {
      const generatorFactories = {
        dfs: generateDFS,
        kruskal: generateKruskal,
        prim: generatePrim,
        growing: generateGrowingHall
      };
      const generatorFactory = Object.hasOwn(generatorFactories, state.algo)
        ? generatorFactories[state.algo]
        : null;
      if (!generatorFactory) {
        if (state.animationTimer) cancelAnimationFrame(state.animationTimer);
        state.animationTimer = null;
        state.isGenerating = false;
        updateStatus('Generation failed', 'bg-rose-400');
        showToast(`Unsupported maze algorithm: ${String(state.algo)}`, true);
        return;
      }

      if (state.animationTimer) {
        cancelAnimationFrame(state.animationTimer);
        state.animationTimer = null;
      }

      // Reset Player & Solver
      state.isGenerating = true;
      state.solutionPath = [];
      state.currentSeed = Number.isInteger(options?.seed)
        ? options.seed >>> 0
        : createRandomSeed();
      state.random = createSeededRandom(state.currentSeed);
      currentSeedValue.textContent = String(state.currentSeed);
      updateGridDimensions();
      const endpoints = getMazeEndpoints();
      startLegend.textContent = `Start (${endpoints.start.x},${endpoints.start.y})`;
      state.playerPos = { ...endpoints.start };
      state.playerPath = [{ ...endpoints.start }];
      state.playerMoves = 0;
      playerMoveCount.textContent = '0';
      winModal.classList.add('hidden');

      // Initialize brand new grid
      state.grid = initGrid(state.gridCols, state.gridRows);

      // Setup algorithm generator
      const generator = generatorFactory();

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
        // Batch work between frames to trade animation detail for generation speed.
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
          draw(lastYield
            ? (state.algo === 'growing' ? lastYield.heads : lastYield.current)
            : null);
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
      // Cache the shortest route for the route overlay and path-length statistic.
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
        const endpoints = getMazeEndpoints();
        if (state.playerPos.x === endpoints.end.x && state.playerPos.y === endpoints.end.y) {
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
      const endpoints = getMazeEndpoints();
      state.playerPos = { ...endpoints.start };
      state.playerPath = [{ ...endpoints.start }];
      state.playerMoves = 0;
      playerMoveCount.textContent = '0';
      winModal.classList.add('hidden');
      draw();
    }

    function renderGrowingSvg(highlightCells = null) {
      const svgDocument = new DOMParser().parseFromString(generateSvgString(highlightCells), 'image/svg+xml');
      const root = svgDocument.documentElement;
      if (root.localName !== 'svg' || svgDocument.querySelector('parsererror')) {
        throw new Error('Could not render the Growing Hall maze as SVG.');
      }
      mazeSvg.setAttribute('viewBox', root.getAttribute('viewBox'));
      mazeSvg.setAttribute('width', root.getAttribute('width'));
      mazeSvg.setAttribute('height', root.getAttribute('height'));
      mazeSvg.replaceChildren(...Array.from(root.childNodes, node => document.importNode(node, true)));
    }

    // --- SVG Vector Export Generator ---
    function generateSvgString(highlightCells = null) {
      const theme = THEMES[state.theme];
      const sz = state.cellSize;
      const metrics = getGridMetrics();
      const { cols, rows, colWidths, rowHeights, xPositions, yPositions } = metrics;
      const w = metrics.width;
      const h = metrics.height;
      const strokeW = Math.max(1, Math.floor(sz * 0.12));

      let svg = `<?xml version="1.0" encoding="UTF-8"?>\n`;
      svg += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n`;
      svg += `  <rect width="100%" height="100%" fill="${theme.bg}"/>\n`;

      if (state.algo === 'growing') {
        // Thick SVG strokes represent alternating wall cells without drawing wall rectangles.
        svg += `  <g id="walls" fill="none" stroke="${theme.wallStroke}" stroke-linecap="butt">\n`;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (state.grid[r][c].visited) continue;
            if (c % 2 === 0) {
              const centerX = xPositions[c] + colWidths[c] / 2;
              svg += `    <line x1="${centerX}" y1="${yPositions[r]}" x2="${centerX}" y2="${yPositions[r + 1]}" stroke-width="${colWidths[c]}"/>\n`;
            }
            if (r % 2 === 0) {
              const centerY = yPositions[r] + rowHeights[r] / 2;
              svg += `    <line x1="${xPositions[c]}" y1="${centerY}" x2="${xPositions[c + 1]}" y2="${centerY}" stroke-width="${rowHeights[r]}"/>\n`;
            }
          }
        }
        svg += `  </g>\n`;
      }

      // Solution path
      if (state.showSolution && state.solutionPath.length > 0) {
        const points = state.solutionPath.map(pt =>
          `${xPositions[pt.c] + colWidths[pt.c] / 2},${yPositions[pt.r] + rowHeights[pt.r] / 2}`
        ).join(' ');
        svg += `  <polyline points="${points}" fill="none" stroke="${theme.solution}" stroke-width="${Math.max(3, sz * 0.28)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
      }

      if (state.playerPath.length > 1) {
        const points = state.playerPath.map(pt =>
          `${xPositions[pt.x] + colWidths[pt.x] / 2},${yPositions[pt.y] + rowHeights[pt.y] / 2}`
        ).join(' ');
        svg += `  <polyline points="${points}" fill="none" stroke="${theme.playerTrail}" stroke-width="${Math.max(2, sz * 0.22)}" stroke-linecap="round" stroke-linejoin="round"/>\n`;
      }

      if (highlightCells) {
        const heads = Array.isArray(highlightCells) ? highlightCells : [highlightCells];
        for (const head of heads) {
          const x = xPositions[head.c] + colWidths[head.c] / 2;
          const y = yPositions[head.r] + rowHeights[head.r] / 2;
          svg += `  <circle cx="${x}" cy="${y}" r="${Math.max(1, Math.min(colWidths[head.c], rowHeights[head.r]) / 2)}" fill="${theme.current}"/>\n`;
        }
      }

      // Start and End nodes
      const endpoints = getMazeEndpoints();
      const startWidth = colWidths[endpoints.start.x];
      const startHeight = rowHeights[endpoints.start.y];
      const startPad = Math.min(startWidth, startHeight) * 0.2;
      if (state.algo === 'growing') {
        svg += `  <circle cx="${xPositions[endpoints.start.x] + startWidth / 2}" cy="${yPositions[endpoints.start.y] + startHeight / 2}" r="${Math.min(startWidth, startHeight) * 0.35}" fill="${theme.start}"/>\n`;
      } else {
        svg += `  <rect x="${xPositions[endpoints.start.x] + startPad}" y="${yPositions[endpoints.start.y] + startPad}" width="${startWidth - startPad * 2}" height="${startHeight - startPad * 2}" rx="${Math.min(startWidth, startHeight) * 0.25}" fill="${theme.start}"/>\n`;
      }
      const endWidth = colWidths[endpoints.end.x];
      const endHeight = rowHeights[endpoints.end.y];
      const endPad = Math.min(endWidth, endHeight) * 0.2;
      if (state.algo === 'growing') {
        svg += `  <circle cx="${xPositions[endpoints.end.x] + endWidth / 2}" cy="${yPositions[endpoints.end.y] + endHeight / 2}" r="${Math.min(endWidth, endHeight) * 0.35}" fill="${theme.end}"/>\n`;
      } else {
        svg += `  <rect x="${xPositions[endpoints.end.x] + endPad}" y="${yPositions[endpoints.end.y] + endPad}" width="${endWidth - endPad * 2}" height="${endHeight - endPad * 2}" rx="${Math.min(endWidth, endHeight) * 0.25}" fill="${theme.end}"/>\n`;
      }

      if (state.isPlaying) {
        const x = xPositions[state.playerPos.x] + colWidths[state.playerPos.x] / 2;
        const y = yPositions[state.playerPos.y] + rowHeights[state.playerPos.y] / 2;
        const radius = Math.min(colWidths[state.playerPos.x], rowHeights[state.playerPos.y]) * 0.325;
        svg += `  <circle cx="${x}" cy="${y}" r="${radius * 1.35}" fill="${theme.player}33"/>\n`;
        svg += `  <circle cx="${x}" cy="${y}" r="${radius}" fill="${theme.player}"/>\n`;
      }

      // Wall segments
      if (state.algo !== 'growing') {
        svg += `  <g id="walls" stroke="${theme.wallStroke}" stroke-width="${strokeW}" stroke-linecap="square">\n`;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cell = state.grid[r][c];
            const x = xPositions[c];
            const y = yPositions[r];
            const right = xPositions[c + 1];
            const bottom = yPositions[r + 1];
            if (cell.walls[0]) svg += `    <line x1="${x}" y1="${y}" x2="${right}" y2="${y}"/>\n`;
            if (cell.walls[1]) svg += `    <line x1="${right}" y1="${y}" x2="${right}" y2="${bottom}"/>\n`;
            if (cell.walls[2]) svg += `    <line x1="${right}" y1="${bottom}" x2="${x}" y2="${bottom}"/>\n`;
            if (cell.walls[3]) svg += `    <line x1="${x}" y1="${bottom}" x2="${x}" y2="${y}"/>\n`;
          }
        }
        svg += `  </g>\n`;
      }
      svg += `</svg>`;

      return svg;
    }

    // --- Export Functions ---
    async function exportPNG() {
      try {
        const link = document.createElement('a');
        link.download = `maze-${state.cols}x${state.rows}-${state.algo}.png`;
        if (state.algo === 'growing') {
          // Rasterize the SVG renderer so PNG exports match the on-screen Growing Hall maze.
          const metrics = getGridMetrics();
          const svgUrl = URL.createObjectURL(new Blob([generateSvgString()], {
            type: 'image/svg+xml;charset=utf-8'
          }));
          try {
            const image = new Image();
            await new Promise((resolve, reject) => {
              image.onload = resolve;
              image.onerror = () => reject(new Error('Could not rasterize the maze SVG.'));
              image.src = svgUrl;
            });
            const exportCanvas = document.createElement('canvas');
            exportCanvas.width = metrics.width;
            exportCanvas.height = metrics.height;
            exportCanvas.getContext('2d').drawImage(image, 0, 0);
            link.href = exportCanvas.toDataURL('image/png');
          } finally {
            URL.revokeObjectURL(svgUrl);
          }
        } else {
          link.href = canvas.toDataURL('image/png');
        }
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
      prim: "Randomized Prim's: Radiates outward with multiple short dead-ends and a maze-like dense spread.",
      growing: "Growing Hall: Extrudes halls from two ends using weighted forward, turn, tee, cross, and dead-end choices."
    };

    const savedMazesKey = 'labyrinthStudio.savedMazes.v1';

    function readSavedMazes() {
      // Parse and validate browser storage at each operation so corrupt data is reported.
      const saved = localStorage.getItem(savedMazesKey);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error('Saved mazes data is invalid.');
      return parsed;
    }

    function refreshSavedMazes() {
      const entries = readSavedMazes();
      const selectedId = savedMazeSelect.value;
      savedMazeSelect.replaceChildren();
      if (entries.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'No saved mazes';
        savedMazeSelect.append(option);
      } else {
        for (const entry of entries) {
          if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' ||
              !entry.settings || !Number.isInteger(entry.seed)) {
            throw new Error('A saved maze entry is invalid. Delete the damaged browser storage entry to continue.');
          }
          const option = document.createElement('option');
          option.value = entry.id;
          option.textContent = `${entry.name} · ${entry.settings.algo} · seed ${entry.seed}`;
          savedMazeSelect.append(option);
        }
        if (entries.some(entry => entry.id === selectedId)) savedMazeSelect.value = selectedId;
      }
      const hasSelection = entries.some(entry => entry.id === savedMazeSelect.value);
      loadMazeBtn.disabled = !hasSelection;
      deleteMazeBtn.disabled = !hasSelection;
    }

    function getCurrentMazeSettings() {
      // Store every generation-affecting option needed to reproduce this seed's maze.
      return {
        cols: state.cols,
        rows: state.rows,
        cellSize: state.cellSize,
        algo: state.algo,
        theme: state.theme,
        animated: state.animated,
        speedLevel: state.speedLevel,
        growingWeights: { ...state.growingWeights },
        minimumPathLength: state.minimumPathLength,
        allowOrphans: state.allowOrphans,
        showSolution: state.showSolution
      };
    }

    function selectAlgorithm(algo) {
      if (!Object.hasOwn(algoDescriptions, algo)) {
        showToast(`Unsupported maze algorithm: ${String(algo)}`, true);
        return false;
      }
      state.algo = algo;
      document.querySelectorAll('.algo-btn').forEach(btn => {
        const selected = btn.getAttribute('data-algo') === algo;
        btn.className = selected
          ? 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-indigo-600/20 text-indigo-300 border-indigo-500/50'
          : 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-slate-800/80 text-slate-300 border-slate-700/60 hover:border-slate-600';
      });
      algoDescription.textContent = algoDescriptions[algo];
      document.getElementById('growingHallControls').classList.toggle('hidden', algo !== 'growing');
      return true;
    }

    function selectTheme(theme) {
      state.theme = theme;
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const selected = btn.getAttribute('data-theme') === theme;
        btn.classList.toggle('border-indigo-500/50', selected);
        btn.classList.toggle('bg-slate-800/80', selected);
        btn.classList.toggle('border-slate-700/60', !selected);
        btn.classList.toggle('bg-slate-800/40', !selected);
      });
    }

    function applySavedMaze(entry) {
      // Reject malformed entries before changing controls or rendering state.
      const settings = entry.settings;
      if (!['dfs', 'kruskal', 'prim', 'growing'].includes(settings.algo) ||
          !['neon', 'classic', 'forest', 'blueprint'].includes(settings.theme) ||
          !Number.isInteger(settings.cols) || !Number.isInteger(settings.rows) ||
          !Number.isInteger(settings.cellSize) || !Number.isInteger(settings.speedLevel) ||
          !settings.growingWeights || typeof settings.growingWeights !== 'object') {
        throw new Error('This saved maze has invalid settings and cannot be loaded.');
      }
      state.cols = settings.cols;
      state.rows = settings.rows;
      state.cellSize = settings.cellSize;
      state.animated = Boolean(settings.animated);
      state.speedLevel = settings.speedLevel;
      state.growingWeights = { ...settings.growingWeights };
      state.minimumPathLength = settings.minimumPathLength;
      state.allowOrphans = Boolean(settings.allowOrphans);
      state.showSolution = Boolean(settings.showSolution);

      colsInput.value = String(state.cols);
      rowsInput.value = String(state.rows);
      cellSizeInput.value = String(state.cellSize);
      speedInput.value = String(state.speedLevel);
      animateToggle.checked = state.animated;
      colsVal.textContent = String(state.cols);
      rowsVal.textContent = String(state.rows);
      cellSizeVal.textContent = `${state.cellSize}px`;
      gridDimensionsLabel.textContent = `${state.cols} × ${state.rows}`;
      speedLabel.textContent = ['Slow', 'Normal', 'Fast', 'Super', 'Instant-Sync'][state.speedLevel - 1];
      speedControlGroup.style.opacity = state.animated ? '1' : '0.4';
      speedControlGroup.style.pointerEvents = state.animated ? 'auto' : 'none';

      selectAlgorithm(settings.algo);
      selectTheme(settings.theme);
      probabilityInputs.forEach(([inputId, stateKey, valueId]) => {
        const value = state.growingWeights[stateKey];
        document.getElementById(inputId).value = String(value);
        document.getElementById(valueId).textContent = String(value);
      });
      updateGrowingProbabilityTotal();
      minimumPathInput.value = String(state.minimumPathLength);
      minimumPathVal.textContent = String(state.minimumPathLength);
      allowOrphansInput.checked = state.allowOrphans;
      solutionBtnText.textContent = state.showSolution ? 'Hide Route' : 'Show Route';
      toggleSolutionBtn.classList.toggle('bg-amber-500/20', state.showSolution);
      toggleSolutionBtn.classList.toggle('border-amber-500/40', state.showSolution);
      generateMaze({ seed: entry.seed });
    }

    saveMazeBtn.addEventListener('click', () => {
      if (state.isGenerating || !Number.isInteger(state.currentSeed)) {
        showToast('Wait for the current maze to finish generating before saving.', true);
        return;
      }
      const name = mazeNameInput.value.trim() || `Maze ${state.currentSeed}`;
      try {
        const entries = readSavedMazes();
        entries.push({
          id: `${Date.now()}-${state.currentSeed}`,
          name,
          seed: state.currentSeed,
          settings: getCurrentMazeSettings(),
          savedAt: new Date().toISOString()
        });
        localStorage.setItem(savedMazesKey, JSON.stringify(entries));
        refreshSavedMazes();
        savedMazeSelect.value = entries[entries.length - 1].id;
        refreshSavedMazes();
        mazeNameInput.value = '';
        showToast(`Saved "${name}" to this browser.`);
      } catch (error) {
        showToast(`Could not save maze: ${error.message}`, true);
      }
    });

    savedMazeSelect.addEventListener('change', () => {
      const hasSelection = Boolean(savedMazeSelect.value);
      loadMazeBtn.disabled = !hasSelection;
      deleteMazeBtn.disabled = !hasSelection;
    });

    loadMazeBtn.addEventListener('click', () => {
      try {
        const entry = readSavedMazes().find(maze => maze.id === savedMazeSelect.value);
        if (!entry) {
          showToast('Select a saved maze to load.', true);
          refreshSavedMazes();
          return;
        }
        applySavedMaze(entry);
        showToast(`Loaded "${entry.name}".`);
      } catch (error) {
        showToast(`Could not load maze: ${error.message}`, true);
      }
    });

    deleteMazeBtn.addEventListener('click', () => {
      try {
        const selectedId = savedMazeSelect.value;
        const entries = readSavedMazes();
        const remaining = entries.filter(entry => entry.id !== selectedId);
        if (remaining.length === entries.length) {
          showToast('Select a saved maze to delete.', true);
          refreshSavedMazes();
          return;
        }
        localStorage.setItem(savedMazesKey, JSON.stringify(remaining));
        refreshSavedMazes();
        showToast('Saved maze deleted.');
      } catch (error) {
        showToast(`Could not delete maze: ${error.message}`, true);
      }
    });

    try {
      refreshSavedMazes();
    } catch (error) {
      showToast(`Could not read saved mazes: ${error.message}`, true);
    }

    document.querySelectorAll('.algo-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (!selectAlgorithm(e.currentTarget.getAttribute('data-algo'))) return;
        generateMaze();
      });
    });

    // Theme Selection
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        selectTheme(e.currentTarget.getAttribute('data-theme'));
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

    // Growing Hall probability and path parameters
    const probabilityInputs = [
      ['probForward', 'forward', 'probForwardVal'],
      ['probLeft', 'left', 'probLeftVal'],
      ['probRight', 'right', 'probRightVal'],
      ['probTeeRight', 'teeRight', 'probTeeRightVal'],
      ['probTeeLeft', 'teeLeft', 'probTeeLeftVal'],
      ['probTee', 'tee', 'probTeeVal'],
      ['probCross', 'cross', 'probCrossVal'],
      ['probDead', 'dead', 'probDeadVal']
    ];

    function updateGrowingProbabilityTotal() {
      const total = Object.values(state.growingWeights).reduce((sum, value) => sum + value, 0);
      document.getElementById('growingProbabilityTotal').textContent = `${total} total`;
    }

    probabilityInputs.forEach(([inputId, stateKey, valueId]) => {
      const input = document.getElementById(inputId);
      input.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        state.growingWeights[stateKey] = value;
        document.getElementById(valueId).textContent = value;
        updateGrowingProbabilityTotal();
      });
      input.addEventListener('change', () => {
        if (state.algo === 'growing') generateMaze();
      });
    });

    const minimumPathInput = document.getElementById('minimumPathInput');
    const minimumPathVal = document.getElementById('minimumPathVal');
    minimumPathInput.addEventListener('input', (e) => {
      state.minimumPathLength = parseInt(e.target.value);
      minimumPathVal.textContent = e.target.value;
    });
    minimumPathInput.addEventListener('change', () => {
      if (state.algo === 'growing') generateMaze();
    });

    const allowOrphansInput = document.getElementById('allowOrphansInput');
    allowOrphansInput.addEventListener('change', (e) => {
      state.allowOrphans = e.target.checked;
      if (state.algo === 'growing') generateMaze();
    });

    document.getElementById('growingHallControls').classList.add('hidden');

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
      state.growingWeights = {
        forward: 10,
        left: 2,
        right: 1,
        teeRight: 1,
        teeLeft: 1,
        tee: 1,
        cross: 1,
        dead: 1
      };
      state.minimumPathLength = 100;
      state.allowOrphans = false;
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
      minimumPathInput.value = 100;
      minimumPathVal.textContent = '100';
      allowOrphansInput.checked = false;
      probabilityInputs.forEach(([inputId, stateKey, valueId]) => {
        const input = document.getElementById(inputId);
        input.value = state.growingWeights[stateKey];
        document.getElementById(valueId).textContent = state.growingWeights[stateKey];
      });
      updateGrowingProbabilityTotal();
      document.querySelectorAll('.algo-btn').forEach(btn => {
        const isDfs = btn.getAttribute('data-algo') === 'dfs';
        btn.className = isDfs
          ? 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-indigo-600/20 text-indigo-300 border-indigo-500/50'
          : 'algo-btn px-2.5 py-2 rounded-xl text-xs font-semibold border transition text-center bg-slate-800/80 text-slate-300 border-slate-700/60 hover:border-slate-600';
      });
      document.querySelectorAll('.theme-btn').forEach(btn => {
        const isNeon = btn.getAttribute('data-theme') === 'neon';
        btn.classList.toggle('border-indigo-500/50', isNeon);
        btn.classList.toggle('bg-slate-800/80', isNeon);
        btn.classList.toggle('border-slate-700/60', !isNeon);
        btn.classList.toggle('bg-slate-800/40', !isNeon);
      });
      document.getElementById('growingHallControls').classList.add('hidden');
      algoDescription.textContent = algoDescriptions.dfs;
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
