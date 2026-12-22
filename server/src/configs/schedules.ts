import {
  ANCHOR,
  AWAY,
  EntityName,
  Schedule,
  ScheduleRule,
  SpotName,
  TimePhase,
} from "../types";

const night: ScheduleRule = { phases: [TimePhase.NIGHT], target: AWAY };

const rain: ScheduleRule = { when: { raining: true }, target: AWAY };

const closing: ScheduleRule = { from: [0.7, 0.9], target: AWAY };

const tavern = (spot: SpotName, chance: number): ScheduleRule => ({
  from: [0.5, 0.58],
  until: [0.68, 0.85],
  chance,
  target: spot,
});

const bath = (spot: SpotName, from: number, until: number): ScheduleRule => ({
  from: [0.18, 0.22],
  until: [0.28, 0.32],
  draw: { name: "bath", from, until },
  target: spot,
});

const cult: Schedule = [{ when: { tier: 2 }, target: ANCHOR }, { target: AWAY }];

const visit = (spot: SpotName): Schedule => [
  {
    phases: [TimePhase.DAY],
    from: [0.12, 0.2],
    until: [0.36, 0.46],
    chance: 0.7,
    when: { tier: 2 },
    target: spot,
  },
  ...cult,
];

export const schedules: Partial<Record<EntityName, Schedule>> = {
  [EntityName.VISITOR1]: visit(SpotName.ED_TAR_SQUARE),
  [EntityName.VISITOR2]: visit(SpotName.ED_TAR_STALL),
  [EntityName.CULT_TENT]: cult,
  [EntityName.TANNER]: [tavern(SpotName.TAVERN_TARRO, 0.7)],
  [EntityName.CITIZEN7]: [tavern(SpotName.TAVERN_ESKEN, 0.5), night],
  [EntityName.HELPER1]: [night],
  [EntityName.HELPER2]: [night],
  [EntityName.STUDENT]: [rain, night],
  [EntityName.CITIZEN1]: [tavern(SpotName.TAVERN_EMY, 0.3), night],
  [EntityName.CITIZEN2]: [tavern(SpotName.TAVERN_FAIRE, 0.3), night],
  [EntityName.CITIZEN3]: [tavern(SpotName.TAVERN_DUNEAS, 0.6), night],
  [EntityName.CITIZEN4]: [bath(SpotName.BATHHOUSE_ENNOR, 0, 1 / 3), closing],
  [EntityName.CITIZEN5]: [closing],
  [EntityName.CITIZEN6]: [closing],
  [EntityName.CITIZEN8]: [
    bath(SpotName.BATHHOUSE_ELLIN, 1 / 3, 2 / 3),
    closing,
  ],
  [EntityName.CITIZEN9]: [night],
  [EntityName.CITIZEN10]: [
    {
      phases: [TimePhase.DAY],
      when: { stock: { [EntityName.BREAD]: 1 } },
      target: SpotName.LAKE_GLIMBLID,
    },
    tavern(SpotName.TAVERN_GLIMBLID, 0.3),
    night,
  ],
  [EntityName.CITIZEN11]: [night],
  [EntityName.CITIZEN12]: [night],
  [EntityName.CITIZEN13]: [tavern(SpotName.TAVERN_TELLIS, 0.4), night],
  [EntityName.GREENGROCER]: [
    {
      from: [0.4, 0.43],
      until: [0.47, 0.5],
      chance: 0.25,
      target: SpotName.BATHHOUSE_AURIN,
    },
  ],
};
