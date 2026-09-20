import React from 'react';

interface SpeedChartProps {
  data: number[];
  color?: string;
}

export const SpeedChart: React.FC<SpeedChartProps> = ({ data, color = '#3b82f6' }) => {
  const maxLength = 60;
  const paddedData = [...data];
  while (paddedData.length < maxLength) {
    paddedData.unshift(0);
  }
  const displayData = paddedData.slice(-maxLength);

  const maxVal = Math.max(1, ...data);
  
  // Convertir puntos a coordenadas SVG (ViewBox 600x100)
  const width = 600;
  const height = 100;
  
  const points = displayData.map((val, i) => {
    const x = (i / (maxLength - 1)) * width;
    const y = height - (val / (maxVal || 1)) * height;
    return `${x},${y}`;
  });

  const pathD = `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;
  return (
    <div className="w-full h-16 bg-slate-800 rounded overflow-hidden relative border border-slate-700/50">
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d={pathD}
          fill="url(#chart-gradient)"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          className="transition-all duration-300 ease-linear"
        />
      </svg>
      {/* Líneas de guía horizontales */}
      <div className="absolute top-0 left-0 w-full border-t border-slate-700 border-dashed opacity-30 h-1/2" />
      <div className="absolute top-1/2 left-0 w-full border-t border-slate-700 border-dashed opacity-30 h-1/2" />
      
      {/* Etiqueta de velocidad máxima (opcional) */}
      <div className="absolute top-1 right-2 text-[10px] text-slate-400 font-mono">
        {maxVal > 1 ? `Pico: ${maxVal.toFixed(1)} MB/s` : ''}
      </div>
    </div>
  );
};

