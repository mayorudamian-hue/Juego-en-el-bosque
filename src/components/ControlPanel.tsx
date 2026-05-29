import React from 'react';
import { CameraMode, PerformanceStats, SimulationSettings, TimeOfDay } from '../types';
import { 
  Sun, 
  Sunset, 
  Moon, 
  Compass, 
  Zap, 
  Trash2, 
  Eye, 
  Video, 
  Wind, 
  Sparkles, 
  Box, 
  Gauge,
  Lightbulb,
  Volume2,
  CloudFog,
  Music,
  Flame,
  VolumeX,
  Clock,
} from 'lucide-react';
import { AmbientAudio } from '../helpers/audio';
import { AudioVisualizer } from './AudioVisualizer';

interface ControlPanelProps {
  settings: SimulationSettings;
  setSettings: React.Dispatch<React.SetStateAction<SimulationSettings>>;
  stats: PerformanceStats;
  onSpawnPhysics: (type: 'sphere' | 'cube') => void;
  onClearPhysics: () => void;
  onExplosion: () => void;
  activeTab: 'visualizer' | 'environment' | 'shading' | 'physics' | 'lod' | 'sound';
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  setSettings,
  stats,
  onSpawnPhysics,
  onClearPhysics,
  onExplosion,
  activeTab,
}) => {
  const [audioActive, setAudioActive] = React.useState(AmbientAudio.isAudioActive());

  const toggleAudio = () => {
    if (AmbientAudio.isAudioActive()) {
      AmbientAudio.stop();
      setAudioActive(false);
    } else {
      AmbientAudio.start();
      setAudioActive(true);
    }
  };
  const updateSetting = <K extends keyof SimulationSettings>(key: K, value: SimulationSettings[K]) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const times: Array<{ value: TimeOfDay; label: string; icon: React.ReactNode; desc: string }> = [
    { value: 'sunset', label: 'Sunset', icon: <Sunset className="w-4 h-4 text-blue-400" />, desc: 'Luz dorada baja' },
    { value: 'noon', label: 'Noon', icon: <Sun className="w-4 h-4 text-blue-400" />, desc: 'Claridad solar directa' },
    { value: 'night', label: 'Night', icon: <Moon className="w-4 h-4 text-blue-400" />, desc: 'Penumbra nocturna' },
    { value: 'sunrise', label: 'Sunrise', icon: <Compass className="w-4 h-4 text-blue-400" />, desc: 'Follaje en amanecer' },
  ];

  const cameras: Array<{ value: CameraMode; label: string; desc: string }> = [
    { value: 'orbital', label: 'Orbital 360°', desc: 'Arrastre para mover órbita' },
    { value: 'firstperson', label: 'Primera Persona', desc: 'Interactúa con teclado WASD' },
    { value: 'fly', label: 'Cámara Voladora', desc: 'Navegación aérea libre' },
  ];

  const formatTime = (progress: number) => {
    const hours = Math.floor(progress);
    const minutes = Math.floor((progress % 1) * 60).toString().padStart(2, '0');
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    return `${displayHours}:${minutes} ${period} (${hours.toString().padStart(2, '0')}:${minutes})`;
  };

  return (
    <div className="w-full font-sans transition-all duration-300">
      
      {/* Dynamic Tab Inspector Content Layout */}
      {activeTab === 'environment' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Module 1: Lighting & Atmosphere */}
          <div className="md:col-span-8 p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl">
            <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
              <Lightbulb className="w-4 h-4 text-blue-500" />
              Iluminación Dinámica e Intervalos del Día (Entorno)
            </h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {times.map(t => {
                const active = settings.timeOfDay === t.value;
                return (
                  <button
                    key={t.value}
                    id={`btn-tod-${t.value}`}
                    onClick={() => updateSetting('timeOfDay', t.value)}
                    className={`p-3 rounded flex flex-col items-center justify-center text-center gap-1.5 transition-all outline-none border cursor-pointer ${
                      active 
                        ? 'bg-blue-900/10 border-blue-500 text-blue-400 font-bold' 
                        : 'bg-[#141414] border-[#2A2A2A] text-gray-400 hover:text-white hover:border-[#444]'
                    }`}
                  >
                    {t.icon}
                    <span className="text-xs">{t.label}</span>
                    <span className="text-[9px] opacity-70 font-mono uppercase">{t.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Ciclo de Tiempo Automático */}
            <div className="mt-5 p-4 rounded-lg bg-[#141414] border border-[#232323]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-2.5 border-b border-[#222]">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <div>
                    <span className="text-xs font-mono text-gray-200 font-bold uppercase tracking-wider block">Ciclo de Tiempo Automático</span>
                    <span className="text-[10px] text-gray-500 font-mono">Paso dinámico de mañana, tarde, noche y amanecer</span>
                  </div>
                </div>
                
                <label className="flex items-center gap-2 cursor-pointer bg-stone-900 border border-stone-800 px-3 py-1.5 rounded hover:border-[#444] transition-colors">
                  <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest select-none">Ciclo Activo</span>
                  <input
                    id="toggle-time-cycle"
                    type="checkbox"
                    checked={settings.timeCycleEnabled || false}
                    onChange={e => updateSetting('timeCycleEnabled', e.target.checked)}
                    className="w-4 h-4 accent-blue-500 cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Slider de progreso de horas */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono text-gray-400 uppercase font-black">Hora de Simulación</span>
                    <span className="text-blue-400 font-mono text-xs font-black">{formatTime(settings.timeCycleProgress ?? 18.0)}</span>
                  </div>
                  <input
                    id="range-time-cycle-progress"
                    type="range"
                    min="0"
                    max="23.9"
                    step="0.1"
                    value={settings.timeCycleProgress ?? 18.0}
                    onChange={e => {
                      updateSetting('timeCycleProgress', parseFloat(e.target.value));
                      // Auto disable dynamic cycle to allow manual scrubbing if user actively drags
                      if (settings.timeCycleEnabled) {
                        updateSetting('timeCycleEnabled', false);
                      }
                    }}
                    className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] text-stone-500 font-mono block mt-1">
                    *Desliza para mover sol o luna manualmente. Detiene el ciclo automático.
                  </span>
                </div>

                {/* Slider de velocidad del paso del tiempo */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono text-gray-400 uppercase font-black">Velocidad del Paso</span>
                    <span className="text-blue-400 font-mono text-xs font-black">{(settings.timeCycleSpeed ?? 1.0).toFixed(1)}x</span>
                  </div>
                  <input
                    id="range-time-cycle-speed"
                    type="range"
                    min="0.1"
                    max="5.0"
                    step="0.1"
                    value={settings.timeCycleSpeed ?? 1.0}
                    onChange={e => updateSetting('timeCycleSpeed', parseFloat(e.target.value))}
                    className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                  />
                  <span className="text-[9px] text-stone-500 font-mono block mt-1">
                    Ajusta la velocidad de las horas (valores mayores aceleran el paso del sol).
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Light Switches */}
            <div className="mt-4 pt-4 border-t border-[#2A2A2A] grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <span className="text-xs font-mono text-gray-400">Farol de Entrada</span>
                <input
                  id="toggle-lantern"
                  type="checkbox"
                  checked={settings.lanternOn}
                  onChange={e => updateSetting('lanternOn', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <span className="text-xs font-mono text-gray-400">Interior Cabaña</span>
                <input
                  id="toggle-house-lights"
                  type="checkbox"
                  checked={settings.houseLightsOn}
                  onChange={e => updateSetting('houseLightsOn', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <span className="text-xs font-mono text-gray-400">Faro de Cámara (FPV)</span>
                <input
                  id="toggle-flashlight"
                  type="checkbox"
                  disabled={settings.cameraMode === 'orbital'}
                  checked={settings.flashlightOn}
                  onChange={e => updateSetting('flashlightOn', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                />
              </label>
            </div>

            {/* Procedural Sound Controller */}
            <div className="mt-4 pt-3 border-t border-[#2A2A2A] flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-xs font-mono text-gray-400 uppercase tracking-widest text-[9px] flex items-center gap-1.5 font-bold">
                  <Volume2 className="w-3.5 h-3.5 text-blue-500" />
                  Audio Ambiental Sintético
                </span>
                <span className="text-[10px] text-gray-500 mt-0.5 font-mono">Hoguera y viento otoñal procesado</span>
              </div>
              <button
                id="btn-toggle-audio"
                onClick={toggleAudio}
                className={`px-3 py-1 bg-[#141414] rounded font-mono text-[10px] uppercase font-bold tracking-wider transition-all border cursor-pointer ${
                  audioActive 
                    ? 'bg-blue-900/10 border-blue-500 text-blue-400' 
                    : 'bg-[#141414] border-[#2A2A2A] text-gray-400 hover:text-white hover:border-[#444]'
                }`}
              >
                {audioActive ? '● Sonido ON' : '○ Sonido OFF'}
              </button>
            </div>
          </div>

          {/* Quick Atmosphere Wind & Fog Sidepanel (4 Cols) */}
          <div className="md:col-span-4 p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl flex flex-col justify-between">
            <div>
              <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
                <Wind className="w-4 h-4 text-blue-500" />
                Dinámica Eólica
              </h2>
              <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">
                Controla el balanceo de las copas de los árboles, arbustos y efectos de partículas del bosque.
              </p>
              
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px]">Rapidez del Viento</span>
                  <span className="text-blue-400 font-mono text-xs font-bold">{settings.windSpeed} km/h</span>
                </div>
                <input
                  id="range-wind-speed"
                  type="range"
                  min="0"
                  max="5"
                  step="0.5"
                  value={settings.windSpeed}
                  onChange={e => updateSetting('windSpeed', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 h-1.5 bg-[#141414] rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2 pt-2">
                <CloudFog className="w-4 h-4 text-blue-500" />
                Niebla Atmosférica
              </h2>
              <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">
                Define la profundidad del aire del valle para recrear bruma densa o calina dorada.
              </p>

              <div className="mb-4">
                <div className="flex items-center justify-between p-2 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors mb-4">
                  <span className="text-xs font-mono text-gray-400">Activar Niebla</span>
                  <input
                    id="toggle-fog-enabled"
                    type="checkbox"
                    checked={settings.fogEnabled}
                    onChange={e => updateSetting('fogEnabled', e.target.checked)}
                    className="w-4 h-4 accent-blue-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px]">Densidad de Niebla</span>
                  <span className="text-blue-400 font-mono text-xs font-bold">{(settings.fogDensity * 1000).toFixed(0)} ppm</span>
                </div>
                <input
                  id="range-fog-density"
                  type="range"
                  min="0.001"
                  max="0.08"
                  step="0.002"
                  disabled={!settings.fogEnabled}
                  value={settings.fogDensity}
                  onChange={e => updateSetting('fogDensity', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 h-1.5 bg-[#141414] rounded-lg appearance-none cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div className="p-3 rounded bg-[#141414] border border-[#2A2A2A] text-[10px] font-mono text-gray-500 mt-4">
              <span className="text-gray-400 block font-bold mb-1 uppercase text-[9px]">Análisis Ambiental:</span>
              <div>• Corriente de Aire: {settings.windSpeed === 0 ? 'Calma total' : settings.windSpeed < 2 ? 'Brisa sutil' : settings.windSpeed < 4 ? 'Viento de ladera' : 'Temporal otoñal'}</div>
              <div>• Densidad de Aire: {!settings.fogEnabled ? 'Totalmente despejado' : settings.fogDensity < 0.015 ? 'Bruma tenue' : settings.fogDensity < 0.04 ? 'Niebla moderada' : 'Niebla muy densa'}</div>
              <div>• Clima: {!settings.fogEnabled ? 'Despejado de montaña' : settings.fogDensity < 0.025 ? 'Bruma de río' : 'Calina alpina espesa'}</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'shading' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 border-transparent">
          {/* Module: Advanced Shadow & Shading Settings */}
          <div className="md:col-span-8 p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl">
            <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
              <Sparkles className="w-4 h-4 text-blue-500" />
              Sombreado Dinámico y Control de Brillo (AO)
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
              {/* Shadow quality chooser */}
              <div>
                <span className="text-xs font-semibold text-gray-300 block mb-2 font-mono uppercase tracking-wider text-[11px]">Calidad del Shadow Map</span>
                <div className="grid grid-cols-4 gap-2">
                  {(['off', 'low', 'medium', 'high'] as const).map(quality => (
                    <button
                      key={quality}
                      id={`btn-shadow-${quality}`}
                      onClick={() => updateSetting('shadowQuality', quality)}
                      className={`py-2 px-1 font-mono text-[10px] uppercase rounded border transition-all cursor-pointer ${
                        settings.shadowQuality === quality
                          ? 'bg-blue-900/10 border-blue-500 text-blue-400 font-bold'
                          : 'bg-[#141414] border-[#2A2A2A] text-gray-400 hover:border-[#444]'
                      }`}
                    >
                      {quality}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5 leading-relaxed font-mono">
                  Escala las dimensiones del búfer en la GPU de Three.js (256 a 1024 píxeles). No olvides activar el farol o el sol para proyectarla.
                </p>
              </div>

              {/* AO Intensity Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 font-mono uppercase tracking-wider text-[11px]">Escala de Oclusión (AO)</span>
                  <span className="text-xs font-mono font-bold text-blue-400">{Math.round(settings.ambientOcclusionIntensity * 100)}%</span>
                </div>
                <input
                  id="range-ao"
                  type="range"
                  min="0.1"
                  max="1.5"
                  step="0.05"
                  value={settings.ambientOcclusionIntensity}
                  onChange={e => updateSetting('ambientOcclusionIntensity', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#141414] rounded-lg appearance-none"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-relaxed font-mono">
                  Modifica de forma interactiva la escala de luz ambiente o brillo de SkyLight para simular profundidad oclusión.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#2A2A2A] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded bg-[#141414] border border-[#2A2A2A] font-mono text-[10px] text-gray-400 flex flex-col justify-between">
                <span className="font-bold text-gray-300 uppercase tracking-wider block mb-1 text-[9px]">Sombreado ThreeJS:</span>
                <div className="flex justify-between py-1 border-b border-stone-850/50">
                  <span>Estado de sombras:</span>
                  <span className="text-blue-400 font-bold">{settings.shadowQuality !== 'off' ? 'HABILITADO' : 'APAGADO' }</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Filtro de Soft-Shadows:</span>
                  <span className="text-blue-400 font-bold">PCFSoftShadow</span>
                </div>
              </div>

              <div className="p-3 rounded bg-[#141414] border border-[#2A2A2A] font-mono text-[10px] text-gray-400 flex flex-col justify-between">
                <span className="font-bold text-gray-300 uppercase tracking-wider block mb-1 text-[9px]">Luz en Tiempo Real:</span>
                <div className="flex justify-between py-1 border-b border-stone-850/50">
                  <span>Iluminación Exterior:</span>
                  <span className="text-blue-400 font-bold uppercase">
                    {settings.timeCycleEnabled 
                      ? `${formatTime(settings.timeCycleProgress ?? 18.0)}` 
                      : settings.timeOfDay}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Moduladores Activos:</span>
                  <span className="text-blue-400 font-bold">GPU Biasing</span>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl flex flex-col justify-between">
            <div>
              <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
                <Eye className="w-4 h-4 text-blue-500" />
                Texturado
              </h2>
              <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">
                Controla la inyección y procesamiento de texturas con compresión procedimental en los modelos 3D y el terreno de bosque.
              </p>
              
              <label className="flex items-center justify-between p-3 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-mono text-gray-300 font-bold">PROCESAR BAJO DEMANDA</span>
                  <span className="text-[9px] text-gray-500">Ahorra VRAM de GPU</span>
                </div>
                <input
                  id="toggle-ondemand-textures-sh"
                  type="checkbox"
                  checked={settings.onDemandTextures}
                  onChange={e => updateSetting('onDemandTextures', e.target.checked)}
                  className="w-4 h-4 accent-blue-550 cursor-pointer"
                />
              </label>
            </div>

            <div className="p-3.5 bg-[#141414] border border-[#2A2A2A] text-[9.5px] font-mono text-gray-500 mt-4">
              <span className="text-gray-300 uppercase block font-bold mb-1">Métricas de Sombra:</span>
              <div>• Res Shadow Map: {settings.shadowQuality === 'high' ? '1024x1024 px' : settings.shadowQuality === 'medium' ? '512x512 px' : settings.shadowQuality === 'low' ? '256x256 px' : 'Sin sombras'}</div>
              <div>• Suavizado: Activo en GPU</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'physics' && (
        <div>
          {/* Module 2: Physics Interactions */}
          <div className="p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl">
            <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
              <Box className="w-4 h-4 text-blue-500" />
              Lanzador de Física Interactiva y Gravedad (Físicas)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
              <div>
                <span className="text-xs font-semibold text-gray-300 block mb-2 font-mono uppercase tracking-wider text-[11px]">Generar Cuerpos Rígidos</span>
                <div className="flex gap-2">
                  <button
                    key="spawn-sphere-btn"
                    id="btn-spawn-sphere"
                    onClick={() => onSpawnPhysics('sphere')}
                    className="flex-1 py-2.5 px-3 bg-blue-600 text-white font-bold font-mono text-[11px] uppercase tracking-wider rounded hover:bg-blue-500 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5 animate-pulse"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Bola de Piedra
                  </button>
                  <button
                    key="spawn-cube-btn"
                    id="btn-spawn-cube"
                    onClick={() => onSpawnPhysics('cube')}
                    className="flex-1 py-2.5 px-3 bg-[#161616] text-white border border-[#2A2A2A] font-bold font-mono text-[11px] uppercase tracking-wider rounded hover:bg-[#222] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Box className="w-3.5 h-3.5 text-blue-400" />
                    Caja Madera
                  </button>
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5 leading-relaxed">
                  💡 Vista de Primera Persona: pulsa <b>clic izquierdo</b> en el lienzo virtual para lanzar esferas en tu dirección de cámara.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 font-mono uppercase tracking-wider text-[11px]">Control de Gravedad</span>
                  <span className="text-xs font-mono font-bold text-blue-400">{settings.gravity.toFixed(1)} m/s²</span>
                </div>
                <input
                  id="range-gravity"
                  type="range"
                  min="-20.0"
                  max="10.0"
                  step="0.5"
                  value={settings.gravity}
                  onChange={e => updateSetting('gravity', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#141414] rounded-lg appearance-none"
                />
                <div className="flex justify-between text-[8px] text-gray-500 mt-1.5 font-mono">
                  <button onClick={() => updateSetting('gravity', 0)} className="hover:text-white transition-colors cursor-pointer uppercase font-bold">CERO G (0.0)</button>
                  <button onClick={() => updateSetting('gravity', -9.8)} className="hover:text-white transition-colors cursor-pointer uppercase font-bold text-blue-400">TIERRA Normal (-9.8)</button>
                  <button onClick={() => updateSetting('gravity', 10)} className="hover:text-white transition-colors cursor-pointer uppercase font-bold">INVERTIDA (+10.0)</button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#2A2A2A]">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 font-mono uppercase tracking-wider text-[11px]">Coeficiente de Rebote</span>
                  <span className="text-xs font-mono font-bold text-blue-400">{Math.round(settings.bounciness * 100)}%</span>
                </div>
                <input
                  id="range-bounciness"
                  type="range"
                  min="0.1"
                  max="0.9"
                  step="0.05"
                  value={settings.bounciness}
                  onChange={e => updateSetting('bounciness', parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#141414] rounded-lg appearance-none"
                />
                <span className="text-[9.5px] text-stone-550 leading-snug mt-1 block">Determina la fuerza reactiva absorbida en colisiones directas frente al suelo y límites.</span>
              </div>

              <div className="flex flex-col gap-2 justify-end">
                <button
                  id="btn-shockwave"
                  onClick={onExplosion}
                  disabled={stats.physicsBodies === 0}
                  className="w-full py-2 px-3 bg-blue-900/10 border border-blue-500/25 text-blue-400 font-mono text-[11px] rounded hover:bg-blue-950/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-30 disabled:pointer-events-none"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Onda Expansiva
                </button>
                <button
                  id="btn-clear-physics"
                  onClick={onClearPhysics}
                  className="w-full py-2 px-3 border border-red-500/30 text-red-400 font-mono text-[11px] rounded hover:bg-red-950/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpiar Cuerpos ({stats.physicsBodies})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'lod' && (
        <div>
          {/* Module 3: Level Of Detail (LOD) & Vegetation Optimization */}
          <div className="p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl">
            <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
              <Gauge className="w-4 h-4 text-blue-500" />
              Niveles de Detalle (LOD) y Optimización de Escena (LOD / Lotes)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 font-mono uppercase tracking-wider text-[11px]">Distancia Umbral LOD</span>
                  <span className="text-xs font-mono font-bold text-blue-400">{settings.lodDistance}m</span>
                </div>
                <input
                  id="range-lod-distance"
                  type="range"
                  min="5"
                  max="40"
                  step="1"
                  value={settings.lodDistance}
                  onChange={e => updateSetting('lodDistance', parseInt(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#141414] rounded-lg appearance-none"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-snug">
                  Los árboles situados a mayor distancia se sustituyen por <b>planos optimizados de textura</b> fotorrealistas con corte bidireccional.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-300 font-mono uppercase tracking-wider text-[11px]">Densidad de Árboles en Bosque</span>
                  <span className="text-xs font-mono font-bold text-blue-400">{settings.treeDensity} árboles</span>
                </div>
                <input
                  id="range-tree-density"
                  type="range"
                  min="10"
                  max="500"
                  step="10"
                  value={settings.treeDensity}
                  onChange={e => updateSetting('treeDensity', parseInt(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#141414] rounded-lg appearance-none"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-snug font-mono">
                  La instanciación masiva GPU (Unified InstancedMesh) procesa hasta 500 árboles en pocas peticiones de llamadas de dibujo.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#2A2A2A]">
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A]">
                <span className="text-[11px] font-mono text-gray-400 uppercase font-black">Instanciación GPU</span>
                <span className="text-[9px] font-mono font-bold text-blue-450 px-2 py-0.5 rounded bg-blue-950/40 border border-blue-500/20 uppercase">ACTIVO</span>
              </label>
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">PROCESAR TEXTURAS</span>
                <input
                  id="toggle-ondemand-textures-sc"
                  type="checkbox"
                  checked={settings.onDemandTextures}
                  onChange={e => updateSetting('onDemandTextures', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded bg-[#141414] border border-[#2A2A2A] cursor-pointer hover:border-[#444] transition-colors">
                <span className="text-[11px] font-mono text-gray-400 uppercase font-bold">Colisionadores 3D</span>
                <input
                  id="toggle-colliders"
                  type="checkbox"
                  checked={settings.showColliders}
                  onChange={e => updateSetting('showColliders', e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'sound' && (
        <div className="p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 border-b border-[#2A2A2A] pb-4">
            <div>
              <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-blue-500 animate-pulse" />
                Mesa de Mezcla & Audio Sintético
              </h2>
              <p className="text-[11px] text-gray-400 mt-1">
                Ajusta las ganancias individuales de síntesis procedimental en tiempo real para personalizar la atmósfera del bosque.
              </p>
            </div>
            <button
              id="btn-toggle-engine-audio"
              onClick={toggleAudio}
              className={`px-4 py-2 font-mono text-xs rounded font-bold uppercase cursor-pointer transition-all flex items-center gap-2 ease-in-out duration-200 ${
                audioActive 
                  ? 'bg-blue-950/40 border border-blue-500/40 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]'
                  : 'bg-stone-900 border border-stone-700 text-stone-500 hover:text-stone-300'
              }`}
            >
              {audioActive ? (
                <>
                  <Volume2 className="w-4 h-4 text-blue-400" />
                  Audio: ACTIVO
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-stone-500" />
                  Audio: SILENCIADO
                </>
              )}
            </button>
          </div>

          <div className="mb-6">
            <AudioVisualizer isPlaying={audioActive} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Mixers */}
            <div className="flex flex-col gap-4">
              
              {/* Slider 1: Master */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Volume2 className="w-3.5 h-3.5 text-blue-500" />
                    Ganancia General (Master)
                  </span>
                  <span className="text-blue-400 font-mono text-xs font-black">{(settings.audioMasterVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-master"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioMasterVolume}
                  onChange={e => updateSetting('audioMasterVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
              </div>

              {/* Slider 2: Music Ambient */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323] relative overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Music className="w-3.5 h-3.5 text-blue-400" />
                    Música Relajante de Fondo
                  </span>
                  <span className="text-blue-400 font-mono text-xs font-black">{(settings.audioMusicVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-music"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioMusicVolume}
                  onChange={e => updateSetting('audioMusicVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-normal">
                  Armonías pacíficas generadas mediante ondas senoidales y triangulares cálidas filtradas, acompañadas de chimes eólicos de escala pentatónica en el fondo.
                </p>
              </div>

              {/* Slider 3: Pasos en Follaje */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    Pasos Naturales (Hojas & Madera)
                  </span>
                  <span className="text-blue-400 font-mono text-xs font-black">{(settings.audioFootstepVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-footsteps"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioFootstepVolume}
                  onChange={e => updateSetting('audioFootstepVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-normal">
                  Fricción orgánica mediante ruido de paso-banda suavizado (1900Hz) y thuds amortiguados de onda senoidal de baja frecuencia (78Hz) con paneo estéreo sucesivo.
                </p>
              </div>

            </div>

            {/* Right Column: Mixers Continuation */}
            <div className="flex flex-col gap-4">
              
              {/* Slider 4: Wind Sound */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Wind className="w-3.5 h-3.5 text-blue-400" />
                    Viento Atmosférico (Eólico)
                  </span>
                  <span className="text-blue-400 font-mono text-xs font-black">{(settings.audioWindVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-wind"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioWindVolume}
                  onChange={e => updateSetting('audioWindVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-normal">
                  Ráfagas silbantes moduladas con oscilaciones lentas de filtros acoplados y envolventes adaptativas en tiempo real.
                </p>
              </div>

              {/* Slider 5: Fire Sounds */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    Hoguera & Brasas de Cabaña
                  </span>
                  <span className="text-orange-400 font-mono text-xs font-black">{(settings.audioFireVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-fire"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioFireVolume}
                  onChange={e => updateSetting('audioFireVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-normal">
                  Estallidos de brasas microtonales y chasquidos de madera procedimentales con decaimiento hiperbólico.
                </p>
              </div>

              {/* Slider 6: Forest Birds */}
              <div className="p-3.5 rounded-lg bg-[#141414] border border-[#232323]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-gray-300 uppercase text-[10px] flex items-center gap-1.5 font-bold">
                    <Eye className="w-3.5 h-3.5 text-indigo-400" />
                    Canto de Aves Silvestres
                  </span>
                  <span className="text-indigo-400 font-mono text-xs font-black">{(settings.audioBirdVolume * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="range-audio-birds"
                  type="range"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={settings.audioBirdVolume}
                  onChange={e => updateSetting('audioBirdVolume', parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded bg-stone-900 appearance-none accent-blue-500 cursor-pointer"
                />
                <p className="text-[10px] text-gray-500 mt-1.5 leading-normal">
                  Cálculo aleatorio de trinos y silbidos agudos que emulan aves forestales cruzando los follajes del valle.
                </p>
              </div>

            </div>
          </div>

          <div className="mt-5 p-3.5 rounded bg-[#141414] border border-[#232323] text-[10px] text-stone-500 flex flex-col sm:flex-row sm:items-center justify-between border-l-2 border-l-blue-500 font-mono">
            <span>• CANALES PROCEDIMENTALES DE SÍNTESIS: {audioActive ? '6 ACTIVADOS Y MEZCLADOS EN MASTER' : 'CONEXIONES DE AUDIO DETENIDAS'}</span>
            <span className="text-stone-450">• MOTOR: WEB AUDIO API HIGH RESOLUTION REALTIME SYNTHESIS</span>
          </div>
        </div>
      )}

      {activeTab === 'visualizer' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Module 4: Camera Mode Choice */}
          <div className="p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl flex flex-col justify-between">
            <div>
              <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
                <Video className="w-4 h-4 text-blue-500" />
                Controladores de Cámara
              </h2>

              <div className="flex flex-col gap-2.5">
                {cameras.map(cam => {
                  const active = settings.cameraMode === cam.value;
                  return (
                    <button
                      key={cam.value}
                      id={`btn-cam-${cam.value}`}
                      onClick={() => {
                        updateSetting('cameraMode', cam.value);
                        if (cam.value === 'orbital') {
                          document.exitPointerLock?.();
                        }
                      }}
                      className={`p-3 rounded block text-left transition-all outline-none border cursor-pointer ${
                        active
                          ? 'bg-blue-900/10 border-blue-500 text-blue-400 font-bold'
                          : 'bg-[#141414] border-[#2A2A2A] text-gray-400 hover:border-[#444]'
                      }`}
                    >
                      <span className="text-xs font-bold block">{cam.label}</span>
                      <span className="text-[10px] text-gray-500 block mt-0.5 leading-snug">{cam.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 p-3.5 bg-[#141414] border border-[#2A2A2A] text-[9.5px] font-mono text-gray-500 leading-normal">
              <span className="font-bold text-gray-300 uppercase block mb-1">Guía rápida de cámara:</span>
              <div>• Modo de Órbita: pincha y rota libremente arrastrando con ratón o dedo.</div>
              <div>• Modo Primera Persona / Vuelo: haz clic sobre la pantalla 3D para capturar puntero. Vuela o desplázate alegremente con teclas WASD.</div>
            </div>
          </div>

          {/* Module 5: Hardware & System Telemetry Metrics */}
          <div className="p-5 rounded-xl bg-[#0F0F0F] border border-[#2A2A2A] shadow-2xl flex flex-col">
            <h2 className="text-[#E0E0E0] font-mono text-[10px] uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-[#2A2A2A] pb-2">
              <Zap className="w-4 h-4 text-blue-500" />
              Telemetría y GPU Allocations
            </h2>

            {/* Performance FPS Gauge */}
            <div className="flex items-center gap-4 py-3 px-4 mb-4 rounded bg-[#141414] border border-[#2A2A2A]">
              <div className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border-2 shrink-0 ${
                stats.fps >= 55 ? 'border-blue-500' : stats.fps >= 30 ? 'border-amber-500' : 'border-red-500'
              }`}>
                <span className={`text-lg font-mono font-black ${
                  stats.fps >= 55 ? 'text-blue-400' : stats.fps >= 30 ? 'text-amber-400' : 'text-red-400'
                }`}>{stats.fps || '60'}</span>
                <span className="text-[7.5px] font-mono text-gray-500 -mt-1 uppercase">FPS</span>
              </div>
              <div>
                <span className="text-[11px] font-bold font-mono text-gray-300 block uppercase">Estabilidad de Tasa</span>
                <span className="text-[10px] text-gray-500 leading-snug block">
                  {stats.fps >= 55 ? 'Tasa óptima de 60 FPS fluida' : stats.fps >= 30 ? 'Desempeño moderado estable/vincular' : 'Cómputo físico intenso de colisiones'}
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-2 font-mono text-[10px]">
              <div className="flex justify-between items-center py-1.5 border-b border-[#2A2A2A]">
                <span className="text-gray-500 uppercase">Draw Calls</span>
                <span className="text-blue-400 font-bold">{stats.drawCalls || 28}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#2A2A2A]">
                <span className="text-gray-500 uppercase">Triángulos de la Escena</span>
                <span className="text-blue-400 font-bold">{(stats.triangles || 38240).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#2A2A2A]">
                <span className="text-gray-500 uppercase">Lotes Instanciados (Instancing)</span>
                <span className="text-blue-400 font-bold">{stats.instancedTrees}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#2A2A2A]">
                <span className="text-gray-500 uppercase">Cuerpos Físicos Rígidos</span>
                <span className="text-blue-400 font-bold">{stats.physicsBodies}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#2A2A2A]">
                <span className="text-gray-500 uppercase text-[9px]">Texturas en VRAM</span>
                <span className="text-blue-400 font-bold">{stats.texturesLoaded} / 6</span>
              </div>
              <div className="flex justify-between items-center py-1 px-1.5 rounded bg-[#141414] border border-[#232323]">
                <span className="text-gray-400 uppercase text-[9px]">Ajustes de Sombreado:</span>
                <span className="px-1.5 py-0.5 rounded text-[8.5px] bg-blue-950/40 border border-blue-500/20 text-blue-400 font-bold uppercase">
                  {settings.shadowQuality.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
