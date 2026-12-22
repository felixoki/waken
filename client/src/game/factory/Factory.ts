import {
  BehaviorConfig,
  BehaviorName,
  ComponentName,
  EntityConfig,
  EntityDefinition,
  SpotName,
  StateName,
} from "@server/types";
import { Entity } from "../Entity";
import { Scene } from "../scenes/Scene";
import { StateFactory } from "./State";
import { ComponentFactory } from "./Component";
import { AnimationComponent } from "../components/Animation";
import { BehaviorQueue } from "../components/BehaviorQueue";
import { BehaviorFactory } from "./Behavior";
import { configs } from "@server/configs";
import { SPEED_DEFAULT } from "@server/globals";

export class Factory {
  static create(
    scene: Scene,
    definition: EntityConfig & EntityDefinition,
  ): Entity {
    const states = StateFactory.create(definition.states);
    const texture = `${definition.name}-${StateName.IDLE}`;

    const entity = new Entity(
      scene,
      definition.x,
      definition.y,
      texture,
      definition.id,
      definition.name,
      definition.health,
      definition.facing,
      definition.moving,
      states,
    );

    entity.createdAt = definition.createdAt;
    entity.maxHealth = definition.maxHealth;
    entity.speed = definition.speed ?? SPEED_DEFAULT;
    entity.isLocked = definition.isLocked;
    entity.lockedBy = definition.lockedBy;
    entity.anchor = definition.anchor;
    entity.tame = definition.tame ? { ...definition.tame } : {};

    if (definition.scale) entity.setScale(definition.scale);

    const components = ComponentFactory.create(
      definition.components,
      entity,
      definition,
    );

    for (const [_, component] of components) entity.addComponent(component);

    const outfit = configs.outfits[definition.placement as SpotName];
    if (outfit)
      entity
        .getComponent<AnimationComponent>(ComponentName.ANIMATION)
        ?.setOutfit(outfit);

    const hasTexture = definition.components.some(
      (c) => c.name === ComponentName.TEXTURE,
    );

    const hasAnimation = definition.components.some(
      (c) =>
        c.name === ComponentName.ANIMATION ||
        c.name === ComponentName.TEXTURE_ANIMATION,
    );

    if (!hasTexture && !hasAnimation) entity.setVisible(false);

    const stay = definition.behaviors?.find(
      (b): b is Extract<BehaviorConfig, { name: BehaviorName.STAY }> =>
        b.name === BehaviorName.STAY,
    )?.config;
    const pose =
      stay &&
      !definition.isLocked &&
      stay.map === definition.map &&
      states.has(stay.state)
        ? stay.state
        : StateName.IDLE;

    entity.transitionTo(pose);

    if (definition.behaviors && definition.behaviors.length) {
      const behaviorQueue = entity.getComponent<BehaviorQueue>(
        ComponentName.BEHAVIOR_QUEUE,
      );

      if (behaviorQueue) {
        const behaviors = BehaviorFactory.create(definition.behaviors);
        for (const behavior of behaviors) behaviorQueue.add(behavior);
      }
    }

    return entity;
  }
}
