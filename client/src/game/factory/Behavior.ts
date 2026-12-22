import { BehaviorConfig, BehaviorName } from "@server/types";
import { Behavior } from "../behavior/Behavior";
import { PatrolBehavior } from "../behavior/Patrol";
import { AttackBehavior } from "../behavior/Attack";
import { DefendBehavior } from "../behavior/Defend";
import { StayBehavior } from "../behavior/Stay";
import { AmbleBehavior } from "../behavior/Amble";
import { WanderBehavior } from "../behavior/Wander";
import { FleeBehavior } from "../behavior/Flee";
import { SearchBehavior } from "../behavior/Search";
import { FollowBehavior } from "../behavior/Follow";
import { AmbushBehavior } from "../behavior/Ambush";
import { PaceBehavior } from "../behavior/Pace";

export class BehaviorFactory {
  static create(behaviors: BehaviorConfig[]): Behavior[] {
    const array: Behavior[] = [];

    for (const behavior of behaviors) {
      let be: Behavior | null = null;

      switch (behavior.name) {
        case BehaviorName.PATROL:
          be = new PatrolBehavior(behavior.config);
          break;
        case BehaviorName.ATTACK:
          be = new AttackBehavior(behavior.config);
          break;
        case BehaviorName.DEFEND:
          be = new DefendBehavior(behavior.config);
          break;
        case BehaviorName.STAY:
          be = new StayBehavior(behavior.config);
          break;
        case BehaviorName.AMBLE:
          be = new AmbleBehavior(behavior.config);
          break;
        case BehaviorName.FLEE:
          be = new FleeBehavior(behavior.config);
          break;
        case BehaviorName.WANDER:
          be = new WanderBehavior(behavior.config);
          break;
        case BehaviorName.SEARCH:
          be = new SearchBehavior();
          break;
        case BehaviorName.AMBUSH:
          be = new AmbushBehavior(behavior.config);
          break;
        case BehaviorName.PACE:
          be = new PaceBehavior(behavior.config);
          break;
        case BehaviorName.FOLLOW:
          be = new FollowBehavior();
          break;
      }

      if (be) array.push(be);
    }

    return array;
  }
}
