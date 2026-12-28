/**
 * Generates three self-contained, spec-compliant binary glTF 2.0 (.glb) product models
 * directly in Node.js (no browser FileReader/DOM required).
 *
 * Output directory: client/public/models/
 *   - designer-chair.glb
 *   - studio-lamp.glb
 *   - acoustic-speaker.glb
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.resolve(__dirname, '../../client/public/models');

// ---------------------------------------------------------------------------
// Minimal math helpers (4x4 column-major matrices & vector math)
// ---------------------------------------------------------------------------

function normalize(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function mat4Identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function mat4Multiply(a, b) {
  const out = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += a[k * 4 + row] * b[col * 4 + k];
      }
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

function mat4Translate(x, y, z) {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

function mat4RotateX(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}

function mat4RotateY(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
}

function mat4RotateZ(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function mat4Scale(x, y, z) {
  return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
}

function composeTRS({ pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] }) {
  let m = mat4Translate(pos[0], pos[1], pos[2]);
  if (rot[1]) m = mat4Multiply(m, mat4RotateY(rot[1]));
  if (rot[0]) m = mat4Multiply(m, mat4RotateX(rot[0]));
  if (rot[2]) m = mat4Multiply(m, mat4RotateZ(rot[2]));
  if (scale[0] !== 1 || scale[1] !== 1 || scale[2] !== 1) {
    m = mat4Multiply(m, mat4Scale(scale[0], scale[1], scale[2]));
  }
  return m;
}

function transformPoint(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

function transformNormal(m, n) {
  // For uniform/axis scaling, compute inverse-transpose of upper 3x3
  const a00 = m[0], a01 = m[4], a02 = m[8];
  const a10 = m[1], a11 = m[5], a12 = m[9];
  const a20 = m[2], a21 = m[6], a22 = m[10];

  const c00 = a11 * a22 - a12 * a21;
  const c01 = a12 * a20 - a10 * a22;
  const c02 = a10 * a21 - a11 * a20;
  const c10 = a02 * a21 - a01 * a22;
  const c11 = a00 * a22 - a02 * a20;
  const c12 = a01 * a20 - a00 * a21;
  const c20 = a01 * a12 - a02 * a11;
  const c21 = a02 * a10 - a00 * a12;
  const c22 = a00 * a11 - a01 * a10;

  return normalize([
    c00 * n[0] + c01 * n[1] + c02 * n[2],
    c10 * n[0] + c11 * n[1] + c12 * n[2],
    c20 * n[0] + c21 * n[1] + c22 * n[2],
  ]);
}

// ---------------------------------------------------------------------------
// Procedural geometry builders (positions, normals, uvs, indices)
// ---------------------------------------------------------------------------

function createBox(w, h, d) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const faces = [
    { n: [0, 0, 1], v: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]] },
    { n: [0, 0, -1], v: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]] },
    { n: [1, 0, 0], v: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]] },
    { n: [-1, 0, 0], v: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]] },
    { n: [0, 1, 0], v: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]] },
    { n: [0, -1, 0], v: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]] },
  ];

  faces.forEach((f, idx) => {
    const base = idx * 4;
    f.v.forEach((p, i) => {
      positions.push(...p);
      normals.push(...f.n);
      uvs.push(i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  return { positions, normals, uvs, indices };
}

function createRoundedBox(w, h, d, r = 0.04, segs = 3) {
  // Creates a smooth superellipsoid-inspired cushioned box using a subdivided sphere/box mapping
  const steps = Math.max(segs * 4, 8);
  const rx = Math.max(w / 2 - r, 0.001);
  const ry = Math.max(h / 2 - r, 0.001);
  const rz = Math.max(d / 2 - r, 0.001);

  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= steps; i++) {
    const v = i / steps;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let j = 0; j <= steps * 2; j++) {
      const u = j / (steps * 2);
      const theta = u * Math.PI * 2;
      const dx = sinPhi * Math.cos(theta);
      const dy = cosPhi;
      const dz = sinPhi * Math.sin(theta);

      // Push unit direction softly toward cube corners
      const clampPow = (val, p) => Math.sign(val) * Math.pow(Math.abs(val), p);
      const nx = clampPow(dx, 0.45);
      const ny = clampPow(dy, 0.45);
      const nz = clampPow(dz, 0.45);

      const x = nx * rx + dx * r;
      const y = ny * ry + dy * r;
      const z = nz * rz + dz * r;

      positions.push(x, y, z);
      const n = normalize([dx, dy, dz]);
      normals.push(n[0], n[1], n[2]);
      uvs.push(u, v);
    }
  }

  const stride = steps * 2 + 1;
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps * 2; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  return { positions, normals, uvs, indices };
}

function createCylinder(rTop, rBottom, h, radialSegments = 32, openEnded = false) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const hh = h / 2;
  const slope = (rBottom - rTop) / h;

  // Side surface
  for (let i = 0; i <= radialSegments; i++) {
    const u = i / radialSegments;
    const theta = u * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const n = normalize([ct, slope, st]);

    // Bottom vertex
    positions.push(rBottom * ct, -hh, rBottom * st);
    normals.push(...n);
    uvs.push(u, 0);

    // Top vertex
    positions.push(rTop * ct, hh, rTop * st);
    normals.push(...n);
    uvs.push(u, 1);
  }

  for (let i = 0; i < radialSegments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Outward-facing CCW winding: (b-a) x (c-a) = (0,1,0) x (0,0,1) = (+1,0,0)
    indices.push(a, b, c, b, d, c);
  }

  if (!openEnded) {
    // Top cap
    if (rTop > 0.0001) {
      const centerIdx = positions.length / 3;
      positions.push(0, hh, 0);
      normals.push(0, 1, 0);
      uvs.push(0.5, 0.5);
      for (let i = 0; i <= radialSegments; i++) {
        const theta = (i / radialSegments) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        positions.push(rTop * ct, hh, rTop * st);
        normals.push(0, 1, 0);
        uvs.push(0.5 + ct * 0.5, 0.5 + st * 0.5);
      }
      for (let i = 1; i <= radialSegments; i++) {
        indices.push(centerIdx, centerIdx + i + 1, centerIdx + i);
      }
    }

    // Bottom cap
    if (rBottom > 0.0001) {
      const centerIdx = positions.length / 3;
      positions.push(0, -hh, 0);
      normals.push(0, -1, 0);
      uvs.push(0.5, 0.5);
      for (let i = 0; i <= radialSegments; i++) {
        const theta = (i / radialSegments) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        positions.push(rBottom * ct, -hh, rBottom * st);
        normals.push(0, -1, 0);
        uvs.push(0.5 + ct * 0.5, 0.5 - st * 0.5);
      }
      for (let i = 1; i <= radialSegments; i++) {
        indices.push(centerIdx, centerIdx + i, centerIdx + i + 1);
      }
    }
  }

  return { positions, normals, uvs, indices };
}

function createLathe(profile, radialSegments = 64) {
  // profile: array of [radius, y] ordered from bottom to top
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let p = 0; p < profile.length; p++) {
    const [r, y] = profile[p];
    const prev = profile[Math.max(p - 1, 0)];
    const next = profile[Math.min(p + 1, profile.length - 1)];
    const dr = next[0] - prev[0];
    const dy = next[1] - prev[1];
    // Outward normal in radial plane: (+dy, -dr)
    const radialN = normalize([dy, -dr, 0]);
    const v = p / Math.max(profile.length - 1, 1);

    for (let i = 0; i <= radialSegments; i++) {
      const u = i / radialSegments;
      const theta = u * Math.PI * 2;
      const ct = Math.cos(theta);
      const st = Math.sin(theta);
      positions.push(r * ct, y, r * st);
      const n = normalize([radialN[0] * ct, radialN[1], radialN[0] * st]);
      normals.push(n[0], n[1], n[2]);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let p = 0; p < profile.length - 1; p++) {
    for (let i = 0; i < radialSegments; i++) {
      const a = p * stride + i;
      const b = a + stride;
      // Outward-facing CCW winding (theta increases +X -> +Z, y increases upward)
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  return { positions, normals, uvs, indices };
}

function createSphere(radius, widthSegs = 28, heightSegs = 20) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let y = 0; y <= heightSegs; y++) {
    const v = y / heightSegs;
    const phi = v * Math.PI;
    for (let x = 0; x <= widthSegs; x++) {
      const u = x / widthSegs;
      const theta = u * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);
      positions.push(radius * nx, radius * ny, radius * nz);
      normals.push(nx, ny, nz);
      uvs.push(u, v);
    }
  }

  const stride = widthSegs + 1;
  for (let y = 0; y < heightSegs; y++) {
    for (let x = 0; x < widthSegs; x++) {
      const a = y * stride + x;
      const b = a + stride;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  return { positions, normals, uvs, indices };
}

function createTorus(majorR, minorR, radialSegs = 20, tubularSegs = 40) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const theta = u * Math.PI * 2;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const phi = v * Math.PI * 2;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);

      const x = (majorR + minorR * cp) * ct;
      const y = minorR * sp;
      const z = (majorR + minorR * cp) * st;

      positions.push(x, y, z);
      normals.push(cp * ct, sp, cp * st);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      // Outward-facing CCW winding: ((a+1)-a) x (b-a) = (0,1,0) x (0,0,1) = (+1,0,0)
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  return { positions, normals, uvs, indices };
}

function transformGeom(geom, transform) {
  const m = typeof transform === 'function' ? transform() : transform || mat4Identity();
  const positions = new Array(geom.positions.length);
  const normals = new Array(geom.normals.length);

  for (let i = 0; i < geom.positions.length; i += 3) {
    const p = transformPoint(m, [geom.positions[i], geom.positions[i + 1], geom.positions[i + 2]]);
    positions[i] = p[0];
    positions[i + 1] = p[1];
    positions[i + 2] = p[2];

    const n = transformNormal(m, [geom.normals[i], geom.normals[i + 1], geom.normals[i + 2]]);
    normals[i] = n[0];
    normals[i + 1] = n[1];
    normals[i + 2] = n[2];
  }

  return { positions, normals, uvs: [...geom.uvs], indices: [...geom.indices] };
}

// ---------------------------------------------------------------------------
// GLB binary packer
// ---------------------------------------------------------------------------

function writeGLB(outputPath, parts, materials) {
  const chunks = [];
  let byteOffset = 0;

  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  const nodes = [];

  const appendTypedArray = (typedArray, target) => {
    const buf = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const pad = (4 - (buf.length % 4)) % 4;
    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: buf.length,
      target,
    });
    chunks.push(buf);
    if (pad > 0) chunks.push(Buffer.alloc(pad));
    byteOffset += buf.length + pad;
    return viewIndex;
  };

  const computeMinMax = (arr, stride) => {
    const min = new Array(stride).fill(Infinity);
    const max = new Array(stride).fill(-Infinity);
    for (let i = 0; i < arr.length; i += stride) {
      for (let k = 0; k < stride; k++) {
        const val = arr[i + k];
        if (val < min[k]) min[k] = val;
        if (val > max[k]) max[k] = val;
      }
    }
    return { min, max };
  };

  parts.forEach((part) => {
    const posArr = new Float32Array(part.geom.positions);
    const normArr = new Float32Array(part.geom.normals);
    const uvArr = new Float32Array(part.geom.uvs);
    const idxArr = new Uint32Array(part.geom.indices);

    const posView = appendTypedArray(posArr, 34962); // ARRAY_BUFFER
    const normView = appendTypedArray(normArr, 34962);
    const uvView = appendTypedArray(uvArr, 34962);
    const idxView = appendTypedArray(idxArr, 34963); // ELEMENT_ARRAY_BUFFER

    const posBounds = computeMinMax(posArr, 3);

    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126, // FLOAT
      count: posArr.length / 3,
      type: 'VEC3',
      min: posBounds.min,
      max: posBounds.max,
    });

    const normAcc = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normArr.length / 3,
      type: 'VEC3',
    });

    const uvAcc = accessors.length;
    accessors.push({
      bufferView: uvView,
      componentType: 5126,
      count: uvArr.length / 2,
      type: 'VEC2',
    });

    const idxAcc = accessors.length;
    accessors.push({
      bufferView: idxView,
      componentType: 5125, // UNSIGNED_INT
      count: idxArr.length,
      type: 'SCALAR',
    });

    const meshIdx = meshes.length;
    meshes.push({
      name: part.name,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            TEXCOORD_0: uvAcc,
          },
          indices: idxAcc,
          material: part.material,
        },
      ],
    });

    nodes.push({
      name: part.name,
      mesh: meshIdx,
    });
  });

  const gltf = {
    asset: {
      version: '2.0',
      generator: 'Aura3D Procedural GLB Generator',
    },
    scene: 0,
    scenes: [{ name: 'ProductScene', nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };

  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad > 0) {
    jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  }

  const binBuf = Buffer.concat(chunks);
  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuf.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4); // version 2
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binBuf.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  const finalBuf = Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuf]);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, finalBuf);
  console.log(`Generated ${path.basename(outputPath)} (${(finalBuf.length / 1024).toFixed(1)} KB, ${parts.length} parts)`);
}

function mat4FromTwoPoints(p0, p1) {
  // Builds transform mapping local Y axis (-0.5..0.5 of unit height) to segment p0 -> p1
  const dir = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const up = [dir[0] / len, dir[1] / len, dir[2] / len];
  const ref = Math.abs(up[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  // right = up x ref
  const rx = up[1] * ref[2] - up[2] * ref[1];
  const ry = up[2] * ref[0] - up[0] * ref[2];
  const rz = up[0] * ref[1] - up[1] * ref[0];
  const right = normalize([rx, ry, rz]);
  // forward = right x up
  const forward = normalize([
    right[1] * up[2] - right[2] * up[1],
    right[2] * up[0] - right[0] * up[2],
    right[0] * up[1] - right[1] * up[0],
  ]);
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
  return {
    length: len,
    matrix: [
      right[0], right[1], right[2], 0,
      up[0], up[1], up[2], 0,
      forward[0], forward[1], forward[2], 0,
      mid[0], mid[1], mid[2], 1,
    ],
  };
}

function lerp3(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

// ---------------------------------------------------------------------------
// 1. Nord Lounge Chair
// ---------------------------------------------------------------------------

function buildDesignerChair() {
  const materials = [
    {
      name: 'CharcoalBoucleFabric',
      pbrMetallicRoughness: { baseColorFactor: [0.22, 0.25, 0.29, 1.0], metallicFactor: 0.04, roughnessFactor: 0.88 },
    },
    {
      name: 'WarmOakWood',
      pbrMetallicRoughness: { baseColorFactor: [0.58, 0.39, 0.23, 1.0], metallicFactor: 0.0, roughnessFactor: 0.56 },
    },
    {
      name: 'BrushedBrass',
      pbrMetallicRoughness: { baseColorFactor: [0.83, 0.67, 0.35, 1.0], metallicFactor: 0.92, roughnessFactor: 0.28 },
    },
    {
      name: 'TerracottaAccentCushion',
      pbrMetallicRoughness: { baseColorFactor: [0.72, 0.38, 0.26, 1.0], metallicFactor: 0.02, roughnessFactor: 0.85 },
    },
  ];

  const parts = [];

  // Seat cushion (slightly reclined)
  parts.push({
    name: 'SeatCushion',
    material: 0,
    geom: transformGeom(createRoundedBox(0.84, 0.14, 0.78, 0.05, 4), composeTRS({ pos: [0, 0.44, 0.04], rot: [-0.07, 0, 0] })),
  });

  // Backrest cushion
  parts.push({
    name: 'BackrestCushion',
    material: 0,
    geom: transformGeom(createRoundedBox(0.82, 0.62, 0.14, 0.05, 4), composeTRS({ pos: [0, 0.78, -0.32], rot: [-0.26, 0, 0] })),
  });

  // Lumbar accent pillow
  parts.push({
    name: 'LumbarPillow',
    material: 3,
    geom: transformGeom(createRoundedBox(0.56, 0.24, 0.11, 0.045, 4), composeTRS({ pos: [0, 0.59, -0.18], rot: [-0.24, 0, 0] })),
  });

  // Oak side frames & legs with exact endpoint-aligned brass ferrules & armrests
  for (const side of [-1, 1]) {
    const label = side < 0 ? 'Left' : 'Right';
    const xBase = side * 0.455;
    const xFoot = side * 0.485;

    const frontTop = [xBase, 0.60, 0.30];
    const frontBottom = [xFoot, 0.0, 0.355];
    const frontSplit = lerp3(frontBottom, frontTop, 0.14);

    const fFerrule = mat4FromTwoPoints(frontBottom, frontSplit);
    parts.push({
      name: `FrontCap${label}`,
      material: 2,
      geom: transformGeom(createCylinder(0.0205, 0.0175, fFerrule.length, 24), fFerrule.matrix),
    });

    const fLeg = mat4FromTwoPoints(frontSplit, frontTop);
    parts.push({
      name: `FrontLeg${label}`,
      material: 1,
      geom: transformGeom(createCylinder(0.0265, 0.0205, fLeg.length, 24), fLeg.matrix),
    });

    const rearTop = [xBase, 0.62, -0.33];
    const rearBottom = [xFoot, 0.0, -0.44];
    const rearSplit = lerp3(rearBottom, rearTop, 0.13);

    const rFerrule = mat4FromTwoPoints(rearBottom, rearSplit);
    parts.push({
      name: `RearCap${label}`,
      material: 2,
      geom: transformGeom(createCylinder(0.0205, 0.0175, rFerrule.length, 24), rFerrule.matrix),
    });

    const rLeg = mat4FromTwoPoints(rearSplit, rearTop);
    parts.push({
      name: `RearLeg${label}`,
      material: 1,
      geom: transformGeom(createCylinder(0.0265, 0.0205, rLeg.length, 24), rLeg.matrix),
    });

    // Sculpted armrest welded flush on top of front & rear legs
    const armStart = [xBase, 0.615, 0.34];
    const armEnd = [xBase, 0.635, -0.37];
    const armSeg = mat4FromTwoPoints(armEnd, armStart);
    parts.push({
      name: `Armrest${label}`,
      material: 1,
      geom: transformGeom(createRoundedBox(0.072, armSeg.length, 0.044, 0.018, 3), armSeg.matrix),
    });

    // Side stretcher bar spanning between front & rear legs
    const railFront = lerp3(frontBottom, frontTop, 0.60);
    const railRear = lerp3(rearBottom, rearTop, 0.56);
    const railSeg = mat4FromTwoPoints(railRear, railFront);
    parts.push({
      name: `SideRail${label}`,
      material: 1,
      geom: transformGeom(createBox(0.042, railSeg.length, 0.052), railSeg.matrix),
    });
  }

  // Front & rear crossbars seated between left/right legs
  const fcLeft = lerp3([-0.485, 0, 0.355], [-0.455, 0.60, 0.30], 0.60);
  const fcRight = lerp3([0.485, 0, 0.355], [0.455, 0.60, 0.30], 0.60);
  const fcSeg = mat4FromTwoPoints(fcLeft, fcRight);
  parts.push({
    name: 'FrontCrossbar',
    material: 1,
    geom: transformGeom(createBox(0.048, fcSeg.length, 0.048), fcSeg.matrix),
  });

  const rcLeft = lerp3([-0.485, 0, -0.44], [-0.455, 0.62, -0.33], 0.56);
  const rcRight = lerp3([0.485, 0, -0.44], [0.455, 0.62, -0.33], 0.56);
  const rcSeg = mat4FromTwoPoints(rcLeft, rcRight);
  parts.push({
    name: 'RearCrossbar',
    material: 1,
    geom: transformGeom(createBox(0.048, rcSeg.length, 0.048), rcSeg.matrix),
  });

  writeGLB(path.join(OUTPUT_DIR, 'designer-chair.glb'), parts, materials);
}

// ---------------------------------------------------------------------------
// 2. Halo Studio Lamp
// ---------------------------------------------------------------------------

function buildStudioLamp() {
  const materials = [
    {
      name: 'MatteObsidianMetal',
      pbrMetallicRoughness: { baseColorFactor: [0.10, 0.11, 0.13, 1.0], metallicFactor: 0.55, roughnessFactor: 0.48 },
    },
    {
      name: 'SatinBrass',
      pbrMetallicRoughness: { baseColorFactor: [0.85, 0.68, 0.36, 1.0], metallicFactor: 0.94, roughnessFactor: 0.24 },
    },
    {
      name: 'WarmPorcelainShade',
      doubleSided: true,
      pbrMetallicRoughness: { baseColorFactor: [0.95, 0.93, 0.89, 1.0], metallicFactor: 0.05, roughnessFactor: 0.32 },
    },
    {
      name: 'WarmDiffuserBulb',
      pbrMetallicRoughness: { baseColorFactor: [1.0, 0.92, 0.72, 1.0], metallicFactor: 0.0, roughnessFactor: 0.15 },
      emissiveFactor: [0.95, 0.72, 0.35],
    },
  ];

  const parts = [];

  // Weighted chamfered base (clean stepped cylinder + bevel collar for artifact-free flat top)
  parts.push({
    name: 'LampBaseLower',
    material: 0,
    geom: transformGeom(createCylinder(0.24, 0.24, 0.032, 64), composeTRS({ pos: [0, 0.016, 0] })),
  });
  parts.push({
    name: 'LampBaseUpper',
    material: 0,
    geom: transformGeom(createCylinder(0.228, 0.24, 0.018, 64), composeTRS({ pos: [0, 0.041, 0] })),
  });

  // Brass rotary dimmer switch
  parts.push({
    name: 'DimmerKnob',
    material: 1,
    geom: transformGeom(createCylinder(0.018, 0.02, 0.032, 28), composeTRS({ pos: [0.12, 0.064, 0.08] })),
  });

  // Brass collar at base
  parts.push({
    name: 'BaseCollar',
    material: 1,
    geom: transformGeom(createCylinder(0.028, 0.038, 0.06, 32), composeTRS({ pos: [-0.06, 0.078, 0] })),
  });

  // Vertical slender stem
  parts.push({
    name: 'MainStem',
    material: 1,
    geom: transformGeom(createCylinder(0.014, 0.016, 0.88, 24), composeTRS({ pos: [-0.06, 0.54, 0] })),
  });

  // Elbow joint sphere
  parts.push({
    name: 'TopJoint',
    material: 1,
    geom: transformGeom(createSphere(0.026, 24, 16), composeTRS({ pos: [-0.06, 0.99, 0] })),
  });

  // Cantilever arm extending forward
  parts.push({
    name: 'CantileverArm',
    material: 1,
    geom: transformGeom(createCylinder(0.012, 0.012, 0.36, 20), composeTRS({ pos: [0.12, 0.99, 0], rot: [0, 0, Math.PI / 2] })),
  });

  // Brass finial at end of arm
  parts.push({
    name: 'ShadeStem',
    material: 1,
    geom: transformGeom(createCylinder(0.018, 0.022, 0.06, 24), composeTRS({ pos: [0.28, 0.96, 0] })),
  });

  // Sculpted dome shade (smooth high-res outer profile)
  const shadeProfile = [];
  const domeSteps = 16;
  for (let i = 0; i <= domeSteps; i++) {
    const t = i / domeSteps; // 0 = bottom rim, 1 = top apex collar
    const angle = t * (Math.PI * 0.48);
    const r = 0.018 + Math.cos(angle) * 0.224;
    const y = 0.735 + Math.sin(angle) * 0.205;
    shadeProfile.push([r, y]);
  }
  parts.push({
    name: 'DomeShade',
    material: 2,
    geom: transformGeom(createLathe(shadeProfile, 64), composeTRS({ pos: [0.28, 0, 0] })),
  });

  // Decorative brass halo ring around shade rim
  parts.push({
    name: 'ShadeTrimRing',
    material: 1,
    geom: transformGeom(createTorus(0.238, 0.006, 16, 48), composeTRS({ pos: [0.28, 0.738, 0] })),
  });

  // Glowing diffuser bulb
  parts.push({
    name: 'DiffuserBulb',
    material: 3,
    geom: transformGeom(createSphere(0.072, 28, 20), composeTRS({ pos: [0.28, 0.775, 0] })),
  });

  writeGLB(path.join(OUTPUT_DIR, 'studio-lamp.glb'), parts, materials);
}

// ---------------------------------------------------------------------------
// 3. Solis Acoustic Speaker
// ---------------------------------------------------------------------------

function buildAcousticSpeaker() {
  const materials = [
    {
      name: 'AcousticWovenSlate',
      pbrMetallicRoughness: { baseColorFactor: [0.20, 0.22, 0.25, 1.0], metallicFactor: 0.06, roughnessFactor: 0.92 },
    },
    {
      name: 'AnodizedAluminum',
      pbrMetallicRoughness: { baseColorFactor: [0.76, 0.77, 0.79, 1.0], metallicFactor: 0.92, roughnessFactor: 0.28 },
    },
    {
      name: 'ChampagneGoldTrim',
      pbrMetallicRoughness: { baseColorFactor: [0.84, 0.73, 0.52, 1.0], metallicFactor: 0.90, roughnessFactor: 0.25 },
    },
    {
      name: 'MatteRubberFoot',
      pbrMetallicRoughness: { baseColorFactor: [0.08, 0.08, 0.09, 1.0], metallicFactor: 0.0, roughnessFactor: 0.95 },
    },
  ];

  const parts = [];

  // Rubber vibration feet ring
  parts.push({
    name: 'BaseFootRing',
    material: 3,
    geom: transformGeom(createCylinder(0.21, 0.215, 0.024, 48), composeTRS({ pos: [0, 0.012, 0] })),
  });

  // Weighted brushed aluminum lower plinth
  parts.push({
    name: 'LowerPlinth',
    material: 1,
    geom: transformGeom(createCylinder(0.245, 0.232, 0.09, 48), composeTRS({ pos: [0, 0.068, 0] })),
  });

  // Champagne accent ring between plinth & fabric body
  parts.push({
    name: 'LowerTrimRing',
    material: 2,
    geom: transformGeom(createTorus(0.246, 0.0055, 16, 48), composeTRS({ pos: [0, 0.114, 0] })),
  });

  // Cylindrical woven acoustic enclosure (smooth high-res outward-facing profile)
  const bodyProfile = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = 0.112 + t * 0.59;
    const bulge = Math.sin(t * Math.PI) * 0.018;
    const taper = t * -0.024;
    const r = 0.244 + bulge + taper;
    bodyProfile.push([r, y]);
  }
  parts.push({
    name: 'AcousticBody',
    material: 0,
    geom: createLathe(bodyProfile, 64),
  });

  // Front circular woofer bezel seated cleanly on outer surface
  parts.push({
    name: 'WooferBezel',
    material: 2,
    geom: transformGeom(createTorus(0.115, 0.009, 20, 48), composeTRS({ pos: [0, 0.36, 0.256], rot: [Math.PI / 2, 0, 0] })),
  });

  // Recessed dark acoustic cone
  parts.push({
    name: 'WooferCone',
    material: 3,
    geom: transformGeom(createCylinder(0.110, 0.058, 0.032, 48), composeTRS({ pos: [0, 0.36, 0.243], rot: [Math.PI / 2, 0, 0] })),
  });

  // Center dust cap
  parts.push({
    name: 'WooferDustCap',
    material: 1,
    geom: transformGeom(createSphere(0.034, 28, 18), composeTRS({ pos: [0, 0.36, 0.241] })),
  });

  // Top aluminum control deck
  parts.push({
    name: 'TopControlDeck',
    material: 1,
    geom: transformGeom(createCylinder(0.205, 0.224, 0.048, 48), composeTRS({ pos: [0, 0.722, 0] })),
  });

  // Top tactile control ring
  parts.push({
    name: 'ControlRing',
    material: 2,
    geom: transformGeom(createTorus(0.12, 0.007, 16, 48), composeTRS({ pos: [0, 0.748, 0] })),
  });

  // Center touch dial
  parts.push({
    name: 'CenterDial',
    material: 3,
    geom: transformGeom(createCylinder(0.068, 0.072, 0.014, 36), composeTRS({ pos: [0, 0.752, 0] })),
  });

  writeGLB(path.join(OUTPUT_DIR, 'acoustic-speaker.glb'), parts, materials);
}

buildDesignerChair();
buildStudioLamp();
buildAcousticSpeaker();
console.log('All sample .glb product models generated successfully.');
