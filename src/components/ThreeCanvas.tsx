import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CameraMode, PhysicsObject, SimulationSettings, PerformanceStats } from '../types';
import { TextureGenerator } from '../helpers/textures';
import { PhysicsSim } from '../helpers/physics';
import { Maximize, Minimize } from 'lucide-react';
import { AmbientAudio } from '../helpers/audio';

interface LightingKeyframe {
  hour: number;
  fogColor: string;
  clearColor: string;
  skyLightColor: string;
  skyGroundColor: string;
  skyIntensity: number;
  sunColor: string;
  sunPos: [number, number, number];
  sunIntensity: number;
}

const LIGHTING_KEYFRAMES: LightingKeyframe[] = [
  {
    hour: 0.0,
    fogColor: '#040812',
    clearColor: '#03050c',
    skyLightColor: '#4c6699',
    skyGroundColor: '#040815',
    skyIntensity: 0.12,
    sunColor: '#7aa8f2',
    sunPos: [-25, 20, 20],
    sunIntensity: 0.6,
  },
  {
    hour: 5.0,
    fogColor: '#040812',
    clearColor: '#020409',
    skyLightColor: '#4c6699',
    skyGroundColor: '#040815',
    skyIntensity: 0.12,
    sunColor: '#7aa8f2',
    sunPos: [-25, 20, 20],
    sunIntensity: 0.6,
  },
  {
    hour: 6.2,
    fogColor: '#d5806c',
    clearColor: '#e5917c',
    skyLightColor: '#ffd7b5',
    skyGroundColor: '#3a1c1d',
    skyIntensity: 0.6,
    sunColor: '#ffa66b',
    sunPos: [-30, 8, -5],
    sunIntensity: 2.4,
  },
  {
    hour: 8.5,
    fogColor: '#dfdfd3',
    clearColor: '#cceeff',
    skyLightColor: '#ffffff',
    skyGroundColor: '#504430',
    skyIntensity: 1.0,
    sunColor: '#fffff4',
    sunPos: [10, 45, -5],
    sunIntensity: 3.5,
  },
  {
    hour: 12.0,
    fogColor: '#dfdfd3',
    clearColor: '#cceeff',
    skyLightColor: '#ffffff',
    skyGroundColor: '#504430',
    skyIntensity: 1.0,
    sunColor: '#fffff4',
    sunPos: [10, 45, -5],
    sunIntensity: 3.5,
  },
  {
    hour: 15.5,
    fogColor: '#dfdfd3',
    clearColor: '#cceeff',
    skyLightColor: '#ffffff',
    skyGroundColor: '#504430',
    skyIntensity: 1.0,
    sunColor: '#fffff4',
    sunPos: [10, 45, -5],
    sunIntensity: 3.5,
  },
  {
    hour: 18.0,
    fogColor: '#d5903b',
    clearColor: '#e2933a',
    skyLightColor: '#ffeecc',
    skyGroundColor: '#3a1f0a',
    skyIntensity: 0.55,
    sunColor: '#ff9436',
    sunPos: [28, 12, -22],
    sunIntensity: 3.8,
  },
  {
    hour: 20.0,
    fogColor: '#0c0e1a',
    clearColor: '#070914',
    skyLightColor: '#455680',
    skyGroundColor: '#0d1225',
    skyIntensity: 0.2,
    sunColor: '#8caaf0',
    sunPos: [-10, 15, 10],
    sunIntensity: 0.8,
  },
  {
    hour: 24.0,
    fogColor: '#040812',
    clearColor: '#03050c',
    skyLightColor: '#4c6699',
    skyGroundColor: '#040815',
    skyIntensity: 0.12,
    sunColor: '#7aa8f2',
    sunPos: [-25, 20, 20],
    sunIntensity: 0.6,
  },
];

const getLightingForHour = (hour: number, amIntensity: number) => {
  const h = Math.max(0, Math.min(23.999, hour));
  let idx = 0;
  for (let i = 0; i < LIGHTING_KEYFRAMES.length - 1; i++) {
    if (h >= LIGHTING_KEYFRAMES[i].hour && h <= LIGHTING_KEYFRAMES[i+1].hour) {
      idx = i;
      break;
    }
  }
  const kA = LIGHTING_KEYFRAMES[idx];
  const kB = LIGHTING_KEYFRAMES[idx + 1];
  const t = (h - kA.hour) / (kB.hour - kA.hour);

  const fogCol = new THREE.Color(kA.fogColor).clone().lerp(new THREE.Color(kB.fogColor), t);
  const clearCol = new THREE.Color(kA.clearColor).clone().lerp(new THREE.Color(kB.clearColor), t);
  const skyCol = new THREE.Color(kA.skyLightColor).clone().lerp(new THREE.Color(kB.skyLightColor), t);
  const groundCol = new THREE.Color(kA.skyGroundColor).clone().lerp(new THREE.Color(kB.skyGroundColor), t);
  const sunCol = new THREE.Color(kA.sunColor).clone().lerp(new THREE.Color(kB.sunColor), t);

  const skyIntensity = (kA.skyIntensity + (kB.skyIntensity - kA.skyIntensity) * t) * amIntensity;
  const sunIntensity = kA.sunIntensity + (kB.sunIntensity - kA.sunIntensity) * t;

  const sunX = kA.sunPos[0] + (kB.sunPos[0] - kA.sunPos[0]) * t;
  const sunY = kA.sunPos[1] + (kB.sunPos[1] - kA.sunPos[1]) * t;
  const sunZ = kA.sunPos[2] + (kB.sunPos[2] - kA.sunPos[2]) * t;

  return {
    fogColor: fogCol,
    clearColor: clearCol,
    skyLightColor: skyCol,
    skyGroundColor: groundCol,
    skyIntensity,
    sunColor: sunCol,
    sunPosition: [sunX, sunY, sunZ] as [number, number, number],
    sunIntensity,
  };
};

interface Quest {
  id: string;
  name: string;
  desc: string;
  points: number;
}

const QUESTS: Quest[] = [
  { id: 'explorer', name: 'Explorador de Caminos', desc: 'Camina o vuela 25 metros acumulados.', points: 20 },
  { id: 'bridge', name: 'Cruzar el Río', desc: 'Cruza el puente de madera sobre el río.', points: 20 },
  { id: 'cabin', name: 'Huésped de la Cabaña', desc: 'Acércate a la puerta de la cabaña.', points: 20 },
  { id: 'water', name: '¡Al Agua Piedra!', desc: 'Arroja una piedra o caja al agua del río.', points: 30 },
  { id: 'leaves', name: 'Colector de Hojas', desc: 'Junta al menos 15 hojas de otoño.', points: 40 },
  { id: 'night_light', name: 'Iluminar la Noche', desc: 'Enciende linterna o farol de noche.', points: 15 },
];

interface ShopItem {
  id: string;
  name: string;
  desc: string;
  cost: number;
}

const SHOP_ITEMS: ShopItem[] = [
  { id: 'neon_flashlight', name: 'Super Linterna Neón', desc: 'Linterna potente de color verde neón.', cost: 20 },
  { id: 'more_butterflies', name: 'Invocador de Mariposas', desc: 'Suma 10 mariposas más en el aire.', cost: 30 },
  { id: 'magic_fire', name: 'Chimenea de Fuego Mágico', desc: 'Humo y chispas cian en la chimenea.', cost: 40 },
  { id: 'garden_monolith', name: 'El Monolito Misterioso', desc: 'Estatua rúnica brillante en el jardín.', cost: 50 },
];

interface ThreeCanvasProps {
  settings: SimulationSettings;
  physicsObjects: PhysicsObject[];
  setPhysicsObjects: React.Dispatch<React.SetStateAction<PhysicsObject[]>>;
  onStatsUpdate: (stats: PerformanceStats) => void;
  spawnQueue: Array<'sphere' | 'cube'>;
  clearSpawnQueue: () => void;
  explosionTrigger: number;
  setSettings?: React.Dispatch<React.SetStateAction<SimulationSettings>>;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  settings,
  physicsObjects,
  setPhysicsObjects,
  onStatsUpdate,
  spawnQueue,
  clearSpawnQueue,
  explosionTrigger,
  setSettings,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<SimulationSettings>(settings);
  const physicsObjectsRef = useRef<PhysicsObject[]>(physicsObjects);

  // Quest and Shop states
  const [points, setPoints] = useState(0);
  const [completedQuests, setCompletedQuests] = useState<string[]>([]);
  const [unlockedItems, setUnlockedItems] = useState<string[]>([]);
  const [distanceWalked, setDistanceWalked] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);

  const completedQuestsRef = useRef<string[]>([]);
  const unlockedItemsRef = useRef<string[]>([]);
  const accumDistance = useRef(0);
  const lastCamPos = useRef(new THREE.Vector3());

  // Sync refs when states change
  useEffect(() => {
    completedQuestsRef.current = completedQuests;
  }, [completedQuests]);

  useEffect(() => {
    unlockedItemsRef.current = unlockedItems;
  }, [unlockedItems]);

  // Handle toast timeout
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);


  // Fullscreen state and ref
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isFullscreenRef = useRef(false);

  useEffect(() => {
    isFullscreenRef.current = isFullscreen;
  }, [isFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const element = mountRef.current;
    if (!element) return;

    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else if ((element as any).webkitRequestFullscreen) {
          await (element as any).webkitRequestFullscreen();
        } else if ((element as any).mozRequestFullScreen) {
          await (element as any).mozRequestFullScreen();
        } else if ((element as any).msRequestFullscreen) {
          await (element as any).msRequestFullscreen();
        }
      } catch (err) {
        console.warn("Native fullscreen mode failed/blocked inside secure iframe fallback:", err);
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      } catch (err) {
        console.warn("Could not exit native fullscreen:", err);
      }
    }
  };

  // Sync refs to prevent re-instantiating WebGL scenes on state edits
  useEffect(() => {
    settingsRef.current = settings;
    TextureGenerator.clearCache();
  }, [settings]);

  useEffect(() => {
    physicsObjectsRef.current = physicsObjects;
  }, [physicsObjects]);

  // Apply a dynamic radial explosion burst when trigger updates
  useEffect(() => {
    if (explosionTrigger > 0 && physicsObjectsRef.current.length > 0) {
      const origin: [number, number, number] = [0, 1.2, -4.5]; // Fireplace/base center
      const power = 15.0;

      const items = physicsObjectsRef.current.map(obj => {
        const dx = obj.position[0] - origin[0];
        const dy = obj.position[1] - origin[1];
        const dz = obj.position[2] - origin[2];
        const distSq = dx * dx + dy * dy + dz * dz || 0.1;
        const dist = Math.sqrt(distSq);

        const pushX = dx / dist;
        const pushY = dy / dist + 0.3; // loft it upwards
        const pushZ = dz / dist;

        const impulseForce = Math.min(22.0, (power / (dist + 1.0)) * 14.0);

        return {
          ...obj,
          velocity: [
            obj.velocity[0] + pushX * impulseForce,
            obj.velocity[1] + pushY * impulseForce + 4.0, // launch up!
            obj.velocity[2] + pushZ * impulseForce,
          ] as [number, number, number],
        };
      });

      setPhysicsObjects(items);
    }
  }, [explosionTrigger]);

  // Handle spawn buttons from main control panel
  useEffect(() => {
    if (spawnQueue.length > 0) {
      spawnQueue.forEach(type => {
        triggerSpawn(type);
      });
      clearSpawnQueue();
    }
  }, [spawnQueue]);

  // Pointer lock state for FPV lookups
  const [isLocked, setIsLocked] = useState(false);
  const isLockedRef = useRef(false);

  // Keyboard controls
  const keysPressed = useRef<Record<string, boolean>>({});

  // Virtual player / fly cam state
  const playerPos = useRef<[number, number, number]>([0, 1.8, 12]);
  const cameraRotation = useRef<{ pitch: number; yaw: number }>({ pitch: -0.1, yaw: Math.PI });

  // Footstep sound trackers for crushing dry leaves
  const distanceWalkedRef = useRef(0.0);
  const isWalkingRef = useRef(false);

  // Wind gust tracking mapped from AmbientAudio synthesizer
  const gustIntensity = useRef(0.0);
  const [treePositions] = useState(() => {
    const coords: Array<{ x: number; z: number; scale: number; rotation: number; type: number }> = [];
    // Distribute trees around the zone outer radius, leaving a clearing for house at center (0, -4)
    const count = 500; // Generate up to maximum allowed
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 6 + Math.sqrt(Math.random()) * 39; // between 6m and 45m from center
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      // Keep clearance path in front of house open
      if (x > -8 && x < 8 && z > -11 && z < 2) {
        continue;
      }

      // Keep river valley (z between 1.2 and 8.8) free of trees
      if (z > 1.2 && z < 8.8) {
        continue;
      }

      coords.push({
        x,
        z,
        scale: 0.8 + Math.random() * 0.6,
        rotation: Math.random() * Math.PI * 2,
        type: Math.floor(Math.random() * 3), // 3 variants of golden leaves
      });
    }
    return coords;
  });

  const [flowerPositions] = useState(() => {
    const coords: Array<{ x: number; z: number; scale: number; rotation: number; colorType: number }> = [];
    const count = 1500; // Dense flower distribution
    for (let i = 0; i < count; i++) {
      let x = 0;
      let z = 0;
      const zoneChoice = Math.random();

      if (zoneChoice < 0.45) {
        // 1. Garden around the stone house (clearings/gardens near (0, -4.5))
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.8 + Math.random() * 8.5;
        x = Math.cos(angle) * radius;
        z = -4.5 + Math.sin(angle) * radius;

        // Keep out of actual house walls
        if (x > -3.8 && x < 3.8 && z > -7.8 && z < -1.2) {
          continue;
        }
      } else if (zoneChoice < 0.75) {
        // 2. River shores (edges of the river channel at z: 1.2 to 8.8)
        x = (Math.random() - 0.5) * 88;
        // Place on the sandy soil just above the water level on either bank
        z = Math.random() > 0.5 ? (1.5 + Math.random() * 1.5) : (6.5 + Math.random() * 1.5);
      } else {
        // 3. Wide forest shade-loving wild flowers
        const angle = Math.random() * Math.PI * 2;
        const radius = 8 + Math.random() * 35;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;

        // Keep outside of water channel strictly
        if (z > 0.5 && z < 9.5) {
          continue;
        }
      }

      // Border limits safety
      if (Math.abs(x) > 46 || Math.abs(z) > 46) {
        continue;
      }

      coords.push({
        x,
        z,
        scale: 0.65 + Math.random() * 0.7,
        rotation: Math.random() * Math.PI * 2,
        colorType: Math.floor(Math.random() * 6), // 6 exotic colors matching reference picture
      });
    }
    return coords;
  });

  const [grassPositions] = useState(() => {
    const coords: Array<{ x: number; z: number; scale: number; rotation: number; tintType: number }> = [];
    const count = 2500; // Dense grass distribution
    for (let i = 0; i < count; i++) {
      let x = 0;
      let z = 0;
      const zoneChoice = Math.random();

      if (zoneChoice < 0.45) {
        // 1. Garden around the stone house (clearings/gardens near (0, -4.5))
        const angle = Math.random() * Math.PI * 2;
        const radius = 2.0 + Math.random() * 10.0;
        x = Math.cos(angle) * radius;
        z = -4.5 + Math.sin(angle) * radius;

        // Keep out of actual house walls
        if (x > -3.8 && x < 3.8 && z > -7.8 && z < -1.2) {
          continue;
        }
      } else if (zoneChoice < 0.75) {
        // 2. River shores
        x = (Math.random() - 0.5) * 88;
        z = Math.random() > 0.5 ? (1.3 + Math.random() * 1.8) : (6.2 + Math.random() * 1.8);
      } else {
        // 3. Wide forest shade-loving grass
        const angle = Math.random() * Math.PI * 2;
        const radius = 6 + Math.random() * 37;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;

        // Keep outside of water channel strictly
        if (z > 0.5 && z < 9.5) {
          continue;
        }
      }

      // Border limits safety
      if (Math.abs(x) > 46 || Math.abs(z) > 46) {
        continue;
      }

      coords.push({
        x,
        z,
        scale: 0.6 + Math.random() * 0.75,
        rotation: Math.random() * Math.PI * 2,
        tintType: Math.floor(Math.random() * 3), // Three beautiful shades of lime, emerald and forest green
      });
    }
    return coords;
  });

  // --- COLLECTIBLE GROUND LEVES SYSTEM STATE ---
  const [groundLeavesPositions] = useState(() => {
    const coords: Array<{ x: number; z: number; scale: number; rotation: number; colorType: number; id: number; collected: boolean }> = [];
    const count = 75; // 75 collectible autumn leaves
    // Seeded locations to ensure beautiful layout near house, garden, bridge, and forest clearings
    for (let i = 0; i < count; i++) {
      let x = 0;
      let z = 0;
      const zoneChoice = Math.random();

      if (zoneChoice < 0.45) {
        // Clearings around the log house
        const angle = Math.random() * Math.PI * 2;
        const radius = 3.0 + Math.random() * 9.0;
        x = Math.cos(angle) * radius;
        z = -4.5 + Math.sin(angle) * radius;

        if (x > -3.9 && x < 3.9 && z > -7.9 && z < -1.1) {
          continue;
        }
      } else if (zoneChoice < 0.70) {
        // Leafy paths near bridge banks
        x = (Math.random() - 0.5) * 44;
        z = Math.random() > 0.5 ? (1.5 + Math.random() * 1.5) : (6.5 + Math.random() * 1.5);
      } else {
        // Deep forest shadow zones
        const angle = Math.random() * Math.PI * 2;
        const radius = 5.0 + Math.random() * 25.0;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;

        if (z > 0.2 && z < 9.8) {
          continue;
        }
      }

      if (Math.abs(x) > 42 || Math.abs(z) > 42) {
        continue;
      }

      coords.push({
        id: coords.length,
        x,
        z,
        scale: 0.55 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI * 2,
        colorType: Math.floor(Math.random() * 4), // 4 autumn shades
        collected: false,
      });
    }
    return coords;
  });

  const [score, setScore] = useState(0);
  const [hasWon, setHasWon] = useState(false);
  const instGroundLeavesRef = useRef<THREE.InstancedMesh | null>(null);

  // Reusable dummy object for position conversions
  const leafDummy = new THREE.Object3D();

  const handleResetLeaves = () => {
    groundLeavesPositions.forEach(pos => {
      pos.collected = false;
    });
    setScore(0);
    setHasWon(false);
    
    if (instGroundLeavesRef.current) {
      groundLeavesPositions.forEach((pos, idx) => {
        const terrainHeight = PhysicsSim.getTerrainHeight(pos.x, pos.z);
        leafDummy.position.set(pos.x, terrainHeight + 0.012, pos.z);
        leafDummy.rotation.set(
          0.06 * (Math.random() - 0.5), 
          pos.rotation, 
          0.06 * (Math.random() - 0.5)
        );
        leafDummy.scale.set(pos.scale, pos.scale, pos.scale);
        leafDummy.updateMatrix();
        instGroundLeavesRef.current!.setMatrixAt(idx, leafDummy.matrix);
      });
      instGroundLeavesRef.current.instanceMatrix.needsUpdate = true;
    }
    AmbientAudio.playCollectLeaf(); // pleasant tone to confirm reset
  };

  // Keep a clean constant bounding box for the custom house in the physics plane

  const housePhysicsBox = {
    minX: -4.2,
    maxX: 4.2,
    minY: 0.0,
    maxY: 7.2,
    minZ: -8.2,
    maxZ: -0.8,
  };

  // List of obstacle bounds from trees for collision
  const treeObstacles = treePositions.slice(0, settings.treeDensity).map(t => ({
    x: t.x,
    z: t.z,
    radius: 0.35 * t.scale,
  }));

  // Trigger dynamic physics boulder spawn from eyes or above house
  const triggerSpawn = (type: 'sphere' | 'cube') => {
    const rx = (Math.random() - 0.5) * 4;
    const rz = -4 + (Math.random() - 0.5) * 4;
    const colorChoices = ['#ffcc00', '#ff3300', '#00ffcc', '#aa00ff', '#ff00aa', '#ffffff'];
    const col = colorChoices[Math.floor(Math.random() * colorChoices.length)];

    let p: [number, number, number] = [rx, 9, rz]; // Spawn over chimney
    let v: [number, number, number] = [(Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3];

    // If FPV Walk, fling boulder forward from camera position!
    if (settingsRef.current.cameraMode === 'firstperson' || settingsRef.current.cameraMode === 'fly') {
      p = [playerPos.current[0], playerPos.current[1], playerPos.current[2]];
      const headingY = cameraRotation.current.yaw;
      const headingP = cameraRotation.current.pitch;
      const speed = 15;
      v = [
        Math.sin(headingY) * Math.cos(headingP) * speed,
        Math.sin(headingP) * speed,
        Math.cos(headingY) * Math.cos(headingP) * speed,
      ];
      // push slightly forward to not collide with player directly
      p[0] += Math.sin(headingY) * 1.5;
      p[1] += Math.sin(headingP) * 1.5;
      p[2] += Math.cos(headingY) * 1.5;
    }

    const nObj: PhysicsObject = {
      id: Math.random().toString(),
      type,
      position: p,
      velocity: v,
      radius: type === 'sphere' ? 0.3 + Math.random() * 0.3 : 0.4,
      color: col,
      mass: type === 'sphere' ? 1.0 : 2.5,
      rotation: [Math.random() * Math.PI, Math.random() * Math.PI, 0],
    };

    setPhysicsObjects(prev => [...prev, nObj].slice(-40)); // capping dynamic count to 40 for hardware safety
  };

  useEffect(() => {
    const element = mountRef.current;
    if (!element) return;

    // --- THREE JS INITIALIZATION ---
    const width = element.clientWidth || window.innerWidth;
    const height = element.clientHeight || 500;

    const scene = new THREE.Scene();
    
    // Ambient fog mimicking painting's hazy dense atmosphere
    scene.fog = new THREE.FogExp2('#d5903b', 0.022); // Amber fog for gold glow

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap at 2 for performance
    
    // High premium lighting shadow architecture
    renderer.shadowMap.enabled = settingsRef.current.shadowQuality !== 'off';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'crosshair';

    const raycaster = new THREE.Raycaster();
    const mouseCoord = new THREE.Vector2();

    const handleThreeCanvasClick = (e: MouseEvent) => {
      // Raycast click-to-collect on ground leaves
      const rect = renderer.domElement.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const clickY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      mouseCoord.set(clickX, clickY);

      raycaster.setFromCamera(mouseCoord, camera);
      const intersects = raycaster.intersectObject(instancedGroundLeaves);

      if (intersects.length > 0) {
        const hit = intersects[0];
        const idx = hit.instanceId;
        if (idx !== undefined && idx >= 0 && idx < groundLeavesPositions.length) {
          const leaf = groundLeavesPositions[idx];
          if (!leaf.collected) {
            leaf.collected = true;
            
            // Shrink and bury leaf to hide visually
            dummy.position.set(leaf.x, -20.0, leaf.z);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            instancedGroundLeaves.setMatrixAt(idx, dummy.matrix);
            instancedGroundLeaves.instanceMatrix.needsUpdate = true;

            AmbientAudio.playCollectLeaf();
            setScore(s => {
              const nextScore = s + 1;
              if (nextScore === groundLeavesPositions.length) {
                setHasWon(true);
              }
              return nextScore;
            });
            return; // Exit to avoid spawning physical balls on leaf collect clicks
          }
        }
      }

      if (settingsRef.current.cameraMode === 'firstperson' || settingsRef.current.cameraMode === 'fly') {
        const locked = document.pointerLockElement === renderer.domElement;
        if (!locked) {
          renderer.domElement.requestPointerLock();
        } else {
          triggerSpawn('sphere');
        }
      }
    };
    renderer.domElement.addEventListener('click', handleThreeCanvasClick);

    // Dynamic objects cache mapping inside WebGL Scene
    const dynamicMeshesMap: Record<string, THREE.Mesh> = {};

    // Base Group for clear modularity
    const forestGroup = new THREE.Group();
    const houseGroup = new THREE.Group();
    scene.add(forestGroup);
    scene.add(houseGroup);

    // --- PROCEDURAL TERRAIN DEVELOPMENT ---
    const groundSize = 100;
    const segments = 48; // Optimized subdivision vertex grid
    const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize, segments, segments);
    groundGeo.rotateX(-Math.PI / 2);

    // Displace vertices with smooth hills using custom terrain calculation
    const posAttr = groundGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const h = PhysicsSim.getTerrainHeight(vx, vz);
      posAttr.setY(i, h);
    }
    groundGeo.computeVertexNormals();

    const terrainTexture = TextureGenerator.get('forest_ground', settingsRef.current.onDemandTextures, TextureGenerator.createForestGround);
    terrainTexture.repeat.set(12, 12);

    const groundMat = new THREE.MeshStandardMaterial({
      map: terrainTexture,
      roughness: 0.9,
      metalness: 0.05,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // --- HOUSE ARCHITECTURE ASSEMBLY ---
    // Building a beautiful textured stone house resembling the architectural features of the user's reference image
    const wallTex = TextureGenerator.get('stone_wall', settingsRef.current.onDemandTextures, TextureGenerator.createStoneWall);
    wallTex.repeat.set(2, 2);
    
    const wallMaterial = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.85,
      metalness: 0.1,
    });

    const roofTex = TextureGenerator.get('roof_tiles', settingsRef.current.onDemandTextures, TextureGenerator.createRoofTiles);
    roofTex.repeat.set(3, 1.5);
    const roofMaterial = new THREE.MeshStandardMaterial({
      map: roofTex,
      roughness: 0.7,
      metalness: 0.1,
    });

    // 1. Core House Body
    const houseWidth = 6.4;
    const houseHeight = 5.2;
    const houseDepth = 5.6;
    const mainGeo = new THREE.BoxGeometry(houseWidth, houseHeight, houseDepth);
    const mainBody = new THREE.Mesh(mainGeo, wallMaterial);
    mainBody.position.set(0, houseHeight / 2, -4.5);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    houseGroup.add(mainBody);

    // 2. Hip Roof Tiled Geometry (Pyramid-ish layered Box approach for accurate rustic shapes)
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, houseHeight, -4.5);
    
    const roofSteps = 16;
    const stepHeight = 1.6 / roofSteps;
    for (let step = 0; step < roofSteps; step++) {
      const t = step / roofSteps;
      const w = houseWidth * (1.1 - t * 0.95);
      const d = houseDepth * (1.15 - t * 0.9);
      const rhGeo = new THREE.BoxGeometry(w, stepHeight, d);
      const rhMesh = new THREE.Mesh(rhGeo, roofMaterial);
      rhMesh.position.y = step * stepHeight + stepHeight / 2;
      rhMesh.castShadow = true;
      rhMesh.receiveShadow = true;
      roofGroup.add(rhMesh);
    }
    houseGroup.add(roofGroup);

    // 3. Side Extension Shed (on left in image)
    const shedW = 3.0;
    const shedH = 2.8;
    const shedD = 3.6;
    const shedGeo = new THREE.BoxGeometry(shedW, shedH, shedD);
    const shedMesh = new THREE.Mesh(shedGeo, wallMaterial);
    shedMesh.position.set(-houseWidth / 2 - shedW / 2 + 0.1, shedH / 2, -5.2);
    shedMesh.castShadow = true;
    shedMesh.receiveShadow = true;
    houseGroup.add(shedMesh);

    // Lean-to shed roof
    const shedRoofGroup = new THREE.Group();
    shedRoofGroup.position.set(-houseWidth / 2 - shedW / 2 + 0.1, shedH, -5.2);
    const shedRoofSteps = 8;
    const shedRoofStepH = 0.8 / shedRoofSteps;
    for (let step = 0; step < shedRoofSteps; step++) {
      const t = step / shedRoofSteps;
      const w = shedW * (1.0 - t * 0.9);
      const d = shedD * 1.05;
      const srGeo = new THREE.BoxGeometry(w, shedRoofStepH, d);
      const srMesh = new THREE.Mesh(srGeo, roofMaterial);
      srMesh.position.set(-step * 0.12, step * shedRoofStepH, 0);
      srMesh.castShadow = true;
      srMesh.receiveShadow = true;
      shedRoofGroup.add(srMesh);
    }
    houseGroup.add(shedRoofGroup);

    // 4. Tall Chimney (on roof ridge/top left corner of roof)
    const chimW = 0.9;
    const chimH = 2.4;
    const chimD = 0.9;
    const chimGeo = new THREE.BoxGeometry(chimW, chimH, chimD);
    const chimney = new THREE.Mesh(chimGeo, wallMaterial);
    chimney.position.set(2.0, houseHeight + chimH/2 + 0.4, -4.5);
    chimney.castShadow = true;
    chimney.receiveShadow = true;
    houseGroup.add(chimney);

    // Chimney dark cap
    const capGeo = new THREE.BoxGeometry(1.05, 0.25, 1.05);
    const capMat = new THREE.MeshStandardMaterial({ color: '#2a1f1a', roughness: 0.9 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(2.0, houseHeight + chimH + 0.45, -4.5);
    cap.castShadow = true;
    houseGroup.add(cap);

    // Particle system (Smoke emitting from Chimney)
    const particleCount = 25;
    const particleGeo = new THREE.SphereGeometry(0.18, 5, 5);
    const particleMat = new THREE.MeshBasicMaterial({
      color: '#cca06e',
      transparent: true,
      opacity: 0.35,
    });

    const particles: Array<{ mesh: THREE.Mesh; age: number; speed: number; xOff: number; zOff: number }> = [];
    for (let pIdx = 0; pIdx < particleCount; pIdx++) {
      const pMesh = new THREE.Mesh(particleGeo, particleMat.clone());
      pMesh.position.set(2.0, houseHeight + chimH + 0.6, -4.5);
      scene.add(pMesh);
      particles.push({
        mesh: pMesh,
        age: Math.random() * 4,
        speed: 0.4 + Math.random() * 0.4,
        xOff: (Math.random() - 0.5) * 0.2,
        zOff: (Math.random() - 0.5) * 0.2,
      });
    }

    // Spark particles emitting from Chimney
    const sparkCount = 15;
    const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: '#ff7700',
      transparent: true,
      opacity: 0.9,
    });
    const sparks: Array<{ mesh: THREE.Mesh; age: number; speed: number; vx: number; vz: number }> = [];
    for (let sIdx = 0; sIdx < sparkCount; sIdx++) {
      const sMesh = new THREE.Mesh(sparkGeo, sparkMat.clone());
      sMesh.position.set(2.0, houseHeight + chimH + 0.65, -4.5);
      scene.add(sMesh);
      sparks.push({
        mesh: sMesh,
        age: Math.random() * 2,
        speed: 1.0 + Math.random() * 1.5,
        vx: (Math.random() - 0.5) * 0.8,
        vz: (Math.random() - 0.5) * 0.8,
      });
    }

    // Water Splash particles (spawns when sphere/cube drops in river)
    const splashCount = 18;
    const splashGeo = new THREE.SphereGeometry(0.12, 4, 4);
    const splashMat = new THREE.MeshBasicMaterial({
      color: '#8ac4ff',
      transparent: true,
      opacity: 0.8,
    });
    const splashParticles: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; active: boolean; age: number }> = [];
    for (let spi = 0; spi < splashCount; spi++) {
      const spMesh = new THREE.Mesh(splashGeo, splashMat);
      spMesh.position.set(0, -20, 0); // Hide under map initially
      scene.add(spMesh);
      splashParticles.push({
        mesh: spMesh,
        vx: 0,
        vy: 0,
        vz: 0,
        active: false,
        age: 0,
      });
    }

    const triggerSplashEffect = (x: number, z: number) => {
      splashParticles.forEach((sp, idx) => {
        sp.active = true;
        sp.age = 0;
        sp.mesh.position.set(x, -0.75, z);
        
        // Random spray velocity upward and outward
        const angle = (idx / splashCount) * Math.PI * 2;
        const speed = 1.0 + Math.random() * 2.5;
        sp.vx = Math.cos(angle) * speed * 0.6;
        sp.vy = 2.5 + Math.random() * 3.5; // push upward
        sp.vz = Math.sin(angle) * speed * 0.6;
      });
    };

    // --- MYSTERIOUS MONOLITH ---
    const monoGeo = new THREE.CylinderGeometry(0.38, 0.48, 2.6, 6);
    const monoMat = new THREE.MeshStandardMaterial({
      color: '#1c1f24',
      roughness: 0.9,
      metalness: 0.6,
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0.0,
    });
    const monolithMesh = new THREE.Mesh(monoGeo, monoMat);
    monolithMesh.position.set(-3.0, 1.3, -2.2); // garden position
    monolithMesh.castShadow = true;
    monolithMesh.receiveShadow = true;
    monolithMesh.visible = false; // Hidden by default
    scene.add(monolithMesh);

    // Glowing runes on the monolith
    const monolithLight = new THREE.PointLight('#00ffff', 0.0, 5.0, 1.5);
    monolithLight.position.set(-3.0, 1.5, -2.2);
    scene.add(monolithLight);


    // 5. Classic Timber Front Arched Door (Centered in facade, on x-axis offset)
    const doorW = 1.3;
    const doorH = 2.4;
    const doorGeo = new THREE.BoxGeometry(doorW, doorH, 0.15);
    const doorMat = new THREE.MeshStandardMaterial({
      color: '#3d2516',
      roughness: 0.9,
    });
    const doorMesh = new THREE.Mesh(doorGeo, doorMat);
    doorMesh.position.set(0.7, doorH / 2, -1.65);
    doorMesh.castShadow = true;
    houseGroup.add(doorMesh);

    // Stone arc framer over door
    const arcW = 1.5;
    const arcGeo = new THREE.BoxGeometry(arcW, 0.3, 0.2);
    const arcFramer = new THREE.Mesh(arcGeo, wallMaterial);
    arcFramer.position.set(0.7, doorH + 0.1, -1.6);
    houseGroup.add(arcFramer);

    // 6. Glowing Windows (textured with emissive glass panes)
    const windowMatOn = new THREE.MeshStandardMaterial({
      map: TextureGenerator.get('window_light_on', true, () => TextureGenerator.createWindowPane(true)),
      emissive: new THREE.Color('#ffaa22'),
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const windowMatOff = new THREE.MeshStandardMaterial({
      map: TextureGenerator.get('window_light_off', true, () => TextureGenerator.createWindowPane(false)),
      emissive: new THREE.Color('#000000'),
      emissiveIntensity: 0,
      roughness: 0.25,
    });

    const windowG = new THREE.PlaneGeometry(1.6, 1.4);
    
    // Front window (Left of door, lit warmly)
    const winFront = new THREE.Mesh(windowG, settingsRef.current.houseLightsOn ? windowMatOn : windowMatOff);
    winFront.position.set(-1.6, 1.5, -1.62);
    winFront.rotation.y = 0;
    houseGroup.add(winFront);

    // Front Window glow light source (Orange warmth casting outward on ground)
    const frontWindowLight = new THREE.PointLight('#ff7700', 1.8, 6.0, 1.5);
    frontWindowLight.position.set(-1.6, 1.5, -1.1);
    frontWindowLight.castShadow = true;
    frontWindowLight.shadow.bias = -0.002;
    houseGroup.add(frontWindowLight);

    // Second story windows
    const win2ndLeft = new THREE.Mesh(windowG, settingsRef.current.houseLightsOn ? windowMatOn : windowMatOff);
    win2ndLeft.position.set(-1.4, 3.8, -1.62);
    houseGroup.add(win2ndLeft);

    const win2ndRight = new THREE.Mesh(windowG, settingsRef.current.houseLightsOn ? windowMatOn : windowMatOff);
    win2ndRight.position.set(1.4, 3.8, -1.62);
    houseGroup.add(win2ndRight);

    // Left and Right house windows
    const sideWinGeo = new THREE.PlaneGeometry(1.0, 1.4);
    const winLeft = new THREE.Mesh(sideWinGeo, settingsRef.current.houseLightsOn ? windowMatOn : windowMatOff);
    winLeft.position.set(-3.1, 3.8, -4.5);
    winLeft.rotation.y = -Math.PI / 2;
    houseGroup.add(winLeft);

    const winRight = new THREE.Mesh(sideWinGeo, settingsRef.current.houseLightsOn ? windowMatOn : windowMatOff);
    winRight.position.set(3.3, 3.8, -4.5);
    winRight.rotation.y = Math.PI / 2;
    houseGroup.add(winRight);

    // 7. Dynamic Lantern Hanging Post (lantern post on the right wall)
    const postGeo = new THREE.BoxGeometry(0.1, 0.1, 0.6);
    const postMat = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.9 });
    const lampPost = new THREE.Mesh(postGeo, postMat);
    lampPost.position.set(1.8, 2.2, -1.4);
    houseGroup.add(lampPost);

    // Lantern Box Glass
    const lanternGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.45, 5);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#e59b12',
      emissive: new THREE.Color('#ff9911'),
      emissiveIntensity: settingsRef.current.lanternOn ? 1.8 : 0.0,
      transparent: true,
      opacity: 0.9,
    });
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.set(1.8, 1.8, -1.1);
    lantern.castShadow = true;
    houseGroup.add(lantern);

    // Golden point light casting shadows from the lantern hanging beside the door
    const lanternLight = new THREE.PointLight('#ff8811', 2.5, 9, 1.2);
    lanternLight.position.set(1.8, 1.8, -0.9);
    lanternLight.castShadow = true;
    // Set low-cost soft shadows parameters
    lanternLight.shadow.mapSize.width = 256;
    lanternLight.shadow.mapSize.height = 256;
    lanternLight.shadow.camera.near = 0.1;
    lanternLight.shadow.camera.far = 10;
    lanternLight.shadow.bias = -0.002;
    houseGroup.add(lanternLight);

    // --- ENHANCED FORESTRY - INSTANCED GEOMETRIES & PERFORMANCE BATCHING ---
    // Here we implement the batching requirement using TWO THREE.InstancedMesh sets
    // ONE to draw all active tree trunks, ONE to draw all leafy foliage canopies!

    // Texture generation for bark & leaves
    const barkTex = TextureGenerator.get('tree_bark', settingsRef.current.onDemandTextures, TextureGenerator.createBark);
    barkTex.repeat.set(1, 4);
    const leafTex = TextureGenerator.get('tree_leaves', settingsRef.current.onDemandTextures, TextureGenerator.createAutumnLeaves);

    const instBarkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      roughness: 0.9,
      metalness: 0.05,
    });
    const instLeafMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      roughness: 0.65,
      metalness: 0.1,
      alphaTest: 0.2, // clip leaves out gracefully
    });

    // High quality structures geometries
    const trunkH = 6.0;
    const trunkRadius = 0.35;
    const trunkGeo = new THREE.CylinderGeometry(trunkRadius * 0.65, trunkRadius, trunkH, 8, 2);
    // Align base of trunk to coordinate y-center
    trunkGeo.translate(0, trunkH / 2, 0);

    // Multi-faceted foliage crown (combining geometries for beautiful artistic bento fluff)
    const foliageCapRadius = 2.4;
    const foliageGeo = new THREE.DodecahedronGeometry(foliageCapRadius, 1);
    foliageGeo.translate(0, trunkH + 0.5, 0);

    // Instanced mesh buffers (maximum capacity set to our generated array length)
    const maxCapacity = treePositions.length;
    const instancedTrunks = new THREE.InstancedMesh(trunkGeo, instBarkMat, maxCapacity);
    const instancedFoliage = new THREE.InstancedMesh(foliageGeo, instLeafMat, maxCapacity);
    
    instancedTrunks.castShadow = true;
    instancedTrunks.receiveShadow = true;
    instancedFoliage.castShadow = true;
    instancedFoliage.receiveShadow = true;

    forestGroup.add(instancedTrunks);
    forestGroup.add(instancedFoliage);

    // --- LEVEL OF DETAIL (LOD) BILLBOARD SPRITES INSTANCING ---
    // Distant trees rendered as billboard crossed planes, executing the LOD performance requirement.
    const billboardW = 5.2;
    const billboardH = 9.0;
    const billboardGeo = new THREE.PlaneGeometry(billboardW, billboardH);
    billboardGeo.translate(0, billboardH / 2 - 0.2, 0);
    
    // Create dual crossed planar branches for textured foliage from any angle
    const crossBillboardGeo = new THREE.BufferGeometry();
    const g1 = new THREE.PlaneGeometry(billboardW, billboardH);
    g1.translate(0, billboardH / 2 - 0.2, 0);
    const g2 = g1.clone().rotateY(Math.PI / 2);
    
    // Combined geometry of crossed planes for bills
    const lodBillboardsMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      roughness: 0.8,
      metalness: 0.0,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });

    const instancedBillboards = new THREE.InstancedMesh(g1, lodBillboardsMat, maxCapacity);
    instancedBillboards.castShadow = true;
    forestGroup.add(instancedBillboards);

    // Populate Initial Transforms once inside matrix lists
    const dummy = new THREE.Object3D();
    treePositions.forEach((pos, idx) => {
      const terrainHeight = PhysicsSim.getTerrainHeight(pos.x, pos.z);
      
      dummy.position.set(pos.x, terrainHeight, pos.z);
      dummy.rotation.set(0, pos.rotation, 0);
      dummy.scale.set(pos.scale, pos.scale, pos.scale);
      dummy.updateMatrix();

      // Write default states to high-quality meshes
      instancedTrunks.setMatrixAt(idx, dummy.matrix);
      instancedFoliage.setMatrixAt(idx, dummy.matrix);
      
      // Billboard positioning
      instancedBillboards.setMatrixAt(idx, dummy.matrix);
    });

    instancedTrunks.instanceMatrix.needsUpdate = true;
    instancedFoliage.instanceMatrix.needsUpdate = true;
    instancedBillboards.instanceMatrix.needsUpdate = true;

    // --- PROCEDURAL FLOWER PARADISE ---
    const stemH = 0.28;
    const stemGeo = new THREE.CylinderGeometry(0.012, 0.016, stemH, 4);
    stemGeo.translate(0, stemH / 2, 0); // anchor at base

    const blossomGeo = new THREE.DodecahedronGeometry(0.12, 0);
    blossomGeo.translate(0, stemH, 0); // sit on top of stem

    const stemMat = new THREE.MeshStandardMaterial({
      color: '#1a4321', // deep botanical green stem
      roughness: 0.85,
      metalness: 0.02,
    });

    const blossomMat = new THREE.MeshStandardMaterial({
      roughness: 0.45,
      metalness: 0.05,
    });

    const fCount = flowerPositions.length;
    const instancedStems = new THREE.InstancedMesh(stemGeo, stemMat, fCount);
    const instancedBlossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, fCount);

    instancedStems.castShadow = true;
    instancedStems.receiveShadow = true;
    instancedBlossoms.castShadow = true;
    instancedBlossoms.receiveShadow = true;

    const flowerColors = [
      '#f43f5e', // Vibrant Hibiscus Cherry Red
      '#f97316', // Marigold Petal Orange
      '#eab308', // Meadow Sunflower Gold Yellow
      '#ec4899', // Exotic Orchid Pink
      '#a855f7', // Imperial Violet / Lavender Purple
      '#3b82f6', // Paradise Bluebell Sky Blue
    ];

    flowerPositions.forEach((pos, idx) => {
      const terrainHeight = PhysicsSim.getTerrainHeight(pos.x, pos.z);
      dummy.position.set(pos.x, terrainHeight - 0.02, pos.z); // plant securely slightly in soil
      dummy.rotation.set(0, pos.rotation, 0);
      dummy.scale.set(pos.scale, pos.scale, pos.scale);
      dummy.updateMatrix();

      instancedStems.setMatrixAt(idx, dummy.matrix);
      instancedBlossoms.setMatrixAt(idx, dummy.matrix);

      const chosenColor = flowerColors[pos.colorType];
      instancedBlossoms.setColorAt(idx, new THREE.Color(chosenColor));
    });

    instancedStems.instanceMatrix.needsUpdate = true;
    instancedBlossoms.instanceMatrix.needsUpdate = true;

    forestGroup.add(instancedStems);
    forestGroup.add(instancedBlossoms);

    // --- GORGEOUS LAWN GRASS ---
    const gLength = 0.32;
    const grassBladeGeo = new THREE.ConeGeometry(0.012, gLength, 3);
    grassBladeGeo.translate(0, gLength / 2, 0); // anchor base at 0

    const grassColors = [
      '#53cf68', // Vibrant Spring Green
      '#2fb747', // Emerald Paradise Green
      '#1e8c33', // Deep Forest Shade Green
    ];

    const grassMat = new THREE.MeshStandardMaterial({
      roughness: 0.6,
      metalness: 0.02,
    });

    const gCount = grassPositions.length;
    const instancedGrass = new THREE.InstancedMesh(grassBladeGeo, grassMat, gCount);
    instancedGrass.castShadow = true;
    instancedGrass.receiveShadow = true;

    grassPositions.forEach((pos, idx) => {
      const terrainHeight = PhysicsSim.getTerrainHeight(pos.x, pos.z);
      dummy.position.set(pos.x, terrainHeight - 0.01, pos.z);
      dummy.rotation.set(0, pos.rotation, 0);
      dummy.scale.set(pos.scale, pos.scale, pos.scale);
      dummy.updateMatrix();

      instancedGrass.setMatrixAt(idx, dummy.matrix);
      const chosenColor = grassColors[pos.tintType];
      instancedGrass.setColorAt(idx, new THREE.Color(chosenColor));
    });

    instancedGrass.instanceMatrix.needsUpdate = true;
    forestGroup.add(instancedGrass);

    // --- COLLECTIBLE GROUND LEAVES ---
    const leafGeo = new THREE.BoxGeometry(0.18, 0.005, 0.25);
    leafGeo.translate(0, 0.002, 0); // lift slightly above grass plane anchor
    const leafMat = new THREE.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0.05,
    });

    const groundLeafColors = [
      '#ea580c', // Bright Orange
      '#dc2626', // Crimson Red
      '#d97706', // Sunset Yellow/Amber
      '#9a3412', // Warm Auburn/Rust
    ];

    const lCount = groundLeavesPositions.length;
    const instancedGroundLeaves = new THREE.InstancedMesh(leafGeo, leafMat, lCount);
    instancedGroundLeaves.castShadow = true;
    instancedGroundLeaves.receiveShadow = true;

    groundLeavesPositions.forEach((pos, idx) => {
      if (pos.collected) {
        dummy.position.set(pos.x, -20.0, pos.z);
        dummy.scale.set(0, 0, 0);
      } else {
        const terrainHeight = PhysicsSim.getTerrainHeight(pos.x, pos.z);
        dummy.position.set(pos.x, terrainHeight + 0.012, pos.z);
        dummy.rotation.set(
          0.06 * (Math.random() - 0.5), 
          pos.rotation, 
          0.06 * (Math.random() - 0.5)
        );
        dummy.scale.set(pos.scale, pos.scale, pos.scale);
      }
      dummy.updateMatrix();

      instancedGroundLeaves.setMatrixAt(idx, dummy.matrix);
      instancedGroundLeaves.setColorAt(idx, new THREE.Color(groundLeafColors[pos.colorType]));
    });

    instancedGroundLeaves.instanceMatrix.needsUpdate = true;
    forestGroup.add(instancedGroundLeaves);
    instGroundLeavesRef.current = instancedGroundLeaves;

    // --- PARADISE BUTTERFLIES ---
    const butterfliesCount = 20;
    const butterflies: Array<{
      group: THREE.Group;
      leftWing: THREE.Mesh;
      rightWing: THREE.Mesh;
      baseX: number;
      baseZ: number;
      heightOffset: number;
      speed: number;
      radiusX: number;
      radiusZ: number;
      angle: number;
      phase: number;
      wingSpeed: number;
    }> = [];
    
    const butterflyGroup = new THREE.Group();
    forestGroup.add(butterflyGroup);

    const wingGeo = new THREE.PlaneGeometry(0.18, 0.14);
    wingGeo.translate(0.09, 0, 0); // shift hinge pivot to joint

    const bodyGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 4);

    const bColors = ['#f43f5e', '#f97316', '#3b82f6', '#a855f7', '#ec4899', '#eab308'];
    const bMatsList: THREE.MeshStandardMaterial[] = [];

    for (let bi = 0; bi < butterfliesCount; bi++) {
      const bColor = bColors[bi % bColors.length];
      const wingMat = new THREE.MeshStandardMaterial({
        color: bColor,
        side: THREE.DoubleSide,
        roughness: 0.3,
        metalness: 0.1,
      });
      bMatsList.push(wingMat);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: '#111111',
        roughness: 0.9,
      });
      bMatsList.push(bodyMat);

      const singleBGroup = new THREE.Group();

      const bBody = new THREE.Mesh(bodyGeo, bodyMat);
      bBody.rotation.x = Math.PI / 2; // lie flat forward
      singleBGroup.add(bBody);

      const lWing = new THREE.Mesh(wingGeo, wingMat);
      lWing.position.x = 0.01;
      singleBGroup.add(lWing);

      const rWing = new THREE.Mesh(wingGeo, wingMat);
      rWing.scale.x = -1; // mirror
      rWing.position.x = -0.01;
      singleBGroup.add(rWing);

      // Distribute mostly in garden, house front, and riverbanks
      let bX = 0;
      let bZ = 0;
      if (bi < 7) {
        // garden clearing around stone house
        const ang = Math.random() * Math.PI * 2;
        const rad = 2.0 + Math.random() * 6.0;
        bX = Math.cos(ang) * rad;
        bZ = -4.5 + Math.sin(ang) * rad;
      } else if (bi < 14) {
        // on the flower-covered banks of the river
        bX = (Math.random() - 0.5) * 35;
        bZ = bi % 2 === 0 ? 2.5 : 7.0;
      } else {
        // extra butterflies near the bridge and forest clearing
        const ang = Math.random() * Math.PI * 2;
        bX = Math.cos(ang) * (6.0 + Math.random() * 12.0);
        bZ = 5.0 + Math.sin(ang) * (2.0 + Math.random() * 5.0);
      }

      const bY = 0.4 + Math.random() * 1.5;

      singleBGroup.position.set(bX, bY, bZ);
      butterflyGroup.add(singleBGroup);

      butterflies.push({
        group: singleBGroup,
        leftWing: lWing,
        rightWing: rWing,
        baseX: bX,
        baseZ: bZ,
        heightOffset: bY,
        speed: 0.5 + Math.random() * 0.7,
        radiusX: 1.2 + Math.random() * 3.0,
        radiusZ: 1.2 + Math.random() * 3.0,
        angle: Math.random() * Math.PI * 2,
        phase: Math.random() * 100,
        wingSpeed: 15 + Math.random() * 9,
      });
    }

    // --- DYNAMIC AUTUMN LEAVES / ASH RAIN EMITTERS ---
    // Floating orange foliage particles dancing on wind gusts
    const windLeafCount = 120;
    const windLeafGeo = new THREE.BoxGeometry(0.18, 0.03, 0.18);
    const leafColorsTheme = ['#e58319', '#cc4d11', '#eeaa00', '#925010'];
    const windLeaves: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; rotX: number; rotY: number }> = [];

    for (let li = 0; li < windLeafCount; li++) {
      const wlMat = new THREE.MeshStandardMaterial({
        color: leafColorsTheme[Math.floor(Math.random() * leafColorsTheme.length)],
        roughness: 0.9,
      });
      const wlMesh = new THREE.Mesh(windLeafGeo, wlMat);
      
      // Randomly spawn around the forest arena
      const tX = (Math.random() - 0.5) * 60;
      const tZ = (Math.random() - 0.5) * 60;
      const tY = 4 + Math.random() * 12;
      
      wlMesh.position.set(tX, tY, tZ);
      scene.add(wlMesh);

      windLeaves.push({
        mesh: wlMesh,
        vx: -1.5 - Math.random() * 2.0, // blown forward left
        vy: -0.6 - Math.random() * 0.8, // drifting down
        vz: (Math.random() - 0.5) * 1.5,
        rotX: Math.random() * 2,
        rotY: Math.random() * 2,
      });
    }

    // --- PROCEDURAL RIVER AND BRIDGE ASSEMBLY ---
    // Beautiful translucent shimmering water plane
    const waterGeo = new THREE.PlaneGeometry(100, 5.0); // 100 meters long, 5 meters wide
    waterGeo.rotateX(-Math.PI / 2);
    
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#1a445a', // Shimmering teal deep reservoir color
      roughness: 0.08,
      metalness: 0.85,
      transparent: true,
      opacity: 0.82,
      flatShading: false,
    });
    
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    // Positioned flat at level y = -0.8 sitting in the sculptured channel centered at z = 5.0
    waterMesh.position.set(0, -0.80, 5.0);
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // Stone Support piers/footings sits on both banks for realistic architectural integrity
    const pierGeo = new THREE.BoxGeometry(3.0, 1.4, 0.4);
    const pier1 = new THREE.Mesh(pierGeo, wallMaterial);
    pier1.position.set(0, -0.6, 1.8);
    pier1.castShadow = true;
    pier1.receiveShadow = true;
    scene.add(pier1);

    const pier2 = new THREE.Mesh(pierGeo, wallMaterial);
    pier2.position.set(0, -0.6, 8.2);
    pier2.castShadow = true;
    pier2.receiveShadow = true;
    scene.add(pier2);

    // Bridge wooden elements group
    const bridgeGroup = new THREE.Group();
    scene.add(bridgeGroup);

    const bridgeWoodMat = new THREE.MeshStandardMaterial({
      color: '#714e30', // Warm textured robust rustic lumber sienna tone
      roughness: 0.88,
      metalness: 0.05,
    });

    // 1. Array of transverse wooden deck planks along the arch formula
    const plankGeo = new THREE.BoxGeometry(2.8, 0.06, 0.30); // 2.8m wide, 6cm thick, 30cm long
    const numPlanks = 19;
    const zStart = 1.95;
    const zEnd = 8.05;

    for (let i = 0; i < numPlanks; i++) {
      const zPlank = zStart + (i / (numPlanks - 1)) * (zEnd - zStart);
      
      const t = (zPlank - 5.0) / 3.1; // proportional z-coordinate from center (-1 to 1)
      const archFactor = 1.0 - t * t;
      // High point at center (y = 0.50), sloping down to -0.15 on the edges
      const yPlank = -0.15 + 0.65 * archFactor;

      const plankMesh = new THREE.Mesh(plankGeo, bridgeWoodMat);
      
      // Rotate around X-axis matching the slope of the mathematical arch
      const slope = 0.65 * (-2.0 * t / 3.1);
      const angle = Math.atan(slope);
      plankMesh.rotation.set(angle, 0, 0);
      plankMesh.position.set(0, yPlank, zPlank);
      plankMesh.castShadow = true;
      plankMesh.receiveShadow = true;
      bridgeGroup.add(plankMesh);
    }

    // 2. Structural supporting beams/stringers running underneath both sides of the bridge deck planks
    const supportGeo = new THREE.BoxGeometry(0.12, 0.22, 0.35);
    for (let i = 0; i < numPlanks; i++) {
      const zPlank = zStart + (i / (numPlanks - 1)) * (zEnd - zStart);
      const t = (zPlank - 5.0) / 3.1;
      const archFactor = 1.0 - t * t;
      const yPlank = -0.15 + 0.65 * archFactor - 0.13; // nested right beneath deck planks

      const slope = 0.65 * (-2.0 * t / 3.1);
      const angle = Math.atan(slope);

      // Left support beam
      const supL = new THREE.Mesh(supportGeo, bridgeWoodMat);
      supL.rotation.set(angle, 0, 0);
      supL.position.set(-1.25, yPlank, zPlank);
      supL.castShadow = true;
      supL.receiveShadow = true;
      bridgeGroup.add(supL);

      // Right support beam
      const supR = new THREE.Mesh(supportGeo, bridgeWoodMat);
      supR.rotation.set(angle, 0, 0);
      supR.position.set(1.25, yPlank, zPlank);
      supR.castShadow = true;
      supR.receiveShadow = true;
      bridgeGroup.add(supR);
    }

    // 3. Railing posts (vertical wooden safety pins at spacing columns)
    const bridgePostGeo = new THREE.BoxGeometry(0.08, 0.88, 0.08);
    const postZPlacements = [2.1, 3.5, 5.0, 6.5, 7.9];
    const leftPosts: THREE.Mesh[] = [];
    const rightPosts: THREE.Mesh[] = [];

    postZPlacements.forEach(pz => {
      const t = (pz - 5.0) / 3.1;
      const archFactor = 1.0 - t * t;
      const yDeck = -0.15 + 0.65 * archFactor;

      // Left post
      const postL = new THREE.Mesh(bridgePostGeo, bridgeWoodMat);
      postL.position.set(-1.3, yDeck + 0.40, pz);
      postL.castShadow = true;
      postL.receiveShadow = true;
      bridgeGroup.add(postL);
      leftPosts.push(postL);

      // Right post
      const postR = new THREE.Mesh(bridgePostGeo, bridgeWoodMat);
      postR.position.set(1.3, yDeck + 0.40, pz);
      postR.castShadow = true;
      postR.receiveShadow = true;
      bridgeGroup.add(postR);
      rightPosts.push(postR);
    });

    // 4. Stretched handrail beams intersecting all vertical safety posts
    const handrailThickness = 0.05;
    const handrailHeight = 0.07;
    const bridgeSegmentGeos: THREE.BoxGeometry[] = [];

    for (let i = 0; i < postZPlacements.length - 1; i++) {
      const z1 = postZPlacements[i];
      const z2 = postZPlacements[i+1];

      const t1 = (z1 - 5.0) / 3.1;
      const t2 = (z2 - 5.0) / 3.1;

      // Sit rails at heights of 0.74m above corresponding deck heights
      const y1 = -0.15 + 0.65 * (1.0 - t1 * t1) + 0.74;
      const y2 = -0.15 + 0.65 * (1.0 - t2 * t2) + 0.74;

      const cy = (y1 + y2) / 2;
      const cz = (z1 + z2) / 2;

      const len = Math.sqrt((y2 - y1)*(y2 - y1) + (z2 - z1)*(z2 - z1));
      const tileAngle = Math.atan2(y2 - y1, z2 - z1);

      const segmentGeo = new THREE.BoxGeometry(handrailThickness, handrailHeight, len);
      bridgeSegmentGeos.push(segmentGeo);

      // Left side handrail segments
      const segL = new THREE.Mesh(segmentGeo, bridgeWoodMat);
      segL.position.set(-1.3, cy, cz);
      segL.rotation.set(tileAngle, 0, 0);
      segL.castShadow = true;
      segL.receiveShadow = true;
      bridgeGroup.add(segL);

      // Right side handrail segments
      const segR = new THREE.Mesh(segmentGeo, bridgeWoodMat);
      segR.position.set(1.3, cy, cz);
      segR.rotation.set(tileAngle, 0, 0);
      segR.castShadow = true;
      segR.receiveShadow = true;
      bridgeGroup.add(segR);
    }

    // --- INTERACTIVE SYSTEM LIGHTING ---
    // Global skylight supplying environmental base bounces
    const skyLight = new THREE.HemisphereLight('#ffeecc', '#221100', 0.45);
    scene.add(skyLight);

    // Directional Sunset Golden light
    const dirSun = new THREE.DirectionalLight('#ff9944', 3.2);
    // Position sun on a low angle representing evening sundown
    dirSun.position.set(30, 15, -25);
    dirSun.castShadow = true;
    
    // Set fine-tuned directional shadow maps configuration
    dirSun.shadow.mapSize.width = 1024;
    dirSun.shadow.mapSize.height = 1024;
    dirSun.shadow.camera.near = 0.5;
    dirSun.shadow.camera.far = 120;
    
    const sBoxSize = 55;
    dirSun.shadow.camera.left = -sBoxSize;
    dirSun.shadow.camera.right = sBoxSize;
    dirSun.shadow.camera.top = sBoxSize;
    dirSun.shadow.camera.bottom = -sBoxSize;
    dirSun.shadow.bias = -0.001;
    scene.add(dirSun);

    // First person camera flashlight
    const flashlight = new THREE.SpotLight('#ffffff', 0.0, 30.0, Math.PI / 6, 0.4, 1.2);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.width = 512;
    flashlight.shadow.mapSize.height = 512;
    scene.add(flashlight);
    scene.add(flashlight.target);

    // --- PHYSICAL BOULDERS SPANNING VISUALIZERS ---
    const sphereGeo = new THREE.SphereGeometry(1, 16, 16);
    const cubeGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);

    // Debug material to show physical boundary boxes
    const colliderMaterial = new THREE.MeshBasicMaterial({
      color: '#ff2200',
      wireframe: true,
      transparent: true,
      opacity: 0.6,
    });
    let debugHouseCollider: THREE.Mesh | null = null;
    let debugTreeColliders: THREE.Group | null = null;

    // --- RE-RENDER UPDATE FUNCTIONS ---
    let statsFrameCount = 0;
    let lastTime = performance.now();
    let statsTimer = 0;
    let syncFrameCount = 0;

    const animate = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1); // Clamp timescale jump
      lastTime = time;

      // 1. DYNAMIC SYSTEM SETTINGS INJECTIONS
      const currentSettings = settingsRef.current;

      // Calculate virtual hour and cycle progress
      if (currentSettings.timeCycleEnabled) {
        const fullDayDurationInSec = 120; // A full 24h day is 120 seconds divided by speed
        const deltaHours = dt * (currentSettings.timeCycleSpeed ?? 1.0) * (24 / fullDayDurationInSec);
        currentSettings.timeCycleProgress = ((currentSettings.timeCycleProgress ?? 18.0) + deltaHours) % 24;
      } else {
        // Map static chosen predefined preset value to static hours
        if (currentSettings.timeOfDay === 'sunrise') {
          currentSettings.timeCycleProgress = 6.2;
        } else if (currentSettings.timeOfDay === 'noon') {
          currentSettings.timeCycleProgress = 12.0;
        } else if (currentSettings.timeOfDay === 'sunset') {
          currentSettings.timeCycleProgress = 18.0;
        } else if (currentSettings.timeOfDay === 'night') {
          currentSettings.timeCycleProgress = 23.5;
        }
      }

      const activeHour = currentSettings.timeCycleProgress ?? 18.0;

      // Obtain smooth interpolated lighting configuration metrics
      const lighting = getLightingForHour(activeHour, currentSettings.ambientOcclusionIntensity);

      // Apply interpolated parameters to scene properties
      scene.fog!.color.copy(lighting.fogColor);
      renderer.setClearColor(lighting.clearColor);
      
      skyLight.color.copy(lighting.skyLightColor);
      skyLight.groundColor.copy(lighting.skyGroundColor);
      skyLight.intensity = lighting.skyIntensity;

      dirSun.color.copy(lighting.sunColor);
      dirSun.position.set(lighting.sunPosition[0], lighting.sunPosition[1], lighting.sunPosition[2]);
      dirSun.intensity = lighting.sunIntensity;

      // Synchronize live progress back to React state at a lower frequency to prevent overloading the DOM loop
      if (currentSettings.timeCycleEnabled && setSettings) {
        syncFrameCount++;
        if (syncFrameCount % 20 === 0) {
          const currentProgress = currentSettings.timeCycleProgress;
          setSettings(prev => {
            if (!prev.timeCycleEnabled) return prev;
            return {
              ...prev,
              timeCycleProgress: currentProgress
            };
          });
        }
      }

      // Update interactive fog density and enable state
      if (scene.fog && 'density' in scene.fog) {
        (scene.fog as THREE.FogExp2).density = currentSettings.fogEnabled ? currentSettings.fogDensity : 0;
      }

      // Calculate bird audio volume factor based on hour (silence birds at night)
      // Birds active from 5:00 AM (0.0 volume) to 7:00 AM (1.0 volume)
      // Birds sleeping from 7:00 PM (1.0 volume) to 9:00 PM (0.0 volume)
      let birdTimeMultiplier = 1.0;
      if (activeHour < 5.0 || activeHour > 21.0) {
        birdTimeMultiplier = 0.0;
      } else if (activeHour >= 5.0 && activeHour < 7.0) {
        birdTimeMultiplier = (activeHour - 5.0) / 2.0; // Fade in dawn chorus!
      } else if (activeHour > 19.0 && activeHour <= 21.0) {
        birdTimeMultiplier = (21.0 - activeHour) / 2.0; // Fade out evening song!
      }

      // Synchronize audio engine levels live
      AmbientAudio.updateVolumes(
        currentSettings.audioMasterVolume,
        currentSettings.audioWindVolume,
        currentSettings.audioFireVolume,
        currentSettings.audioBirdVolume * birdTimeMultiplier,
        currentSettings.audioFootstepVolume,
        currentSettings.audioMusicVolume,
        activeHour
      );

      // Toggle Shadow Map Quality on Hardware Constraints
      const shadowSetting = currentSettings.shadowQuality;
      if (shadowSetting === 'off') {
        renderer.shadowMap.enabled = false;
        dirSun.castShadow = false;
        lanternLight.castShadow = false;
        flashlight.castShadow = false;
      } else {
        renderer.shadowMap.enabled = true;
        dirSun.castShadow = true;
        lanternLight.castShadow = currentSettings.lanternOn;
        
        // Dynamic map resolution shifts
        const targetRes = shadowSetting === 'high' ? 1024 : shadowSetting === 'medium' ? 512 : 256;
        if (dirSun.shadow.mapSize.width !== targetRes) {
          dirSun.shadow.mapSize.set(targetRes, targetRes);
          if (dirSun.shadow.map) {
            dirSun.shadow.map.dispose();
            dirSun.shadow.map = null; // Rebuild inner map
          }
        }
      }

      // Toggle dynamic lights
      lanternLight.intensity = currentSettings.lanternOn ? 3.0 : 0.0;
      lantern.material.emissiveIntensity = currentSettings.lanternOn ? 2.5 : 0.0;

      // Update window illumination states
      const activeWindowMaterial = currentSettings.houseLightsOn ? windowMatOn : windowMatOff;
      if (winFront.material !== activeWindowMaterial) {
        winFront.material = activeWindowMaterial;
        win2ndLeft.material = activeWindowMaterial;
        win2ndRight.material = activeWindowMaterial;
        winLeft.material = activeWindowMaterial;
        winRight.material = activeWindowMaterial;
      }
      if (currentSettings.houseLightsOn) {
        const windowFlicker = 0.85 + Math.sin(time * 0.008) * 0.1 + Math.cos(time * 0.015) * 0.05;
        frontWindowLight.intensity = 2.2 * windowFlicker;
        windowMatOn.emissiveIntensity = 1.45 * windowFlicker;
      } else {
        frontWindowLight.intensity = 0.0;
      }

      // Update flashlight state
      if (currentSettings.flashlightOn && (currentSettings.cameraMode === 'firstperson' || currentSettings.cameraMode === 'fly')) {
        const isNeonLight = unlockedItemsRef.current.includes('neon_flashlight');
        if (isNeonLight) {
          flashlight.color.set('#00ffbb'); // neon blue-green
          flashlight.intensity = 5.0;
        } else {
          flashlight.color.set('#ffffff');
          flashlight.intensity = 3.5;
        }
      } else {
        flashlight.intensity = 0.0;
      }

      // 2. LEVEL OF DETAIL (LOD) INSTANCED CALCULATOR
      // Based on real-time distance calculations from active kamera position
      // Triggers drawing tree elements either as High quality models or 2D bills
      const density = currentSettings.treeDensity;
      const lodCutoff = currentSettings.lodDistance;

      // Sync the wind gust intensity from the audio helper
      gustIntensity.current = AmbientAudio.windGustIntensity;

      const camLocation = camera.position;
      const scaleScale = new THREE.Vector3();
      const mTransform = new THREE.Matrix4();

      const timeSec = time / 1000;
      const baseSwaySpeed = 0.45;
      const gustSwaySpeedFactor = 1.0 + gustIntensity.current * 0.4;
      const totalSwaySpeed = baseSwaySpeed * gustSwaySpeedFactor;
      
      const baseSwayAmp = 0.005;
      const gustSwayAmpFactor = 1.0 + gustIntensity.current * 1.5;

      for (let i = 0; i < maxCapacity; i++) {
        if (i >= density) {
          // Hide unused overflow entities by scaling down instances to zero
          mTransform.makeScale(0, 0, 0);
          instancedTrunks.setMatrixAt(i, mTransform);
          instancedFoliage.setMatrixAt(i, mTransform);
          instancedBillboards.setMatrixAt(i, mTransform);
          continue;
        }

        const treePosData = treePositions[i];
        const distToCam = Math.sqrt(
          Math.pow(treePosData.x - camLocation.x, 2) + Math.pow(treePosData.z - camLocation.z, 2)
        );

        // Individual phase based on coordinates avoids synchronized cloning motion
        const treePhase = treePosData.x * 0.14 + treePosData.z * 0.09;
        const totalSwayAmpX = (baseSwayAmp + Math.sin(timeSec * 0.51 + treePhase * 2.3) * 0.004) * gustSwayAmpFactor;
        const totalSwayAmpZ = (baseSwayAmp + Math.cos(timeSec * 0.63 + treePhase * 1.9) * 0.004) * gustSwayAmpFactor;

        // Dynamic sway tilts matching wind speed vector oscillations
        const swayAngleX = Math.sin(timeSec * totalSwaySpeed + treePhase) * totalSwayAmpX;
        const swayAngleZ = Math.cos(timeSec * (totalSwaySpeed * 0.96) + treePhase * 1.4) * totalSwayAmpZ;

        dummy.position.set(treePosData.x, PhysicsSim.getTerrainHeight(treePosData.x, treePosData.z), treePosData.z);

        if (distToCam < lodCutoff) {
          // Render as High Poly 3D Mesh
          dummy.rotation.set(swayAngleX, treePosData.rotation, swayAngleZ);
          dummy.scale.set(treePosData.scale, treePosData.scale, treePosData.scale);
          dummy.updateMatrix();
          instancedTrunks.setMatrixAt(i, dummy.matrix);
          instancedFoliage.setMatrixAt(i, dummy.matrix);

          // Hide corresponding billboard representation
          mTransform.makeScale(0, 0, 0);
          instancedBillboards.setMatrixAt(i, mTransform);
        } else {
          // Render as highly optimized 2D crossed planes billboard instead
          dummy.scale.set(treePosData.scale, treePosData.scale, treePosData.scale);
          
          // BILLBOARD LOOK AT CAMERA BEHAVIOR WITH CORRESPONDING SWAY BENDS
          const angleToCam = Math.atan2(camLocation.x - treePosData.x, camLocation.z - treePosData.z);
          dummy.rotation.set(swayAngleX, angleToCam, swayAngleZ);
          dummy.updateMatrix();
          instancedBillboards.setMatrixAt(i, dummy.matrix);

          // Hide corresponding detailed 3D polygons
          mTransform.makeScale(0, 0, 0);
          instancedTrunks.setMatrixAt(i, mTransform);
          instancedFoliage.setMatrixAt(i, mTransform);
        }
      }

      instancedTrunks.instanceMatrix.needsUpdate = true;
      instancedFoliage.instanceMatrix.needsUpdate = true;
      instancedBillboards.instanceMatrix.needsUpdate = true;

      // 3. COLLIDERS WIREFRAMES DEBUG SWITCH
      if (currentSettings.showColliders) {
        if (!debugHouseCollider) {
          const dbcGeo = new THREE.BoxGeometry(
            housePhysicsBox.maxX - housePhysicsBox.minX,
            housePhysicsBox.maxY - housePhysicsBox.minY,
            housePhysicsBox.maxZ - housePhysicsBox.minZ
          );
          debugHouseCollider = new THREE.Mesh(dbcGeo, colliderMaterial);
          debugHouseCollider.position.set(
            (housePhysicsBox.maxX + housePhysicsBox.minX) / 2,
            (housePhysicsBox.maxY + housePhysicsBox.minY) / 2,
            (housePhysicsBox.maxZ + housePhysicsBox.minZ) / 2
          );
          scene.add(debugHouseCollider);
        }
        if (!debugTreeColliders) {
          debugTreeColliders = new THREE.Group();
          treeObstacles.forEach(tree => {
            const dtGeo = new THREE.CylinderGeometry(tree.radius, tree.radius, 10, 6);
            const dtMesh = new THREE.Mesh(dtGeo, colliderMaterial);
            dtMesh.position.set(tree.x, 5, tree.z);
            debugTreeColliders!.add(dtMesh);
          });
          scene.add(debugTreeColliders);
        }
      } else {
        if (debugHouseCollider) {
          scene.remove(debugHouseCollider);
          debugHouseCollider = null;
        }
        if (debugTreeColliders) {
          scene.remove(debugTreeColliders);
          debugTreeColliders = null;
        }
      }

      // 4. ANIMATE WIND VEGETATION AND AUTUMN LEAF EMBERS
      const windAnim = time * 0.001 * currentSettings.windSpeed;
      
      // Animate floating leaves drifting down and blown by sunset wind (with organic leaf sway)
      windLeaves.forEach(leaf => {
        const swayX = Math.sin(timeSec * 4.0 + leaf.mesh.position.y) * 0.45;
        const swayZ = Math.cos(timeSec * 3.5 + leaf.mesh.position.y) * 0.45;

        leaf.mesh.position.x += (leaf.vx + swayX) * dt;
        leaf.mesh.position.y += leaf.vy * dt;
        leaf.mesh.position.z += (leaf.vz + swayZ) * dt;

        // Apply rotational wiggle
        leaf.mesh.rotation.x += (leaf.rotX + swayX) * dt;
        leaf.mesh.rotation.y += leaf.rotY * dt;
        leaf.mesh.rotation.z += swayZ * dt;

        // Reset if leaf lands on ground or travels out of arena boundaries
        const leafTerrainH = PhysicsSim.getTerrainHeight(leaf.mesh.position.x, leaf.mesh.position.z);
        if (
          leaf.mesh.position.y < leafTerrainH ||
          leaf.mesh.position.x < -30 || leaf.mesh.position.x > 30 ||
          leaf.mesh.position.z < -30 || leaf.mesh.position.z > 30
        ) {
          leaf.mesh.position.set(
            (Math.random() - 0.5) * 60 + 10, // bias upwind
            10 + Math.random() * 8,
            (Math.random() - 0.5) * 60
          );
        }
      });

      // Animate flowing river water surface
      if (waterMesh) {
        waterMesh.position.y = -0.80 + Math.sin(time * 0.0015) * 0.012;
      }

      // Animate splash particles
      splashParticles.forEach(sp => {
        if (!sp.active) return;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.vy -= 9.8 * dt; // gravity
        sp.age += dt;

        if (sp.age > 0.8) {
          sp.active = false;
          sp.mesh.position.set(0, -20, 0);
        }
      });

      // Monolith visibility and glow
      const hasMonolith = unlockedItemsRef.current.includes('garden_monolith');
      monolithMesh.visible = hasMonolith;
      if (hasMonolith) {
        const glowFreq = time * 0.003;
        const glow = 0.5 + Math.sin(glowFreq) * 0.4 + Math.cos(glowFreq * 0.7) * 0.1;
        monoMat.emissive.set('#00ddff');
        monoMat.emissiveIntensity = glow * 1.5;
        monolithLight.intensity = glow * 2.5;
      } else {
        monolithLight.intensity = 0.0;
      }

      // Animate chimney smoke and spark particles
      const isMagicFire = unlockedItemsRef.current.includes('magic_fire');
      particles.forEach(p => {
        p.mesh.position.y += p.speed * dt * 2.5;
        // drift under wind gusts
        p.mesh.position.x += Math.sin(time * 0.002 + p.xOff) * dt * 0.5 - 0.2 * dt;
        p.mesh.position.z += p.zOff * dt;

        p.age += dt;
        if (p.age > 4.0) {
          p.age = 0;
          p.mesh.position.set(2.0, houseHeight + chimH + 0.6, -4.5);
        }
        p.mesh.scale.setScalar(1.0 + p.age * 0.8);

        const pMat = p.mesh.material as THREE.MeshBasicMaterial;
        if (isMagicFire) {
          pMat.color.set('#00bfff'); // Sky blue/cyan magic smoke
          pMat.opacity = 0.45;
        } else {
          pMat.color.set('#cca06e');
          pMat.opacity = 0.35;
        }
      });

      // Animate chimney sparks
      sparks.forEach(s => {
        s.mesh.position.y += s.speed * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.z += s.vz * dt;
        s.age += dt;

        const sMat = s.mesh.material as THREE.MeshBasicMaterial;
        if (isMagicFire) {
          sMat.color.set('#00f5ff'); // magic cyan spark
        } else {
          sMat.color.set('#ff7700');
        }

        if (s.age > 2.0) {
          s.age = 0;
          s.mesh.position.set(2.0, houseHeight + chimH + 0.65, -4.5);
          s.vx = (Math.random() - 0.5) * 0.8;
          s.vz = (Math.random() - 0.5) * 0.8;
        }
      });

      // --- 4.5 ANIMATE FLOWERS AND BUTTERFLIES (PARADISE ELEMENTS) ---
      const flowerSwaySpeed = baseSwaySpeed * 2.1 * gustSwaySpeedFactor;
      const flowerSwayAmp = 0.038 * gustSwayAmpFactor;

      for (let i = 0; i < flowerPositions.length; i++) {
        const flower = flowerPositions[i];
        const flowerPhase = flower.x * 0.22 + flower.z * 0.18;
        const fSwayAngleX = Math.sin(timeSec * flowerSwaySpeed + flowerPhase) * flowerSwayAmp * flower.scale;
        const fSwayAngleZ = Math.cos(timeSec * (flowerSwaySpeed * 0.94) + flowerPhase * 1.45) * flowerSwayAmp * flower.scale;

        // Foliage interaction logic for flowers (within 1m horizontal radius of character)
        const dx = flower.x - camLocation.x;
        const dz = flower.z - camLocation.z;
        const distSq = dx * dx + dz * dz;
        const maxDist = 1.0; // 1-meter interaction radius
        
        let flowerInteractRotX = 0;
        let flowerInteractRotZ = 0;

        if (distSq < maxDist * maxDist) {
          const dist = Math.sqrt(distSq);
          const factor = 1.0 - (dist / maxDist);
          const dirX = dx / (dist || 0.001);
          const dirZ = dz / (dist || 0.001);
          const bendAngle = factor * 0.52; // bend up to ~30 degrees away
          flowerInteractRotX = dirZ * bendAngle;
          flowerInteractRotZ = -dirX * bendAngle;
        }

        dummy.position.set(flower.x, PhysicsSim.getTerrainHeight(flower.x, flower.z) - 0.015, flower.z);
        dummy.rotation.set(fSwayAngleX + flowerInteractRotX, flower.rotation, fSwayAngleZ + flowerInteractRotZ);
        dummy.scale.set(flower.scale, flower.scale, flower.scale);
        dummy.updateMatrix();

        instancedStems.setMatrixAt(i, dummy.matrix);
        instancedBlossoms.setMatrixAt(i, dummy.matrix);
      }
      instancedStems.instanceMatrix.needsUpdate = true;
      instancedBlossoms.instanceMatrix.needsUpdate = true;

      // --- 4.6 ANIMATE LAWN GRASS AND INTERACTION ---
      const grassSwaySpeed = baseSwaySpeed * 2.5 * gustSwaySpeedFactor;
      const grassSwayAmp = 0.045 * gustSwayAmpFactor;

      for (let i = 0; i < grassPositions.length; i++) {
        const grass = grassPositions[i];
        const grassPhase = grass.x * 0.31 + grass.z * 0.27;
        const gSwayAngleX = Math.sin(timeSec * grassSwaySpeed + grassPhase) * grassSwayAmp * grass.scale;
        const gSwayAngleZ = Math.cos(timeSec * (grassSwaySpeed * 0.96) + grassPhase * 1.3) * grassSwayAmp * grass.scale;

        // Foliage interaction logic for grass (within 1m horizontal radius of character)
        const dx = grass.x - camLocation.x;
        const dz = grass.z - camLocation.z;
        const distSq = dx * dx + dz * dz;
        const maxDist = 1.0; // 1-meter radius
        
        let grassInteractRotX = 0;
        let grassInteractRotZ = 0;

        if (distSq < maxDist * maxDist) {
          const dist = Math.sqrt(distSq);
          const factor = 1.0 - (dist / maxDist);
          const dirX = dx / (dist || 0.001);
          const dirZ = dz / (dist || 0.001);
          const bendAngle = factor * 0.65; // flexible grass bends slightly deeper
          grassInteractRotX = dirZ * bendAngle;
          grassInteractRotZ = -dirX * bendAngle;
        }

        dummy.position.set(grass.x, PhysicsSim.getTerrainHeight(grass.x, grass.z) - 0.01, grass.z);
        dummy.rotation.set(gSwayAngleX + grassInteractRotX, grass.rotation, gSwayAngleZ + grassInteractRotZ);
        dummy.scale.set(grass.scale, grass.scale, grass.scale);
        dummy.updateMatrix();

        instancedGrass.setMatrixAt(i, dummy.matrix);
      }
      instancedGrass.instanceMatrix.needsUpdate = true;

      // --- 4.7 ANIMATE AND COLLECT GROUND LEAVES ---
      let leavesMatrixNeedsUpdate = false;
      for (let i = 0; i < groundLeavesPositions.length; i++) {
        const leaf = groundLeavesPositions[i];
        if (leaf.collected) continue;

        const dx = leaf.x - camLocation.x;
        const dz = leaf.z - camLocation.z;
        const distSq = dx * dx + dz * dz;

        // 1-meter horizontal collection radius
        const collectionRadius = 1.0;

        if (distSq < collectionRadius * collectionRadius) {
          leaf.collected = true;
          leavesMatrixNeedsUpdate = true;

          // Scale to zero and bury 20m deep to hide visually
          dummy.position.set(leaf.x, -20.0, leaf.z);
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          instancedGroundLeaves.setMatrixAt(i, dummy.matrix);

          AmbientAudio.playCollectLeaf();
          setScore(s => {
            const nextScore = s + 1;
            if (nextScore >= 15 && !completedQuestsRef.current.includes('leaves')) {
              setCompletedQuests(prev => [...prev, 'leaves']);
              setPoints(pts => pts + 40);
              setToast("🎉 ¡Misión Completada! Colector de Hojas (+40 Puntos)");
              AmbientAudio.playQuestSuccess();
            }
            if (nextScore === groundLeavesPositions.length) {
              setHasWon(true);
            }
            return nextScore;
          });
        } else {
          // If the leaf is not yet collected, it bends away slightly when the camera/player is close (within 1.6 meters)
          const maxLeafDist = 1.6;
          if (distSq < maxLeafDist * maxLeafDist) {
            const dist = Math.sqrt(distSq);
            const factor = 1.0 - (dist / maxLeafDist);
            const dirX = dx / (dist || 0.001);
            const dirZ = dz / (dist || 0.001);
            const bendAngle = factor * 0.42; // bend slightly away

            const terrainH = PhysicsSim.getTerrainHeight(leaf.x, leaf.z);
            dummy.position.set(leaf.x, terrainH + 0.012, leaf.z);
            dummy.rotation.set(
              0.06 * (Math.random() - 0.5) + dirZ * bendAngle, 
              leaf.rotation, 
              0.06 * (Math.random() - 0.5) - dirX * bendAngle
            );
            dummy.scale.set(leaf.scale, leaf.scale, leaf.scale);
            dummy.updateMatrix();
            instancedGroundLeaves.setMatrixAt(i, dummy.matrix);
            leavesMatrixNeedsUpdate = true;
          }
        }
      }

      if (leavesMatrixNeedsUpdate) {
        instancedGroundLeaves.instanceMatrix.needsUpdate = true;
      }

      // Animate butterflies flutter and hover curves
      const hasExtraButterflies = unlockedItemsRef.current.includes('more_butterflies');
      const activeButterfliesCount = hasExtraButterflies ? 20 : 10;
      butterflies.forEach((b, idx) => {
        if (idx >= activeButterfliesCount) {
          b.group.visible = false;
          return;
        }
        b.group.visible = true;

        b.angle += dt * b.speed;

        // Wing flap
        const flap = Math.sin(time * b.wingSpeed * 0.05) * 0.95;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;

        // Flight trajectory path
        const targetX = b.baseX + Math.sin(b.angle) * b.radiusX;
        const targetZ = b.baseZ + Math.cos(b.angle * 0.72) * b.radiusZ;
        const targetY = PhysicsSim.getTerrainHeight(targetX, targetZ) + b.heightOffset + Math.sin(timeSec * 3.2 + b.phase) * 0.38;

        // Face flight direction heading yaw lookat
        const dx = targetX - b.group.position.x;
        const dz = targetZ - b.group.position.z;
        const angleToFace = Math.atan2(dx, dz);
        b.group.rotation.y = angleToFace + Math.PI / 2;
        b.group.rotation.x = Math.sin(timeSec * 2.2) * 0.12;

        b.group.position.set(targetX, targetY, targetZ);
      });

      // 5. UPDATE DETAILED PHYSICS ENGINE STEP
      const stateObjects = physicsObjectsRef.current;
      const activeObstacles = [...treeObstacles];
      if (unlockedItemsRef.current.includes('garden_monolith')) {
        activeObstacles.push({ x: -3.0, z: -2.2, radius: 0.65 });
      }

      if (stateObjects.length > 0) {
        const solved = PhysicsSim.step(
          stateObjects,
          dt,
          currentSettings.gravity,
          currentSettings.bounciness,
          housePhysicsBox,
          activeObstacles
        );

        // Check if any object falls into the river water and trigger a splash
        solved.forEach(obj => {
          const isInRiver = obj.position[2] >= 2.3 && obj.position[2] <= 7.7;
          const isBelowWater = obj.position[1] - obj.radius <= -0.75;
          
          if (isInRiver && isBelowWater) {
            // Check if vertical velocity is moving downwards (meaning it just hit the water)
            if (obj.velocity[1] < -0.8) {
              triggerSplashEffect(obj.position[0], obj.position[2]);
              AmbientAudio.playWaterSplash();
              
              // Trigger Quest
              if (!completedQuestsRef.current.includes('water')) {
                setCompletedQuests(prev => [...prev, 'water']);
                setPoints(pts => pts + 30);
                setToast("🎉 ¡Misión Completada! ¡Al Agua Piedra! (+30 Puntos)");
                AmbientAudio.playQuestSuccess();
              }
            }
          }
        });

        // Map positions to visual WebGL meshes
        solved.forEach(obj => {
          let meshObj = dynamicMeshesMap[obj.id];
          if (!meshObj) {
            // Instantiate visual container mesh in Three Scene
            const geometry = obj.type === 'sphere' ? sphereGeo : cubeGeo;
            const mat = new THREE.MeshStandardMaterial({
              color: new THREE.Color(obj.color),
              roughness: 0.2,
              metalness: 0.8,
              emissive: new THREE.Color(obj.color).multiplyScalar(0.4), // glowing magic cores
            });
            meshObj = new THREE.Mesh(geometry, mat);
            meshObj.castShadow = true;
            meshObj.receiveShadow = true;
            scene.add(meshObj);
            dynamicMeshesMap[obj.id] = meshObj;
          }

          meshObj.scale.setScalar(obj.radius * 2);
          meshObj.position.set(obj.position[0], obj.position[1], obj.position[2]);
          
          if (obj.rotation) {
            meshObj.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
          }
        });

        // Delete visual meshes that are no longer present in states
        const currentIds = new Set(solved.map(o => o.id));
        Object.keys(dynamicMeshesMap).forEach(keyId => {
          if (!currentIds.has(keyId)) {
            scene.remove(dynamicMeshesMap[keyId]);
            delete dynamicMeshesMap[keyId];
          }
        });

        // Sync solved coordinates back up the thread
        setPhysicsObjects(solved);
      }

      // 6. MANAGE CAMERA ALGORITHMS (WALKING / FLYING / ORBITAL)
      if (currentSettings.cameraMode === 'firstperson' || currentSettings.cameraMode === 'fly') {
        // Run keyboard character simulator controls
        if (currentSettings.cameraMode === 'firstperson') {
          const walkingSpeed = 5.2; // 5.2 m/s comfortable walking speed
          const prevX = playerPos.current[0];
          const prevZ = playerPos.current[2];

          const nextPos = PhysicsSim.simulateWalker(
            playerPos.current,
            keysPressed.current,
            cameraRotation.current.yaw,
            dt,
            walkingSpeed,
            housePhysicsBox,
            activeObstacles
          );

          playerPos.current = nextPos;

          // Compute horizontal distance moved
          const dx = nextPos[0] - prevX;
          const dz = nextPos[2] - prevZ;
          const distMoved = Math.sqrt(dx * dx + dz * dz);

          if (distMoved > 0.005) {
            if (!isWalkingRef.current) {
              const isOnBridge = nextPos[0] >= -1.6 && nextPos[0] <= 1.6 && nextPos[2] >= 1.9 && nextPos[2] <= 8.1;
              AmbientAudio.playFootstep(isOnBridge);
              isWalkingRef.current = true;
              distanceWalkedRef.current = 0.0;
            } else {
              distanceWalkedRef.current += distMoved;
              // Take another step every 1.55 meters
              if (distanceWalkedRef.current >= 1.55) {
                const isOnBridge = nextPos[0] >= -1.6 && nextPos[0] <= 1.6 && nextPos[2] >= 1.9 && nextPos[2] <= 8.1;
                AmbientAudio.playFootstep(isOnBridge);
                distanceWalkedRef.current = 0.0;
              }
            }
          } else {
            isWalkingRef.current = false;
            distanceWalkedRef.current = 0.0;
          }
        } else {
          // Fly Camera (free-floating vertical axes)
          const flySpeed = 12.0;
          let fx = playerPos.current[0];
          let fy = playerPos.current[1];
          let fz = playerPos.current[2];

          const cosY = Math.cos(cameraRotation.current.yaw);
          const sinY = Math.sin(cameraRotation.current.yaw);

          if (keysPressed.current['w']) {
            fx += sinY * flySpeed * dt;
            fz += cosY * flySpeed * dt;
          }
          if (keysPressed.current['s']) {
            fx -= sinY * flySpeed * dt;
            fz -= cosY * flySpeed * dt;
          }
          if (keysPressed.current['a']) {
            fx += cosY * flySpeed * dt;
            fz -= sinY * flySpeed * dt;
          }
          if (keysPressed.current['d']) {
            fx -= cosY * flySpeed * dt;
            fz += sinY * flySpeed * dt;
          }
          if (keysPressed.current[' ']) fy += flySpeed * dt; // space key fly up
          if (keysPressed.current['shift']) fy -= flySpeed * dt; // shift key fly down

          // Clamp coordinates
          const maxBound = 45;
          const dist = Math.sqrt(fx * fx + fz * fz);
          if (dist > maxBound) {
            fx = (fx / dist) * maxBound;
            fz = (fz / dist) * maxBound;
          }
          fy = Math.max(1.0, Math.min(30.0, fy));

          playerPos.current = [fx, fy, fz];
        }

        // Apply virtual heading rotators to Camera
        camera.position.set(playerPos.current[0], playerPos.current[1], playerPos.current[2]);
        
        // Target calculation based on Yaw and Pitch look vectors
        const lookX = Math.sin(cameraRotation.current.yaw) * Math.cos(cameraRotation.current.pitch);
        const lookY = Math.sin(cameraRotation.current.pitch);
        const lookZ = Math.cos(cameraRotation.current.yaw) * Math.cos(cameraRotation.current.pitch);

        const lookTarget = new THREE.Vector3(
          camera.position.x + lookX,
          camera.position.y + lookY,
          camera.position.z + lookZ
        );
        camera.lookAt(lookTarget);

        // Flashlight look vector mapping
        flashlight.position.copy(camera.position);
        flashlight.target.position.copy(lookTarget);

      } else {
        // Orbital Camera View (rotating around rustic house at x=0, y=1, z=-4)
        const rotRadius = 18.0;
        const rotSpeed = 0.15; // Speed multiplier for smooth rotation drag controls
        
        const orbitTargetY = 1.6;
        const orbitTargetX = 0;
        const orbitTargetZ = -4.5;

        // Ensure keys don't float cam during orbiting
        keysPressed.current = {};

        // Calculate Orbit positioning based on current yaw/pitch settings
        const ox = orbitTargetX + rotRadius * Math.sin(cameraRotation.current.yaw) * Math.cos(cameraRotation.current.pitch);
        const oy = Math.max(1.5, orbitTargetY + rotRadius * Math.sin(cameraRotation.current.pitch));
        const oz = orbitTargetZ + rotRadius * Math.cos(cameraRotation.current.yaw) * Math.cos(cameraRotation.current.pitch);

        camera.position.set(ox, oy, oz);
        camera.lookAt(new THREE.Vector3(orbitTargetX, orbitTargetY, orbitTargetZ));
      }

      // QUEST TRACKING LOGIC
      // Quest 1: Explorer (accumulated distance >= 25m)
      if (!completedQuestsRef.current.includes('explorer')) {
        if (currentSettings.cameraMode === 'firstperson' || currentSettings.cameraMode === 'fly') {
          const dx = camera.position.x - lastCamPos.current.x;
          const dy = camera.position.y - lastCamPos.current.y;
          const dz = camera.position.z - lastCamPos.current.z;
          const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
          if (d > 0.001 && d < 5.0) { // filter teleport jumps
            accumDistance.current += d;
            setDistanceWalked(Math.round(accumDistance.current));
            if (accumDistance.current >= 25.0) {
              setCompletedQuests(prev => [...prev, 'explorer']);
              setPoints(pts => pts + 20);
              setToast("🎉 ¡Misión Completada! Explorador de Caminos (+20 Puntos)");
              AmbientAudio.playQuestSuccess();
            }
          }
        }
      }
      lastCamPos.current.copy(camera.position);

      // Quest 2: Cruzar el puente
      if (!completedQuestsRef.current.includes('bridge')) {
        const px = camera.position.x;
        const pz = camera.position.z;
        const isOnBridge = px >= -1.5 && px <= 1.5 && pz >= 2.0 && pz <= 8.0;
        if (isOnBridge && currentSettings.cameraMode === 'firstperson') {
          setCompletedQuests(prev => [...prev, 'bridge']);
          setPoints(pts => pts + 20);
          setToast("🎉 ¡Misión Completada! Cruzar el Río (+20 Puntos)");
          AmbientAudio.playQuestSuccess();
        }
      }

      // Quest 3: Huésped de la cabaña
      if (!completedQuestsRef.current.includes('cabin')) {
        const px = camera.position.x;
        const pz = camera.position.z;
        const distToDoor = Math.sqrt(Math.pow(px - 0.7, 2) + Math.pow(pz - (-1.65), 2));
        if (distToDoor < 2.5 && currentSettings.cameraMode === 'firstperson') {
          setCompletedQuests(prev => [...prev, 'cabin']);
          setPoints(pts => pts + 20);
          setToast("🎉 ¡Misión Completada! Huésped de la Cabaña (+20 Puntos)");
          AmbientAudio.playQuestSuccess();
        }
      }

      // Quest 6: Iluminar la noche
      if (!completedQuestsRef.current.includes('night_light')) {
        const isNight = activeHour >= 19.5 || activeHour <= 4.5;
        const isLightOn = currentSettings.flashlightOn || currentSettings.houseLightsOn || currentSettings.lanternOn;
        if (isNight && isLightOn) {
          setCompletedQuests(prev => [...prev, 'night_light']);
          setPoints(pts => pts + 15);
          setToast("🎉 ¡Misión Completada! Iluminar la Noche (+15 Puntos)");
          AmbientAudio.playQuestSuccess();
        }
      }

      // 7. WEBGX COMPOSE RENDER FRAME
      renderer.render(scene, camera);

      // 8. RECORD ANALYTICS STATS ON PERFORMANCE
      statsFrameCount++;
      if (time > statsTimer + 1000) {
        onStatsUpdate({
          fps: Math.round((statsFrameCount * 1000) / (time - statsTimer)),
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          texturesLoaded: Object.keys(TextureGenerator['cache']).length,
          instancedTrees: density,
          physicsBodies: stateObjects.length,
        });
        statsTimer = time;
        statsFrameCount = 0;
      }

      // Enqueue next repaint
      requestAnimationFrame(animate);
    };

    const animFrameId = requestAnimationFrame(animate);

    // --- INPUT TRIGGERS BINDING EVENTS ---
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = true;

      // Escape key exits custom fullscreen mode if document is not in native fullscreen
      if (e.key === 'Escape' && isFullscreenRef.current) {
        if (!document.fullscreenElement && !(document as any).webkitFullscreenElement && !(document as any).mozFullScreenElement && !(document as any).msFullscreenElement) {
          setIsFullscreen(false);
        }
      }

      // Prevent window scroll with arrows/space during simulation play
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current[key] = false;
    };

    // First person mouse looking trigger
    const handleMouseMove = (e: MouseEvent) => {
      // Rotate camera only if pointer is locked or in orbital click-drag mode
      const isFPV = settingsRef.current.cameraMode === 'firstperson' || settingsRef.current.cameraMode === 'fly';
      
      if (isFPV && !isLockedRef.current) return; // Ignore movement in FPV if not locked

      const sensitivity = 0.0022;
      cameraRotation.current.yaw += e.movementX * sensitivity;
      cameraRotation.current.pitch -= e.movementY * sensitivity;

      // Clamp vertical pitching to avoid flip-overs
      cameraRotation.current.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, cameraRotation.current.pitch));
    };

    // Backup drag rotate fallback for standard Orbital mouse rotation
    let isMouseDown = false;
    const handleMouseDown = () => {
      isMouseDown = true;
    };
    const handleMouseUp = () => {
      isMouseDown = false;
    };
    const handleDragMove = (e: MouseEvent) => {
      if (settingsRef.current.cameraMode === 'orbital' && isMouseDown) {
        const sensitivity = 0.004;
        cameraRotation.current.yaw += e.movementX * sensitivity;
        cameraRotation.current.pitch -= e.movementY * sensitivity;
        cameraRotation.current.pitch = Math.max(0.05, Math.min(Math.PI / 2.6, cameraRotation.current.pitch));
      }
    };

    // Pointer lock listener attachment to canvas
    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setIsLocked(locked);
      isLockedRef.current = locked;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('pointerlockchange', handlePointerLockChange);
    
    // Orbit camera click-and-drag bindings
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousemove', handleDragMove);

    // Dynamic resize handler
    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(element);

    // --- CLEANUP COMPONENT MOUNT RESYNC ---
    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousemove', handleDragMove);
      renderer.domElement.removeEventListener('click', handleThreeCanvasClick);
      resizeObserver.disconnect();
      
      if (element.contains(renderer.domElement)) {
        element.removeChild(renderer.domElement);
      }
      
      // Memory cleanup for GPU overheads
      groundGeo.dispose();
      groundMat.dispose();
      mainGeo.dispose();
      roofMaterial.dispose();
      wallMaterial.dispose();
      trunkGeo.dispose();
      foliageGeo.dispose();
      instBarkMat.dispose();
      instLeafMat.dispose();
      billboardGeo.dispose();
      lodBillboardsMat.dispose();
      windLeafGeo.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
      monoGeo.dispose();
      monoMat.dispose();
      sphereGeo.dispose();
      cubeGeo.dispose();
      doorGeo.dispose();
      doorMat.dispose();
      windowG.dispose();
      windowMatOn.dispose();
      windowMatOff.dispose();
      postGeo.dispose();
      postMat.dispose();

      // Dispose custom bridge/river resources
      waterGeo.dispose();
      waterMat.dispose();
      pierGeo.dispose();
      bridgeWoodMat.dispose();
      plankGeo.dispose();
      supportGeo.dispose();
      bridgePostGeo.dispose();
      bridgeSegmentGeos.forEach(g => g.dispose());

      lanternGeo.dispose();
      lanternMat.dispose();

      // Dispose flower paradise and butterfly resources
      stemGeo.dispose();
      stemMat.dispose();
      blossomGeo.dispose();
      blossomMat.dispose();
      wingGeo.dispose();
      bodyGeo.dispose();
      bMatsList.forEach(m => m.dispose());

      // Dispose lawn grass resources
      grassBladeGeo.dispose();
      grassMat.dispose();

      // Dispose collectible ground leaves resources
      leafGeo.dispose();
      leafMat.dispose();

      renderer.dispose();
    };
  }, [treePositions]); // Avoid rebuilds of static positions

  return (
    <div 
      ref={mountRef} 
      className={isFullscreen 
        ? "fixed inset-0 z-[100] w-screen h-screen rounded-none shadow-none border-none bg-black"
        : "relative w-full h-[530px] rounded-2xl overflow-hidden shadow-2xl border border-amber-950/25 bg-amber-950/15"
      }
    >
      
      {/* Toast Notification Alert */}
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[150] px-4 py-2.5 rounded-xl bg-stone-900/90 text-amber-200 border-2 border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.25)] backdrop-blur-md font-mono text-[10px] font-extrabold text-center tracking-wider select-none">
          {toast}
        </div>
      )}

      {/* Dynamic Leaf Collection HUD Overlay */}
      <div id="leaf-collection-hud" className="absolute top-4 left-4 z-[110] p-2.5 sm:p-3 rounded-xl bg-stone-950/85 text-white border border-amber-500/25 shadow-lg backdrop-blur-md flex flex-col gap-1.5 font-mono max-w-[240px] sm:max-w-xs transition-transform hover:scale-[1.02]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-950/50 border border-amber-500/35 flex items-center justify-center animate-pulse">
            <span className="text-lg">🍁</span>
          </div>
          <div>
            <span className="text-[9px] uppercase font-bold text-amber-400/80 tracking-wider block">Hojas de Otoño</span>
            <div className="text-xs font-bold leading-none mt-0.5 whitespace-nowrap">
              <span className="text-lg text-amber-300 font-sans font-extrabold tracking-tight">{score}</span>
              <span className="text-stone-500 mx-1">/</span>
              <span className="text-stone-400">{groundLeavesPositions.length}</span>
              <span className="text-[10px] text-stone-500 font-normal ml-1.5">colectadas</span>
            </div>
          </div>
        </div>

        {hasWon ? (
          <div className="border-t border-stone-800/80 pt-2 flex flex-col gap-1.5 text-[10px] text-green-400 font-semibold animate-fade-in">
            <p className="leading-snug">🎉 ¡Éxito! Colectaste todas las hojas de otoño.</p>
            <button
              onClick={handleResetLeaves}
              className="w-full text-center py-1 bg-green-950/40 hover:bg-green-900/50 active:bg-green-950/80 border border-green-500/30 hover:border-green-400 rounded text-[9px] text-green-300 hover:text-white font-extrabold uppercase transition-all tracking-wider cursor-pointer"
            >
              Reiniciar Hojas
            </button>
          </div>
        ) : (
          <div className="border-t border-stone-800/80 pt-1.5 flex items-center justify-between gap-2 text-[9px] text-stone-400">
            <span className="leading-none text-[8.5px]">💡 Camina cerca o fíjate un clic</span>
            {score > 0 && (
              <button
                onClick={handleResetLeaves}
                className="px-1.5 py-0.5 bg-stone-900 hover:bg-stone-800 active:bg-stone-950 border border-stone-850 hover:border-amber-600/30 rounded text-[8px] text-stone-300 hover:text-amber-300 font-bold uppercase transition-all tracking-wider cursor-pointer select-none"
              >
                Resetear
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quest HUD Tracker Panel */}
      <div className="absolute top-[80px] left-4 z-[110] font-mono text-white flex flex-col gap-1 max-w-[200px] sm:max-w-[240px] transition-all duration-300">
        <button
          onClick={() => {
            setIsQuestsOpen(!isQuestsOpen);
            setIsShopOpen(false);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-stone-950/85 hover:bg-[#141414] border border-amber-500/20 hover:border-amber-500/40 shadow-md flex items-center justify-between gap-3 text-[9px] font-bold uppercase tracking-wider cursor-pointer select-none text-left"
        >
          <span>📜 Misiones ({completedQuests.length}/{QUESTS.length})</span>
          <span className="text-[7.5px] text-stone-500">{isQuestsOpen ? '▲' : '▼'}</span>
        </button>

        {isQuestsOpen && (
          <div className="p-2.5 rounded-xl bg-stone-950/90 border border-stone-800/80 shadow-xl backdrop-blur-md flex flex-col gap-1.5 max-h-[300px] overflow-y-auto text-[9px] leading-snug w-[200px] sm:w-[230px]">
            {QUESTS.map(q => {
              const done = completedQuests.includes(q.id);
              return (
                <div key={q.id} className={`flex items-start gap-1.5 border-b border-stone-900 pb-1 last:border-b-0 last:pb-0 ${done ? 'opacity-40 line-through text-stone-500' : 'text-stone-300'}`}>
                  <span className="text-amber-500 shrink-0">{done ? '✅' : '⏳'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-extrabold flex items-center justify-between gap-1 text-[9.5px]">
                      <span className="truncate">{q.name}</span>
                      <span className="text-amber-400 font-black shrink-0">+{q.points}p</span>
                    </div>
                    <p className="text-[8px] text-stone-400 mt-0.5 font-normal leading-normal">{q.desc}</p>
                    {q.id === 'explorer' && !done && (
                      <div className="mt-1.5 w-full bg-stone-900 h-1 rounded overflow-hidden">
                        <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${Math.min(100, (distanceWalked / 25) * 100)}%` }} />
                        <span className="text-[7.5px] text-stone-500 mt-0.5 block">{distanceWalked}/25 m</span>
                      </div>
                    )}
                    {q.id === 'leaves' && !done && (
                      <div className="mt-1.5 w-full bg-stone-900 h-1 rounded overflow-hidden">
                        <div className="bg-amber-500 h-full transition-all duration-355" style={{ width: `${Math.min(100, (score / 15) * 100)}%` }} />
                        <span className="text-[7.5px] text-stone-500 mt-0.5 block">{score}/15 hojas</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Shop HUD Panel */}
      <div className="absolute top-[55px] right-4 z-[110] font-mono text-white flex flex-col gap-1 items-end max-w-[200px] sm:max-w-[240px] transition-all duration-300">
        <button
          onClick={() => {
            setIsShopOpen(!isShopOpen);
            setIsQuestsOpen(false);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-stone-950/85 hover:bg-[#141414] border border-amber-500/20 hover:border-amber-500/40 shadow-md flex items-center justify-between gap-3 text-[9px] font-bold uppercase tracking-wider cursor-pointer select-none text-left"
        >
          <span>🛒 Tienda</span>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[8.5px] font-black">{points} Pts</span>
            <span className="text-[7.5px] text-stone-500">{isShopOpen ? '▲' : '▼'}</span>
          </div>
        </button>

        {isShopOpen && (
          <div className="p-2.5 rounded-xl bg-stone-950/90 border border-stone-800/80 shadow-xl backdrop-blur-md flex flex-col gap-1.5 text-[9px] w-[180px] sm:w-[220px]">
            <p className="text-[8px] text-stone-500 text-center border-b border-stone-900 pb-1 font-bold">INTERCAMBIA PUNTOS</p>
            {SHOP_ITEMS.map(item => {
              const bought = unlockedItems.includes(item.id);
              const canBuy = points >= item.cost;
              
              const handleBuy = () => {
                if (bought || !canBuy) return;
                setPoints(pts => pts - item.cost);
                setUnlockedItems(prev => [...prev, item.id]);
                setToast(`🛒 Desbloqueado: ${item.name}`);
                AmbientAudio.playShopPurchase();
              };

              return (
                <div key={item.id} className="flex flex-col gap-0.5 border-b border-stone-900 pb-1 last:border-b-0 last:pb-0 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[9px] text-stone-200">{item.name}</span>
                    <span className="text-amber-400 font-bold shrink-0">{item.cost} p</span>
                  </div>
                  <p className="text-[7.5px] text-stone-400 font-normal leading-normal">{item.desc}</p>
                  <button
                    onClick={handleBuy}
                    disabled={bought || !canBuy}
                    className={`mt-1 w-full text-center py-0.5 rounded text-[8px] font-extrabold uppercase transition-all tracking-wider cursor-pointer ${
                      bought
                        ? 'bg-stone-800 text-stone-500 border border-stone-750 cursor-default'
                        : canBuy
                        ? 'bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-stone-950 border border-amber-500'
                        : 'bg-stone-900 text-stone-600 border border-stone-850 cursor-not-allowed'
                    }`}
                  >
                    {bought ? 'Adquirido' : canBuy ? 'Comprar' : 'Faltan Puntos'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Option Overlay */}
      <button
        id="btn-toggle-fullscreen"
        onClick={toggleFullscreen}
        className="absolute top-4 right-4 z-[110] p-2 sm:p-2.5 rounded-xl bg-stone-950/80 hover:bg-[#141414] text-amber-250 hover:text-white border border-amber-500/20 hover:border-amber-500/40 shadow-lg backdrop-blur-md transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:scale-105 active:scale-95"
        title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
      >
        {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold hidden sm:inline">
          {isFullscreen ? "Cerrar" : "Pantalla Completa"}
        </span>
      </button>
      {/* Dynamic First-Person Target Reticle Overlay */}
      {(settings.cameraMode === 'firstperson' || settings.cameraMode === 'fly') && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className={`relative flex items-center justify-center transition-all ${isLocked ? 'scale-100 opacity-80' : 'scale-90 opacity-40'}`}>
            <div className="w-1.5 h-1.5 bg-amber-200 rounded-full border border-stone-900 shadow" />
            <div className="absolute w-8 h-8 border border-dashed border-amber-400/40 rounded-full animate-spin-slow" />
          </div>
          
          {!isLocked && (
            <div className="absolute top-[58%] text-center px-4 py-2 bg-stone-950/85 text-xs text-amber-200 border border-amber-500/30 rounded-lg shadow-lg font-mono tracking-wider backdrop-blur-sm animate-pulse max-w-xs">
              MÁS CLIC PARA FIJAR RATÓN<br />
              <span className="text-[10px] text-stone-400">(Usa WASD para caminar, ESC para liberar cursor)</span>
            </div>
          )}
        </div>
      )}

      {/* Orbit Help Notification */}
      {settings.cameraMode === 'orbital' && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 pointer-events-none px-4 py-1.5 bg-stone-950/75 text-[10px] text-amber-300 font-mono rounded-full border border-amber-500/20 shadow-md backdrop-blur-sm">
          💡 ARRÁSTRAME PARA ROTAR LA CÁMARA ORBITAL
        </div>
      )}
    </div>
  );
};
