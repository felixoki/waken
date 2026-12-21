import { Server, Socket } from "socket.io";
import {
  ComponentName,
  EntityName,
  Event,
  ImprovementName,
} from "../types/index.js";
import { MAX_CRAFT, RANGE_INTERACTING } from "../globals.js";
import { World } from "../World.js";
import { configs } from "../configs/index.js";
import { handlers } from "./index.js";

export const crafter = {
  craft: (
    data: {
      crafter: EntityName;
      output: EntityName;
      recipe?: number;
      entityId?: string;
      count?: number;
    },
    socket: Socket,
    io: Server,
    world: World,
  ) => {
    const player = world.players.getBySocketId(socket.id);
    if (!player) return;

    const entity = data.entityId && world.entities.get(data.entityId);
    const near =
      !!entity &&
      entity.name === data.crafter &&
      entity.map === player.map &&
      Math.hypot(entity.x - player.x, entity.y - player.y) <= RANGE_INTERACTING;

    if (!near && !world.economy.has(ImprovementName.ORDERS)) return;

    const def = configs.entities[data.crafter];
    if (!def) return;

    const component = def.components.find(
      (c) => c.name === ComponentName.CRAFTER,
    );
    if (!component || component.name !== ComponentName.CRAFTER) return;

    const { recipes } = component.config;
    const currentTier = world.economy.getTier();

    const recipe = recipes.find(
      (r, i) =>
        r.output === data.output &&
        r.tier <= currentTier &&
        (data.recipe === undefined || i === data.recipe),
    );
    if (!recipe) return;

    const wanted = Math.min(
      MAX_CRAFT,
      Math.max(1, Math.floor(Number(data.count) || 1)),
    );
    const count = recipe.ingredients.reduce(
      (n, ing) => Math.min(n, Math.floor(world.items.get(ing.item) / ing.quantity)),
      wanted,
    );
    if (count < 1) return;

    for (const ing of recipe.ingredients)
      world.items.remove(ing.item, ing.quantity * count);

    const outputDef = configs.entities[data.output];
    const stackable = outputDef?.metadata?.stackable ?? false;
    const entries = stackable
      ? [{ name: data.output, quantity: recipe.quantity * count, stackable }]
      : Array.from({ length: count * recipe.quantity }, () => ({
          name: data.output,
          quantity: 1,
          stackable,
        }));

    handlers.item.give(player, entries, socket, world, data.crafter);
    socket.emit(Event.CRAFTER_CRAFT);
    handlers.broadcast.store(io, world);
    handlers.broadcast.economy(io, world);
  },
};
