# Aura3D Studio — Technical Document

**Full-Stack 3D Product Viewer (MERN + Three.js)**  
**Author:** Full-Stack Developer Assignment Submission  
**Date:** December 2026

---

## 1. Executive Summary & Objective

**Aura3D Studio** is a full-stack web application enabling interactive inspection, customization, and persistence of real-time 3D product models (`.glb`/`.gltf`) directly in the browser. Inspired by modern product visualization platforms such as **ARnxt** and **Design247Pro**, the system combines a decoupled **Three.js** rendering engine, a responsive **React + Tailwind CSS** studio interface, and a validated **Node.js + Express + MongoDB** REST API.

### Delivered Scope
- **Mandatory 3D Viewer:** GLB/GLTF loading with automatic bounding-box normalization, smooth `OrbitControls` (rotate, zoom, pan), ambient + shadow-casting directional lighting.
- **Mandatory UI Controls:** Local/server `.glb`/`.gltf` upload (button + drag-and-drop), background color picker with adaptive light/dark UI contrast, and wireframe mode toggle.
- **Bonus Enhancements:** PBR material/finish switcher with custom texture upload, procedural & custom `.hdr` HDRI lighting environments, interactive raycasted 3D hotspots with camera focus animations, and PNG snapshot export.
- **Backend & Persistence:** Model Upload API, Save Viewer Settings API, Fetch Viewer Settings API, health check, CORS, Helmet, rate limiting, and Multer validation.

---

## 2. System Architecture

```text
+-----------------------------------------------------------------------+
|                         CLIENT (Vercel / Vite)                        |
|  React 19 UI (TopBar, ControlPanel, FloatingToolbar, HotspotOverlay)  |
|             |                                  ^                      |
|             v                                  | 60fps imperative     |
|  SceneManager (Three.js: GLTFLoader, OrbitControls, PMREM/RGBELoader, |
|                Raycaster, Material Engine, ShadowMap, Snapshot)       |
+-------------------------------|---------------------------------------+
                                | HTTPS / JSON & multipart/form-data
                                v
+-----------------------------------------------------------------------+
|                       API SERVER (Render / Node)                      |
|  Express 4 (Helmet CORP, CORS allowlist, Rate Limiter, Morgan)        |
|   ├── /api/health             (readiness & DB state)                  |
|   ├── /api/models/upload      (Multer 2 -> disk + MIME headers)       |
|   ├── /api/models             (CRUD metadata + disk cleanup)          |
|   ├── /api/settings           (validated viewer config persistence)   |
|   └── /uploads/*              (static GLB/GLTF binary serving)        |
+----------------|----------------------------------|-------------------+
                 | Mongoose 8 (pool=10, TLS)        | Local FS
                 v                                  v
+---------------------------------+  +----------------------------------+
|   MongoDB Atlas / Local mongod  |  |        server/uploads/           |
|  - modelassets (metadata only)  |  |  UUID-named .glb / .gltf files   |
|  - viewersettings (+ hotspots)  |  |  (swappable to S3 / R2 adapter)  |
+---------------------------------+  +----------------------------------+
```

---

## 3. Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| Frontend Framework | **React 19 + Vite 6** | Fast HMR, clean component model, optimized Rollup chunk splitting (`three`, `react`, `index`). |
| 3D Rendering Engine | **Three.js 0.172** (vanilla) | Zero wrapper peer-dependency friction, full direct control over GPU disposal, PMREM baking, raycasting, and 60fps imperative hotspot projection. |
| Styling | **Tailwind CSS v4** | Utility-first frosted-glass studio UI with adaptive light/dark legibility tied to viewport background luminance. |
| Backend Runtime | **Node.js (ESM) + Express 4** | Clean async REST controllers, middleware pipeline, low footprint for Render hosting. |
| File Uploads | **Multer 2** | Strict extension allowlist (`.glb`/`.gltf`), UUID filename sanitization, 50 MB size cap. |
| Security | **Helmet + CORS + Rate Limit** | Cross-origin resource policy enabled for GLB assets served from Render to Vercel; API throttled to 300 req / 15 min. |
| Database | **MongoDB + Mongoose 8** | Flexible document storage ideal for nested material, lighting, camera, and bounded hotspot arrays. |

---

## 4. Important Engineering Decisions

1. **Decoupled `SceneManager` Class (Zero React-in-rAF Overhead)**  
   All Three.js state lives in `client/src/three/sceneManager.js`. React controls high-level state via props/callbacks, while the 60fps `requestAnimationFrame` loop updates camera damping and projects 3D hotspot coordinates directly into DOM `transform: translate3d(...)` via refs—eliminating per-frame React re-renders.

2. **Automatic Bounding-Box Normalization**  
   Uploaded `.glb`/`.gltf` assets come in arbitrary scales (millimeters to kilometers). Upon load, `Box3.setFromObject` computes size and center, scales the asset uniformly to ~1.9 world units, centers X/Z, and rests `min.y` strictly on `y = 0` so shadows and orbit targets remain reliable.

3. **Non-Destructive Material & Wireframe Switching**  
   Original GLTF materials are cloned into a `Map` (`mesh.uuid → originalMaterial(s)`) at load time. Changing finishes, textures, or wireframe mode always derives from untouched clones and disposes previous runtime GPU resources, guaranteeing leak-free switching and exact restoration of `Original`.

4. **Procedural Zero-CDN HDRI Lighting + Optional `.hdr` Upload**  
   `PMREMGenerator` bakes 4 studio environments (`RoomEnvironment`, `Cool Daylight`, `Warm Sunset`, `Dark Showroom`) in-memory with zero external CDN latency or CORS failures, while still supporting custom equirectangular `.hdr` files via `RGBELoader`.

5. **MongoDB Schema & Connection Design**  
   - **Embed vs. Reference:** `hotspots` (bounded at ≤50 items), `material`, `lighting`, and `camera` are embedded inside `ViewerSetting` because they are always fetched and saved together (single-query reads, atomic updates). Binary `.glb`/`.gltf` files stay on disk (`server/uploads/`) rather than MongoDB to avoid the 16 MB document limit.
   - **Indexes:** `{ createdAt: -1 }` on both `modelassets` and `viewersettings` supports reverse-chronological listing; `{ modelUrl: 1, createdAt: -1 }` accelerates per-model queries.
   - **Pool & Timeouts:** Configured for single-instance Express + Atlas M0 (`maxPoolSize: 10`, `minPoolSize: 1`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 30000`, `maxIdleTimeMS: 60000`) to prevent connection exhaustion and fail fast when unreachable.

6. **Cross-Origin Asset Serving & Graceful Degradation**  
   Helmet sets `Cross-Origin-Resource-Policy: cross-origin` and static `/uploads` explicitly sends `model/gltf-binary` / `model/gltf+json` headers. If MongoDB is temporarily unreachable, `/api/settings` cleanly returns `503 Service Unavailable` rather than hanging or faking persistence.

---

## 5. Folder Structure & API Reference

### Key Directories
- `client/src/three/` — Three.js engine, procedural HDRI environments, PBR material presets.
- `client/src/components/` — `TopBar`, `ViewerCanvas`, `FloatingToolbar`, `HotspotOverlay`, `ControlPanel`, `SavedConfigsTab`.
- `client/public/models/` — Three procedural binary `.glb` sample assets generated via `server/scripts/generateSampleModels.mjs`.
- `server/src/config/` — Environment parsing and documented Mongoose connection setup.
- `server/src/models/` — `ModelAsset` and `ViewerSetting` schemas.
- `server/src/middleware/` — Multer upload filter, request validation, centralized error handler.
- `server/src/controllers/` & `routes/` — REST handlers for `/api/models` and `/api/settings`.

### REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Returns server status, uptime, and live MongoDB state. |
| `POST` | `/api/models/upload` | Accepts `multipart/form-data` (`model`), stores `.glb`/`.gltf` in `server/uploads/`, returns `fileUrl` + metadata. |
| `GET` | `/api/models` | Lists uploaded models sorted newest-first. |
| `DELETE` | `/api/models/:id` | Deletes model metadata from MongoDB and unlinks file from disk. |
| `POST` | `/api/settings` | Validates & saves `backgroundColor`, `wireframeMode`, `savedAt`, material, lighting, camera, and hotspots. |
| `GET` | `/api/settings` | Returns saved viewer configurations from MongoDB (newest-first). |
| `DELETE` | `/api/settings/:id` | Removes a saved viewer preset by ObjectId. |

---

## 6. Deployment Instructions

1. **Database — MongoDB Atlas (M0 Free Tier):** Create a cluster, create a database user, allow network access (`0.0.0.0/0` for Render), and copy the SRV connection string (`MONGODB_URI`).
2. **Backend — Render:** Deploy via the included `render.yaml` blueprint (root dir `server`, build `npm install`, start `npm start`). Configure `NODE_ENV=production`, `MONGODB_URI`, `CLIENT_ORIGINS` (your Vercel URL), and `PUBLIC_BASE_URL` (your Render URL). Verify `GET /api/health` reports `"database": "connected"`.
3. **Frontend — Vercel / Netlify:** Import repository with root directory `client`, build command `npm run build`, output directory `dist`. Set `VITE_API_BASE_URL` to your Render API URL. `client/vercel.json` handles SPA rewrites.
4. **Scalability Path:** Replace local `diskStorage` in `server/src/middleware/upload.js` with S3/Cloudflare R2 signed uploads for durable multi-instance cloud persistence.
