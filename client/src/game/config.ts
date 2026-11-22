import Phaser from "phaser";
import { OutlinePipeline } from "./pipelines/Outline";
import { MainScene } from "./scenes/Main";
import { AmbiencePipeline } from "./pipelines/Ambience";
import { OccludedLightPipeline } from "./pipelines/Light";
import { VortexPipeline } from "./pipelines/Vortex";
import { WindPipeline } from "./pipelines/Wind";
import {
  BOUNCE_POOL_SIZE,
  BouncePipeline,
  bounceSlotName,
} from "./pipelines/Bounce";
import { SheenPipeline } from "./pipelines/Sheen";
import { GlowPipeline } from "./pipelines/Glow";
import { WaterPipeline } from "./pipelines/Water";
import { WadePipeline } from "./pipelines/Wade";
import { BlazePipeline } from "./pipelines/Blaze";
import { StatusPipeline } from "./pipelines/Status";
import { MeadowPipeline } from "./pipelines/Meadow";
import { MapName, PipelineName } from "@server/types";
import IslesScene from "./scenes/Isles";
import SublevelScene from "./scenes/Sublevel";
import MapScene from "./scenes/Map";

export const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  parent: "game",
  width: window.innerWidth,
  height: window.innerHeight,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    MainScene,
    new MapScene(MapName.VILLAGE),
    new MapScene(MapName.HERBALIST_HOUSE),
    new MapScene(MapName.HOME),
    new SublevelScene(MapName.FOREST),
    new MapScene(MapName.BLACKSMITH_HOUSE),
    new MapScene(MapName.MARKET_HOUSE),
    new MapScene(MapName.TAVERN),
    new MapScene(MapName.GLASSBLOWER_HOUSE),
    new MapScene(MapName.FISHING_HUT),
    new MapScene(MapName.FARM_HOUSE),
    new MapScene(MapName.WINDMILL),
    new SublevelScene(MapName.DUNGEON),
    new SublevelScene(MapName.TEMPLE),
    new SublevelScene(MapName.CAVE),
    IslesScene,
    new MapScene(MapName.NETHER),
  ],
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
      fixedStep: false,
    },
  },
  backgroundColor: "302929",
  render: {
    pixelArt: true,
    roundPixels: true,
    antialias: false,
  },
  fps: {
    target: 120,
  },
  callbacks: {
    postBoot: (game) => {
      const renderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      renderer.pipelines.addPostPipeline(PipelineName.OUTLINE, OutlinePipeline);
      renderer.pipelines.addPostPipeline(
        PipelineName.AMBIENCE,
        AmbiencePipeline,
      );
      renderer.pipelines.addPostPipeline(PipelineName.VORTEX, VortexPipeline);
      renderer.pipelines.add(PipelineName.WIND, new WindPipeline(game));
      renderer.pipelines.add(PipelineName.SHEEN, new SheenPipeline(game));
      renderer.pipelines.add(PipelineName.WATER, new WaterPipeline(game));
      renderer.pipelines.add(PipelineName.WADE, new WadePipeline(game));
      renderer.pipelines.add(PipelineName.BLAZE, new BlazePipeline(game));
      renderer.pipelines.add(PipelineName.STATUS, new StatusPipeline(game));
      renderer.pipelines.add(PipelineName.MEADOW, new MeadowPipeline(game));
      renderer.pipelines.add(PipelineName.GLOW, new GlowPipeline(game));
      renderer.pipelines.add(
        PipelineName.LIGHT,
        new OccludedLightPipeline(game),
      );

      for (let i = 0; i < BOUNCE_POOL_SIZE; i++) {
        const name = bounceSlotName(i);
        renderer.pipelines.add(name, new BouncePipeline(game, name));
      }

      game.sound.pauseOnBlur = false;
    },
  },
};
