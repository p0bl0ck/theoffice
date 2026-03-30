import { MAP_WIDTH, MAP_HEIGHT, WALKABLE_TILES } from "../constants";
import { createLogger } from "./Logger";

const log = createLogger("Pathfinder");

export interface TileCoord {
  x: number;
  y: number;
}

interface AStarNode {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
  parent: AStarNode | null;
}

/** 4-directional neighbors (N, S, E, W in grid space) */
const DIRS: readonly TileCoord[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
];

function heuristic(a: TileCoord, b: TileCoord): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export class Pathfinder {
  /** true = walkable */
  private grid: boolean[][];

  constructor() {
    this.grid = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      this.grid[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        this.grid[y][x] = false;
      }
    }
  }

  /** Build the walkability grid from a Phaser tilemap layer. */
  buildFromLayer(layer: Phaser.Tilemaps.TilemapLayer): void {
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = layer.getTileAt(x, y);
        this.grid[y][x] = tile !== null && WALKABLE_TILES.has(tile.index);
      }
    }
    log.info("Walkability grid built");
  }

  isWalkable(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return false;
    return this.grid[y][x];
  }

  /** Mark a tile as blocked (e.g. an NPC standing on it). */
  setWalkable(x: number, y: number, walkable: boolean): void {
    if (x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT) {
      this.grid[y][x] = walkable;
    }
  }

  /** A* search. Returns array of tile coords from start to end (inclusive), or null if no path. */
  findPath(start: TileCoord, end: TileCoord): TileCoord[] | null {
    if (!this.isWalkable(end.x, end.y)) return null;
    if (start.x === end.x && start.y === end.y) return [start];

    const open: AStarNode[] = [];
    const closed = new Set<number>();

    const key = (x: number, y: number) => y * MAP_WIDTH + x;

    const startNode: AStarNode = {
      x: start.x,
      y: start.y,
      g: 0,
      h: heuristic(start, end),
      f: heuristic(start, end),
      parent: null,
    };
    open.push(startNode);

    // Best g-score seen for each cell
    const gScores = new Map<number, number>();
    gScores.set(key(start.x, start.y), 0);

    while (open.length > 0) {
      // Pick node with lowest f
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const current = open[bestIdx];
      open.splice(bestIdx, 1);

      if (current.x === end.x && current.y === end.y) {
        return this.reconstructPath(current);
      }

      const ck = key(current.x, current.y);
      if (closed.has(ck)) continue;
      closed.add(ck);

      for (const dir of DIRS) {
        const nx = current.x + dir.x;
        const ny = current.y + dir.y;

        if (!this.isWalkable(nx, ny)) continue;
        const nk = key(nx, ny);
        if (closed.has(nk)) continue;

        const g = current.g + 1;
        const prev = gScores.get(nk);
        if (prev !== undefined && g >= prev) continue;

        gScores.set(nk, g);
        const h = heuristic({ x: nx, y: ny }, end);
        open.push({
          x: nx,
          y: ny,
          g,
          h,
          f: g + h,
          parent: current,
        });
      }
    }

    log.warn("No path found", { from: start, to: end });
    return null;
  }

  /** Find the nearest walkable tile adjacent to `target`. */
  findNearestWalkableNeighbor(target: TileCoord, from: TileCoord): TileCoord | null {
    let best: TileCoord | null = null;
    let bestDist = Infinity;

    for (const dir of DIRS) {
      const nx = target.x + dir.x;
      const ny = target.y + dir.y;
      if (this.isWalkable(nx, ny)) {
        const dist = heuristic({ x: nx, y: ny }, from);
        if (dist < bestDist) {
          bestDist = dist;
          best = { x: nx, y: ny };
        }
      }
    }
    return best;
  }

  private reconstructPath(node: AStarNode): TileCoord[] {
    const path: TileCoord[] = [];
    let current: AStarNode | null = node;
    while (current) {
      path.push({ x: current.x, y: current.y });
      current = current.parent;
    }
    path.reverse();
    return path;
  }
}
