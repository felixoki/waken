import {
  ComponentName,
  EffectName,
  EntityName,
  Slot,
  SlotType,
  StateName,
} from "@server/types";
import { Entity } from "../Entity";
import { Effect } from "./Effect";
import { SkinComponent } from "../components/Skin";
import { HotbarComponent } from "../components/Hotbar";
import { EyesComponent } from "../components/Eyes";
import { BodyComponent } from "../components/Body";
import { AmbientSoundComponent } from "../components/AmbientSound";
import { Player } from "../Player";
import EventBus from "../EventBus";
import { Event } from "@server/types";
import { configs } from "@server/configs";

export class TransformEffect extends Effect {
  private saved: (Slot | null)[] | null = null;
  private voiced = false;
  private timer?: Phaser.Time.TimerEvent;

  constructor(
    private entity: Entity,
    public name: EffectName,
    private form: EntityName,
  ) {
    super();
  }

  attach(): void {
    this.entity.addComponent(new SkinComponent(this.entity, this.form));

    const shape = configs.entities[this.form]?.components.find(
      (c) => c.name === ComponentName.BODY,
    );
    const frame = this.entity.scene.textures.getFrame(
      `${this.form}-${StateName.IDLE}`,
      0,
    );
    if (shape?.name === ComponentName.BODY && frame)
      this.entity
        .getComponent<BodyComponent>(ComponentName.BODY)
        ?.reshape(shape.config, { width: frame.width, height: frame.height });

    const eyes = configs.entities[this.form]?.components.find(
      (c) => c.name === ComponentName.EYES,
    );
    if (eyes?.name === ComponentName.EYES)
      this.entity.addComponent(new EyesComponent(this.entity, eyes.config));

    const voice = configs.entities[this.form]?.components.find(
      (c) => c.name === ComponentName.AMBIENT_SOUND,
    );
    if (
      voice?.name === ComponentName.AMBIENT_SOUND &&
      !this.entity.getComponent(ComponentName.AMBIENT_SOUND)
    ) {
      this.entity.addComponent(
        new AmbientSoundComponent(this.entity, voice.config),
      );
      this.voiced = true;
    }

    const hotbar = this.entity.getComponent<HotbarComponent>(
      ComponentName.HOTBAR,
    );
    if (!hotbar) return;

    this.saved = hotbar.getSlots();

    hotbar.setSlots(this._slots());
    hotbar.select(0);

    const duration = configs.effects[this.name].interval ?? 0;

    if ((this.entity as Player).isControllable) {
      EventBus.emit(Event.TRANSFORM_TOGGLE, true);
      EventBus.emit(Event.EFFECT_APPLY, {
        name: this.name,
        expiresAt: Date.now() + duration,
      });
    }

    this.timer = this.entity.scene.time.delayedCall(duration, () =>
      this.entity.removeEffect(this.name),
    );
  }

  detach(): void {
    this.entity.removeComponent(ComponentName.SKIN);
    this.entity.removeComponent(ComponentName.EYES);
    if (this.voiced) this.entity.removeComponent(ComponentName.AMBIENT_SOUND);
    this.voiced = false;
    this.entity.getComponent<BodyComponent>(ComponentName.BODY)?.reshape(null);

    if (this.timer) {
      this.timer.remove(false);
      this.timer = undefined;
    }

    if (!this.saved) return;

    const hotbar = this.entity.getComponent<HotbarComponent>(
      ComponentName.HOTBAR,
    );
    hotbar?.setSlots(this.saved);
    this.saved = null;

    if ((this.entity as Player).isControllable) {
      EventBus.emit(Event.TRANSFORM_TOGGLE, false);
      EventBus.emit(Event.EFFECT_REMOVE, this.name);
    }
  }

  private _slots(): (Slot | null)[] {
    const attacks = configs.entities[this.form]?.attacks ?? [];
    const slots: (Slot | null)[] = new Array(attacks.length).fill(null);

    attacks.forEach((attack, i) => {
      if (attack.spell) slots[i] = { type: SlotType.SPELL, name: attack.spell };
    });

    return slots;
  }
}
