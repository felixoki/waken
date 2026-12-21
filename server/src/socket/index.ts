import { Server, Socket } from "socket.io";
import { handlers } from "../handlers/index.js";
import { tryCatch } from "../utils/tryCatch.js";
import {
  DevCommand,
  Direction,
  Event,
  Input,
  Hit,
  Transition,
  Spot,
  EntityConfig,
  SpellName,
  EntityName,
  ImprovementName,
  SlotReference,
  SlotType,
  SlotZone,
  PlaceBuildData,
  DestroyBuildData,
  FishingSync,
  FishCatch,
  HarvestData,
  PlantData,
} from "../types/index.js";
import { World } from "../World.js";
import { NodeId } from "../types/dialogue.js";

type SocketEvent = {
  event: string;
  handler(...args: unknown[]): void | Promise<void>;
};

export function registerHandlers(io: Server, socket: Socket, world: World) {
  const events: SocketEvent[] = [
    /**
     * Player
     */
    {
      event: Event.PLAYER_CREATE,
      handler: () =>
        handlers.player.create(
          socket,
          io,
          world,
          typeof socket.data.playerId === "string"
            ? socket.data.playerId
            : undefined,
          typeof socket.data.name === "string" ? socket.data.name : undefined,
        ),
    },
    {
      event: "disconnect",
      handler: () => handlers.player.delete(io, socket, world),
    },
    {
      event: Event.PLAYER_INPUT,
      handler: (data: Input) => handlers.player.input(data, socket, io, world),
    },
    {
      event: Event.PLAYER_VISIBILITY,
      handler: (hidden: boolean) =>
        handlers.authority.visibility(io, socket, world, !!hidden),
    },
    {
      event: Event.PLAYER_FALL,
      handler: () => handlers.player.fall(socket, io, world),
    },
    {
      event: Event.PLAYER_TRANSITION,
      handler: (data: Transition) =>
        handlers.player.transition(data, io, socket, world),
    },
    /**
     * Entity
     */
    {
      event: Event.ENTITY_CREATE,
      handler: (data: Omit<EntityConfig, "id" | "createdAt">) => {
        handlers.entity.create(data, socket, io, world);
      },
    },
    {
      event: Event.ENTITY_INPUT,
      handler: (data: Partial<Input>) =>
        handlers.entity.input(data, socket, world),
    },
    {
      event: Event.ENTITY_PICKUP,
      handler: (data: string) =>
        handlers.entity.pickup(data, socket, io, world),
    },
    {
      event: Event.ENTITY_SPOTTED_PLAYER,
      handler: (data: Spot) => handlers.entity.spot(data, socket, world),
    },
    {
      event: Event.ENTITY_TOGGLE,
      handler: (data: string) =>
        handlers.entity.toggle(data, socket, io, world),
    },
    {
      event: Event.ENTITY_FLEE,
      handler: (data: string) => handlers.entity.flee(data, socket, io, world),
    },
    {
      event: Event.EXTRACT_MATERIAL,
      handler: (data: { id: string }) =>
        handlers.entity.extract(data, socket, io, world),
    },
    {
      event: Event.ENTITY_DIALOGUE_ITERATE,
      handler: (data: {
        entityId: string;
        nodeId: NodeId;
        facing?: Direction;
      }) =>
        handlers.dialogue.iterate(
          data.entityId,
          socket,
          io,
          world,
          data.nodeId,
          data.facing,
        ),
    },
    {
      event: Event.ENTITY_DIALOGUE_END,
      handler: (data: string) =>
        handlers.dialogue.end(data, socket, io, world),
    },
    {
      event: Event.VILLAIN_ENCOUNTER,
      handler: (data: string) =>
        handlers.encounter.start(data, socket, io, world),
    },
    {
      event: Event.CUTSCENE_READY,
      handler: () => handlers.encounter.ready(socket, io, world),
    },
    /**
     * Items
     */
    {
      event: Event.ITEM_HAND_OVER,
      handler: (data: { entityId: string }) =>
        handlers.item.handOver(data, socket, io, world),
    },
    {
      event: Event.ITEM_CONSUME,
      handler: (data: { name: string }) =>
        handlers.item.consume(data, socket, io, world),
    },
    {
      event: Event.ITEM_SOLIDIFY,
      handler: (data: { index: number }) =>
        handlers.taming.solidify(data, socket, io, world),
    },
    {
      event: Event.INVENTORY_SORT,
      handler: () => handlers.item.sort(socket, world),
    },
    {
      event: Event.ITEM_DROP,
      handler: (data: {
        index: number;
        quantity?: number;
        zone?: SlotZone;
      }) => handlers.item.drop(data, socket, world),
    },
    {
      event: Event.ITEM_COURIER,
      handler: (data: { index: number; quantity?: number }) =>
        handlers.item.courier(data, socket, io, world),
    },
    {
      event: Event.BUILD_PLACE,
      handler: (data: PlaceBuildData) =>
        handlers.build.place(data, socket, io, world),
    },
    {
      event: Event.BUILD_DESTROY,
      handler: (data: DestroyBuildData) =>
        handlers.build.demolish(data, socket, io, world),
    },
    /**
     * Farming
     */
    {
      event: Event.ENTITY_PLANT,
      handler: (data: PlantData) =>
        handlers.farming.plant(data, socket, io, world),
    },
    {
      event: Event.ENTITY_HARVEST,
      handler: (data: HarvestData) =>
        handlers.farming.harvest(data, socket, io, world),
    },
    {
      event: Event.ENTITY_WATER,
      handler: (data: { id: string }) =>
        handlers.farming.water(data, socket, io, world),
    },
    {
      event: Event.ENTITY_GROW,
      handler: (data: { id: string; stage: number }) =>
        handlers.farming.grow(data, socket, io, world),
    },
    {
      event: Event.ENTITY_WITHER,
      handler: (data: { id: string }) =>
        handlers.farming.wither(data, socket, io, world),
    },
    {
      event: Event.ENTITY_FISH,
      handler: (data: FishCatch) =>
        handlers.fishing.catch(data, socket, io, world),
    },
    {
      event: Event.FISHING_PHASE,
      handler: (data: FishingSync) =>
        handlers.fishing.phase(data, socket, world),
    },
    {
      event: Event.FISHING_WEIGH,
      handler: (data: { entityId: string; action?: "weigh" | "records" }) =>
        handlers.fishing.weigh(data, socket, world),
    },
    {
      event: Event.ENTITY_CAPTURE,
      handler: (data: { id: string }) =>
        handlers.taming.capture(data, socket, io, world),
    },
    {
      event: Event.ENTITY_FEED,
      handler: (data: { id: string; food: EntityName }) =>
        handlers.taming.feed(data, socket, io, world),
    },
    {
      event: Event.ENTITY_MATURE,
      handler: (data: { id: string }) =>
        handlers.taming.mature(data, socket, io, world),
    },
    {
      event: Event.ENTITY_LAY,
      handler: (data: { id: string }) =>
        handlers.taming.lay(data, socket, io, world),
    },
    {
      event: Event.ENTITY_MILK,
      handler: (data: { id: string }) =>
        handlers.taming.milk(data, socket, io, world),
    },
    {
      event: Event.ENTITY_SHEAR,
      handler: (data: { id: string }) =>
        handlers.taming.shear(data, socket, io, world),
    },
    {
      event: Event.ENTITY_BUTCHER,
      handler: (data: { id: string }) =>
        handlers.taming.butcher(data, socket, io, world),
    },
    /**
     * Shared
     */
    {
      event: Event.HIT,
      handler: (data: Hit) => handlers.combat.hit(data, socket, io, world),
    },
    /**
     * Party
     */
    {
      event: Event.PARTY_CREATE,
      handler: () => handlers.party.create(socket, world),
    },
    {
      event: Event.PARTY_JOIN,
      handler: (data: string) => handlers.party.join(data, socket, world),
    },
    {
      event: Event.PARTY_LEAVE,
      handler: () => handlers.party.leave(socket, io, world),
    },
    {
      event: Event.PARTY_START,
      handler: () => handlers.party.start(socket, io, world),
    },
    /**
     * Sleep
     */
    {
      event: Event.PLAYER_SLEEP,
      handler: (data: { entityId: string }) =>
        handlers.sleep.enter(data, socket, io, world),
    },
    {
      event: Event.PLAYER_WAKE,
      handler: (data: { direction?: Direction }) =>
        handlers.sleep.request(data, socket, io, world),
    },
    {
      event: Event.PLAYER_CAST,
      handler: (data: { name: SpellName; targetId?: string; form?: EntityName }) =>
        handlers.spell.cast(data, socket, io, world),
    },
    {
      event: Event.ENTITY_CAST,
      handler: (data: { id: string; name: SpellName }) =>
        handlers.spell.entity(data, socket, io, world),
    },
    /**
     * Spells
     */
    {
      event: Event.SPELL_LEARN,
      handler: (data: { spell: SpellName; entity: EntityName }) =>
        handlers.spell.learn(data, socket, world),
    },
    /**
     * Storage
     */
    {
      event: Event.STORAGE_OPEN,
      handler: (data: { entityId: string }) =>
        handlers.storage.open(data, socket, world),
    },
    {
      event: Event.STORAGE_CLOSE,
      handler: (data: { entityId: string }) =>
        handlers.storage.close(data, socket, io, world),
    },
    {
      event: Event.SLOT_MOVE,
      handler: (data: {
        source: SlotReference;
        target: SlotReference;
        type: SlotType;
        quantity?: number;
      }) => handlers.storage.move(data, socket, world),
    },
    {
      event: Event.STORAGE_TAKE_ALL,
      handler: (data: { entityId: string }) =>
        handlers.storage.takeAll(data, socket, world),
    },
    /**
     * Crafter
     */
    {
      event: Event.CRAFTER_CRAFT,
      handler: (data: {
        crafter: EntityName;
        output: EntityName;
        recipe?: number;
        entityId?: string;
        count?: number;
      }) => handlers.crafter.craft(data, socket, io, world),
    },
    {
      event: Event.ECONOMY_UPGRADE,
      handler: () => handlers.economy.upgrade(io, world),
    },
    {
      event: Event.ECONOMY_IMPROVE,
      handler: (data: { name: ImprovementName }) =>
        handlers.economy.improve(data, io, world),
    },
    {
      event: Event.PING,
      handler: (ack: unknown) => {
        if (typeof ack === "function") ack();
      },
    },
    /**
     * Dev
     */
    {
      event: Event.DEV_COMMAND,
      handler: (data: { name: DevCommand; args: string[] }) =>
        handlers.dev.run(data, socket, io, world),
    },
  ];

  events.forEach(({ event, handler }) => {
    socket.on(event, async (...args) => {
      const { error } = await tryCatch((async () => handler(...args))());

      if (error)
        console.error(`Error handling event "${event}": ${error.message}`);
    });
  });
}
