# Aura3D Studio — 3D Product Viewer (MERN + Three.js)

An interactive full-stack **3D Product Viewer** built with **React, Three.js, Node.js, Express, and MongoDB**. Designed for modern product & interior visualization workflows (inspired by ARnxt & Design247Pro), featuring GLB/GLTF model uploads, PBR material & texture editing, procedural & custom HDRI lighting, interactive 3D hotspot annotations, and MongoDB configuration persistence.

---

## Key Features

### Mandatory 3D Viewer & Controls
- **Three.js GLB/GLTF Loader** with automatic bounding-box normalization (any uploaded model is centered, scaled consistently, and grounded on `y = 0`).
- **Smooth OrbitControls** — rotate, zoom, pan with damping, plus Reset Camera (`R`), Auto-Rotate Turntable (`Space`), and Floor Grid (`G`).
- **Minimal Studio Lighting** — adjustable Ambient + shadow-casting Directional key light (`PCFSoftShadowMap`), balanced with a subtle fill/rim light.
- **Upload 3D Models** — file button or viewport drag-and-drop for `.glb`/`.gltf` files, persisted via the Express upload API.
- **Background Color Picker** — native hex picker plus curated studio swatches with automatic light/dark UI contrast adaptation.
- **Wireframe Mode Toggle** — cleanly toggles mesh topology inspection across every loaded sub-mesh without losing original PBR materials.

### Bonus Features
- **PBR Material & Texture Studio** — 6 finish presets (`Original`, `Matte Clay`, `Ceramic`, `Steel`, `Satin Gold`, `Glass`), base color tint, roughness & metalness sliders, and custom albedo image upload (`.png/.jpg/.webp`).
- **HDRI / IBL Environments** — 4 zero-latency procedural `PMREMGenerator` setups (`Studio Softbox`, `Cool Daylight`, `Warm Sunset`, `Dark Showroom`) plus custom `.hdr` upload via `RGBELoader`.
- **Interactive 3D Hotspots / Annotations** — raycasted pin placement on any mesh surface (`H`), editable title & description, smooth camera fly-to animation, 60fps imperative DOM projection, and MongoDB persistence.
- **PNG Snapshot Export** — one-click high-resolution viewport capture.
- **3 Built-In Product `.glb` Models** — `Nord Lounge Chair`, `Halo Studio Lamp`, and `Solis Speaker` (generated deterministically in Node via `server/scripts/generateSampleModels.mjs`).

### Backend REST API (Node.js + Express + MongoDB)
- `GET /api/health` — service uptime and live MongoDB connection state.
- `POST /api/models/upload` — accepts `.glb`/`.gltf` multipart upload (`model` field), validates extension & 50 MB limit, stores locally in `server/uploads/`, returns generated file URL, records metadata in MongoDB when connected.
- `GET /api/models` · `GET /api/models/:id` · `DELETE /api/models/:id` — manage uploaded model metadata and clean up disk files.
- `POST /api/settings` — saves `backgroundColor`, `wireframeMode`, `material`, `lighting`, `camera`, `hotspots`, and `savedAt` timestamp to MongoDB.
- `GET /api/settings` · `GET /api/settings/:id` · `DELETE /api/settings/:id` — fetch and manage saved viewer configurations (sorted newest-first).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Three.js (`GLTFLoader`, `OrbitControls`, `RGBELoader`, `RoomEnvironment`), Lucide Icons |
| **Backend** | Node.js (ESM), Express 4, Multer 2, Helmet, CORS, Morgan, `express-rate-limit` |
| **Database** | MongoDB + Mongoose 8 (Atlas M0 or local `mongod`) |
| **Deployment** | Vercel / Netlify (Frontend) + Render (Backend) + MongoDB Atlas (DB) |

---

## Folder Structure

```text
3D Product Viewer/
├── client/                     # React + Vite + Three.js frontend
│   ├── public/models/          # Built-in binary .glb product models
│   ├── src/
│   │   ├── components/         # TopBar, ControlPanel, FloatingToolbar, HotspotOverlay, SavedConfigsTab
│   │   ├── three/              # sceneManager.js, environmentPresets.js, materialPresets.js
│   │   ├── services/api.js     # REST API client
│   │   ├── constants/models.js # Sample catalog & defaults
│   │   ├── hooks/useToasts.js  # Notification hook
│   │   ├── App.jsx             # App state & keyboard shortcuts
│   │   └── index.css           # Tailwind v4 & studio tokens
│   ├── vite.config.js          # Dev proxy (/api & /uploads -> :5000)
│   └── vercel.json             # SPA routing config
├── server/                     # Node.js + Express + MongoDB backend
│   ├── src/
│   │   ├── config/             # env.js, db.js (documented pool/timeouts)
│   │   ├── models/             # ModelAsset.js, ViewerSetting.js
│   │   ├── middleware/         # upload.js, validate.js, errorHandler.js
│   │   ├── controllers/        # modelController.js, settingsController.js
│   │   ├── routes/             # modelRoutes.js, settingsRoutes.js
│   │   ├── app.js              # Express app configuration
│   │   └── server.js           # Entry point & graceful shutdown
│   ├── scripts/
│   │   └── generateSampleModels.mjs
│   └── uploads/                # Local storage for uploaded .glb/.gltf files
├── docs/
│   ├── TECHNICAL_DOCUMENT.md
│   └── Technical_Document.pdf  # 3-page printable architecture PDF
├── render.yaml                 # Render backend deployment blueprint
└── package.json                # Root helper scripts
```

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Update `server/.env` with your MongoDB connection string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/aura3d_viewer?retryWrites=true&w=majority
CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
PUBLIC_BASE_URL=
MAX_UPLOAD_SIZE_MB=50
```

> **Note:** If `MONGODB_URI` is not yet configured, the 3D viewer and local GLB upload still run smoothly; MongoDB preset routes (`/api/settings`) cleanly return `503 Service Unavailable` until connected.

### 3. Run Backend & Frontend
In two separate terminals:
```bash
npm run dev:server   # http://localhost:5000
npm run dev:client   # http://localhost:5173
```

### 4. Keyboard Shortcuts
| Key | Action |
| --- | --- |
| `R` | Reset camera view |
| `W` | Toggle wireframe mode |
| `Space` | Toggle auto-rotate turntable |
| `G` | Toggle floor grid |
| `H` | Toggle hotspot placement mode |
| `Esc` | Exit hotspot mode / close active callout |

---

## Deployment

### Backend (Render)
1. Push repository to GitHub.
2. In Render, create a new **Blueprint** (auto-detects `render.yaml`) or **Web Service** with root directory `server`, build command `npm install`, start command `npm start`.
3. Set environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI` (MongoDB Atlas M0 URI; allow `0.0.0.0/0` in Network Access for Render)
   - `CLIENT_ORIGINS` (e.g. `https://your-app.vercel.app`)
   - `PUBLIC_BASE_URL` (e.g. `https://aura3d-api.onrender.com`)

### Frontend (Vercel or Netlify)
1. Import the repo with root directory `client`.
2. Build command: `npm run build` · Output directory: `dist`.
3. Set environment variable: `VITE_API_BASE_URL=https://aura3d-api.onrender.com`.
4. Deploy. `client/vercel.json` handles SPA routing automatically.

> **Production Note on Local File Uploads:** Render's free tier uses an ephemeral filesystem. Uploaded `.glb` files work seamlessly during a running session and can be swapped to AWS S3 / Cloudflare R2 via the same `uploadModel` controller interface when durable cloud storage is required.

---

## Documentation
See [`docs/Technical_Document.pdf`](./docs/Technical_Document.pdf) and [`docs/TECHNICAL_DOCUMENT.md`](./docs/TECHNICAL_DOCUMENT.md) for the complete 3-page technical specification including architecture diagram, design decisions, and API reference.
