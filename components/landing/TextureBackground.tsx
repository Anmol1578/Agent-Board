import React from "react";

export function TextureBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
    >
      {/* Subtle monochrome isometric/paper texture confined to upper hero fold */}
      <div
        className="absolute inset-x-0 top-0 h-[780px] opacity-55"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(17, 17, 17, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(17, 17, 17, 0.04) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "linear-gradient(to bottom, black 35%, transparent 95%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 35%, transparent 95%)",
        }}
      />
    </div>
  );
}

export default TextureBackground;
