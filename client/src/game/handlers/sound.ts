import {
  AmbienceDomain,
  AudioConfig,
  ComponentName,
  MapName,
  TimePhase,
} from "@server/types";
import type { LocationBand } from "@server/types/generation";
import { configs } from "@server/configs";
import type { MainScene } from "../scenes/Main";
import type { Entity } from "../Entity";

export const sound = {
  sync: (main: MainScene, map: MapName, band?: LocationBand): void => {
    const mapConfig = configs.maps[map];
    const muffled =
      !!mapConfig?.isIndoor && !mapConfig.isInstanced && !mapConfig.sound;
    const config = muffled
      ? configs.maps[MapName.VILLAGE].sound
      : mapConfig?.sound;

    const currentQueue = main.managers.sound.getActiveMusic();
    const targetQueue = config?.music ?? null;
    const sameQueue =
      currentQueue !== null &&
      targetQueue !== null &&
      currentQueue.length === targetQueue.length &&
      currentQueue.every((t, i) => t === targetQueue[i]);

    const boss = main.managers.sound.boss.active(map);
    if (!boss) main.managers.sound.boss.stop();

    if (!boss && !sameQueue) {
      if (targetQueue) main.managers.sound.play.music(targetQueue);
      else main.managers.sound.stop.music();
    }

    const night = main.managers.daycycle.phase === TimePhase.NIGHT;
    const target = new Set(
      (band?.ambience ?? config?.ambience ?? []).map((name) => {
        const ambience: AudioConfig | undefined =
          configs.sounds.ambience[name];
        return (night && ambience?.night) || name;
      }),
    );
    const active = main.managers.sound.getActiveAmbience(AmbienceDomain.MAP);

    active.forEach((name) => {
      if (!target.has(name)) main.managers.sound.stop.ambience(name);
    });

    target.forEach((name) => {
      if (!main.managers.sound.hasAmbience(name))
        main.managers.sound.play.ambience(name, AmbienceDomain.MAP);
    });

    main.managers.sound.muffle(muffled);
    main.managers.weather.syncAmbience(map);
  },

  voice: (entity: Entity, rate?: number): void => {
    const component = configs.entities[entity.name]?.components.find(
      (c) => c.name === ComponentName.AMBIENT_SOUND,
    );
    if (component?.name !== ComponentName.AMBIENT_SOUND) return;

    entity.scene.managers.sound.play.sfx(component.config.name, {
      position: { x: entity.x, y: entity.y },
      rate,
    });
  },
};