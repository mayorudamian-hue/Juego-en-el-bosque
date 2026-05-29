/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ThreeCanvas } from './components/ThreeCanvas';
import { ControlPanel } from './components/ControlPanel';
import { PhysicsObject, SimulationSettings, PerformanceStats } from './types';
import { Sparkles, HelpCircle, Gamepad2, Info, Compass } from 'lucide-react';

export default function App() {
  // 1. Centralized States mirroring visual configurations
  const [settings, setSettings] = useState<SimulationSettings>({
    timeOfDay: 'sunset',
    cameraMode: 'orbital',
    shadowQuality: 'high',
    lodDistance: 18, // Metres cutoff distance
    treeDensity: 150, // default trees
    onDemandTextures: true,
    ambientOcclusionIntensity: 0.6,
    gravity: -9.8, // Normal Earth Gravity
    bounciness: 0.6, // Restitution coefficient
    windSpeed: 2.0, // Mild foliage swaying speed
    lanternOn: true,
    houseLightsOn: true,
    flashlightOn: false,
    showColliders: false,
    fogEnabled: true,
    fogDensity: 0.022,
    audioMasterVolume: 0.5,
    audioMusicVolume: 0.55,
    audioWindVolume: 0.45,
    audioFireVolume: 0.4,
    audioBirdVolume: 0.5,
    audioFootstepVolume: 0.45,
    timeCycleEnabled: false,
    timeCycleSpeed: 1.0,
    timeCycleProgress: 18.0,
  });

  const [physicsObjects, setPhysicsObjects] = useState<PhysicsObject[]>([]);
  const [spawnQueue, setSpawnQueue] = useState<Array<'sphere' | 'cube'>>([]);
  const [explosionTrigger, setExplosionTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<'visualizer' | 'environment' | 'shading' | 'physics' | 'lod' | 'sound'>('visualizer');
  
  // Real-time calculated rendering statistics
  const [stats, setStats] = useState<PerformanceStats>({
    fps: 0,
    drawCalls: 0,
    triangles: 0,
    texturesLoaded: 0,
    instancedTrees: 0,
    physicsBodies: 0,
  });

  // Action cues from controller
  const handleSpawnPhysics = (type: 'sphere' | 'cube') => {
    setSpawnQueue(prev => [...prev, type]);
  };

  const handleClearPhysics = () => {
    setPhysicsObjects([]);
  };

  const handleExplosion = () => {
    setExplosionTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E0E0E0] flex flex-col selection:bg-blue-500/30 selection:text-blue-200">
      
      {/* Top CAD Navigation Bar */}
      <nav className="h-14 border-b border-[#2A2A2A] bg-[#141414] flex items-center justify-between px-6 shrink-0 font-mono text-xs">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="font-bold tracking-tighter text-sm uppercase text-white">Lumina 3D Engine</span>
          </div>
          <div className="h-4 w-[1px] bg-[#2A2A2A] hidden sm:block"></div>
          <div className="flex gap-4 sm:gap-6 font-semibold overflow-x-auto max-w-full py-1 scrollbar-none">
            {(['visualizer', 'environment', 'shading', 'physics', 'lod', 'sound'] as const).map((tab) => {
              const labels = {
                visualizer: 'Visualizador',
                environment: 'Entorno',
                shading: 'Sombreado',
                physics: 'Físicas',
                lod: 'LOD / Lotes',
                sound: 'Sonido',
              };
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  id={`nav-tab-${tab}`}
                  className={`cursor-pointer pb-1 sm:pb-2 pt-1 transition-all uppercase tracking-wider font-bold text-[10px] sm:text-xs whitespace-nowrap border-b-2 outline-none focus:outline-none ${
                    isActive
                      ? 'text-blue-450 border-blue-500 font-extrabold'
                      : 'text-stone-500 hover:text-stone-300 border-transparent'
                  }`}
                  onClick={() => setActiveTab(tab)}
                >
                  {labels[tab]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-2 py-1 bg-[#1A1A1A] border border-[#333] rounded text-[10px] text-gray-400 font-mono uppercase tracking-wider">
            PROJ: AUTUMN_FOREST_01
          </div>
        </div>
      </nav>

      {/* HEADER HERO SUBTITLE: Clean Info Panel */}
      <header className="py-6 px-6 max-w-7xl mx-auto w-full border-b border-[#2A2A2A] bg-stone-900/10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded bg-blue-950/40 text-blue-400 border border-blue-500/20 text-[10px] font-mono font-bold uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                RENDERIZADORES MULTILOTE ACTIVO
              </span>
              <span className="text-[10px] text-stone-500 font-mono">WEBGL 2.0 / THREE.JS</span>
            </div>
            
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              Bosque de Atardecer Dorado en 3D
            </h1>
            <p className="text-xs text-stone-400 mt-1 max-w-2xl leading-relaxed">
              Explora una cabaña forestal inspirada en óleo clásico. Cuenta con físicas AABB en tiempo real, iluminación dinámica e interactiva y un motor inteligente de optimización (LOD) mediante carga procedimental bajo demanda y agrupamiento por lotes.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 self-start md:self-auto font-mono text-[10px]">
            <div className="py-1 px-2.5 rounded bg-[#141414] border border-[#2A2A2A] flex items-center gap-1.5 shadow">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-stone-500">PROCESADO POR LOTES (INSTANCING):</span>
              <span className="text-blue-400 font-bold">ACTIVO</span>
            </div>
            <div className="py-1 px-2.5 rounded bg-[#141414] border border-[#2A2A2A] flex items-center gap-1.5 shadow">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span className="text-stone-500">FISICAS:</span>
              <span className="text-green-400 font-bold">AABB DINÁMICO</span>
            </div>
          </div>

        </div>
      </header>

      {/* CORE FRAMEWORK AREA */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-6 flex flex-col gap-6">
        
        {/* WebGL Virtual Stage */}
        <section className="relative rounded-2xl overflow-hidden border border-[#2A2A2A] bg-[#111]">
          <ThreeCanvas
            settings={settings}
            physicsObjects={physicsObjects}
            setPhysicsObjects={setPhysicsObjects}
            onStatsUpdate={setStats}
            spawnQueue={spawnQueue}
            clearSpawnQueue={() => setSpawnQueue([])}
            explosionTrigger={explosionTrigger}
            setSettings={setSettings}
          />
        </section>

        {/* Dashboard Control panel */}
        <section className="relative">
          <ControlPanel
            settings={settings}
            setSettings={setSettings}
            stats={stats}
            onSpawnPhysics={handleSpawnPhysics}
            onClearPhysics={handleClearPhysics}
            onExplosion={handleExplosion}
            activeTab={activeTab}
          />
        </section>

        {/* QUICK USER GUIDE: Floating Overlay Box */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 rounded-xl bg-[#141414] border border-[#2A2A2A] p-5">
          
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded bg-[#1F1F1F] flex items-center justify-center border border-[#2A2A2A] text-blue-400 shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-widest font-mono mb-1">Controles de PC</h3>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                En modo <b>Primera Persona o Vuelo</b>: pulsa sobre el lienzo para capturar el ratón. Usa las teclas <kbd className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono text-[9px] text-blue-400">W</kbd> <kbd className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono text-[9px] text-blue-400">A</kbd> <kbd className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono text-[9px] text-blue-400">S</kbd> <kbd className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono text-[9px] text-blue-400">D</kbd> para moverte y pulsa <kbd className="px-1.5 py-0.5 rounded bg-stone-950 border border-stone-800 font-mono text-[9px] text-blue-450">ESC</kbd> para liberar el cursor.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-10 h-10 rounded bg-[#1F1F1F] flex items-center justify-center border border-[#2A2A2A] text-blue-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-widest font-mono mb-1">Física Reactiva</h3>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                Añade <b>bolas de piedra o cajas de madera</b> a la escena. Estas rebotarán dinámicamente en el suelo ondulado del bosque, las paredes exteriores e incluso el tejado inclinado de la cabaña forestal.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-10 h-10 rounded bg-[#1F1F1F] flex items-center justify-center border border-[#2A2A2A] text-blue-400 shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-widest font-mono mb-1">Optimización Avanzada</h3>
              <p className="text-[11px] text-stone-400 leading-relaxed">
                Garantiza marcos fluidos mediante <b>InstancedMesh</b> (las geometrías se agrupan en llamadas masivas) y el sistema de <b>Nivelación de Detalle (LOD)</b> que cambia planos lejanos según la proximidad.
              </p>
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER: Credits and System Info */}
      <footer className="py-6 px-6 border-t border-[#2A2A2A] bg-[#141414] text-center text-[11px] text-stone-500 font-mono">
        <p>© {new Date().getFullYear()} LUMINA Engine & Google AI Studio - Vista de Renderizado Minimalista</p>
        <p className="text-[9px] mt-1 text-stone-600 uppercase tracking-widest">TEXTURAS PROCEDIMENTALES ALTA FIDELIDAD • OPTIMIZACIÓN POR LOTES ACTIVA</p>
      </footer>

    </div>
  );
}
