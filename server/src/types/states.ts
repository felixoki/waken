export enum StateName {
  IDLE = "idle",
  WALKING = "walking",
  RUNNING = "running",
  FLYING = "flying",
  JUMPING = "jumping",
  CASTING = "casting",
  SLASHING = "slashing",
  ROLLING = "rolling",
  DASHING = "dashing",
  THROWING = "throwing",
  FISHING = "fishing",
  FELLING = "felling",
  MINING = "mining",
  RAKING = "raking",
  WATERING = "watering",
  WARNING = "warning",
  SLEEPING = "sleeping",
  SWIMMING = "swimming",
  DEAD = "dead",
  WORKING = "working",
}

export interface StateResolution {
  state: StateName;
  needsUpdate: boolean;
}
