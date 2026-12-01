import { sphereForm } from './shading';
import type { FormSpec, Surface, Vec3 } from './shading';

/**
 * Form factories for the shading renderer. Each returns a `FormSpec`
 * (per-pixel `Surface` + floor row for the cast shadow). Cube and cylinder are
 * ported from `geom()` in reference/shading-quiz.html; cone and torus are new.
 * Add a form = one factory here + one line in `FORMS`.
 */

const CX = 16;
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};

export function cubeForm(): FormSpec {
  const y0 = 5, w = 10, h = 5, H = 12;
  return {
    shadowY: 27,
    surface(x, y): Surface | null {
      const px = x + 0.5, py = y + 0.5, ax = Math.abs(px - CX);
      if (ax > w) return null;
      const centre = [16, 16] as const;
      if (ax / w + Math.abs(py - (y0 + h)) / h <= 1) return { n: [0, 1, 0], flat: true, centre, radius: 12 };
      const e = y0 + h + h * (1 - ax / w);
      if (py > e && py <= e + H) {
        return { n: px < CX ? [-0.7071, 0, 0.7071] : [0.7071, 0, 0.7071], flat: true, centre, radius: 12 };
      }
      return null;
    },
  };
}

export function cylinderForm(): FormSpec {
  const rx = 8.5, ry = 3.5, yt = 8, yb = 23;
  return {
    shadowY: 26.5,
    surface(x, y): Surface | null {
      const px = x + 0.5, py = y + 0.5, nx = (px - CX) / rx;
      if (Math.abs(nx) > 1) return null;
      const centre = [16, 16] as const;
      if (nx * nx + ((py - yt) / ry) ** 2 <= 1) return { n: [0, 1, 0], centre, radius: 12 };
      if (py >= yt && py <= yb + ry * Math.sqrt(1 - nx * nx)) {
        return { n: [nx, 0, Math.sqrt(1 - nx * nx)], curved: true, centre, radius: 12 };
      }
      return null;
    },
  };
}

/** Cone standing on a floor ellipse, apex up. Side normals tilt upward by the slope. */
export function coneForm(): FormSpec {
  const apexY = 4, baseY = 22, rx = 9, ry = 3.5;
  const len = Math.hypot(baseY - apexY, rx);
  const side = (baseY - apexY) / len; // horizontal share of the side normal
  const up = rx / len;                // upward share
  return {
    shadowY: 26,
    surface(x, y): Surface | null {
      const px = x + 0.5, py = y + 0.5, dx = px - CX;
      const centre = [16, 14] as const;
      if (py < apexY) return null;
      const hw = py <= baseY ? (rx * (py - apexY)) / (baseY - apexY) : rx * Math.sqrt(Math.max(0, 1 - ((py - baseY) / ry) ** 2));
      if (Math.abs(dx) > hw || hw <= 0) return null;
      const s = Math.max(-1, Math.min(1, dx / (py <= baseY ? hw : rx)));
      const c = Math.sqrt(1 - s * s);
      // Below the base line the silhouette is the lower half of the base ellipse.
      const n = py <= baseY ? norm([s * side, up, c * side]) : norm([dx / rx, 0.15, Math.sqrt(Math.max(0.01, 1 - (dx / rx) ** 2))]);
      return { n, curved: true, centre, radius: 12 };
    },
  };
}

/** Torus ("ring") seen from above at a tilt, ray-marched orthographically. */
export function torusForm(): FormSpec {
  const R = 1, r = 0.42, scale = 9.5, cy = 14, tilt = (58 * Math.PI) / 180;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  // View space (x right, y up, z to viewer) -> object space: tilt about the x axis.
  const sdf = (x: number, y: number, z: number): number => {
    const oy = y * ct - z * st, oz = y * st + z * ct; // object axis is y
    return Math.hypot(Math.hypot(x, oz) - R, oy) - r;
  };
  return {
    shadowY: 25,
    surface(x, y): Surface | null {
      const wx = (x + 0.5 - CX) / scale, wy = -(y + 0.5 - cy) / scale;
      let z = 2;
      let hit = false;
      for (; z > -2; z -= 0.02) {
        if (sdf(wx, wy, z) < 0) { hit = true; break; }
      }
      if (!hit) return null;
      const e = 0.01;
      const n = norm([
        sdf(wx + e, wy, z) - sdf(wx - e, wy, z),
        sdf(wx, wy + e, z) - sdf(wx, wy - e, z),
        sdf(wx, wy, z + e) - sdf(wx, wy, z - e),
      ]);
      return { n, curved: true, centre: [CX, cy], radius: 13 };
    },
  };
}

export const FORMS = {
  sphere: sphereForm,
  cube: cubeForm,
  cylinder: cylinderForm,
  cone: coneForm,
  torus: torusForm,
} as const;
export type FormId = keyof typeof FORMS;
