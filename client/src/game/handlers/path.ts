import {
  DIRECTIONS,
  DIRECTIONS_CARDINAL,
  DURATION_JUMPING,
  HEIGHT_JUMPING,
  LEDGE_CLEARANCE,
  SPEED_JUMPING,
  PATH_DEADZONE,
  FACING_HOLD,
  PATH_JUMP_ALIGN,
  PATH_JUMP_COST,
  PATH_JUMP_MARGIN,
  PATH_MARGIN,
  PATH_SNAP,
  SWIM_DEPTH,
} from "@server/globals";
import { configs } from "@server/configs";
import { Entity } from "../Entity";
import {
  Direction,
  DirectionVectors,
  Input,
  StateName,
  Stuck,
  Waypoint,
} from "@server/types";
import { handlers } from ".";

const shallows = new WeakMap<number[][], number[][]>();
const grounded = new WeakMap<number[][], number[][]>();

interface Node {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
  parent?: Node;
}

export const MAX_PATH_EXPANSIONS = 2000;

const LIFT = Math.asin(LEDGE_CLEARANCE / HEIGHT_JUMPING) / Math.PI;

interface Space {
  data: Uint8Array;
  width: number;
  height: number;
  step: number;
}

const spaces = new WeakMap<number[][], Map<string, Space>>();
const search = {
  size: 0,
  g: new Float32Array(0),
  f: new Float32Array(0),
  parent: new Int32Array(0),
  stamp: new Uint32Array(0),
  closed: new Uint32Array(0),
  run: 0,
};

export const path = {
  heap: {
    push: (heap: Node[], node: Node): void => {
      let i = heap.push(node) - 1;

      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heap[parent].f <= heap[i].f) break;

        [heap[parent], heap[i]] = [heap[i], heap[parent]];
        i = parent;
      }
    },

    pop: (heap: Node[]): Node => {
      const top = heap[0];
      const last = heap.pop()!;

      if (heap.length) {
        heap[0] = last;

        let i = 0;

        for (;;) {
          const left = 2 * i + 1;
          const right = left + 1;
          let smallest = i;

          if (left < heap.length && heap[left].f < heap[smallest].f)
            smallest = left;
          if (right < heap.length && heap[right].f < heap[smallest].f)
            smallest = right;
          if (smallest === i) break;

          [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
          i = smallest;
        }
      }

      return top;
    },
  },

  isWalkable: (grid: number[][], x: number, y: number): boolean => {
    return grid[y] && grid[y][x] === 0;
  },

  fits: (entity: Entity, x: number, y: number): boolean => {
    const map = entity.scene.tileManager?.map;
    const grid = handlers.path.getGrid(entity);
    if (!map || !grid.length) return true;

    const body = entity.body as Phaser.Physics.Arcade.Body | undefined;
    const hw = body?.halfWidth ?? 0;
    const hh = body?.halfHeight ?? 0;
    const rails = entity.scene.tileManager.getRails();

    for (const [ox, oy] of [[0, 0], [-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]]) {
      const px = x + ox;
      const py = y + oy;

      if (
        !handlers.path.isWalkable(
          grid,
          Math.floor(px / map.tileWidth),
          Math.floor(py / map.tileHeight),
        )
      )
        return false;

      if (rails.some((rail) => rail.contains(px, py))) return false;
    }

    return true;
  },

  canMoveDiagonally: (
    grid: number[][],
    x: number,
    y: number,
    dx: number,
    dy: number,
  ): boolean => {
    return (
      path.isWalkable(grid, x + dx, y) &&
      path.isWalkable(grid, x, y + dy) &&
      path.isWalkable(grid, x + dx, y + dy)
    );
  },

  heuristic: (
    a: { x: number; y: number },
    b: { x: number; y: number },
  ): number => {
    return Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
  },

  findClosestWalkable: (
    grid: number[][],
    x: number,
    y: number,
  ): { x: number; y: number } | null => {
    for (let r = 1; r < 10; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (path.isWalkable(grid, x + dx, y + dy)) {
            return { x: x + dx, y: y + dy };
          }
        }
      }
    }

    return null;
  },

  reconstruct: (
    node: Node,
    map: Phaser.Tilemaps.Tilemap,
  ): Array<{ x: number; y: number }> => {
    const waypoints: Array<{ x: number; y: number }> = [];
    let current: Node | undefined = node;

    while (current) {
      waypoints.unshift({
        x: (map.tileToWorldX(current.x) ?? 0) + map.tileWidth / 2,
        y: (map.tileToWorldY(current.y) ?? 0) + map.tileHeight / 2,
      });

      current = current.parent;
    }

    return waypoints;
  },

  find: (
    grid: number[][],
    start: { x: number; y: number },
    end: { x: number; y: number },
    map: Phaser.Tilemaps.Tilemap,
    allowDiagonals: boolean = false,
    maxExpansions: number = MAX_PATH_EXPANSIONS,
  ): Array<{ x: number; y: number }> | null => {
    if (!path.isWalkable(grid, start.x, start.y)) {
      const closest = path.findClosestWalkable(grid, start.x, start.y);
      if (!closest) return null;
      start = closest;
    }

    if (!path.isWalkable(grid, end.x, end.y)) {
      const closest = path.findClosestWalkable(grid, end.x, end.y);
      if (!closest) return null;
      end = closest;
    }

    const open: Node[] = [];
    const closed = new Set<number>();
    const best = new Map<number, number>();
    const columns = grid[0]?.length ?? 0;

    best.set(start.y * columns + start.x, 0);

    path.heap.push(open, {
      x: start.x,
      y: start.y,
      g: 0,
      h: path.heuristic(start, end),
      f: path.heuristic(start, end),
    });

    let expansions = 0;

    while (open.length) {
      const current = path.heap.pop(open);
      const key = current.y * columns + current.x;

      if (closed.has(key)) continue;

      if (++expansions > maxExpansions) return null;

      if (current.x === end.x && current.y === end.y)
        return path.reconstruct(current, map);

      closed.add(key);

      const directions = allowDiagonals ? DIRECTIONS : DIRECTIONS_CARDINAL;

      for (const { dx, dy } of directions) {
        const nx = current.x + dx;
        const ny = current.y + dy;
        const neighbour = ny * columns + nx;

        if (closed.has(neighbour)) continue;

        if (!path.isWalkable(grid, nx, ny)) continue;

        if (
          dx !== 0 &&
          dy !== 0 &&
          !path.canMoveDiagonally(grid, current.x, current.y, dx, dy)
        )
          continue;

        const g = current.g + (dx !== 0 && dy !== 0 ? 1.414 : 1);

        const previous = best.get(neighbour);
        if (previous !== undefined && g >= previous) continue;

        best.set(neighbour, g);

        const h = path.heuristic({ x: nx, y: ny }, end);

        path.heap.push(open, {
          x: nx,
          y: ny,
          g,
          h,
          f: g + h,
          parent: current,
        });
      }
    }

    return null;
  },

  getGrid: (entity: Entity, jump: boolean = false, sight: boolean = false): number[][] => {
    const { tileManager } = entity.scene;
    if (!tileManager) return [];

    const merged = entity.scene.managers.entities.getMergedGrid(
      entity.scene,
      entity.map,
      jump,
    );
    if (sight) return merged;

    const grid = handlers.path.ground(entity, merged);
    const water = entity.scene.water;
    if (!water || !configs.entities[entity.name]?.wades) return grid;

    let wading = shallows.get(grid);
    if (!wading) {
      wading = grid.map((row, y) =>
        row.map((cell, x) => (cell || water.distance[y * water.columns + x] >= SWIM_DEPTH ? 1 : 0)),
      );
      shallows.set(grid, wading);
    }

    return wading;
  },

  ground: (entity: Entity, grid: number[][]): number[][] => {
    const layers = configs.maps[entity.map]?.ground;
    if (!layers) return grid;

    const cached = grounded.get(grid);
    if (cached) return cached;

    const map = entity.scene.tileManager.map;
    const solid = grid.map((row, y) =>
      row.map(
        (cell, x) =>
          cell ||
          (layers.some((layer) => (map.getTileAt(x, y, false, layer)?.index ?? -1) > 0) ? 0 : 1),
      ),
    );
    grounded.set(grid, solid);

    return solid;
  },

  canJump: (entity: Entity): boolean =>
    !!entity.states?.has(StateName.JUMPING),

  range: (entity: Entity): number =>
    (SPEED_JUMPING * entity.speed * DURATION_JUMPING) / 1000,

  spans: (entity: Entity, facing: Direction, distance: number) => {
    const body = entity.body as Phaser.Physics.Arcade.Body;
    const { x, y } = DirectionVectors[facing];
    const hits = entity.scene.physics.overlapRect(
      x > 0 ? body.right : x < 0 ? body.left - distance : body.left,
      y > 0 ? body.bottom : y < 0 ? body.top - distance : body.top,
      x ? distance : body.width,
      y ? distance : body.height,
      false,
      true,
    );

    return hits
      .filter((hit) => hit.gameObject instanceof Phaser.GameObjects.Rectangle)
      .map((hit) => {
        const clearance = hit.gameObject.getData("clearance");

        return {
          near:
            x > 0
              ? hit.left - body.right
              : x < 0
                ? body.left - hit.right
                : y > 0
                  ? hit.top - body.bottom
                  : body.top - hit.bottom,
          far:
            x > 0
              ? hit.right - body.right
              : x < 0
                ? body.left - hit.left
                : y > 0
                  ? hit.bottom - body.bottom
                  : body.top - hit.top,
          jumpable: typeof clearance === "number" && clearance < HEIGHT_JUMPING,
        };
      })
      .filter((span) => span.near >= -PATH_JUMP_MARGIN)
      .sort((a, b) => a.near - b.near);
  },

  ledge: (entity: Entity, facing: Direction, to: Waypoint): boolean => {
    const body = entity.body as Phaser.Physics.Arcade.Body;
    const { x, y } = DirectionVectors[facing];
    const dx = to.x - body.center.x;
    const dy = to.y - body.center.y;

    if (Math.abs(x ? dy : dx) > PATH_JUMP_ALIGN) return false;

    const lead = handlers.path.range(entity) * LIFT;
    const beyond = dx * x + dy * y - (x ? body.halfWidth : body.halfHeight);

    return handlers.path
      .spans(entity, facing, lead)
      .some((span) => span.jumpable && beyond > span.near);
  },

  reach: (
    entity: Entity,
    facing: Direction,
    to?: { x: number; y: number },
  ): number => {
    const max = handlers.path.range(entity);
    const body = entity.body as Phaser.Physics.Arcade.Body;
    const { x, y } = DirectionVectors[facing];
    const length = x ? body.width : body.height;
    const spans = handlers.path.spans(entity, facing, max + length);
    const along = to
      ? (to.x - body.center.x) * x + (to.y - body.center.y) * y
      : max;

    const first = spans[0];
    if (!first?.jumpable) return Math.max(0, Math.min(max, along));

    const needed = (end: number) => {
      const clear = (end + length) / (1 - LIFT);
      return clear + Math.max(0, clear * LIFT - Math.max(0, first.near));
    };

    let end = first.far;
    let i = 1;

    for (;;) {
      while (
        i < spans.length &&
        spans[i].jumpable &&
        spans[i].near - end < length + PATH_JUMP_MARGIN
      )
        end = Math.max(end, spans[i++].far);

      const next = spans[i];
      if (!next) return Math.max(needed(end), Math.min(max, along));

      if (next.jumpable && needed(end) > next.near - PATH_JUMP_MARGIN) {
        end = Math.max(end, next.far);
        i++;
        continue;
      }

      return Math.max(
        needed(end),
        Math.min(max, next.near - PATH_JUMP_MARGIN, along),
      );
    }
  },

  position: (entity: Entity): { x: number; y: number } => {
    const body = entity.body as Phaser.Physics.Arcade.Body | undefined;
    return body
      ? { x: body.center.x, y: body.center.y }
      : { x: entity.x, y: entity.y };
  },

  stuck: (
    entity: Entity,
    stuck: Stuck,
    now: number,
    threshold: number,
  ): boolean => {
    if (now - stuck.lastCheck < stuck.interval) return false;

    stuck.lastCheck = now;

    const moved = Math.hypot(
      entity.x - stuck.lastPosition.x,
      entity.y - stuck.lastPosition.y,
    );
    stuck.lastPosition = { x: entity.x, y: entity.y };

    return moved < threshold;
  },

  follow: (
    entity: Entity,
    path: Waypoint[],
    threshold: number,
    isRunning: boolean,
  ): Partial<Input> | null => {
    if (!path.length) return null;

    const body = entity.body as Phaser.Physics.Arcade.Body | undefined;
    const ox = body ? body.center.x : entity.x;
    const oy = body ? body.center.y : entity.y;

    const next = path[0];
    const distance = Phaser.Math.Distance.Between(ox, oy, next.x, next.y);

    if (distance < threshold) {
      path.shift();
      if (!path.length) return null;
    }

    if (path.length) {
      const dx = path[0].x - ox;
      const dy = path[0].y - oy;
      const direction = handlers.direction.fromAngle(
        Math.atan2(dy, dx),
        entity.facing,
      );
      const moving = [direction];
      const horizontal =
        direction === Direction.LEFT || direction === Direction.RIGHT;
      const across = horizontal ? dy : dx;

      if (Math.abs(across) > PATH_DEADZONE)
        moving.push(
          horizontal
            ? across > 0
              ? Direction.DOWN
              : Direction.UP
            : across > 0
              ? Direction.RIGHT
              : Direction.LEFT,
        );

      const now = entity.scene.time.now;
      const turn = entity.turning;
      let facing = entity.facing;

      if (direction === entity.facing || !entity.moving.length) {
        facing = direction;
        entity.turning = undefined;
      } else if (!turn || turn.facing !== direction) entity.turning = { facing: direction, since: now };
      else if (now - turn.since >= FACING_HOLD) {
        facing = direction;
        entity.turning = undefined;
      }

      const jump =
        handlers.path.canJump(entity) &&
        handlers.path.ledge(entity, direction, path[0]);

      return {
        facing: jump ? direction : facing,
        moving: jump ? [direction] : moving,
        isRunning,
        ...(jump && { state: StateName.JUMPING, target: path[0] }),
      };
    }

    return null;
  },

  direct: (entity: Entity, target: Entity): boolean => {
    const map = entity.scene.tileManager?.map;
    const grid = handlers.path.getGrid(entity);
    if (!map || !grid.length) return true;

    const body = entity.body as Phaser.Physics.Arcade.Body | undefined;
    const hw = body?.halfWidth ?? 0;
    const hh = body?.halfHeight ?? 0;
    const from = handlers.path.position(entity);
    const to = handlers.path.position(target);
    const length = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
    const steps = Math.max(1, Math.ceil(length / (map.tileWidth / 2)));
    const corners = [
      [0, 0],
      [-hw, -hh],
      [hw, -hh],
      [-hw, hh],
      [hw, hh],
    ];
    const rails = entity.scene.tileManager.getRails();

    for (const [ox, oy] of corners)
      for (let i = 0; i <= steps; i++) {
        const x = from.x + ((to.x - from.x) * i) / steps + ox;
        const y = from.y + ((to.y - from.y) * i) / steps + oy;

        if (
          !handlers.path.isWalkable(
            grid,
            Math.floor(x / map.tileWidth),
            Math.floor(y / map.tileHeight),
          )
        )
          return false;

        if (rails.some((rail) => rail.contains(x, y))) return false;
      }

    return true;
  },

  space: (entity: Entity): Space | null => {
    const map = entity.scene.tileManager?.map;
    const body = entity.body as Phaser.Physics.Arcade.Body | undefined;
    const jump = handlers.path.canJump(entity);
    const grid = handlers.path.getGrid(entity, jump);
    if (!map || !grid.length) return null;

    const hw = (body ? Math.ceil(body.halfWidth) : 0) + PATH_MARGIN;
    const hh = (body ? Math.ceil(body.halfHeight) : 0) + PATH_MARGIN;
    const key = `${hw}:${hh}`;

    let sizes = spaces.get(grid);
    if (!sizes) spaces.set(grid, (sizes = new Map()));

    const cached = sizes.get(key);
    if (cached) return cached;

    const tw = map.tileWidth;
    const th = map.tileHeight;
    const step = tw / 2;
    const rows = grid.length;
    const cols = grid[0].length;
    const width = cols * 2 + 1;
    const height = rows * 2 + 1;
    const data = new Uint8Array(width * height);

    for (let i = 0; i < width; i++)
      if (i * step - hw < 0 || i * step + hw > cols * tw)
        for (let j = 0; j < height; j++) data[j * width + i] = 1;

    for (let j = 0; j < height; j++)
      if (j * step - hh < 0 || j * step + hh > rows * th)
        for (let i = 0; i < width; i++) data[j * width + i] = 1;

    const block = (x: number, y: number, w: number, h: number, value = 1) => {
      const i0 = Math.max(0, Math.floor((x - hw) / step) + 1);
      const i1 = Math.min(width - 1, Math.ceil((x + w + hw) / step) - 1);
      const j0 = Math.max(0, Math.floor((y - hh) / step) + 1);
      const j1 = Math.min(height - 1, Math.ceil((y + h + hh) / step) - 1);

      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          if (data[j * width + i] !== 1) data[j * width + i] = value;
    };

    const { tileManager } = entity.scene;
    const tiles = jump ? null : tileManager.getCollisionGrid();

    for (let ty = 0; ty < rows; ty++)
      for (let tx = 0; tx < cols; tx++)
        if (grid[ty][tx] && !tiles?.[ty][tx])
          block(tx * tw, ty * th, tw, th, grid[ty][tx]);

    if (tiles) {
      const shapes = [
        ...tileManager.colliders,
        ...tileManager.thresholds.flatMap((t) => (t.body ? [t.body] : [])),
      ];

      for (const shape of shapes)
        block(
          shape.x - shape.width / 2,
          shape.y - shape.height / 2,
          shape.width,
          shape.height,
        );
    } else
      for (const rail of tileManager.getRails())
        block(rail.x, rail.y, rail.width, rail.height);

    const space = { data, width, height, step };
    sizes.set(key, space);
    return space;
  },

  node: (space: Space, x: number, y: number, strict = false, snap = PATH_SNAP): number => {
    const { data, width, height, step } = space;
    const ci = Math.round(x / step);
    const cj = Math.round(y / step);
    let best = -1;
    let distance = Infinity;

    for (let r = 0; r <= snap && best < 0; r++)
      for (let j = cj - r; j <= cj + r; j++)
        for (let i = ci - r; i <= ci + r; i++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
          if (i < 0 || j < 0 || i >= width || j >= height) continue;
          if (data[j * width + i] === 1 || (strict && data[j * width + i]))
            continue;

          const d = Math.hypot(i * step - x, j * step - y);
          if (d < distance) {
            distance = d;
            best = j * width + i;
          }
        }

    return best;
  },

  plan: (
    entity: Entity,
    to: Waypoint,
    diagonals: boolean,
    maxExpansions: number = MAX_PATH_EXPANSIONS * 8,
  ): Waypoint[] | null => {
    const space = handlers.path.space(entity);
    if (!space) return null;

    const { data, width, step } = space;
    const from = handlers.path.position(entity);
    const start = handlers.path.node(space, from.x, from.y);
    const wades = !!configs.entities[entity.name]?.wades;
    const end = handlers.path.node(space, to.x, to.y, true, wades ? PATH_SNAP * 8 : PATH_SNAP);
    if (start < 0 || end < 0) return null;

    const size = data.length;

    if (search.size !== size) {
      search.size = size;
      search.g = new Float32Array(size);
      search.f = new Float32Array(size);
      search.parent = new Int32Array(size);
      search.stamp = new Uint32Array(size);
      search.closed = new Uint32Array(size);
      search.run = 0;
    }

    const run = ++search.run;
    const { g, f, parent, stamp, closed } = search;
    const ex = end % width;
    const ey = (end / width) | 0;
    const h = (n: number) => {
      const dx = Math.abs((n % width) - ex);
      const dy = Math.abs(((n / width) | 0) - ey);
      return diagonals
        ? Math.max(dx, dy) + 0.414 * Math.min(dx, dy)
        : dx + dy;
    };

    const heap: number[] = [];
    const push = (n: number) => {
      let i = heap.push(n) - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (f[heap[p]] <= f[heap[i]]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          const r = l + 1;
          let s = i;
          if (l < heap.length && f[heap[l]] < f[heap[s]]) s = l;
          if (r < heap.length && f[heap[r]] < f[heap[s]]) s = r;
          if (s === i) break;
          [heap[s], heap[i]] = [heap[i], heap[s]];
          i = s;
        }
      }
      return top;
    };

    stamp[start] = run;
    g[start] = 0;
    f[start] = h(start);
    parent[start] = -1;
    push(start);

    const moves = diagonals ? DIRECTIONS : DIRECTIONS_CARDINAL;
    const free = (i: number, j: number) =>
      i >= 0 &&
      j >= 0 &&
      i < width &&
      j < space.height &&
      data[j * width + i] !== 1;

    let expansions = 0;

    while (heap.length) {
      const current = pop();
      if (closed[current] === run) continue;
      if (++expansions > maxExpansions) return null;

      if (current === end) {
        const nodes: number[] = [];
        for (let n = current; n >= 0; n = parent[n]) nodes.unshift(n);

        const waypoints: Waypoint[] = [];

        for (let k = 0; k < nodes.length; k++) {
          const n = nodes[k];
          const next = nodes[k + 1];

          if (k > 0 && next !== undefined && next - n === n - nodes[k - 1])
            continue;

          waypoints.push({ x: (n % width) * step, y: ((n / width) | 0) * step });
        }

        return waypoints;
      }

      closed[current] = run;

      const ci = current % width;
      const cj = (current / width) | 0;

      for (const { dx, dy } of moves) {
        const ni = ci + dx;
        const nj = cj + dy;
        if (!free(ni, nj)) continue;
        if (dx && dy && !(free(ci + dx, cj) && free(ci, cj + dy))) continue;

        const n = nj * width + ni;
        if (closed[n] === run) continue;

        if (data[current] === 2 || data[n] === 2) {
          if (dx && dy) continue;
          if (
            data[current] === 2 &&
            parent[current] >= 0 &&
            n - current !== current - parent[current]
          )
            continue;
        }

        const cost =
          g[current] +
          (dx && dy ? 1.414 : 1) * (data[n] === 2 ? PATH_JUMP_COST : 1);
        if (stamp[n] === run && cost >= g[n]) continue;

        stamp[n] = run;
        g[n] = cost;
        f[n] = cost + h(n);
        parent[n] = current;
        push(n);
      }
    }

    return null;
  },

  straight: (
    entity: Entity,
    from: Waypoint,
    dx: number,
    dy: number,
    max: number,
  ): number => {
    const space = handlers.path.space(entity);
    if (!space) return 0;

    const start = handlers.path.node(space, from.x, from.y, true);
    if (start < 0) return 0;

    const { data, width, height, step } = space;
    const ci = start % width;
    const cj = (start / width) | 0;
    let count = 0;

    while ((count + 1) * step <= max) {
      const i = ci + dx * (count + 1);
      const j = cj + dy * (count + 1);
      if (i < 0 || j < 0 || i >= width || j >= height) break;
      if (data[j * width + i]) break;
      count++;
    }

    return count * step;
  },

  isClear: (
    entity: Entity,
    dx: number,
    dy: number,
    distance: number,
    steps: number = 4,
  ): boolean => {
    for (let i = 1; i <= steps; i++) {
      const tile = entity.scene.tileManager.map.getTileAtWorldXY(
        entity.x + dx * distance * (i / steps),
        entity.y + dy * distance * (i / steps),
      );

      if (tile && tile.collides) return false;
    }

    return true;
  },
};
