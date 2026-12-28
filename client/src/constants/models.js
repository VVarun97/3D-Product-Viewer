export const SAMPLE_MODELS = [
  {
    id: 'sample-chair',
    name: 'Nord Lounge Chair',
    category: 'Furniture',
    url: '/models/designer-chair.glb',
    description: 'Sculpted charcoal boucle lounge chair with warm oak frame and brass ferrules.',
    defaultHotspots: [
      {
        id: 'hs-chair-1',
        title: 'Boucle Upholstery',
        description: 'High-density charcoal woven fabric modeled with matte PBR roughness.',
        position: { x: 0.0, y: 0.72, z: -0.14 },
        normal: { x: 0.0, y: 0.35, z: 0.94 },
      },
      {
        id: 'hs-chair-2',
        title: 'Solid Oak Frame',
        description: 'Angled armrests and tapered legs finished in warm satin oak.',
        position: { x: 0.65, y: 0.88, z: -0.02 },
        normal: { x: 0.85, y: 0.4, z: 0.3 },
      },
    ],
  },
  {
    id: 'sample-lamp',
    name: 'Halo Studio Lamp',
    category: 'Lighting',
    url: '/models/studio-lamp.glb',
    description: 'Cantilevered brass desk lamp with spun porcelain dome and warm diffuser bulb.',
    defaultHotspots: [
      {
        id: 'hs-lamp-1',
        title: 'Porcelain Shade',
        description: 'Hand-spun ivory dome with brass rim collar for soft downward wash.',
        position: { x: 0.34, y: 1.56, z: 0.25 },
        normal: { x: 0.55, y: 0.45, z: 0.7 },
      },
      {
        id: 'hs-lamp-2',
        title: 'Rotary Brass Dimmer',
        description: 'Weighted obsidian base featuring a tactile stepless brass dimmer knob.',
        position: { x: 0.14, y: 0.14, z: 0.20 },
        normal: { x: 0.5, y: 0.65, z: 0.55 },
      },
    ],
  },
  {
    id: 'sample-speaker',
    name: 'Solis Speaker',
    category: 'Audio',
    url: '/models/acoustic-speaker.glb',
    description: 'Architectural 360-degree wireless speaker with anodized aluminum plinth.',
    defaultHotspots: [
      {
        id: 'hs-spk-1',
        title: 'Champagne Woofer Bezel',
        description: 'Precision-milled driver ring framing a recessed matte acoustic cone.',
        position: { x: 0.0, y: 0.90, z: 0.67 },
        normal: { x: 0.0, y: 0.15, z: 0.99 },
      },
      {
        id: 'hs-spk-2',
        title: 'Touch Control Deck',
        description: 'Anodized top surface with flush dial and ambient accent trim.',
        position: { x: 0.0, y: 1.85, z: 0.15 },
        normal: { x: 0.0, y: 0.92, z: 0.38 },
      },
    ],
  },
];

export const BACKGROUND_SWATCHES = [
  { label: 'Studio Light', hex: '#eef1f5' },
  { label: 'Warm Alabaster', hex: '#f4f0ea' },
  { label: 'Mist Blue', hex: '#e5edf6' },
  { label: 'Sage Paper', hex: '#e8efe9' },
  { label: 'Graphite', hex: '#1e242c' },
  { label: 'Obsidian', hex: '#0f131a' },
];

export const DEFAULT_VIEWER_CONFIG = {
  backgroundColor: '#eef1f5',
  wireframeMode: false,
  autoRotate: false,
  showGrid: true,
  material: {
    preset: 'original',
    color: '#c8b6a6',
    roughness: 0.45,
    metalness: 0.1,
  },
  lighting: {
    environment: 'studio',
    ambientIntensity: 0.55,
    directionalIntensity: 1.65,
    exposure: 1.0,
  },
};
