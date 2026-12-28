import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { buildProceduralEnvironment, ENVIRONMENT_PRESETS } from './environmentPresets.js';
import { MATERIAL_PRESETS } from './materialPresets.js';

/**
 * Pure Three.js scene controller decoupled from React rendering cycles.
 * Handles WebGL lifecycle, GLB/GLTF loading with bounding-box normalization,
 * OrbitControls, minimal + studio HDRI/IBL lighting, material/texture overrides,
 * wireframe toggle, raycasted hotspot placement, and 60fps 2D pin projection.
 */
export class SceneManager {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#eef1f5');

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    this.camera.position.set(2.9, 2.0, 3.6);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true, // Required for PNG snapshot capture
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Controls: rotate, zoom, pan with smooth damping
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableRotate = true;
    this.controls.minDistance = 0.7;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.set(0, 0.75, 0);
    this.controls.update();

    // Minimal mandatory lighting setup (Ambient + Directional) + soft fill/rim
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(this.ambientLight);

    this.directionalLight = new THREE.DirectionalLight(0xffffff, 1.65);
    this.directionalLight.position.set(4.5, 6.8, 4.2);
    this.directionalLight.castShadow = true;
    this.directionalLight.shadow.mapSize.set(2048, 2048);
    this.directionalLight.shadow.camera.near = 0.5;
    this.directionalLight.shadow.camera.far = 24;
    const shadowBound = 3.2;
    this.directionalLight.shadow.camera.left = -shadowBound;
    this.directionalLight.shadow.camera.right = shadowBound;
    this.directionalLight.shadow.camera.top = shadowBound;
    this.directionalLight.shadow.camera.bottom = -shadowBound;
    this.directionalLight.shadow.bias = -0.0004;
    this.directionalLight.shadow.normalBias = 0.025;
    this.scene.add(this.directionalLight);

    this.rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    this.rimLight.position.set(-4.5, 3.2, -3.5);
    this.scene.add(this.rimLight);

    // Subtle ground contact shadow receiver + studio grid
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false })
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0;
    this.shadowPlane.receiveShadow = true;
    this.scene.add(this.shadowPlane);

    this.gridHelper = new THREE.GridHelper(12, 24, 0x94a3b8, 0xcbd5e1);
    this.gridHelper.position.y = 0.001;
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.42;
    this.scene.add(this.gridHelper);

    // PMREM generator for procedural + custom .hdr IBL environments
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.envRenderTarget = null;
    this.setEnvironmentPreset('studio');

    // Loaders & runtime state
    this.gltfLoader = new GLTFLoader();
    this.rgbeLoader = new RGBELoader();
    this.textureLoader = new THREE.TextureLoader();

    this.currentModel = null;
    this.originalMaterials = new Map(); // mesh.uuid -> original material(s)
    this.customTexture = null;
    this.wireframeMode = false;
    this.materialState = {
      preset: 'original',
      color: '#c8b6a6',
      roughness: 0.45,
      metalness: 0.1,
    };
    this.defaultCameraPos = new THREE.Vector3(2.9, 2.0, 3.6);
    this.defaultTarget = new THREE.Vector3(0, 0.75, 0);

    // Smooth camera lerp state
    this.cameraGoal = null;
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hotspots = [];
    this.hotspotMode = false;
    this.projectedVec = new THREE.Vector3();

    // Events
    this._onResize = this.handleResize.bind(this);
    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onControlsStart = () => {
      // Let user smoothly interrupt any running camera transition
      this.cameraGoal = null;
    };

    this.resizeObserver = new ResizeObserver(this._onResize);
    this.resizeObserver.observe(container);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);
    this.controls.addEventListener('start', this._onControlsStart);

    // Animation loop
    this.rafId = null;
    this.isDisposed = false;
    this.animate = this.animate.bind(this);
    this.animate();
  }

  animate() {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    if (this.cameraGoal) {
      const t = 0.09;
      this.camera.position.lerp(this.cameraGoal.position, t);
      this.controls.target.lerp(this.cameraGoal.target, t);
      if (
        this.camera.position.distanceTo(this.cameraGoal.position) < 0.01 &&
        this.controls.target.distanceTo(this.cameraGoal.target) < 0.01
      ) {
        this.cameraGoal = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Project active hotspots to 2D screen space without triggering React state updates
    if (this.hotspots.length > 0 && this.callbacks.onHotspotsProject) {
      const width = this.container.clientWidth;
      const height = this.container.clientHeight;
      const projected = this.hotspots.map((h) => {
        this.projectedVec.set(h.position.x, h.position.y, h.position.z);
        this.projectedVec.project(this.camera);
        const visible =
          this.projectedVec.z >= -1 &&
          this.projectedVec.z <= 1 &&
          this.projectedVec.x >= -1.1 &&
          this.projectedVec.x <= 1.1 &&
          this.projectedVec.y >= -1.1 &&
          this.projectedVec.y <= 1.1;
        return {
          id: h.id,
          x: (this.projectedVec.x * 0.5 + 0.5) * width,
          y: (-this.projectedVec.y * 0.5 + 0.5) * height,
          visible,
        };
      });
      this.callbacks.onHotspotsProject(projected);
    }
  }

  handleResize() {
    if (this.isDisposed || !this.container) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  handlePointerDown(e) {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  handlePointerUp(e) {
    if (!this.hotspotMode || !this.currentModel) return;
    // Ignore drag gestures (orbiting)
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const intersects = this.raycaster.intersectObject(this.currentModel, true);
    if (intersects.length > 0) {
      const hit = intersects[0];
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize()
        : new THREE.Vector3(0, 1, 0);
      this.callbacks.onHotspotPlace?.({
        position: {
          x: Number(hit.point.x.toFixed(4)),
          y: Number(hit.point.y.toFixed(4)),
          z: Number(hit.point.z.toFixed(4)),
        },
        normal: {
          x: Number(normal.x.toFixed(4)),
          y: Number(normal.y.toFixed(4)),
          z: Number(normal.z.toFixed(4)),
        },
      });
    }
  }

  async loadModel(url, { resetCamera = true } = {}) {
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          this.clearCurrentModel();

          const root = gltf.scene;
          // Normalize arbitrary model dimensions to a consistent hero scale (~2.1 units max)
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 1.9 / maxDim;
          root.scale.setScalar(scale);

          root.position.set(
            -center.x * scale,
            -box.min.y * scale,
            -center.z * scale
          );

          let meshCount = 0;
          let triangleCount = 0;
          const materialNames = new Set();

          root.traverse((obj) => {
            if (!obj.isMesh) return;
            meshCount += 1;
            obj.castShadow = true;
            obj.receiveShadow = true;

            const geom = obj.geometry;
            if (geom) {
              triangleCount += geom.index
                ? geom.index.count / 3
                : (geom.attributes.position?.count || 0) / 3;
            }

            // Store untouched clones of original materials so "Original" & Wireframe restore cleanly
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m?.name && materialNames.add(m.name));
              this.originalMaterials.set(obj.uuid, obj.material.map((m) => m.clone()));
            } else if (obj.material) {
              if (obj.material.name) materialNames.add(obj.material.name);
              this.originalMaterials.set(obj.uuid, obj.material.clone());
            }
          });

          this.scene.add(root);
          this.currentModel = root;

          // Compute normalized bounds for ideal camera framing
          const normBox = new THREE.Box3().setFromObject(root);
          const normSize = new THREE.Vector3();
          const normCenter = new THREE.Vector3();
          normBox.getSize(normSize);
          normBox.getCenter(normCenter);

          const radius = Math.max(normSize.length() * 0.5, 0.6);
          this.defaultTarget.copy(normCenter);
          this.defaultCameraPos.set(
            normCenter.x + radius * 1.95,
            normCenter.y + radius * 0.92,
            normCenter.z + radius * 2.55
          );

          if (resetCamera) {
            this.camera.position.copy(this.defaultCameraPos);
            this.controls.target.copy(this.defaultTarget);
            this.controls.update();
          }

          // Re-apply active material & wireframe settings onto newly loaded model
          this.applyMaterialState(this.materialState);

          resolve({
            meshCount,
            triangleCount: Math.round(triangleCount),
            materials: Array.from(materialNames),
            dimensions: {
              x: Number(normSize.x.toFixed(2)),
              y: Number(normSize.y.toFixed(2)),
              z: Number(normSize.z.toFixed(2)),
            },
          });
        },
        undefined,
        (err) => {
          reject(err instanceof Error ? err : new Error('Failed to load 3D model.'));
        }
      );
    });
  }

  clearCurrentModel() {
    if (!this.currentModel) return;
    this.scene.remove(this.currentModel);
    this.currentModel.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose?.());
      }
    });
    this.originalMaterials.forEach((saved) => {
      const mats = Array.isArray(saved) ? saved : [saved];
      mats.forEach((m) => m?.dispose?.());
    });
    this.originalMaterials.clear();
    this.currentModel = null;
  }

  setBackgroundColor(hex) {
    if (!hex) return;
    this.scene.background = new THREE.Color(hex);
    // Automatically adapt grid contrast against dark vs light backgrounds
    const lum = this._luminance(hex);
    const isDark = lum < 0.25;
    this.gridHelper.material.color.setHex(isDark ? 0x475569 : 0x94a3b8);
    this.shadowPlane.material.opacity = isDark ? 0.42 : 0.16;
  }

  _luminance(hex) {
    const c = new THREE.Color(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  }

  setWireframeMode(enabled) {
    this.wireframeMode = Boolean(enabled);
    if (!this.currentModel) return;
    this.currentModel.traverse((obj) => {
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat) {
          mat.wireframe = this.wireframeMode;
          mat.needsUpdate = true;
        }
      });
    });
  }

  applyMaterialState(nextState) {
    this.materialState = { ...this.materialState, ...nextState };
    if (!this.currentModel) return;

    const preset = MATERIAL_PRESETS.find((p) => p.id === this.materialState.preset) || MATERIAL_PRESETS[0];

    this.currentModel.traverse((obj) => {
      if (!obj.isMesh) return;
      const orig = this.originalMaterials.get(obj.uuid);
      if (!orig) return;

      const makeMat = (sourceMat) => {
        const cloned = sourceMat.clone();
        if (preset.id !== 'original') {
          if (cloned.color) cloned.color.set(this.materialState.color || preset.color);
          if ('roughness' in cloned) cloned.roughness = this.materialState.roughness;
          if ('metalness' in cloned) cloned.metalness = this.materialState.metalness;
          if (preset.transparent) {
            cloned.transparent = true;
            cloned.opacity = preset.opacity;
          } else {
            cloned.transparent = false;
            cloned.opacity = 1;
          }
          // Preserve subtle emissive lamps only in Original mode
          if (cloned.emissive && preset.id !== 'original') {
            cloned.emissive.setHex(0x000000);
          }
        }
        if (this.customTexture && 'map' in cloned) {
          cloned.map = this.customTexture;
          if (cloned.color && preset.id === 'original') {
            cloned.color.setHex(0xffffff);
          }
        }
        cloned.wireframe = this.wireframeMode;
        cloned.needsUpdate = true;
        return cloned;
      };

      // Dispose previous runtime material(s) before assigning new ones
      const prev = Array.isArray(obj.material) ? obj.material : [obj.material];
      prev.forEach((m) => m?.dispose?.());

      obj.material = Array.isArray(orig) ? orig.map(makeMat) : makeMat(orig);
    });
  }

  loadCustomTexture(objectUrl) {
    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        objectUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.flipY = false; // glTF UV convention
          if (this.customTexture) this.customTexture.dispose();
          this.customTexture = tex;
          this.applyMaterialState(this.materialState);
          resolve(tex);
        },
        undefined,
        reject
      );
    });
  }

  clearCustomTexture() {
    if (this.customTexture) {
      this.customTexture.dispose();
      this.customTexture = null;
      this.applyMaterialState(this.materialState);
    }
  }

  setEnvironmentPreset(presetId) {
    const preset = ENVIRONMENT_PRESETS.find((p) => p.id === presetId) || ENVIRONMENT_PRESETS[0];
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
    }
    this.envRenderTarget = buildProceduralEnvironment(this.pmremGenerator, preset.id);
    this.scene.environment = this.envRenderTarget.texture;
    this.directionalLight.color.setHex(preset.keyColor);
    return preset;
  }

  loadCustomHDR(objectUrl) {
    return new Promise((resolve, reject) => {
      this.rgbeLoader.load(
        objectUrl,
        (hdrTexture) => {
          const target = this.pmremGenerator.fromEquirectangular(hdrTexture);
          hdrTexture.dispose();
          if (this.envRenderTarget) this.envRenderTarget.dispose();
          this.envRenderTarget = target;
          this.scene.environment = target.texture;
          resolve(true);
        },
        undefined,
        reject
      );
    });
  }

  setLighting({ ambientIntensity, directionalIntensity, exposure }) {
    if (ambientIntensity !== undefined) this.ambientLight.intensity = ambientIntensity;
    if (directionalIntensity !== undefined) this.directionalLight.intensity = directionalIntensity;
    if (exposure !== undefined) this.renderer.toneMappingExposure = exposure;
  }

  setAutoRotate(enabled) {
    this.controls.autoRotate = Boolean(enabled);
    this.controls.autoRotateSpeed = 1.6;
  }

  setShowGrid(enabled) {
    this.gridHelper.visible = Boolean(enabled);
  }

  setHotspots(list) {
    this.hotspots = Array.isArray(list) ? list : [];
  }

  setHotspotMode(enabled) {
    this.hotspotMode = Boolean(enabled);
    this.renderer.domElement.style.cursor = this.hotspotMode ? 'crosshair' : 'grab';
  }

  focusHotspot(hotspot) {
    if (!hotspot?.position) return;
    const target = new THREE.Vector3(hotspot.position.x, hotspot.position.y, hotspot.position.z);
    const n = hotspot.normal
      ? new THREE.Vector3(hotspot.normal.x, hotspot.normal.y, hotspot.normal.z).normalize()
      : new THREE.Vector3(0.4, 0.4, 1).normalize();
    const pos = target.clone().addScaledVector(n, 1.85);
    pos.y = Math.max(pos.y, 0.35);
    this.cameraGoal = { position: pos, target };
  }

  resetCamera() {
    this.cameraGoal = {
      position: this.defaultCameraPos.clone(),
      target: this.defaultTarget.clone(),
    };
  }

  setCameraState(cameraState) {
    if (!cameraState?.position || !cameraState?.target) return;
    this.cameraGoal = {
      position: new THREE.Vector3(
        cameraState.position.x,
        cameraState.position.y,
        cameraState.position.z
      ),
      target: new THREE.Vector3(
        cameraState.target.x,
        cameraState.target.y,
        cameraState.target.z
      ),
    };
  }

  getCameraState() {
    return {
      position: {
        x: Number(this.camera.position.x.toFixed(3)),
        y: Number(this.camera.position.y.toFixed(3)),
        z: Number(this.camera.position.z.toFixed(3)),
      },
      target: {
        x: Number(this.controls.target.x.toFixed(3)),
        y: Number(this.controls.target.y.toFixed(3)),
        z: Number(this.controls.target.z.toFixed(3)),
      },
    };
  }

  captureSnapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  dispose() {
    this.isDisposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.controls.removeEventListener('start', this._onControlsStart);
    this.controls.dispose();
    this.clearCurrentModel();
    if (this.customTexture) this.customTexture.dispose();
    if (this.envRenderTarget) this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.shadowPlane.geometry.dispose();
    this.shadowPlane.material.dispose();
    this.gridHelper.geometry.dispose();
    this.gridHelper.material.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
