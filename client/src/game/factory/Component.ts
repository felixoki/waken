import {
  ComponentConfig,
  ComponentName,
  EntityConfig,
  EntityDefinition,
} from "@server/types";
import { Entity } from "../Entity";
import { Component } from "../components/Component";
import { PointableComponent } from "../components/Pointable";
import { BehaviorQueue } from "../components/BehaviorQueue";
import { BodyComponent } from "../components/Body";
import { configs } from "@server/configs";
import { AnimationComponent } from "../components/Animation";
import { TextureComponent } from "../components/Texture";
import { PickableComponent } from "../components/Pickable";
import { InventoryComponent } from "../components/Inventory";
import { HoverableComponent } from "../components/Hoverable";
import { DamageableComponent } from "../components/Damageable";
import { DestructibleComponent } from "../components/Destructible";
import { TransitionComponent } from "../components/Transition";
import { InteractableComponent } from "../components/Interactable";
import { ClockComponent } from "../components/Clock";
import { BounceComponent } from "../components/Bounce";
import { LightComponent } from "../components/Light";
import { GlimmerComponent } from "../components/Glimmer";
import { TextureAnimationComponent } from "../components/TextureAnimation";
import { GrowableComponent } from "../components/Growable";
import { FarmableComponent } from "../components/Farmable";
import { FellableComponent } from "../components/Fellable";
import { HiveComponent } from "../components/Hive";
import { CrittersComponent } from "../components/Critters";
import { MineableComponent } from "../components/Mineable";
import { AuraComponent } from "../components/Aura";
import { EyesComponent } from "../components/Eyes";
import { StorageComponent } from "../components/Storage";
import { SwitchComponent } from "../components/Switch";
import { FollowComponent } from "../components/Follow";
import { TrapComponent } from "../components/Trap";
import { JumpableComponent } from "../components/Jumpable";
import { AmbientSoundComponent } from "../components/AmbientSound";
import { WindswayComponent } from "../components/Windsway";
import { CapturableComponent } from "../components/Capturable";
import { FeedableComponent } from "../components/Feedable";
import { MaturableComponent } from "../components/Maturable";
import { LayableComponent } from "../components/Layable";
import { MilkableComponent } from "../components/Milkable";
import { ShearableComponent } from "../components/Shearable";
import { ButcherableComponent } from "../components/Butcherable";
import { ZoneComponent } from "../components/Zone";
import { SleepableComponent } from "../components/Sleepable";
import { ConnectableComponent } from "../components/Connectable";

export class ComponentFactory {
  static create(
    components: ComponentConfig[],
    entity: Entity,
    definition: EntityConfig & EntityDefinition,
  ): Map<ComponentName, Component> {
    const map = new Map<ComponentName, Component>();

    for (const component of components) {
      let comp: Component | null = null;

      switch (component.name) {
        case ComponentName.ANIMATION:
          comp = new AnimationComponent(
            entity,
            configs.animations[entity.name] ?? {},
          );
          break;
        case ComponentName.BEHAVIOR_QUEUE:
          comp = new BehaviorQueue(entity);
          break;
        case ComponentName.BODY:
          comp = new BodyComponent(entity, component.config);
          break;
        case ComponentName.POINTABLE:
          comp = new PointableComponent(entity);
          break;
        case ComponentName.TEXTURE:
          comp = new TextureComponent(
            entity,
            component.config,
            `${entity.name}_texture`,
          );
          break;
        case ComponentName.PICKABLE:
          comp = new PickableComponent(entity, definition.loose);
          break;
        case ComponentName.INVENTORY:
          comp = new InventoryComponent();
          break;
        case ComponentName.HOVERABLE:
          comp = new HoverableComponent(entity);
          break;
        case ComponentName.DAMAGEABLE:
          comp = new DamageableComponent();
          break;
        case ComponentName.DESTRUCTIBLE:
          comp = new DestructibleComponent(component.config);
          break;
        case ComponentName.TRANSITION:
          comp = new TransitionComponent(entity, component.config);
          break;
        case ComponentName.INTERACTABLE:
          comp = new InteractableComponent(entity);
          break;
        case ComponentName.CLOCK:
          comp = new ClockComponent(entity);
          break;
        case ComponentName.BOUNCE:
          comp = new BounceComponent(entity, component.config);
          break;
        case ComponentName.LIGHT:
          comp = new LightComponent(entity, component.config);
          break;
        case ComponentName.GLIMMER:
          comp = new GlimmerComponent(entity, component.config);
          break;
        case ComponentName.TEXTURE_ANIMATION:
          comp = new TextureAnimationComponent(entity, component.config);
          break;
        case ComponentName.FARMABLE:
          comp = new FarmableComponent(entity);
          break;
        case ComponentName.GROWABLE:
          comp = new GrowableComponent(entity, component.config, definition.crop);
          break;
        case ComponentName.FELLABLE:
          comp = new FellableComponent(entity);
          if (definition.hive && component.config.hive)
            map.set(
              ComponentName.HIVE,
              new HiveComponent(entity, component.config.hive),
            );
          break;
        case ComponentName.CRITTERS:
          comp = new CrittersComponent(entity, component.config);
          break;
        case ComponentName.MINEABLE:
          comp = new MineableComponent(entity);
          break;
        case ComponentName.AURA:
          comp = new AuraComponent(entity, component.config);
          break;
        case ComponentName.EYES:
          comp = new EyesComponent(entity, component.config);
          break;
        case ComponentName.STORAGE:
          comp = new StorageComponent(entity, component.config);
          break;
        case ComponentName.SWITCH:
          comp = new SwitchComponent(entity, component.config);
          break;
        case ComponentName.FOLLOW:
          comp = new FollowComponent(entity, component.config);
          break;
        case ComponentName.TRAP:
          comp = new TrapComponent(entity, component.config);
          break;
        case ComponentName.JUMPABLE:
          comp = new JumpableComponent(entity, component.config);
          break;
        case ComponentName.AMBIENT_SOUND:
          comp = new AmbientSoundComponent(entity, component.config);
          break;
        case ComponentName.WINDSWAY:
          comp = new WindswayComponent(entity);
          break;
        case ComponentName.CAPTURABLE:
          comp = new CapturableComponent(entity, component.config);
          break;
        case ComponentName.FEEDABLE:
          comp = new FeedableComponent(entity, component.config);
          break;
        case ComponentName.MATURABLE:
          comp = new MaturableComponent(entity, component.config);
          break;
        case ComponentName.LAYABLE:
          comp = new LayableComponent(entity, component.config);
          break;
        case ComponentName.MILKABLE:
          comp = new MilkableComponent(entity, component.config);
          break;
        case ComponentName.SHEARABLE:
          comp = new ShearableComponent(entity, component.config);
          break;
        case ComponentName.BUTCHERABLE:
          comp = new ButcherableComponent(entity);
          break;
        case ComponentName.SLEEPABLE:
          comp = new SleepableComponent(entity, component.config);
          break;
        case ComponentName.CONNECTABLE:
          comp = new ConnectableComponent(entity, component.config);
          break;
        case ComponentName.ZONE:
          if (definition.zone) comp = new ZoneComponent(entity, definition.zone);
          break;
      }

      if (comp) map.set(component.name, comp);
    }

    return map;
  }
}
