// Catálogo de carros reais (.glb) estilo Velozes & Furiosos / NFS Underground 2

export const NEON_COLORS = [
  { id: 'cyan',    name: 'Azul Brian',   hex: 0x00d4ff, css: '#00d4ff' },
  { id: 'green',   name: 'Verde Tókio',  hex: 0x00ff66, css: '#00ff66' },
  { id: 'magenta', name: 'Rosa Suki',    hex: 0xff22aa, css: '#ff22aa' },
  { id: 'orange',  name: 'Laranja Supra',hex: 0xff6600, css: '#ff6600' },
  { id: 'red',     name: 'Vermelho Dom', hex: 0xff1e2d, css: '#ff1e2d' },
  { id: 'purple',  name: 'Roxo Bayview', hex: 0xaa33ff, css: '#aa33ff' },
  { id: 'white',   name: 'Xenon Branco', hex: 0xeef8ff, css: '#eef8ff' },
  { id: 'off',     name: 'Desligado',    hex: 0x000000, css: '#222222' },
];

export const PAINT_COLORS = [
  { id: 'silver',  name: 'Prata Metálico',  hex: '#c8d2dc' },
  { id: 'orange',  name: 'Laranja Supra',   hex: '#ff5a00' },
  { id: 'lime',    name: 'Verde Eclipse',   hex: '#22cc44' },
  { id: 'red',     name: 'Vermelho RX-7',   hex: '#d91628' },
  { id: 'black',   name: 'Preto Charger',   hex: '#16181d' },
  { id: 'pink',    name: 'Rosa S2000',      hex: '#ff3898' },
  { id: 'blue',    name: 'Azul Bayside',    hex: '#0055dd' },
  { id: 'yellow',  name: 'Amarelo Street',  hex: '#f5c400' },
  { id: 'purple',  name: 'Roxo Midnight',   hex: '#6a1fd6' },
  { id: 'white',   name: 'Branco Pérola',   hex: '#e8eef5' },
];

export const RIM_COLORS = [
  { id: 'chrome', name: 'Cromada',      hex: '#dce3ec' },
  { id: 'gold',   name: 'Dourada JDM',  hex: '#d8a632' },
  { id: 'black',  name: 'Preto Fosco',  hex: '#1c1f24' },
  { id: 'bronze', name: 'Bronze TE37',  hex: '#8c5d33' },
  { id: 'cyan',   name: 'Azul Neon',    hex: '#00ccff' },
  { id: 'white',  name: 'Branco Rally', hex: '#f0f4f8' },
];

export const LIVERY_STYLES = [
  { id: 'signature', name: 'Original do Filme / Jogo' },
  { id: 'custom',    name: 'Pintura Personalizada' },
];

export const SPOILER_STYLES = [
  { id: 'gt',   name: 'Original / GT' },
  { id: 'none', name: 'Padrão' },
];

export const UPGRADE_DEFS = [
  { id: 'engine', name: 'Motor',           desc: 'Velocidade máxima e aceleração', costs: [0, 3500, 7500, 14000] },
  { id: 'turbo',  name: 'Turbo',           desc: 'Arrancada e resposta de torque', costs: [0, 3000, 6800, 13000] },
  { id: 'nitro',  name: 'Nitro NOS',       desc: 'Capacidade e potência do nitro', costs: [0, 2500, 6000, 11500] },
  { id: 'tires',  name: 'Suspensão/Drift', desc: 'Aderência e controle de drift',  costs: [0, 2800, 6200, 12000] },
];

export const CARS_CATALOG = [
  {
    id: 'skyline_r34',
    name: 'Nissan Skyline GT-R R34',
    subtitle: 'C-West Edição Brian O\'Conner',
    price: 0,
    unlockedByDefault: true,
    bodyType: 'skyline',
    engineSound: 'rb26',
    glbPath: './assets/models/cars/skyline_r34.glb',
    yawOffset: Math.PI, // Frente original aponta +Z -> gira 180° para -Z
    paintMaterials: ['rNissan_SkylineGTRR34F2_1999Coloured_Material1'],
    rimMaterials: ['rNissan_SkylineGTRR34F2_1999_Wheel1A_3D_3DWheel1A_Material1'],
    lightMaterials: ['rNissan_SkylineGTRR34F2_1999LightA_Material1'],
    defaults: {
      paint: '#c8d2dc',
      accent: '#0066ff',
      neon: 'cyan',
      rims: '#dce3ec',
      livery: 'signature',
      spoiler: 'gt',
    },
    stats: {
      topSpeed: 318,
      accel: 1.05,
      handling: 1.08,
      drift: 1.12,
      nitroPower: 1.10,
    },
    dimensions: { length: 4.60, width: 1.88, height: 1.33 },
  },
  {
    id: 'supra_mk4',
    name: 'Toyota Supra MK4',
    subtitle: 'Laranja 2JZ-GTE',
    price: 8000,
    unlockedByDefault: false,
    bodyType: 'supra',
    engineSound: '2jz',
    glbPath: './assets/models/cars/supra_mk4.glb',
    yawOffset: 0, // Já aponta para -Z!
    paintMaterials: ['Paint'],
    rimMaterials: ['Rims'],
    lightMaterials: ['Red_Lights', 'White_Lights'],
    defaults: {
      paint: '#ff5a00',
      accent: '#30e850',
      neon: 'orange',
      rims: '#dce3ec',
      livery: 'custom',
      spoiler: 'gt',
    },
    stats: {
      topSpeed: 326,
      accel: 1.08,
      handling: 1.00,
      drift: 1.08,
      nitroPower: 1.15,
    },
    dimensions: { length: 4.55, width: 1.92, height: 1.28 },
  },
  {
    id: 'eclipse_gsx',
    name: 'Mitsubishi Eclipse GSX',
    subtitle: 'Verde Neon Tuner',
    price: 5000,
    unlockedByDefault: false,
    bodyType: 'eclipse',
    engineSound: 'tuner4',
    glbPath: './assets/models/cars/eclipse_gsx.glb',
    yawOffset: Math.PI,
    paintMaterials: ['Material__110'],
    rimMaterials: ['Material__176'],
    lightMaterials: [],
    defaults: {
      paint: '#22cc44',
      accent: '#0088ff',
      neon: 'green',
      rims: '#dce3ec',
      livery: 'signature',
      spoiler: 'gt',
    },
    stats: {
      topSpeed: 295,
      accel: 1.02,
      handling: 1.12,
      drift: 1.05,
      nitroPower: 1.05,
    },
    dimensions: { length: 4.45, width: 1.86, height: 1.32 },
  },
  {
    id: 'rx7_fd',
    name: 'Mazda RX-7 Widebody',
    subtitle: 'KRC Japan Zetsuei',
    price: 9500,
    unlockedByDefault: false,
    bodyType: 'rx7',
    engineSound: 'rotary',
    glbPath: './assets/models/cars/rx7_fd.glb',
    yawOffset: Math.PI,
    paintMaterials: ['phong5', 'KRCMazda_RX7TNR4_1993Base_Material_002'],
    rimMaterials: ['varisSubaru_VarisImprezaWRXSTI_2014_Wheel1A_3D_3DWheel3A_Material1'],
    lightMaterials: [],
    defaults: {
      paint: '#d91628',
      accent: '#cfd8e3',
      neon: 'red',
      rims: '#dce3ec',
      livery: 'signature',
      spoiler: 'gt',
    },
    stats: {
      topSpeed: 315,
      accel: 1.07,
      handling: 1.16,
      drift: 1.20,
      nitroPower: 1.08,
    },
    dimensions: { length: 4.42, width: 1.92, height: 1.24 },
  },
  {
    id: 'charger_rt',
    name: 'Dodge Charger R/T 1970',
    subtitle: 'V8 Supercharger do Dom',
    price: 12000,
    unlockedByDefault: false,
    bodyType: 'charger',
    engineSound: 'v8',
    glbPath: './assets/models/cars/charger_rt.glb',
    yawOffset: Math.PI,
    paintMaterials: ['DodgeDodge_ChargerRTF1_1970Paint_Material1', 'DodgeDodge_ChargerRTF1_1970Coloured_Material1'],
    rimMaterials: ['DodgeDodge_ChargerRTF1_1970_Wheel1A_3D_3DWheel1A_Material1'],
    lightMaterials: ['DodgeDodge_ChargerRTF1_1970LightA_Material1', 'red_glass'],
    defaults: {
      paint: '#16181d',
      accent: '#c0c8d4',
      neon: 'red',
      rims: '#dce3ec',
      livery: 'signature',
      spoiler: 'none',
    },
    stats: {
      topSpeed: 332,
      accel: 1.18,
      handling: 0.90,
      drift: 1.02,
      nitroPower: 1.18,
    },
    dimensions: { length: 4.95, width: 1.88, height: 1.32 },
  },
  {
    id: 'm3_gtr',
    name: 'BMW M3 E46 GTR',
    subtitle: 'Edição Most Wanted',
    price: 11000,
    unlockedByDefault: false,
    bodyType: 'skyline',
    engineSound: 'v8',
    glbPath: './assets/models/cars/m3_gtr.glb',
    yawOffset: Math.PI,
    paintMaterials: ['mMAT_Carpaint_Blue1'],
    rimMaterials: ['mMAT_Details_Disk1'],
    lightMaterials: ['mMAT_Lights_014', 'red_glass'],
    defaults: {
      paint: '#c8d2dc',
      accent: '#0044cc',
      neon: 'cyan',
      rims: '#dce3ec',
      livery: 'signature',
      spoiler: 'gt',
    },
    stats: {
      topSpeed: 328,
      accel: 1.12,
      handling: 1.14,
      drift: 1.14,
      nitroPower: 1.12,
    },
    dimensions: { length: 4.58, width: 1.90, height: 1.32 },
  },
];

export function getCarById(id) {
  return CARS_CATALOG.find(c => c.id === id) || CARS_CATALOG[0];
}

export function getNeonDef(id) {
  return NEON_COLORS.find(n => n.id === id) || NEON_COLORS[0];
}
