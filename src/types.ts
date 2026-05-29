export type CameraMode = 'orbital' | 'firstperson' | 'fly';

export type TimeOfDay = 'sunset' | 'noon' | 'night' | 'sunrise';

export interface PerformanceStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  texturesLoaded: number;
  instancedTrees: number;
  physicsBodies: number;
}

export interface SimulationSettings {
  timeOfDay: TimeOfDay;
  cameraMode: CameraMode;
  shadowQuality: 'low' | 'medium' | 'high' | 'off';
  lodDistance: number; // Distance in units at which trees become billboards
  treeDensity: number; // Total number of trees in the forest
  onDemandTextures: boolean; // Dynamic loading of high-res textures
  ambientOcclusionIntensity: number; // Depth shadow scaling
  gravity: number; // gravity acceleration (m/s2)
  bounciness: number; // physics coefficient of restitution
  windSpeed: number; // vegetation swaying speed
  lanternOn: boolean;
  houseLightsOn: boolean;
  flashlightOn: boolean;
  showColliders: boolean;
  fogEnabled: boolean;
  fogDensity: number;
  audioMasterVolume: number;
  audioMusicVolume: number;
  audioWindVolume: number;
  audioFireVolume: number;
  audioBirdVolume: number;
  audioFootstepVolume: number;
  timeCycleEnabled: boolean;
  timeCycleSpeed: number;
  timeCycleProgress: number;
}

export interface PhysicsObject {
  id: string;
  type: 'sphere' | 'cube';
  position: [number, number, number];
  velocity: [number, number, number];
  radius: number;
  size?: [number, number, number];
  color: string;
  mass: number;
  angularVelocity?: [number, number, number];
  rotation?: [number, number, number];
}
