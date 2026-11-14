import { TILE_SIZE } from "@server/globals";
import { type Icon } from "@server/types";
import { useScale } from "./scale";

export function Icon({ icon, zoom = 4 }: { icon: Icon; zoom?: number }) {
  const scale = useScale();

  return (
    <div
      style={{
        width: TILE_SIZE,
        height: TILE_SIZE,
        backgroundImage: `url('./assets/sprites/${icon.spritesheet}.png')`,
        backgroundPosition: `-${(icon.col - 1) * TILE_SIZE}px -${(icon.row - 1) * TILE_SIZE}px`,
        backgroundRepeat: "no-repeat",
        imageRendering: "pixelated",
        zoom: Math.max(1, Math.round(zoom * scale)),
        flexShrink: 0,
      }}
    />
  );
}
