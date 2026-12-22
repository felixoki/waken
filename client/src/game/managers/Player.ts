import {
  PlayerConfig,
  RemotePlayer,
  Input,
  StateName,
  ComponentName,
} from "@server/types";
import { Player } from "../Player";
import { handlers } from "../handlers";
import { EntityName } from "@server/types";
import { HotbarComponent } from "../components/Hotbar";
import { Idle } from "../state/Idle";
import { Walking } from "../state/Walking";
import { Running } from "../state/Running";
import { Flying } from "../state/Flying";
import { Casting } from "../state/Casting";
import { Jumping } from "../state/Jumping";
import { Rolling } from "../state/Rolling";
import { Dead } from "../state/Dead";
import { Fishing } from "../state/Fishing";
import { Felling } from "../state/Felling";
import { Mining } from "../state/Mining";
import { Raking } from "../state/Raking";
import { Watering } from "../state/Watering";
import { Sleeping } from "../state/Sleeping";
import { Swimming } from "../state/Swimming";
import { Scene } from "../scenes/Scene";
import type { MainScene } from "../scenes/Main";

export class PlayerManager {
  public player?: Player;
  public others: Map<string, Player> = new Map();
  private main: MainScene;

  constructor(main: MainScene) {
    this.main = main;
  }

  get all(): Player[] {
    const players = [...this.others.values()];
    if (this.player && !this.player.isUnseen) players.push(this.player);
    return players;
  }

  get(id: string): Player | undefined {
    if (this.player?.id === id) return this.player;
    return this.others.get(id);
  }

  update(): void {
    this.player?.tick();
    this.player?.update();
    this.player?.syncDepth();

    const delta = this.main.game.loop.delta;

    for (const other of this.others.values()) {
      other.tick();
      handlers.interpolation.settle(other, delta);
      other.syncDepth();
    }
  }

  add(config: PlayerConfig | RemotePlayer, isLocal: boolean): void {
    if (!isLocal) {
      const existing = this.others.get(config.id);

      if (existing) {
        if (existing.map === config.map) {
          existing.setPosition(config.x, config.y);
          existing.driftX = 0;
          existing.driftY = 0;
          handlers.effects.sync(existing, config.effects);
          return;
        }

        this.remove(config.id);
      }
    }

    const scene = this.main.scene.get(config.map) as Scene;

    const player = new Player(
      scene,
      config.x,
      config.y,
      `${EntityName.PLAYER}-${StateName.IDLE}`,
      config.id,
      EntityName.PLAYER,
      config.health,
      config.mana,
      config.facing!,
      [],
      new Map([
        [StateName.IDLE, new Idle()],
        [StateName.WALKING, new Walking()],
        [StateName.RUNNING, new Running()],
        [StateName.RUNNING, new Running()],
        [StateName.FLYING, new Flying()],
        [StateName.JUMPING, new Jumping()],
        [StateName.CASTING, new Casting()],
        [StateName.ROLLING, new Rolling()],
        [StateName.FISHING, new Fishing()],
        [StateName.FELLING, new Felling()],
        [StateName.MINING, new Mining()],
        [StateName.RAKING, new Raking()],
        [StateName.WATERING, new Watering()],
        [StateName.SLEEPING, new Sleeping()],
        [StateName.SWIMMING, new Swimming()],
        [StateName.DEAD, new Dead()],
      ]),
      "socketId" in config ? config.socketId : undefined,
      config.isAuthority,
      isLocal,
    );

    player.map = config.map;
    player.maxHealth = config.maxHealth;
    player.maxMana = config.maxMana;

    scene.physicsManager.groups.players.add(player);

    if (config.robe) player.setRobe(config.robe[0] ?? null);

    handlers.effects.sync(player, config.effects);

    if (isLocal) {
      this.player = player;
      return;
    }

    const hotbar = player.getComponent<HotbarComponent>(ComponentName.HOTBAR);
    if (hotbar && config.hotbar?.length) hotbar.setSlots(config.hotbar);

    this.others.set(config.id, player);

    if (config.sleep?.isAsleep) {
      player.bed = config.sleep.bed;
      scene.time.delayedCall(0, () => {
        if (player.active) player.transitionTo(StateName.SLEEPING);
      });
    }
  }

  updateOther(input: Input): void {
    const player = this.others.get(input.id);
    if (player) player.update(input);
  }

  remove(id: string): void {
    if (this.player && this.player.id === id) {
      this.player.destroy();
      this.player = undefined;

      return;
    }

    const player = this.others.get(id);

    if (player) {
      player.destroy();
      this.others.delete(id);
    }
  }
}
