import React from "react";

interface IsometricIconProps {
  className?: string;
  color?: string;
  highlight?: boolean;
}

// 1. Isometric Agent Node: Segmented geometric disc with extruded 3D prism
export function IsometricAgentIcon({
  className = "w-6 h-6",
  color = "#111111",
  highlight = false,
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon
        points="24,6 44,17 24,28 4,17"
        fill="#fafaf9"
        stroke="#d4d4d2"
        strokeWidth="1.2"
      />
      <polygon
        points="4,17 24,28 24,32 4,21"
        fill="#e5e5e3"
        stroke="#a3a3a0"
        strokeWidth="1"
      />
      <polygon
        points="24,28 44,17 44,21 24,32"
        fill="#f0f0ee"
        stroke="#a3a3a0"
        strokeWidth="1"
      />
      <path
        d="M24,10 L38,18 L24,25 L10,18 Z"
        fill="none"
        stroke="#a3a3a0"
        strokeWidth="0.8"
        strokeDasharray="2 2"
      />
      <line x1="24" y1="10" x2="24" y2="25" stroke="#a3a3a0" strokeWidth="0.8" />
      <line x1="10" y1="18" x2="38" y2="18" stroke="#a3a3a0" strokeWidth="0.8" />

      <g className={highlight ? "animate-pulse" : ""}>
        <polygon
          points="24,10 32,14.5 24,19 16,14.5"
          fill={color}
          fillOpacity="0.85"
          stroke={color}
          strokeWidth="1"
        />
        <polygon
          points="16,14.5 24,19 24,25 16,20.5"
          fill={color}
          fillOpacity="0.55"
          stroke={color}
          strokeWidth="0.8"
        />
        <polygon
          points="24,19 32,14.5 32,20.5 24,25"
          fill={color}
          fillOpacity="0.7"
          stroke={color}
          strokeWidth="0.8"
        />
      </g>
    </svg>
  );
}

// 2. Isometric Database Node: Stacked 3D Cylinders
export function IsometricDatabaseIcon({
  className = "w-6 h-6",
  color = "#404040",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g>
        <path
          d="M10,28 C10,33 38,33 38,28 L38,34 C38,39 10,39 10,34 Z"
          fill="#e5e5e3"
          stroke="#a3a3a0"
          strokeWidth="1.2"
        />
        <ellipse cx="24" cy="28" rx="14" ry="5.5" fill="#fafaf9" stroke="#a3a3a0" strokeWidth="1.2" />
      </g>
      <g>
        <path
          d="M10,20 C10,25 38,25 38,20 L38,26 C38,31 10,31 10,26 Z"
          fill="#e5e5e3"
          stroke="#6b6b6a"
          strokeWidth="1.2"
        />
        <ellipse cx="24" cy="20" rx="14" ry="5.5" fill="#f0f0ee" stroke="#6b6b6a" strokeWidth="1.2" />
      </g>
      <g>
        <path
          d="M10,12 C10,17 38,17 38,12 L38,18 C38,23 10,23 10,18 Z"
          fill="#f0f0ee"
          stroke={color}
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <ellipse cx="24" cy="12" rx="14" ry="5.5" fill="#ffffff" stroke={color} strokeWidth="1.4" />
        <ellipse cx="24" cy="12" rx="4" ry="1.6" fill={color} fillOpacity="0.85" />
      </g>
    </svg>
  );
}

// 3. Isometric Central Orchestrator
export function IsometricOrchestratorIcon({
  className = "w-6 h-6",
  color = "#111111",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <ellipse cx="24" cy="24" rx="18" ry="9" fill="#fafaf9" stroke="#d4d4d2" strokeWidth="1.2" strokeDasharray="4 2" />
      <ellipse cx="24" cy="24" rx="12" ry="6" fill="#ffffff" stroke={color} strokeWidth="1.2" strokeOpacity="0.75" />
      <line x1="6" y1="24" x2="42" y2="24" stroke="#d4d4d2" strokeWidth="0.8" />
      <line x1="24" y1="15" x2="24" y2="33" stroke="#d4d4d2" strokeWidth="0.8" />
      <polygon points="24,14 29,18 24,22 19,18" fill={color} fillOpacity="0.9" stroke={color} strokeWidth="1" />
      <polygon points="19,18 24,22 24,27 19,23" fill={color} fillOpacity="0.55" stroke={color} strokeWidth="0.8" />
      <polygon points="24,22 29,18 29,23 24,27" fill={color} fillOpacity="0.75" stroke={color} strokeWidth="0.8" />
    </svg>
  );
}

// 4. Isometric Workspace / Laptop & Canvas
export function IsometricWorkspaceIcon({
  className = "w-6 h-6",
  color = "#111111",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon points="24,22 40,30 24,38 8,30" fill="#f0f0ee" stroke="#a3a3a0" strokeWidth="1.2" />
      <polygon points="24,31 28,33 24,35 20,33" fill="#e5e5e3" stroke="#6b6b6a" strokeWidth="0.8" />
      <polygon points="8,30 8,15 24,8 24,22" fill="#ffffff" stroke="#6b6b6a" strokeWidth="1.2" />
      <line x1="11" y1="18" x2="20" y2="14" stroke={color} strokeWidth="1" strokeOpacity="0.85" />
      <line x1="11" y1="21" x2="18" y2="18" stroke="#a3a3a0" strokeWidth="0.8" />
      <line x1="11" y1="24" x2="22" y2="20" stroke={color} strokeWidth="0.8" strokeOpacity="0.7" />
      <line x1="11" y1="27" x2="16" y2="25" stroke="#a3a3a0" strokeWidth="0.8" />
    </svg>
  );
}

// 5. Isometric Memory System
export function IsometricMemoryIcon({
  className = "w-6 h-6",
  color = "#525252",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon points="24,20 40,28 24,36 8,28" fill="#e5e5e3" stroke="#a3a3a0" strokeWidth="1.2" />
      <polygon points="24,15 40,23 24,31 8,23" fill="#f0f0ee" stroke="#6b6b6a" strokeWidth="1.2" />
      <polygon points="24,10 40,18 24,26 8,18" fill="#ffffff" stroke={color} strokeWidth="1.2" />
      <line x1="16" y1="18" x2="32" y2="18" stroke={color} strokeWidth="1" strokeOpacity="0.8" />
      <line x1="20" y1="14" x2="28" y2="22" stroke={color} strokeWidth="1" strokeOpacity="0.6" />
    </svg>
  );
}

// 6. Isometric Tool Gateway
export function IsometricToolIcon({
  className = "w-6 h-6",
  color = "#262626",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon points="24,8 38,16 38,32 24,40 10,32 10,16" fill="#f5f5f4" stroke="#d4d4d2" strokeWidth="1.2" />
      <polygon points="24,14 33,19 33,29 24,34 15,29 15,19" fill="#ffffff" stroke={color} strokeWidth="1.2" strokeOpacity="0.8" />
      <circle cx="24" cy="24" r="2.5" fill={color} />
      <line x1="24" y1="14" x2="24" y2="21" stroke={color} strokeWidth="1" strokeOpacity="0.7" />
      <line x1="24" y1="27" x2="24" y2="34" stroke={color} strokeWidth="1" strokeOpacity="0.7" />
    </svg>
  );
}

// 7. Isometric Output Artifact
export function IsometricOutputIcon({
  className = "w-6 h-6",
  color = "#111111",
}: IsometricIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <polygon points="22,6 38,14 26,38 10,30" fill="#f0f0ee" stroke="#d4d4d2" strokeWidth="1" />
      <polygon points="26,10 42,18 30,42 14,34" fill="#ffffff" stroke={color} strokeWidth="1.2" />
      <line x1="18" y1="20" x2="34" y2="28" stroke="#a3a3a0" strokeWidth="1" />
      <line x1="19" y1="24" x2="29" y2="29" stroke={color} strokeWidth="1" strokeOpacity="0.85" />
      <line x1="20" y1="28" x2="36" y2="36" stroke="#a3a3a0" strokeWidth="1" />
      <circle cx="28" cy="18" r="3" fill={color} fillOpacity="0.85" />
    </svg>
  );
}
