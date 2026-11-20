import { ComponentName, StateName } from "@server/types";
import { State } from "./State";
import { Entity } from "../Entity";
import { AnimationComponent } from "../components/Animation";

export class Working implements State {
  public name = StateName.WORKING;

  enter(entity: Entity): void {
    entity.setState(this.name);

    entity
      .getComponent<AnimationComponent>(ComponentName.ANIMATION)
      ?.play(this.name, entity.facing);
  }

  update(entity: Entity): void {
    entity
      .getComponent<AnimationComponent>(ComponentName.ANIMATION)
      ?.play(this.name, entity.facing);
  }

  exit(_entity: Entity): void {}
}
