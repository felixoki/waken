import { BehaviorName, Input, StayBehaviorConfig } from "@server/types";
import { Behavior } from "./Behavior";
import { Entity } from "../Entity";

export class StayBehavior extends Behavior {
  public name = BehaviorName.STAY;

  constructor(private config?: StayBehaviorConfig) {
    super();
    this.repeat = true;
  }

  update(entity: Entity): Partial<Input> {
    return {
      moving: [],
      isRunning: false,
      state:
        this.config && entity.map === this.config.map
          ? this.config.state
          : undefined,
    };
  }

  reset(): void {
    this.completed = false;
  }
}
