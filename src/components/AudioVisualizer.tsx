import React, { useEffect, useRef } from 'react';
import { AmbientAudio } from '../helpers/audio';
import { Sparkles, Activity } from 'lucide-react';

interface AudioVisualizerProps {
  isPlaying: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Use ResizeObserver to ensure the canvas drawing buffer always matches its CSS display size
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (canvas) {
          canvas.width = entry.contentRect.width;
          canvas.height = entry.contentRect.height;
        }
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Allocate historic peaks for elegant falling peak indicator animations
    const barCount = 48;
    const peakValues = new Array(barCount).fill(0);
    const smoothValues = new Array(barCount).fill(0);

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Clear with elegant deep slate/black alpha background to allow trails
      ctx.fillStyle = '#0F0F0F';
      ctx.fillRect(0, 0, width, height);

      // Draw subtle background grid lines
      ctx.strokeStyle = '#1D1D1D';
      ctx.lineWidth = 1;
      const horizontalLines = 4;
      for (let i = 1; i < horizontalLines; i++) {
        const y = (height / horizontalLines) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Fetch actual real-time frequency spectrum bounds
      const rawData = AmbientAudio.getFrequencyData();
      const hasRealAudio = isPlaying && rawData && rawData.some(v => v > 0);

      // If audio is active and playing, analyze real-time spectrum, else draw a peaceful ambient idle ripple
      const frequencies: number[] = [];
      const timeSecStr = Date.now() * 0.003;

      if (hasRealAudio && rawData) {
        // Sample frequencies down to bar count elegantly (compressing larger FFT arrays down)
        const step = Math.floor(rawData.length / barCount) || 1;
        for (let i = 0; i < barCount; i++) {
          const sampleIndex = Math.floor(i * step);
          // Boost higher pitch gains visually slightly so they are more active than default sound curves
          const freqMultiplier = 1.0 + (i / barCount) * 1.6;
          const val = Math.min(255, (rawData[sampleIndex] || 0) * freqMultiplier);
          frequencies.push(val / 255.0);
        }
      } else {
        // Ambient sine-wave idle state when silenced or starting up
        for (let i = 0; i < barCount; i++) {
          const distFromCenter = Math.abs(i - barCount / 2);
          const damping = Math.max(0, 1 - distFromCenter / (barCount / 1.7));
          // Create slow shifting harmonic waves representing dormant valley breeze
          const phaseOffset = i * 0.16;
          const slowWave = Math.sin(timeSecStr + phaseOffset) * 0.08 + Math.cos(timeSecStr * 0.6 - phaseOffset) * 0.04;
          frequencies.push(Math.max(0.008, Math.abs(slowWave) * damping));
        }
      }

      const barWidth = width / barCount;
      const gap = 2.5;

      // Render actual visual columns
      for (let i = 0; i < barCount; i++) {
        const targetVal = frequencies[i];
        
        // Easing interpolation for hyper-smooth bar updates (reduces jitters)
        smoothValues[i] += (targetVal - smoothValues[i]) * 0.28;
        const value = smoothValues[i];

        // Draw bar height
        const barHeight = Math.max(3, value * (height - 18));
        const x = i * barWidth + gap / 2;
        const y = height - barHeight - 4;

        // Gradient coloring: Cyan (#06B6D4) on base, Indigo/Purple (#8B5CF6) at peaks
        const gradient = ctx.createLinearGradient(x, height - 4, x, y);
        gradient.addColorStop(0, '#3b82f6'); // Base Blue
        gradient.addColorStop(0.5, '#06b6d4'); // Mid Cyan
        gradient.addColorStop(1, '#8b5cf6'); // Peak Purple

        ctx.fillStyle = gradient;
        
        // Slightly rounded corner bars
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y, barWidth - gap, barHeight, 2);
        } else {
          ctx.rect(x, y, barWidth - gap, barHeight);
        }
        ctx.fill();

        // Elegant floating peak dots
        if (value > peakValues[i]) {
          peakValues[i] = value;
        } else {
          peakValues[i] -= 0.015; // smooth gravity fall
          if (peakValues[i] < 0) peakValues[i] = 0;
        }

        const peakY = height - (peakValues[i] * (height - 18)) - 8;
        ctx.fillStyle = hasRealAudio ? '#A78BFA' : '#475569'; // light purple-lilac for active, dark quartz for idle
        ctx.fillRect(x, Math.max(2, peakY), barWidth - gap, 2);
      }

      animationRef.current = requestAnimationFrame(render);
    };

    // Begin looping
    render();

    return () => {
      resizeObserver.disconnect();
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  return (
    <div className="relative p-4 rounded-xl bg-[#0B0B0B] border border-[#232323] overflow-hidden flex flex-col justify-between h-[155px]">
      
      {/* Decorative Top Utility Indicator */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Activity className={`w-3.5 h-3.5 ${isPlaying ? 'text-blue-400 animate-pulse' : 'text-stone-600'}`} />
          <span className="text-[9px] font-mono text-stone-400 uppercase tracking-wider font-bold">
            Espectrómetro de Frecuencias
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[8px]">
          <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-blue-500 animate-ping' : 'bg-stone-600'}`}></span>
          <span className={isPlaying ? 'text-blue-400 font-bold' : 'text-stone-500'}>
            {isPlaying ? 'CAPTURA EN TIEMPO REAL' : 'SISTEMA INACTIVO (IDLE)'}
          </span>
        </div>
      </div>

      {/* Primary High-Performance Draw Surface */}
      <div className="relative flex-1 w-full bg-[#0F0F0F] rounded border border-[#181818] overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />
        
        {/* Subtle glowing center-text indicator if audio engine is not active */}
        {!isPlaying && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-[1px] select-none text-center px-4 transition-all duration-300">
            <Sparkles className="w-5 h-5 text-stone-600 mb-1" />
            <p className="font-mono text-[9px] text-stone-400 tracking-wider uppercase font-semibold">
              Canales de Audio Desactivados
            </p>
            <p className="text-[8px] text-stone-600 mt-0.5">
              Presiona "AUDIO: ACTIVO" para iniciar la síntesis y el visualizador en tiempo real
            </p>
          </div>
        )}
      </div>

      {/* Decorative Bottom Decibel Calibration Markers */}
      <div className="mt-1.5 flex items-center justify-between font-mono text-[8px] text-stone-600 tracking-widest px-0.5 select-none">
        <span>0 Hz</span>
        <span>250 Hz</span>
        <span>1.5 kHz</span>
        <span>4 kHz</span>
        <span>10 kHz</span>
        <span>20 kHz</span>
      </div>
    </div>
  );
};
