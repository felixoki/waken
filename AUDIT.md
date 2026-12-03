# Audit — 7.11.2026

Pre–early-access polish audit. Scope: every file in `client/src`, `server/src`, `scripts`, `tiled`, `plans`, and every asset in `client/public`.

Automated checks:
- `typecheck`: clean.
- Server tests: 102/102 pass.
- `verify:story`: passes.
- `verify:sheets` and `verify:tiles`: pass under `/usr/bin/python3`. They fail via npm, because Homebrew `python3` has no Pillow.
- `verify:maps`: fails, because 3 `.tmx` files were never exported.

Severity: 🟥 blocker · 🟧 high · 🟨 medium · ⬜ low. ✔ = I verified the claim in the code myself.

Status: ☐ open · ◐ claimed (date) · ✅ done (commit) · ✖ won't fix (reason). Work items with the `fix-audit-item` skill. IDs are permanent: never renumber.

---

## 0. Fix first

| ID | Status | Area | Issue |
|---|---|---|---|
| S0.1 | ✅ 8b45351 | Progression | ✔ Tier 5 needs 200 wood, but the store caps at 150 (`tiers.ts:37`, `globals.ts:647`). Tier 5 is unreachable |
| S0.2 | ✅ 3403a8a | Progression | ✔ Tomato seed only comes from a recipe that needs a tomato (`people.ts:1203`). The 3→4 upgrade is impossible |
| S0.3 | ✅ 430ace2 | Progression | Each draught's recipe tier is one higher than its unlock, so the first draught needed a swamp good. Corrected on 8.11.2026: the cave is unlock 0 (3 forest entrances), so quartz and seeds were reachable, and dungeon walls already place candles. The real break was bone (glass → vial → The Further), only from goblins or the temple; caves now spawn remains. Without that, only the Nightcap got you past tier 2, and refusing Tellis (`people.ts:2826`) lost it for good |
| S0.4 | ✖ Felix's own test item | Content | ✔ A Giant's Stalk (unlock 5) lies loose in the village (`village.tmx:10444`, object `Potion6`). It opens everything on day one |
| S0.5 | ✖ cheating is not a concern | Server | ✔ The `ENTITY_CREATE` socket event takes any `EntityConfig` from a client (`socket/index.ts:59`), which allows infinite items. The client never sends it, so remove it |
| S0.6 | ✖ a crash that restores the last autosave is safer than running on half-applied state | Server | ✔ A sync throw in any handler escapes `Promise.resolve(handler())` (`socket/index.ts:332`). That becomes an unhandled rejection and kills the world. There are no process-level handlers and no guard around the tick |
| S0.7 | ✖ losing up to 30 s on shutdown is acceptable | Server | ✔ Shutdown never saves the world (`index.ts:61-65`). The idle reaper, `pm2 restart` and deploys all lose up to 30 s |
| S0.8 | ✅ a3dd8cd | Server | A Postgres error at boot makes `load.world` return null, so a fresh tmx world is built. Autosave then overwrites the real save (`world.ts:11`, `load.ts:21`) |
| S0.9 | ✖ current behavior is correct; a duplicate player id is practically impossible | Net | A disconnect is invisible: no `disconnect`, reconnect or resync, so the game freezes silently (`Socket.ts:25`). Reconnect also races `player.create` and can leave a ghost session or duplicate items (`player.ts:46-120`) |
| S0.10 | ✅ 54fd863 | Client perf | ✔ All 12 map scenes update every frame while hidden (`Scene.ts:133`, `Main.ts:122-140`; they use `setVisible(false)`, not `sleep`) |
| S0.11 | ✖ Measured old vs new in game: melee no difference (2.5 ms per frame either way), claw average equal and peak worse with pooled emitters; no stutter in play. Revisit if real performance issues show up | Client perf | `claw` creates 480 emitters, 840 timers and about 15k particles per cast. A full melee combo creates about 585 emitters. `dissolve` creates one Arc and one tween per pixel (`vfx/emitters.ts:709-1172`). Still open from the old audit |
| S0.12 | ✅ 8502a1e | Audio perf | Every music and ambience file is decoded at boot, about 660 MB of PCM in RAM (`Main.ts:92`, `loaders/Sound.ts`). `storm1.ogg` alone is 279 s |
| S0.13 | ✖ deferred to the player identity feature (Steam, names) in the DEVLOG backlog | Security | Identity is a bare localStorage UUID. It is broadcast to every client, and the world never checks it against `world_members` (`player.ts:40`, `Menu.tsx:14`) |
| S0.14 | ✅ 418e647 | Security | `POST /worlds/:id/start` forks a process for any string, with no membership check, cap or rate limit (`lobby.ts:153`) |
| S0.15 | ✅ 4d7efb9 | UX | No volume UI. `SoundManager.setVolume` has no caller and the Settings button is disabled (`Settings.tsx:171`) |

---

## 1. Missing small functionality

The ones you named, all confirmed:
- `S1.1` ✅ 8351c7e 🟧 **No pickup toast.** No toast or notification system exists at all. Proposal: one `Event.NOTIFY {text, kind, sound?}` socket event plus a `Toasts.tsx`. Hook points: `entity.pickup` after `INVENTORY_SYNC` (`entity.ts:136`) and `item.give` (`item.ts:198`, which covers harvest, craft and fish).
- `S1.2` ✅ d733b5e 🟧 **No tier-up sound.** The toast is done in S1.1 (`NoticeKind.TIER` and `IMPROVEMENT`, sent from `economy.upgrade` and `economy.improve`). Still missing: a success sound for both, which doesn't exist yet.
- `S1.3` ✅ 73f4f59 🟧 **No partial stack take.** `SLOT_MOVE` has no `quantity` (`storage.ts:342-481`, `Provider.tsx:118`). Add `quantity?`, make shift-drag move half, and add a "Take…" amount picker. Chest items have no context menu today (`Storage.tsx:70`).
- `S1.4` ✅ b83b517 🟧 **No rebinding.** Keys are hard-coded (`Input.ts:32-44`) and mouse actions too (`Input.ts:162`, `Build.ts:90`). The Controls screen is a separate static table (`Settings.tsx:9`). Use one `bindings` map that is saved, drives `addKeys`, and renders the Controls screen.

Silent failures (no feedback today):
- `S1.5` ✅ cb76a58 🟧 Inventory full on pickup. Pickup is also all-or-nothing, so 3 free spaces against a stack of 5 takes none (`entity.ts:133`, `Pickable.ts:56`).
- `S1.6` ✅ f5e42c2 🟧 No death or wipe screen. The inventory is cleared with no message (`Main.ts:1212-1233, 1302-1321`).
- `S1.7` ✅ 506c6a9 🟧 Party "Leave" inside the realm wipes the inventory with no confirmation (`Party.tsx:56`, `party.ts:206`).
- `S1.8` ✅ cb76a58 🟨 Pickup removes the item before the server confirms. If the server rejects it, it vanishes locally but stays on the server (`Pickable.ts:58`).
- `S1.9` ✅ d3d2a23 🟨 Craft overflow spills on the ground silently. The COLLECT sound plays before the server confirms (`crafter.ts:54`, `Main.ts:926`).
- `S1.10` ✖ not reachable: buttons disable when unaffordable, race losers get the broadcast toast 🟨 Upgrade or improve can't afford, or lost a race (`economy.ts:11-33`). The handler isn't passed the `socket`.
- `S1.11` ✅ 7a214c1 🟨 `PLAYER_TRANSITION_DENIED` carries no reason, e.g. locked area or dream too shallow (`player.ts:387,403`, `party.ts:513`).
- `S1.12` ✅ 4a7e20e 🟨 Bed occupied (`sleep.ts:47`), chest in use (`storage.ts:115`), NPC busy (`dialogue.ts:166`), party join refused (`party.ts:164-171`).
- `S1.13` ✅ 5dee3d2 🟨 Wrong tool: the rock or tree just becomes non-interactive. It should show "Needs a pickaxe" (`Mineable.ts:43`, `Fellable.ts:37`).
- `S1.14` ✅ 48963b8 🟨 No mana, or casting in a sacred map (`Casting.ts:98`, `combat.ts:38`).
- `S1.15` ✅ df325ab 🟨 Courier deposit into a full store plays COLLECT anyway (`item.ts:61`, `Main.ts:849`).
- `S1.16` ✅ e8381da ⬜ ~~Food plays DRINK.~~ (left to S2.18c) Health potions can be drunk at full health (`item.ts:236`, `Main.ts:836`).
- `S1.17` ✅ c4e0258 ⬜ Build panel with no hammer, or on a non-build map: no hint (`Build.ts:41`).

Inventory, chest and crafter:
- `S1.18` ✅ 5e5c3dc 🟨 Deposit with `index:-1` never merges into a partial stack, so it fails when the chest has no empty slot (`storage.ts:302`).
- `S1.19` ✅ 76c64bf 🟨 No quick transfer and no "Deposit all". "Take all" exists since S1.3. Shift-click is taken by the split window, so quick transfer needs another input (Valheim uses right-click). Done as double-click on a slot while a chest is open; a bulk "Deposit all" was decided against.
- `S1.20` ✅ ee62b56 🟨 Crafter makes one at a time; no "craft N" or "craft max". Recipe tooltips don't show have/need (`Crafter.tsx:89`, `Item.tsx:375`).
- `S1.21` ✅ split ⬜ Drop and courier always take the whole stack. No sort. Dragging onto the world does nothing. Hotbar slots have no context menu.
  - `S1.21a` ✅ 3eef2c5 Partial drop and courier: quantity from the split picker or a held split stack.
  - `S1.21b` ✅ ddd03b2 Dragging an item, or a held split stack, onto the world drops it.
  - `S1.21c` ✅ 9a92db2 Sort button: merge stacks, order by group then name, empties last.
  - `S1.21d` ✖ consume and learn are inventory-only by design; drop from the hotbar is covered by S1.21b Hotbar context menu.
- `S1.22` ✖ no flash, React 18 batches the two updates; a sync arriving after close reopens the chest, but only within one round trip and harmlessly ⬜ Every `STORAGE_SYNC` re-fires `STORAGE_OPEN`, so slots flash empty (`Main.ts:940`, `Storage.tsx:14`).
- `S1.23` ✖ 1fad3b7 harmless: the first sync replaces the 24 before the panel opens (initial size now INVENTORY_SIZE), and the `""` ids are all disabled ⬜ Inventory initialises 24 slots while `INVENTORY_SIZE` is 20 (`Inventory.tsx:23`). Disabled slots all register dnd id `""` (`Item.tsx:64`).
- `S1.24` ✅ 940a442 ⬜ Status effects show the raw enum name, with no icon or description. Now a display name and a hover description; icons not yet (Felix) (`Effects.tsx:68`).

Panels and input:
- `S1.25` ✅ 226ba91 🟧 Esc only toggles pause. It never closes a chest, crafter, dialogue, party screen or context menu (`Input.ts:60`).
- `S1.26` ✖ worlds should not pause, menu stays a non-pausing overlay 🟧 Input leaks under the pause menu (WASD, Space, Q/E, Tab). Solo worlds don't pause (`Settings.tsx:117`). Reuse `InputManager.mute`.
- `S1.27` ✅ f7e4b9f 🟨 Dragon form desyncs Tab: some panels ignore it and some don't, and the desync is permanent (`Economy.tsx:66`, `Seeds.tsx:13`, `Build.tsx:15` vs `Inventory.tsx:46`). Use one shared `uiOpen` state.
- `S1.28` ✅ c952230 🟨 Improvements never closes when you walk away (`Improvements.tsx:15`). Storage, Crafter and Improvements have no close button.
- `S1.29` ✅ 179c842 🟨 No number keys or mouse wheel for hotbar slots (`Input.ts:106`).
- `S1.30` ✅ 0e47c0f ⬜ Opening Crafter or Improvements depends on listener registration order (`Inventory.tsx:70`). Chart overlaps Economy (`Chart.tsx:78`). The seed or build ghost stays after the panel closes.
  - `S1.30a` ✅ 0e47c0f Crafter and Improvements open the panels themselves, so it no longer depends on listener order.
  - `S1.30b` ✖ the map may cover the rest of the UI (Felix).
  - `S1.30c` ✖ intended: keeping the selection lets you place with the panel closed and see where (Felix).
- `S1.31` ✅ 332ebed 🟨 The Tab layout has no overflow handling in the fixed 1280×720 window (`App.tsx:82`).
  - `S1.31a` ✅ 8ce9b9a Layout: Economy top right and hidden behind chest, crafter and Improvements; tier upgrade in Improvements; Spellbook, Seeds and Build as one tabbed card; crafter tabs no longer wrap. Party button bottom right, party menus close the panels (c0040c7).
  - `S1.31b` ✅ 332ebed The UI doesn't scale with the screen: it's sized for 1280×720 and shrinks to a third at 4K. Scale it by min(width / 1280, height / 720) through the root font size.

Dialogue and party:
- `S1.32` ✖ click-only by design: numbered replies and Enter felt wrong 🟨 Dialogue is mouse-only: no number keys or Enter. Esc closes it since S1.25 (`Dialogue.tsx:110`).
- `S1.33` ✅ 2e5bc23 ⬜ A choice with no `next` and no END keeps the panel open (`Dialogue.tsx:46`). Add a verifier rule.
- `S1.34` ◐ 2026-11-14 🟨 The party list shows UUID prefixes because there are no display names. Start is disabled with no reason given, and there's no ready indicator (`Party.tsx:45,132`).
  - `S1.34a` ✅ e160838 Ready dot per member and a reason under a disabled Start.
  - `S1.34b` ☐ Display names instead of UUID prefixes (party list, lobby list, join and leave toasts). Names come later.

Settings, menus and connection:
- `S1.35` ✖ the game is always 1280×720 by design 🟧 The window is fixed 1280×720 with `resizable:false`. No fullscreen and no saved size (`app/main.ts:9`).
- `S1.36` ✖ not needed for early access 🟨 No UI scale or colourblind support. Bars rely on red and green alone.
- `S1.37` ✅ f0cf894 🟨 The disabled Save button is misleading while autosave runs. Show a "saved" indicator.
- `S1.38` ✅ 771028e 🟧 Loading screen: if `PLAYER_CREATE_LOCAL` never arrives, the player is stuck grey with no way out (`Loading.tsx:36`, `ui.ts:11`).
- `S1.39` ✅ 8552ceb 🟨 `connect_error` isn't handled, so a refused connection waits 10 s before "timed out" (`Menu.tsx:182`). All errors read "Failed to …".
- `S1.50` ✅ 730c62f 🟧 New worlds fail with "Couldn't reach the world server". Regression from S1.39: the lobby replies with the port as soon as it forks the world (`lobby.ts` POST `/worlds`, `/start`, `/join`), the world only listens ~0.5 s later (`index.ts`), and since 8552ceb the menu aborts on the first `connect_error` instead of letting socket.io retry. Found in play. Each failed attempt leaves a stray world in the list.
- `S1.40` ✅ b520a8a 🟨 "Quit" is `location.reload()`. There's no quit to desktop, and the main menu has no Quit, Settings or Credits (`Settings.tsx:184`, `Menu.tsx:263`).
- `S1.41` ✅ 49674a6 ⬜ Worlds can't be deleted or renamed. The shared `loading` flag shows "Starting…" on every row.
- `S1.42` ✅ 9e6010e ⬜ The Controls list leaves out hotbar click. (Attack / interact and Demolish rows added in S1.4.)
- `S1.49` ✅ 9e6010e 🟧 The Controls screen needs a redesign. It's too crowded, and at times it breaks (`Settings.tsx`). Found in play. 18 rows in one column filled the screen up to the Back button, and "Move stack to or from a chest" wrapped. Now three grouped columns.

HUD:
- `S1.43` ✅ c144a6b 🟨 `Interface.ts:50` runs `JSON.stringify` on damaged entities in every scene, every frame. React re-renders at 60 fps while any damaged entity is on screen. Health-bar position is relative to the player, not the camera.
- `S1.44` ✅ acb577f 🟨 The FPS counter always shows, and it calls setState every rAF (`App.tsx:31-51`).
- `S1.45` ✅ 78f8df8 ⬜ Damage numbers are fixed to the screen and slide when the camera moves (`combat.ts:221`, `DamageNumbers.tsx:54`). Growable and Feedable tooltips don't follow their target.
- `S1.46` ✅ 541f230 ⬜ The boss bar vanishes instantly at its last value: the killing blow sends no `ENTITY_HURT`, only `ENTITY_DESTROY` (`combat.ts:490`), so the bar never drains to 0 (the missing boss outro this caused is fixed in a6edc0b). ~~Effect timers use the client clock against the server's `expiresAt`~~ (✖ unreachable with synced clocks; the timer shows whole seconds). Stats show no numbers.
- `S1.47` ✅ a6edc0b 🟧 ✔ The villain's health bar stays on screen after a party wipe, and after any map change during the fight. Found in play. Since S0.10, `handlers.player.transition` puts the old scene to sleep at once (`player.ts:117`), so its `InterfaceManager` never runs the update that clears the bar. The new scene has `visible: false` cached and never emits `null` either (`Interface.ts:59`). Each scene keeps its own `boss` cache, but they all drive one shared `Boss.tsx`.
- `S1.48` ✅ f982200 🟧 ✔ Mob and player health bars stay on screen after a party wipe, and after any map change with a damaged entity in view. Found in play. Same cause as S1.47: the old scene sleeps at once (`player.ts:117`), so its `InterfaceManager` never emits the empty list, and the new scene has `last === "[]"` cached and skips emitting it too (`Interface.ts:22`). All scenes drive one shared `Entities.tsx`.

---

## 2. Sound

Root cause: the entity schema has no hurt or death sound field (`types/entities.ts:34`), and no `.tsx` plays any sound (UI components can emit `Event.SOUND_PLAY` since S2.27a).

System:
- See S0.12 (decoded audio memory) and S0.15 (no volume UI).
- `S2.1` ✅ 0622d94 🟥 `REVIVE` runs at volume 2 on a file that already peaks at 0 dBFS (`sounds.ts:213`) ✔.
- `S2.2` ✅ ea366b6 🟧 Remote players' casts are silent: the `Casting.ts:53` guard skips every player, not just the local one ✔.
- `S2.3` ✅ e4980be 🟧 Hitting a non-player entity is silent (`Main.ts:572`). Entity death is silent (`Main.ts:384`).
  - `S2.3a` ✅ e8d5106 Hit sound on entity hurt and on the killing blow (generic `HIT`).
  - `S2.3b` ✅ e4980be Dissolve sound: 4 generated "sand" variants (`DISSOLVE`, volume 0.3) played with the dissolve VFX. Enemies dissolve rather than die (dream), so no death cries.
- `S2.4` ✅ 004b9bf 🟨 Remote players' footsteps are silent (`Player.ts:124`).
- `S2.5` ✅ a0ffaf4 🟨 No per-name concurrency cap or cooldown, so herds, goblin packs and meteor tails stack (`Sound.ts:48`).
- `S2.6` ✅ 70f8aed 🟨 Variants are picked purely at random, so 2-variant sets repeat 50% of the time. Use no-immediate-repeat.
- `S2.7` ✅ b840f5c 🟨 Looping fires all start at seek 0, so the 6 village torches comb-filter. Randomise seek and detune.
- `S2.8` ✅ 077773b 🟨 `setVolume` doesn't update live loops (reel, charge). There's no master channel. `_load` JSON.parse is unguarded.
- `S2.9` ✅ dac7a86 🟨 Music queues loop with no gap, so the 58 s `drums_in_the_deep` repeats endlessly (`Sound.ts:188`).
- `S2.10` ✅ 8db5d1e ⬜ ~~Music bypasses the bus and fades~~ (fixed in S0.12). ~~The listener is the player, not the camera~~ (✖ the camera follows the player, inaudible). ~~The charge sound doesn't follow the caster. `AmbientSoundConfig` has no `rate`, so calf, bull and goatling can't be pitched.~~ (8db5d1e: rates 1.25, 0.85, 1.25) ~~Per-play allocations~~ (✖ per sound, not per frame; the per-frame part is S5.32).

Entities with no voice at all:
- `S2.11` ✅ 4d54c81 Animals: fox, hare, gosling, sheep, lamb (no sheep asset exists), heron (attack also silent), chick, rat (attack also silent).
  - `S2.11a` ✅ 4d54c81 Sheep: Animals pack `sheep_1-2` (`SHEEP_IDLE`, replaces the goat bleat); lamb plays it at rate 1.3.
  - `S2.11b` ✅ 4d54c81 Gosling plays `GOOSE_IDLE` at 1.4, chick plays `CHICKEN_IDLE` at 1.6.
  - `S2.11c` ✅ 4d54c81 Heron: the goose pitched to 0.75, baked into `HERON_IDLE` (3 variants) and a louder `HERON_SLASH`.
  - `S2.11d` ✅ 4d54c81 Rat: qubodup's squeaky rat (pain and death as `RAT_IDLE`, attack as `RAT_SLASH`), −11 dB. Source and licence unconfirmed (CREDITS.md).
  - `S2.11e` ✖ fox and hare stay silent (Felix).
- `S2.12` ✖ closed by Felix Creatures: bloodgeist1, apprentice, mage, blade, hexgeist, golem, zombie1–3, hog witch.
- `S2.13` ✖ moved to the DEVLOG backlog **Bosses: Villain and Dragon have no voice, roar or idle.**
- `S2.14` ✖ closed by Felix All 31 named NPCs: no greeting or talk blip. Settings credits "Voices by Sky Rae", but no voice files exist.

Entities that borrow another's sound:
- `S2.15` ☐ Animals:
  - pig and piglet use boar
  - bellan uses bear
  - ibex uses goat, plus the player's jump and land
  - calf and bull use cow (pitched 1.25 and 0.85 since S2.10)
  - goatling uses goat (pitched 1.25 since S2.10)
  - rooster uses chicken (no crow)
- `S2.16` ☐ Creatures:
  - ancient troll and bog troll use troll
  - grandmother uses shadow wanderer (a single file)
  - apprentice and hexgeist use bloodgeist_hit
  - blade uses mage_hit
  - golem attacks with the player's `MINE` pickaxe sound
  - zombies use the goblin dagger whoosh
- `S2.17` ◐ 2026-12-03 Spells:
  - `S2.17a` ✅ 782522c dark wave, hypnic jerk, sunder and delta wave all used `GRASP` (no Grasp spell exists). Now dark wave Wind Attack Spell 1, hypnic jerk Dark Attack Spell 2, sunder keeps the Grasp sound as `SUNDER`, delta wave Spell Water 2.
  - `S2.17b` ✅ dd51120 hyperbeam played the sword `SLASH` on every 150 ms tick; now the Mana Drain mid loop (Fantasy SFX Pack Vol 1, JC Sounds) while channelling, via `SpellConfig.sounds.loop`, following the caster.
  - `S2.17c` ✅ 782522c dragon form used `SLASH`; now Spell Water 1 (`PORTAL`), by choice.
  - `S2.17d` ✅ 782522c catch soul hit used the shard hit; now Healing Spell Impact 7 (`CATCH_SOUL_HIT`). `absorb_life.ogg` removed.
  - `S2.17e` ☐ bite uses the sword `SLASH`. It is a fiery spike area, not a jaw bite; candidates in `previews/audit/S2.17/listen.html` (h2), `fire_wave.ogg` among them (remove it if not picked).
  - `S2.17f` ☐ meteor shower cast uses the sword `SLASH` (each meteor has its own `METEOR`). Monster 34 Growl was suggested as an occasional dragon-form sound instead.
- `S2.18` ◐ 2026-11-08 World:
  - `S2.18a` ☐ weather thunder uses the spell `LIGHTNING_STRIKE`
  - `S2.18b` ✅ ea49c19 hooking a fish played the watering-can pour; now `FISHING_HOOK` (Fishing SFX Pack Bobber Lands in Water 1-2) at the bobber, heard by remote players too
  - `S2.18c` ☐ eating plays DRINK
  - `S2.18d` ✅ 02c254c every transition played DOOR; doors keep it, the portal plays Spell Water 1 (`PORTAL`), cave, dungeon and temple entrances and the cave exit play stone steps with an echo (`STONE_STEPS`), ladders, the cloud ladder and the dream well play a wood climb (`CLIMB`), via `TransitionConfig.sound`. Server-started transitions (party entry, run end, wipe) keep DOOR
  - `S2.18e` ✅ e75277d ruins break with `MINE`; now `RUIN_BREAK` (GS1 Earth Punch)
  - `S2.18f` ✅ 26e1b6c bowls break with `WOOD_BREAK`; the bowl is a clay planter, so it now plays `VASES_BREAK`

Silent actions:
- `S2.19` ✅ 026d551 🟧 Player death, inventory loss, revive.
  - `S2.19a` ✅ 026d551 Party wipe plays Jingle Lose, outside the master fade so the transition doesn't cut it.
  - `S2.19b` ✖ players wake up, they don't die; no sound on going down (the Player Death sting was removed in 3530151).
  - `S2.19c` ✖ the revived player needs no sound of their own; the Revive spell sound covers it.
- `S2.20` ☐ 🟨 Roll; swim strokes and water entry, including landing in water from a jump; falling into a hole; a missed fish.
  - `S2.20a` ☐ Roll. Candidates so far rejected (dagger swing, GS2 and UI swish).
  - `S2.20b` ☐ Swim strokes and water entry, including landing in water from a jump (skip `LAND` there). Candidates so far rejected (UI2 splash, slowed water footsteps).
  - `S2.20c` ✅ 9b4e6e0 Falling into a hole plays a wind gust (`FALL`, Magic and Spells 2 `Spell_Wind_1`, trimmed).
  - `S2.20d` ✅ 9b4e6e0 An escaped fish plays Line Break (`FISHING_ESCAPE`); a missed bite plays a plop (`FISHING_MISS`). Clicking before a bite stays silent.
- `S2.21` ◐ 2026-11-18 🟨 Pacify, resist, capture, feed, milk, lay, butcher.
  - `S2.21a` ✅ feb8d71 Pacify: Healing Spell Impact 15 (lentikula, CC0), trimmed.
  - `S2.21b` ✅ 6f17e15 Resist: the animal's own voice, 15% faster.
  - `S2.21c` ✅ feb8d71 Capture reuses `CATCH_SOUL` as the creature shrinks into the Soulstone.
  - `S2.21d` ✅ 6f17e15 Feed: the animal's own voice with the hearts. An eating sound could replace it later (on the source list).
  - `S2.21e` ☐ Milk. Rejected: Pour Liquid 1-3 (on the source list).
  - `S2.21f` ✅ 6f17e15 Lay: the animal's own voice (the chicken clucks).
  - `S2.21g` ✅ feb8d71 Butcher: Kenney knife slice, played as the knife is used.
- `S2.22` ◐ 2026-11-09 🟨 Sleep, wake, Sleepwander enter and exit, villain cutscene. No boss music.
  - `S2.22a` ✅ f952ed7 Boss music: Woodland Music boss theme, intro loops through the conversation, main loop from the fight, outro after the kill.
  - `S2.22b` ✅ 3d03549 Sleepwander enter and exit: Magical Chime 2 and 1 (Brewing and Alchemy). `DREAM_ENTER` plays on arriving from a normal map; `DREAM_EXIT` replaces `DOOR` when leaving an instanced map, and the Lose jingle stops it on a wipe. Both chimes removed again in S2.43; transitions play `DOOR`.
  - `S2.22c` ☐ Sleep and wake (on the source list).
  - `S2.22d` ✖ villain cutscene: the boss intro music already starts with it (S2.22a).
- `S2.23` ◐ 2026-11-18 🟨 Errand hand-in, spell learn, build place and destroy. (Tier up and improvement play `ACHIEVEMENT` since S1.2.)
  - `S2.23a` ✅ 89295c6 Errand hand-in: Achievement - Trophy 18 (Universal Sound Effects), trimmed, on a new `ERRAND_FINISH` event.
  - `S2.23b` ☐ Spell learn. Rejected: Skill 1, Spell Buff 3 and 4, Buff Spell 3 (on the source list).
  - `S2.23c` ✅ b8d0676 Build place: wood_slam_01 from `100-CC0-wood-metal-SFX`. That pack has no licence file and isn't credited yet: confirm its author and source (believed rubberduck's "100 CC0 metal and wood SFX" on OpenGameArt).
  - `S2.23d` ✅ 89295c6 Build destroy reuses `WOOD_BREAK`.
- `S2.24` ◐ 2026-11-08 🟨 Chest open and close; lever, door and temple door; spike trap; forge and mill working loop.
  - `S2.24a` ✅ f226f4d Spike trap plays one of three Trap variants at its position when tripped (`TrapConfig.sound`).
  - `S2.24b` ✅ 9d0081b Chest plays Treasure Chest Open and Close Drawer 1 at its position (`StorageConfig.sound`). The inventory panel stays silent while a storage with its own sound is open, so Tab still plays the inventory sounds.
  - `S2.24c` ✅ 2359c08 Lever plays Metal Lever Pull Down 3 and Pull Up 2; both portcullis doors play Mechanism Moving 1 (Traps & Mechanisms 1) at their position, the temple door at 0.85× (`SwitchConfig.sound`). Doors loading already open stay silent.
  - `S2.24d` ✅ b90d8a9 Forge loops jute `campfire_2` (licence unconfirmed, see CREDITS.md). The millstone grinds quietly inside the windmill while the hopper runs (`ENTITY_RUN`, `AmbientSoundConfig.running`).
  - `S2.24e` ☐ Windmill sails turning (on the source list). Rejected: Moving Wheel 1, Mechanism Moving 3.
- `S2.25` ◐ 2026-11-19 🟨 Mined-out rock crumble (`Main.ts:460` only gates `FELLABLE`). Troll rock and mud throw and impact (`Throwing.ts`). Wanderer and grandmother dash. Grouse, villain and dragon flight.
  - `S2.25a` ✅ a90aff6 Mined-out rocks reuse `RUIN_BREAK`.
  - `S2.25b` ✅ a90aff6 Troll throw: Fantasy SFX sword swing at 0.7× (`THROW`); rock and mud both land with CoMiGo's Impact 01 (`ROCK_IMPACT`).
  - `S2.25c` ✅ a90aff6 Wanderer and grandmother dash: Air Spell 2, trimmed (`DASH`).
  - `S2.25d` ☐ Grouse, villain and dragon flight. No wing flaps in the library (on the source list).
- `S2.26` ✅ ff13fea ⬜ Harvest, crop mature, wither; hive swarm buzz; item drop; effect apply; miss and crit.
  - `S2.26a` ✅ fb880a5 Harvest plays the pickup pop when the server confirms (`ENTITY_HARVEST` echo).
  - `S2.26b` ✖ crop maturing needs no sound (Felix).
  - `S2.26c` ✖ withering needs no sound (Felix).
  - `S2.26d` ✅ ff13fea Felling a hive tree plays a bee buzz at the hive (`BEE_SWARM`, ViBo Projects' Bee, CC BY 3.0).
  - `S2.26e` ✅ fb880a5 Item drop plays the pickup pop at rate 0.6, a "blub", when the server confirms (`ITEM_DROP` echo).
  - `S2.26f` ✖ effects need no sound when they start (Felix).
  - `S2.26g` ✖ a miss is obvious without a cue, and crits need no extra sound (Felix).
- `S2.27` ✅ 6ccafdc ⬜ All UI: panel open and close, hotbar switch, dialogue advance, menu clicks, location banner.
  - `S2.27a` ✅ 6a98aff Tab inventory open plays Inventory Open 01, cut short on reopen. Adds `Event.SOUND_PLAY` so UI components can play sounds, and `SfxConfig.exclusive`.
  - `S2.27b` ✅ 6ccafdc Tab inventory close plays Inventory Open 00 and stops the open sound (`SfxConfig.stops`).
  - `S2.27d` ✅ 6a98aff Chest, crafter and improvements panels open and close: already covered. The chest plays its own open and close sounds (S2.24b); crafter, improvements and the other storages open the inventory panel, which plays the Tab open and close sounds (S2.27a, S2.27b).
  - `S2.27c` ✖ closed by Felix Hotbar switch, dialogue advance, menu clicks, location banner.
- `S2.28` ☐ ⬜ DRINK plays before the server confirms, so it plays even when the action is rejected. (PICKUP waits for `ENTITY_PICKED` since S1.5; COLLECT waits for the `CRAFTER_CRAFT` and `ITEM_COURIER` echoes since S1.9 and S1.15.)

Maps:
- `S2.29` ✅ 3cfbf5a 🟧 Isles, Nether and Cave have no music and no ambience. `CAVE_DRIP` and `DUNGEON_DRONE` from `plans/sound.md` were never added. Dungeon and temple share `CANALS`.
  - `S2.29a` ✅ 3cfbf5a Cave ambience: Fog from the Nature Ambient Pack.
  - `S2.29b` ✖ Felix is making the Isles and Nether ambience himself.
  - `S2.29c` ✖ Felix is making the Isles, Nether and Cave music himself.
- `S2.30` ◐ 2026-11-19 🟨 All 9 interiors are silent: music stops on entry. The tavern has no crowd, fire or music.
  - `S2.30a` ✅ 31d984e Interiors keep the village music and ambience. Ambience goes through a lowpass (900 Hz, −4 dB, `SoundManager.muffle`); music and SFX stay unfiltered (a muffled score sounded wrong).
  - `S2.30b` ☐ Tavern crowd: a lively, laughing crowd as a `TAVERN` map ambience, clear rather than muffled, with the village music carried in. Fire waits until the tavern has a fireplace (then Nature Ambient Pack Campfire Crackling).
- `S2.31` ✅ c1b986b 🟨 Swamp and mountain bands inherit forest music and birds (birds over snow). `location.ts:38` already detects bands, so it could carry a sound override.
  - `S2.31a` ✅ c1b986b Ambience per band: swamp plays Swamp, mountain plays Mountain Peak (`BiomeConfig.ambience`, carried on the band).
  - `S2.31b` ✖ we'll write our own music for swamp and mountain in time; until then they keep the forest tracks.
- `S2.32` ✅ 19294bf 🟨 Birds play at night. There are no crickets or owls. Cloudy weather has no wind. Snowfall is silent, because rain is suppressed in frost and nothing replaces it. Indoor rain cuts out instead of being muffled.
- `S2.33` ✖ rain-only menu ambience is on purpose ⬜ The menu has rain only, no menu music.
- `S2.42` ☐ 🟨 Village crowd chatter plays at night when nobody is out. The `PEOPLE` emitter loops forever with no schedule or time-of-day check (`AmbientSound.ts:22`, `people.ts:3196`), while the villagers go `AWAY` at night (`schedules.ts`).

Assets:
- `S2.34` ✅ 5f43fad 🟧 `pop.ogg` (pickup) averages −6.7 dB, the loudest one-shot in the game. `bite1-4` (the key fishing cue) sit at −36 to −42 dB, probably inaudible.
- `S2.35` ✅ d2677d4 🟨 Rain is 18 dB quieter than storm, and `useMenuAmbience` hard-codes GAIN 2 to compensate. Birds run at volume 0.005. Music varies by 10.8 dB across tracks.
- `S2.36` ✅ 82001ad 🟨 Large level gaps within variant sets (in dB). Each file is now gained to its set's median loudest-100 ms level (all within 0.3 dB); mine is about 2 dB quieter overall to avoid clipping:
  - stepgrass 10.2
  - mine 10.4
  - rustle 10.1
  - cow 10.4
  - duck 10.8
- `S2.37` ✅ b2a1111 🟨 `canals.ogg`, `bear_idle.ogg` and `bear_slash.ogg` are FLAC inside an `.ogg` container. ~~`rustle1-20` are 96 kHz stereo while playing at volume 0.1~~ (48 kHz mono since S2.36). Canals and bear are Opus now.
- `S2.38` ✅ be7c5a5 🟨 `meteor.ogg` is 12 s long and overlaps 6× per shower. Trim the tails on shield, absorb, chop and cast. Meteor is now 5.5 s with the lead baked in (no `seek`), so a shower rings about 7 s; shield 2.5 s, absorb 5.0 s, cast 1.6 s, chop 0.75 s, all faded out.
- `S2.39` ✅ fa4f1e7 🟨 Single-variant sounds on frequent actions:
  - pickup, land, sow, water, cast, splash
  - collect, door, drink, equip, grab
  - bear, orc and wanderer idles; bear, boar and wolf slash
  - `S2.39a` ✖ the pop is a signature sound with no match in the library; the random ±5% rate already varies it. Pickup.
  - `S2.39b` ✅ fa4f1e7 Land, sow, water. Watering has a second variant (Pour Liquid 1); land and sow have no fit in the library and are listed under "Sounds to source".
  - `S2.39c` ✖ fine without variants for now; the random ±5% rate varies them. Collect, drink, equip, grab, door.
  - `S2.39d` ✖ variants are for the future. Fishing cast and splash.
  - `S2.39e` ✖ variants are for the future. Bear, orc and wanderer idles; bear, boar and wolf slash.
- `S2.40` ✖ randomised seek and detune since S2.7 hide the short loop ⬜ `fire.ogg` is a 3.4 s loop.
- `S2.43` ✅ 0953fc7 ⬜ Felix: remove the Sleepwander enter and exit chimes again (`DREAM_ENTER`, `DREAM_EXIT` from S2.22b).
- `S2.44` ✅ 07110c6 ⬜ Felix: PICKUP should play only on a manual pickup, not when loot (kills, felling, fishing) flies to the player by itself.
- `S2.41` ☐ ⬜ Orphans: `footsteps/stepwater0-7.wav` (1.5 MB). Mixed formats; positional SFX should be mono (stepgrass, mine, rustle, cow and duck idles are mono since S2.36; meteor, shield, absorb life, cast and chop since S2.38).

Sounds to source (the library has no fit; find a pack at the end):
- Roll: body or cloth tumble (S2.20a). Rejected: dagger swing, GS2 and UI swish.
- Swim stroke and water entry, also for landing in water from a jump (S2.20b). Rejected: UI2 splash, slowed water footsteps.
- Eating or munching, for feeding animals (S2.21d, optional: the voice plays for now).
- Milking into a pail (S2.21e). Rejected: Pour Liquid 1-3.
- Learning a spell (S2.23b). Rejected: Skill 1, Spell Buff 3 and 4, Buff Spell 3.
- Wing flaps for grouse, villain and dragon flight (S2.25d).
- Tavern crowd: lively, fun, laughter (S2.30b). Rejected: Crowd Ambience 1-20 (mild talking).
- Landing thud on a jump (S2.39b). Rejected: GS2 Fall 1-2, Dirt Footstep 1, jute fall.
- Rake or soil scrape for sowing (S2.39b). Rejected: Dirt Footstep 4, 5, 7, Grass Footstep 1-2.
- Lying down in and getting up from bed: blanket or bedding rustle (S2.22c). Rejected: Equip Armour 1 and 3.
- Windmill sails turning: wooden creak and whoosh (S2.24e). Rejected: Moving Wheel 1, Mechanism Moving 3.
- Own animal sounds instead of borrowed ones (S2.15): pig and piglet (boar), bellan (bear), ibex (goat; the player's jump and land), calf and bull (cow, pitched), goatling (goat, pitched), rooster crow.
- Own creature sounds instead of borrowed ones (S2.16): ancient and bog troll (troll), grandmother (shadow wanderer, one file), apprentice and hexgeist (bloodgeist_hit), blade (mage_hit), golem attack (player MINE), zombies (goblin dagger whoosh).
- Own spell sounds instead of borrowed ones (S2.17): meteor shower and bite (sword SLASH). fire_wave.ogg is loaded but never played: check it first.

---

## 3. Content, story, economy

Progression and references (beyond section 0):
- `S3.1` ✅ 65acb9d 🟧 The `barren.ore` errand is tier 1 but needs iron ore, which needs a pickaxe (tier 2) and swamp access (`errands.ts:25`).
- `S3.2` ✅ 3da3d34 🟨 Tier-2 errands (flour, grapes, hops, carrots) need seeds that drop only in the cave or dungeon, at 6% (`errands.ts:39-66`). Every run builds 3 fresh caves, so carrot and wheat (20%) were fine; grape and hops now drop at 12%, like tomato and bean.
- `S3.3` ✅ 4158b16 🟨 Recipe tier is below ingredient availability (troll blood and robe3 → tier 4; robe2 and robe5 drop the gift; `verify:story` now checks recipe tiers):
  - troll blood needs rat claws (`people.ts:332`)
  - robe3 needs claws and ergot (`:1490`)
  - robe2 and robe5 need Wanderer's gift (`:1520`)
  - ~~compass and axe need iron, but no iron exists before unlock 2~~ (cave chests drop iron from unlock 0; the axe is tier 1)
- `S3.4` ✅ d812c56 🟨 `needs.ts` tiers don't follow first availability (iron ore and azurite → 2, both need the pickaxe; bone → 1 from cave remains; herons removed from forest lakes so beak and plume stay 2; iron, glowshroom and shadow wanderer were already right, from cave chests, cave pickup and a cave-chest soulstone):
  - iron, iron ore, azurite and glowshroom are listed as tier 1
  - bone is tier 2 but the tier-1 glass recipe uses it
  - heron beak and plume are tier 2
  - shadow wanderer is tier 1
- `S3.5` ✅ dc2611c ⬜ Tench can never be stocked, because it converts to fish meat (`needs.ts:133`).
- `S3.6` ✖ starting spells (shard, slash, revive), dragon-form attacks (meteor shower, bite) and hyperbeam aren't meant to drop as pages ⬜ Spell pages with no source: shard, slash, revive, meteor shower, bite.
- `S3.7` ✖ harmless unless shown to break something ⬜ `GRASS1` and `PLAYER` have no entity definition.

Item data:
- `S3.8` ✅ 1f34fb4 🟧 Duplicate icons:
  - daffodil and henbane
  - potion1 and soup of the hiker
  - deer hide and bear pelt
  - spell page bite and dragon form
  - wellspring and dark wave
- `S3.9` ✅ 66551cb ⬜ Flour and bear fat read as the same item.
- `S3.10` ✅ 7cec08d 🟨 The grape plant grows in 1000 ms, probably a test value (`crops.ts:675`).
- `S3.11` ✅ 9679641 🟨 "Bale" is described as cattle fat: the name means hay and the substance is tallow. It is also a draught ingredient (`resources.ts:966`).
- `S3.12` ✅ 4ed2948 ⬜ ~~Meteor's animation key is "growling"~~ (✖ it names the dragon's growling animation, like `breathing_fire`). "Catch Soul" capitalisation. ~~"Faded wanderer" is a placeholder name~~ (✖ Felix: the name stays). Aubrel has no displayName.
- `S3.13` ✅ c6e4f68 🟨 `Fishing.tsx:69` uses `fish_placeholder.png` instead of the hooked fish's icon.

Dialogue (flagged only; text is yours to write):
- `S3.14` ✅ bd6dc2d 🟨 Garleas's sleepless line is gated on HAPPY (`people.ts:1695`).
- `S3.15` ✅ aa578b4 🟨 Aurin's quest line praises venison, against her vegetarian arc (`:1333`).
- `S3.16` ✅ 9637693 🟨 Emy has no post-frame greeting (`:1881`).
- `S3.17` ✅ 252931f 🟨 Chronwen has no COLD or THIRSTY greeting, so she falls back to the HAPPY bear line (`:2310`). Add a verifier rule: keyed greetings must cover every mood.
- `S3.18` ✅ 23c4608 🟨 Thin villagers: Duneas (1 line), Irelle, Aunne, Lonna, Fishwife, Helper2, Alya after friendship. Helper2 left out: never placed (S6.17).
- `S3.19` ✅ 37799a2 ⬜ Esken is unchanged after ESKEN_GLIMBLID. Fishwife's "Fish again…" can fire at tier 1. Odda's "dusk" lotus hint has no time gating. Lynha's gift checks for any wood but takes 5. Aubrel's rumour never replaces the report.
- `S3.20` ✅ 085c014 ⬜ "Beverage saler" typo. Ennor's "kind of busy". MEATS excludes fish meat, so fish never break Aurin's streak.
- `S3.21` ✅ 65454dd 🟨 Planned but missing: Garleas sleeps through and Malie's thanks (so Malie's quest never resolves), Faire's goats, Glimblid sad about the ducks, Aunne's cult-bread line. Smaller ones are listed in the report. Faire mentions the goats where she stands; she doesn't move to them.
- `S3.36` ✅ aeed362 🟨 Tarro (`TANNER`) at the tavern (`TAVERN_TARRO`, `schedules.ts:42`):
  - `S3.36a` ✅ 8c86d48 He uses the wrong sprite there. Now a standing idle there and a `WORKING` scraping pose only in the blacksmith house.
  - `S3.36b` ✅ aeed362 His dialogue is the same as in the village, with nothing specific to the tavern.
- `S3.37` ✅ 1a29ee8 🟨 `npm test` fails: "garleas never says he slept well" (`people.test.ts:135`) still expects "closed my eyes" in the HAPPY greeting. Regression from S3.14 (bd6dc2d), which moved the line to SLEEPLESS and left the test unchanged.

Economy:
- `S3.22` ✖ copies stacking is intended; `max` items not adding up is accepted 🟧 Ring2 doubles damage. It drops at tier 1, and carried copies multiply (two rings give ×4). Same for boots1 ×1.5 speed, bell ×0.5 defense, feather and pickles +150 HP, silver sword ×1.75. Mark them `unique` or tone them down (`equipment.ts`, `player.ts:446`).
- `S3.23` ✅ a11befe 🟨 Needs drain 0.5 per group per day, so a full store lasts about 80 game days. Needs are not a real sink.
- `S3.24` ✅ 14ad6a2 🟨 Many raw goods have no consumer: wolf fang, bear fat, fungus, glowshroom, lily, down, ore. Fungus and lily now go into The Further; down (beds) and ore (forge) were already used. Bear fat, glowshroom and wolf fang have no intended use yet: DEVLOG backlog.
- `S3.25` ✅ de79f56 ⬜ Wool comes only from killing sheep, so 30 for tier 4 is a grind.
- `S3.26` ✅ 03665c6 ⬜ 2→3 needs 100 wood, above the base cap of 50. Nothing tells the player Storage is needed first.

Discoverability:
- `S3.27` ✖ deferred to DEVLOG backlog: tutorial grandma at Home 🟧 No tutorial or hints at all. Nothing explains sleeping, the party lobby, that draughts only work in the lobby and the Nightcap's depth bonus (both now in tooltips, S3.29a), bookkeeper hand-ins, or soulstones.
- `S3.28` ✅ 64ae5b2 🟧 Lonna's quartz hint sent players to mine cave veins, but the pickaxe is tier 2 (`people.ts:1174`). Tier 1 quartz comes from cave chests and swamp goblins, and nothing said so.
- `S3.29` ✅ 997aad2 🟨 Draught and Nightcap descriptions never mention dream depth. The grandmother (15%, once per world) has no hint.
  - `S3.29a` ✅ 997aad2 Draught tooltips name where dreams reach and that they are drunk in the party lobby; the Nightcap shows "Dream depth +1".
  - `S3.29b` ✖ no hint on purpose: you stumble upon her. Grandmother hint: say where to find her (forest dream, "Faded wanderer"). Felix writes the line.

Suggested verifier rules:
- `S3.30` ✅ 923999b Sources must be reachable at or below their tier, accounting for unlocks and tools. verify:story checks every needs.ts item (crafted draughts open maps; tools gate extraction; village animals only via the knife).
- `S3.31` ✅ 4158b16 Recipe tier must be at least the ingredients' tier.
- `S3.32` ✅ 8b45351 Tier requirements must fit within the store cap.
- `S3.33` ✅ 252931f Greetings must cover every mood. Shared lines in `configs/dialogue.ts` are checked too since 5c783d9.
- `S3.34` ✅ 20a5558 No duplicate icons without a whitelist.
- `S3.35` ✅ fa15168 Biome spawns must have a sheet for each animated state in some map (`spawns.test.ts`). Not per map: `MainScene.preload` loads every map's sheets at startup, so the dungeon's rats and pen animals use the Forest and Village sheets.

---

## 4. Server and multiplayer

Robustness:
- `S4.1` ✖ crashing with the database is intended (lobby and world) 🟧 No `pg.on("error")`, so an idle client error crashes both lobby and world (`postgres.ts:4`).
- `S4.2` ✅ cb99e13 🟧 A rejected sublevel generation stays cached, so that entrance is dead until restart (`Sublevel.ts:20`). The client is stuck on loading after failure (`sublevel.ts:35`, `party.ts:266`).
- `S4.3` ✅ e291159 🟧 Disconnecting inside a sublevel leaves the player listed as an occupant and as authority, so the next player in gets no authority and the cave's AI stands still until restart (`player.ts:146`). Reproduced in game. The instance itself is kept on purpose: the cave is `isPersistent`.
- `S4.4` ✖ unreachable: worker exits 0 only after its send completes; forks bounded by players per world, sublevels already shared 🟨 Unbounded generator forks; a clean exit with no message hangs until the 30 s timeout (`generation.ts:642`).
- `S4.5` ✅ d0e96b6 🟨 Fixed-delta `setInterval` tick, so the clock drifts when the loop lags (`World.ts:120`).
- `S4.6` ✅ 022e916 🟨 ioredis retries 20× while Redis is down. ~~`start()` can return a world that is still shutting down (`lobby.ts:50`).~~ (✖ not reachable: it only stops on delete or after 5 idle minutes, and exits at once) Crash exit codes aren't logged.

Persistence (rule: save and load in the same change):
- `S4.7` ✖ needs a crash or stop within 30 s of a logout; too rare to engineer for 🟧 Player rows and the world row are separate writes, so a chest take, logout and crash duplicates items (`world.ts:68`, `save.ts:22`).
- `S4.8` ✖ intended: instanced maps are runs and never save; party drop dup is cheating 🟧 Players in instanced maps are never saved. Party drop duplication.
- `S4.9` ✅ 999cb83 🟧 Instanced entities get saved and restored as invisible orphans, piling up every restart (`world.ts:70`).
- `S4.10` ✅ 05fd70b 🟧 `isLocked` and `lockedBy` are persisted, so a chest, bed or NPC locked at save time stays locked forever. It also makes the schedule scan run every tick.
- `S4.11` ✖ intended: existing saves keep their world; map changes reach new worlds only 🟧 New tmx entities from content patches never reach existing saves; only zones are merged (`world.ts:13`).
- `S4.12` ✅ 2576372 🟨 Player saves miss mana, effects, sleep and isDead. `health || MAX` turns 0 health into full, and `x || spawn` treats x=0 as missing (`player.ts:78-81`). The save block is duplicated in two places.
- `S4.13` ✅ 03c0565 🟨 Weather, climate, `economy.meatEaten` and party `unlocked` aren't saved. Climate ✖ nothing to save: it is re-derived from the surface every scan. Party `unlocked` ✖ parties are session state, like runs.
- `S4.14` ✅ 27d346d 🟨 A failed Redis write after Postgres succeeds leaves Redis stale, and Redis is read first (`load.ts:9`).
- `S4.15` ✅ 47cab33 🟨 Only `spill` drops decay. Loot, extraction and fish drops pile up in saves forever. (Crops go to the inventory; only overflow spills, and that already decayed.)
- `S4.16` ✖ growth catches up from timestamps on load; the server copy lags but nothing reads it. See S4.46 🟨 Crop growth is reported by the client, so crops only grow while an authority client has the chunk loaded, and never offline (`farming.ts:92`).
- `S4.17` ✅ 37e7a2e ⬜ The autosave interval can overlap a slow save. ~~A save with zero entities re-adds the tmx entities.~~ (✖ unreachable: permanent NPCs and scenery, and autosave starts only after load)

Authority (trusting the client):
- `S4.18` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟥 `flee` and `wither` delete any entity by id (`entity.ts:218`, `farming.ts:106`).
- `S4.19` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟥 Pickup has no pickable, range or map check ✔ (`entity.ts:114`).
- `S4.20` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟥 `hit` trusts the attacker, the damage config and the target, so a client can one-shot the Grandmother or heal with negative damage (`combat.ts:369`).
- `S4.21` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 Input is fully trusted: teleport, spoofing another `id`, relaying raw data (`player.ts:213`).
- `S4.22` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 `transition` accepts any target with no door check, so a solo player can enter party maps (`player.ts:374`).
- `S4.23` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 The sublevel `from` id isn't validated (`sublevel.ts:27`).
- `S4.24` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 Harvest has no growth check: plant and harvest immediately (`farming.ts:46`).
- `S4.25` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 The client picks the fish species and weight (`fishing.ts:27`).
- `S4.26` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 `learn` doesn't check for a scroll (`spell.ts:18`).
- `S4.27` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 Dialogue accepts any `nodeId`, so a client can jump straight to reward nodes (`dialogue.ts:110`).
- `S4.28` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟧 The slot `type` comes from the client, which can corrupt saves or delete items (`storage.ts:342`).
- `S4.29` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟨 Storage open has no range or STORAGE check.
- `S4.30` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟨 These events have no authority check: ENTITY_INPUT, SPOTTED, WATER, GROW, MATURE, LAY.
- `S4.31` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟨 Extract has no tool, range or cooldown, and spawns one entity per unit.
- `S4.32` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway 🟨 Build place has no range or collision check. Capture, feed and milk have no range check.
- `S4.33` ✅ 7747798 🟨 `isAuthority` is computed for VILLAGE even when the player spawns elsewhere. (The concurrent `PLAYER_CREATE` ghost was dropped: a rare race, to be fixed only if it shows up in testing.)
- `S4.34` ✖ Client trust: we don't care about cheaters, the dev console cheats anyway ⬜ Upgrade needs no created player. Encounter start works on any NPC. No rate limit; `maxHttpBufferSize` is 1 MB.

Performance:
- `S4.35` ✅ e914baa 🟧 Storage `drive` searched every entity's components every second (`storage.ts:204`); it was one hopper, not O(n²). The schedule scan while a villager is locked measured 0.07 ms per tick at 5k entities: left as is.
- `S4.36` ✅ 48a8f8c 🟨 Every input packet spreads the whole PlayerConfig and rebuilds 25 chunk keys. Input is double-sent to the chunk and party rooms.
  - `S4.36a` ✅ 48a8f8c Input went to the chunk and party rooms in two emits, so a party member in both got it twice and their remote footsteps ran at double rate. Now one emit to both rooms.
  - `S4.36b` ✖ shallow copy of a small server-side record, written back with Object.assign; no measurable gain. The PlayerConfig spread in `player.input`.
  - `S4.36c` ✖ about 3 µs per call, 0.24 ms per second for 4 players; a cached centre adds an invariant every chunk reset must keep, for no measurable gain. skip the 25-key rebuild in `updatePlayerChunks` while the centre chunk and prefix are unchanged (reset in `clearPlayer`). Same result, fewer allocations at 20 packets/s per player.
- `S4.37` ✅ c235160 🟨 The full economy snapshot goes to every socket every second. Full PlayerConfig (inventory, story, socketId) is sent to other players.
  - `S4.37a` ✅ fd21008 The 6 KB snapshot went out on every 1 s tick (1,800 a game day) though the client only shows whole quantities; now only when one changes (6 a game day at tier 5).
  - `S4.37b` ✅ c235160 Other players get the full PlayerConfig on join, transition and sublevel entry (`player.ts` PLAYER_CREATE and PLAYER_CREATE_OTHERS, `sublevel.ts`). The client reads only id, map, x, y, facing, health, mana and their maxima, isAuthority, robe, hotbar, effects and sleep. PARTY_START still sends every member in full, since each receiver needs their own entry.
- `S4.38` ✅ a743776 🟨 `soak` scans every entity every 2 s. Map JSON is re-read synchronously mid-game. The world is stringified twice per save. Empty chunk sets are never deleted.
  - `S4.38a` ✖ measured 0.05–0.07 ms per 2 s (631 entities, 45 with behaviours) `soak` scans every entity.
  - `S4.38b` ✖ measured 1.7 ms (isles) once per dream start; surface grids are cached Map JSON re-read in `party.enter` for fixed maps.
  - `S4.38c` ✖ measured 0.25 ms (114 KB of entities) per 30 s autosave The world is stringified for Postgres and again for Redis.
  - `S4.38d` ✅ a743776 Empty chunk sets were left behind on remove and move, so every dream or cave run added a few hundred keys for the life of the world and slowed later prefix scans.
- `S4.39` ✖ measured: the whole tick is 0.06 ms (0.4 % of a core) with 642 entities; lowering the rate would cost timer precision for no gain ⬜ 60 Hz spawner and texture ticks, and a 60 Hz tick overall where 10–20 Hz would do.

Ops and security:
- `S4.40` ✖ before Steam: needs a domain. TLS via a Caddy proxy with path-routed worlds; CORS `*` is harmless (no credentials) 🟧 CORS is `*`, and the server runs plain HTTP/WS to a hard-coded IP (`.env.production`, `Menu.tsx:12`).
- `S4.41` ✖ before Steam: bundled with the S4.40 production setup (domain, Caddy, TLS); DB and Redis ports are loopback-only 🟨 Default `waken:waken` credentials are used as fallbacks, and production runs the dev compose file. TLS from S4.40 lands with the production setup.
- `S4.42` ✅ 2c30dc8 🟨 `npm start` (`node dist/lobby.js`) is broken: extensionless ESM imports, and `schema.sql` isn't copied.
- `S4.43` ✅ 1d1b320 🟨 Each world has its own `pg.Pool` of 10, so about 10 worlds exhaust Postgres.
- `S4.44` ✅ d7c4507 ⬜ ~~World names have no length cap~~ (1 to 32 since S1.41, 49674a6). ~~`DEV_COMMANDS` is inherited by every world~~ (✖ cheating not a concern). `dev.commands[name]` resolves prototype keys: `valueOf` crashed the world, because the socket wrapper let synchronous throws from any handler escape `tryCatch`. Both fixed.
- `S4.45` ✅ 76eca82 🟨 `load.ts` caches what it read with an unguarded `redis.setex`, so while Redis rejects writes (out of memory) every world boot and player join fails even though Postgres is fine (`load.ts:36,63`). Found in S4.14.
- `S4.46` ✅ 63385a8 🟨 Crop timers use the wall clock (`Date.now()`) while game time pauses when the world is down, so crops grow and wither offline. `DURATION_CROP_DEHYDRATION` is 24 real hours (48 game days), so withering only ever fires after an absence: every crop waiting for water withers on the first load after a day away (`Growable.ts` `_init`, `_checkDehydration`). Found in S4.16.
- `S4.47` ✅ 31e4b50 🟧 Loose items decay while the world is down. Regression from S4.15 (47cab33): `decays` now covers every loose item (loot, fish, hive drops, not just spills) and `DROP_LIFETIME` runs on `createdAt` wall-clock time (`item.ts:252`), so a world down for over 10 minutes loses every loose item on the next start, and the first boot after S4.15 despawns all older loot (`world.ts:56`). Spills always did this; S4.15 extended it. Same class as S4.46.
- `S4.48` ✅ 3fa649a 🟨 A crop can wither without ever showing thirst. Leftover of S4.46 (63385a8): wither is now 2 game days (1 real hour). A crop whose chunk is unloaded for longer (a dream run, another map) catches up on load, becomes thirsty and withers on the same frame (`Growable.ts` `_init`, `_checkDehydration`). Also decide whether 1 real hour is the intended wither time.
- `S4.49` ✖ pre-S4.12 saves exist only on the dev machine; no players yet ⬜ Saves written before S4.12 (2576372) with health 0 now load as a party wipe (`player.ts` `restore`): inventory cleared and relics freed on the next login. The wipe-on-load is intended for new saves; old ones used to load at full health.
- `S4.50` ✅ 4417046 ⬜ Tarro's forge pose diverges between players. From S3.36a (8c86d48): talking to him switches him to idle on every client, but only the map's authority switches him back, and it doesn't resend his state because he hasn't moved (`Entity.ts` `_changed`). The server stores no NPC state (`entity.ts:104`), so late joiners see him idle too (`Main.ts:734`).
- `S4.51` ✅ dbb4f36 ⬜ (Felix: a bug) Animals grow up, breed and lay while the world is down. Maturing (`taming.ts` `mature`, `Maturable.ts`), the breed cooldown (`taming.ts:256`) and laying (`taming.ts:384`, `Layable.ts`) compare `Date.now()` against `createdAt` and `bredAt`, which keep counting offline. Durations are 30 s to 5 min, so after any downtime every young animal is grown and every cooldown is ready at once; nothing is lost. Same class as S4.46 and S4.47: move them to the game clock and rebase on restore.
- `S4.52` ✅ f8e9db3 🟨 Rejoining before the server notices the old socket is gone ghosts the player. After a crash or force-quit the old socket lingers until the ping timeout (up to about 45 s). A rejoin with the same `playerId` in that window loads the last save, losing progress since then, and `players.add` replaces the live player (`player.ts:132`). When the old socket finally drops, `delete` removes the player by id (`player.ts:221`), taking the new session with it: still connected, but inputs are ignored and nothing saves on leave. The same happens when a rejoin lands while the disconnect save is still running. Reproduced in a socket test during S7.17; the client returns to the menu on disconnect, so it needs a crash and a quick relaunch.

---

## 5. Client game code

Bugs:
- `S5.1` ✖ scenes and the game live for the whole page; quit and disconnect reload; nothing restarts a scene 🟧 `shutdown()` is never called (`Main.ts:1325`, `Scene.ts:169`). About 31 EventBus listeners and all socket listeners are never removed.
- `S5.2` ✅ f544d70 🟧 Torn-down maps leak physics colliders (2 per collision rect), and `rebuild()` creates new managers without destroying the old ones (`factory/Map.ts:305`, `Forest.ts:45`). Nether has about 10k colliders.
- `S5.3` ✅ 0cc1ab7 🟧 Every chop or mine hit compiles a `BouncePipeline`, and `resetPipeline` permanently removes the tree's sway (`vfx/shaders.ts:63`).
- `S5.4` ✅ 0d2a263 🟧 `effects.ts:22` recomputes speed without the robe, so any effect change wipes the robe speed bonus.
- `S5.5` ✅ 7ef1361 🟧 Defend never reset `completed`, so after the first disengage wanderers never fought again (`Defend.ts:183`). Attack and Search were fine: `start()` clears it. Fixed centrally in `BehaviorQueue.ts:31`.
- `S5.6` ✅ 286aff2 🟧 `vision.canSee` past 200 px used a fixed fan of rays (60° apart for 360° vision), so it missed visible targets. Now one ray straight at the target after the FOV check.
- `S5.7` ✅ f9487a3 🟧 Breath and bite: `direction.x !== 0` is checked on a normalised vector, so up and down cones are broken (`spells.ts:555, 625`).
- `S5.8` ✅ fca1d1c 🟧 Knockback was overwritten by `setVelocity` on moving targets (`combat.ts:274`). Movement input now waits out the 300 ms push; dash and roll recover from it.
- `S5.9` ✅ c57c039 🟧 Pickables could be clicked from anywhere on screen. Clicks now reach 64 px; loot (kills, felling, mining, fish) is collected by walking over it, own drops once you step away and back.
- `S5.10` ✅ 3d735f5 🟧 Remote interpolation only lerps when a message arrives, so remotes park off-position. Locked remotes snap (`interpolation.ts`, `Entity.ts:117`, `Player.ts:155`).
- `S5.11` ✅ 708e1aa 🟨 State `exit()` always unlocks, overriding transition and system locks (Rolling, Jumping, Dashing, Felling, Mining, Raking, Watering, Casting).
- `S5.12` ✅ 3d7e3c9 🟨 ~~A transition locks without leaving the current state~~ (fixed in S5.11). Events dropped during a transition stay as ghosts if the transition is denied (`Main.ts:363`).
- `S5.13` ✅ b99072f 🟨 Depth isn't updated while locked (roll, dash, knockback), so entities draw wrong against props (`Player.ts:136`, `Entity.ts:102`). `Player.ts:212` ignores `depthOffset`.
- `S5.14` ✅ 431e2f8 🟨 Fishing:
  - `S5.14a` ✅ 1d5dee8 remotes roll their own fish and bite timer
  - `S5.14b` ✅ 1168b1b a null `findZone` means no bite timer, so the player waits forever in water with no fish
  - `S5.14c` ✅ 431e2f8 steps driven by animation events have no fallback timer (a robe swap during the throw or catch locks the player for good)
- `S5.15` ✅ fec16c4 🟨 Thresholds are toggled by the local player's y for everyone, including AI (`Tile.ts:73`).
- `S5.16` ✖ held keys through doors, the off() call and lost jump/roll presses don't matter in play 🟨 Holding W through a door stops you, because the new InputManager doesn't see held keys. `input.off("pointerdown")` with no handler removes every listener. Jump and roll pressed while locked are lost (`Input.ts`, `Player.ts:129`).
- `S5.17` ✖ not needed: only the cave uses it, which has no weather or day cycle; outdoor scenes keep updating while asleep, and the cave is always generated (a failure is denied) 🟨 SUBLEVEL_START has no tilemap guard and doesn't re-apply the daycycle or weather (`Main.ts:1164`).
- `S5.18` ✅ 3de695b 🟨 BLINK has no walkability check (fixed). ~~HYPERBEAM, GAIN_MOMENTUM, REFLECT_DAMAGE and HEAL_PARTY only play a puff~~: stale, Hyperbeam is a channelled beam and the three buffs apply their effects; only their cast visuals are placeholders.
- `S5.19` ✅ ecb061f 🟨 Assorted:
  - `S5.19a` ✖ unreachable: a map change drops the previous map's entities and players (`handlers/player.ts:131`) Meadow bends grass for entities on other maps (`meadow.ts:283`).
  - `S5.19b` ✖ unreachable: first built at the villain's placed spawn, which is on `ground3`; each run makes a new villain The villain `isle` caches a zero result (`villain.ts:112`).
  - `S5.19c` ✅ 4ff479c The hurt flash reveals invisible entities (`combat.ts:255`): the villain during his dragon transform.
  - `S5.19d` ✅ ecb061f Building is allowed on top of players (`build.ts:145`).
- `S5.20` ✅ f95d324 🟨 Assorted:
  - `S5.20a` ✅ f95d324 Hoverable outlines stick, and pipelines stack (`Hoverable.ts:24`): `detach` left the outline on, so a revived player kept it.
  - `S5.20b` ✅ f95d324 Static AmbientSound never ticks, so `firebowl1` freezes (`AmbientSound.ts:43`): loops now tick from `EntityManager.update`.
  - `S5.20c` ✖ offsets of the 38 affected props are tuned in game against the shift; fixing the order would move every collision box BODY attached before TEXTURE positions the body against `__MISSING` (`Body.ts:20`).
  - `S5.20d` ✖ unreachable: an open store is locked to its user, locked builds can't be demolished, and no store is destructible `detach` while open never emits CLOSE (`Storage.ts:58`).
- `S5.21` ✅ f47d213 🟨 Throwing, flying and fleeing:
  - `S5.21a` ✅ 634672f Throwing targets the nearest player, not the attack target (`Throwing.ts:67`).
  - `S5.21b` ✅ 06e49b9 Flying snaps z to 0 in one frame (`Flying.ts:66`).
  - `S5.21c` ✅ f47d213 An animal fleeing a disconnected player despawns in view.
- `S5.22` ✅ 85ad69f ⬜ Client lifecycle grab bag. ~~`createdAt ?? Date.now()` never falls back.~~ (dbb4f36, S4.51)
  - `S5.22a` ✖ unreachable: `init`'s only caller is `Menu.tsx`, whose buttons stay disabled while connecting; abort disconnects. Socket `init` leaks when called while connecting (the `off("connect")` half is fixed in S1.39).
  - `S5.22b` ✖ unreachable: only blink dashes, and its 400 ms cast lock outlasts the 260 ms dash. Camera `dash` overlaps.
  - `S5.22c` ✖ no visible effect: the newer tween always ends last, weather changes are ≥ 3 min apart, the lantern resets its light every frame. Daycycle and weather tweens aren't killed before new ones.
  - `S5.22d` ✖ MainScene never sleeps, so its tweens run. `ENTITY_CAPTURE` (`Main.ts:697`) uses MainScene's tween manager.
  - `S5.22e` ✖ separate emitters, each source sends one wake. WAKE_REQUEST is handled on `game.events` and `EventBus`.
  - `S5.22f` ✅ 85ad69f Trap timers grow without bound: each trip now replaces the three timers.
  - `S5.22g` ✅ 85ad69f The hard-coded depth bands break at y ≈ 9000: the forest map is 8704 px tall with swamp and mountain unlocked, so meteors (`AIR_DEPTH`) fell behind entities in the south swamp. `AIR_DEPTH` is now 100000.

Performance:
- `S5.23` ✅ dff1c41 🟧 No send-rate cap: input is emitted on every frame (60–144 Hz) per player and per authority AI (`Player.ts:203`, `Entity.ts:127`).
- `S5.24` ✅ c138c31 🟧 `state.resolve` builds about 20 objects and 40 closures per entity per frame (`state.ts:5`).
- `S5.25` ✅ fefef26 🟧 12 scenes preload the same 229 keys, about 1,128 redundant queue entries (`loaders/Texture.ts:134`). Use one Boot scene.
- `S5.26` ✖ no visible stutter on first cast; revisit if one shows up 🟧 Spell pools compile a program per pooled Shader on first cast, e.g. about 25 for meteors (`quads.ts:546`). Pre-warm them.
- `S5.27` ✅ c2e4499 🟨 Per-frame costs:
  - `S5.27a` ✅ 9f1ddb6 The `managers` getter allocates on every access (`Scene.ts:46`).
  - `S5.27b` ✖ not needed: V8 shifts in place; worst case (all deferred) measured 0.04 ms/frame at 1,000 queued `_drain` uses `shift()` (`Entity.ts:201`).
  - `S5.27c` ✖ not needed: the village has 1,634 animated positions, a few hundred bounds checks per frame Tile animation walks every position on the map (`Tile.ts:103`).
  - `S5.27d` ✅ c2e4499 `setDepth` runs every frame on thresholds (Phaser queues a full depth sort on every set).
- `S5.28` ✅ 7b0ed1e 🟨 Vision raycasts loop over the whole map width; cap the loop at `maxDistance`. Since S5.6 there is one raycast per check instead of 7. ENTITY_OVERLAP fires per pair per frame for 52 BOUNCE types.
- `S5.29` ✅ 606ad87 🟨 Per-frame costs:
  - `S5.29a` ✖ only the awake map scene redraws, and shadows follow moving entities and lights; already view-culled with cached occlusion Shadows are redrawn per scene per frame.
  - `S5.29b` ✅ 606ad87 `sprites.ts` creates a canvas and calls `getImageData` per death: pixel data is cached per texture frame.
  - `S5.29c` ✅ 606ad87 Build `placeable` runs every frame: now on a cell, build, store or entity change, else every 200 ms.
  - `S5.29d` ✖ splashes are rare and each emitter is destroyed after its lifespan Splash creates a new emitter each time.
  - `S5.29e` ✅ 606ad87 One Shader per waterfall and mist, never culled: hidden outside the camera view.
  - `S5.29f` ✅ 606ad87 The legacy string A* allocates about 180k strings: numeric keys, routes identical on 300 village queries.
  - `S5.29g` ✖ the bake renders the sway and character bending, so 20 Hz is the grass animation rate The meadow re-bakes at 20 Hz even with a still camera.
- `S5.30` ✅ 9c4e0f7 🟨 Per-frame and per-spawn costs:
  - `S5.30a` ✅ 4ceb409 `Animation.play` runs every frame and rebuilds keys.
  - `S5.30b` ✅ 10cd5f2 All 19 states are instantiated per spawn.
  - `S5.30c` ✖ not worth the risk: about 0.1–0.3 ms per frame (RTree rebuild measured 0.05 ms at 400 bodies), and only 42 of the 68 types could move 68 types with `static: true, collides: false` get dynamic bodies in the `overlaps` group (about 400 in the village: 266 farm plots, 112 reeds). Move the ones that never move to a static sensors group; list which of the 68 are tweened first and measure the physics step before and after.
  - `S5.30d` ✅ 9c4e0f7 The Feedable tooltip re-renders every frame.
- `S5.31` ✅ 9c740b1 🟨 Rendering costs:
  - `S5.31a` ✅ 7e2855e Hover compiles an OutlinePipeline plus a full-screen RT: one shared instance is attached to the hovered entity.
  - `S5.31b` ✅ 9c740b1 About 20 `useProgram` calls per frame on idle pipelines: uniforms move from the PRE_RENDER/RENDER hooks to `onBeforeFlush`/`onDraw`, including the 16 per-scene Ambience instances.
  - `S5.31c` ✅ df53ac4 One Ambience pipeline per scene: a sleeping scene's render target shrinks to 1×1 and regrows on wake.
  - `S5.31d` ✖ cheaper fog changes its look (fewer octaves or half resolution); revisit only with a profile Full-resolution fbm fog.
  - `S5.31e` ✅ 97b6d78 The shadowmap is rebuilt every frame: only when light count, positions, radii or the occluder change.
  - `S5.31f` ✖ can't reproduce: overlay objects share texture, depth and pipeline, so Phaser batches them One draw per overlay sprite.
  - `S5.31g` ✖ stale: the bite VFX was rewritten and uses 9 spike timers plus 2 BITE creates 63 timers.
  - `S5.31h` ✖ the villain's dragon transform plays once per boss fight `transform` issues a fillRect per particle per frame.
- `S5.32` ✅ 1eaebd0 ⬜ Many per-frame allocations: Chunk keys, `getWorldPoint`, Input spreads, `light.setSize`, weather and daycycle filters, AmbientSound spatial.
  - `S5.32a` ✅ 1eaebd0 Chunk keys: active chunks are numeric keys in a set per map, `isActive` does no string work, and the per-frame positions array is reused.
  - `S5.32b` ✅ 1eaebd0 `getWorldPoint` writes into the input manager's pointer vector.
  - `S5.32c` ✅ 1eaebd0 `light.setSize` runs only when the camera size changes.
  - `S5.32d` ✖ the input copies are small and short-lived; reusing them would mean mutating remote input in place. Input spreads in `Entity.update` and `_getInput`.
  - `S5.32e` ✖ not per frame: weather looks up scenes only on a weather change or strike, daycycle only when the tint changes. Weather and daycycle filters.
  - `S5.32f` ✖ two small objects per loop per frame, about ten loops. AmbientSound spatial.

Rendering and game feel:
- `S5.33` ✅ be3c16c 🟧 The fixed 60 Hz Arcade step has no interpolation, so it judders on 120 Hz displays (`config.ts:66`).
- `S5.34` ✅ b33b4c9 🟧 Effects use fixed depths (1000–2401) while entities use `1000+y`, so slash, puff and hearts draw under anything below y=1000 (`emitters.ts:740` and about 45 more sites).
  - `S5.34a` ✅ 3edeb67 helper `vfx.depth.at`; melee, hit and projectile emitters in `emitters.ts`
  - `S5.34b` ✅ b33b4c9 spell effects in `quads.ts`: grounded by y, airborne at `AIR_DEPTH` below roof layers; includes S5.43 `texture.ts` depth
- `S5.35` ✅ 34848b4 🟧 The Ambience camera is one frame stale and uses raw scrollX, so snow, rain and fog wobble (`Ambience.ts:204`).
- `S5.36` ✖ restarting neighbours is liked: a new touch sets them swinging again 🟧 `Bounce.trigger` on a shared slot restarts every reed already using it.
- `S5.37` ✅ 9761798 🟧 Unwrapped session time is fed into hashes, which collapse after about 18 minutes and band the waterfalls (Ambience, Blaze, Sheen, Status, Glow, Water, Meadow).
- `S5.38` ✅ 84dd247 🟧 `pow(neg, 2.0)` gives NaN on Metal (`mist.ts:22`, `swell.ts:87`, `hyperbeam.ts:118,135`).
- `S5.39` ✅ 223aa31 🟧 Creature slash hitboxes use a fixed 150 ms delay and 800 ms window, ignoring the animation (`Slashing.ts:45`).
- `S5.40` ✖ combo works as intended, fast clicking chains fine 🟧 Combo clicks aren't buffered, so combos need frame-precise timing (`Casting.ts:93`).
- `S5.41` ✖ intended: sub-pixel camera scroll is the chosen smooth look (no pixel snap); the stale pointer is 1–2 world px at running speed 🟨 `startFollow(target, false)` gives sub-pixel camera scroll, so tiles crawl against sprites (`Camera.ts:17`). The pointer world position is one frame stale.
- `S5.42` ✅ b71d776 🟨 Combat feel:
  - `S5.42a` ✖ Felix prefers the alpha blink; the white flash was tried and reverted No hit-stop or white flash.
  - `S5.42b` ✅ e17e8da EXTRACT fires about 250 ms after the visible impact.
  - `S5.42c` ✅ f4f9096 The dash is 50 ms against a 1000 ms animation.
  - `S5.42d` ✅ fbb12ac Meteor and lightning shake every client.
  - `S5.42e` ✅ b71d776 Sway is in screen space.
  - `S5.42f` ✖ not found: melee has no trail effect and nothing lunges Melee trails are left behind on lunge.
- `S5.43` ✅ 5b7ad4d 🟨 Health-bar and effect depth: ~~`vfx/texture.ts:28` `setDepth(y)` without the 1000 base~~ (fixed in S5.34b). `transform` stacks Vortex pipelines, including for offscreen casters.
- `S5.44` ✅ f6959cc ⬜ `frags/spikes.ts` pixel-snaps and posterizes, ~~and `bomb.ts` dithers~~ (removed in 60e1246, S5.51). It conflicts with the smooth-VFX rule. ~~Six frags use mediump with world coordinates.~~ (✖ quad-local coords and per-effect time; desktop GPUs run mediump as highp.) Also fixed: cracks filled the whole quad during the windup.

Rule violations:
- `S5.45` ✅ a86d4f9 🟨 `any` in the client: Main, the four instanced scenes, Socket, Tile, Throwing, Transition, physics, combat, factory/Map.
- `S5.46` ✅ 5edd6e5 🟨 `any` in the server: socket/index, broadcast, save, lobby, loaders/Map, types/hotbar, tiled, generation, builders/Map.
- `S5.47` ✅ e1fc884 🟨 Hidden module state: `beam.ts:26`, `charge.ts:18`, `path.ts:30`, `shaders.ts:12`, `quads.ts:497`, `Bounce.ts:15`, `Farmable.ts:17`, `Storage.ts:8`.
  - `S5.47a` ✅ e07d383 Per-entity state in module maps: charge and beam state onto the Casting instance, bounce and turning onto the entity.
  - `S5.47b` ✅ e1fc884 Singletons: the selected seed onto the local HotbarComponent (carried by player.swap), the open storage onto EntityManager.
  - `S5.47c` ✖ caches (`quads.ts` bases and pools, path `shallows` and `spaces`) and the boot-registered bounce pipeline pool only memoise or mirror game-lifetime GPU state
- `S5.48` ✖ the branches are network ownership (only the owner reports extracts, hits, fishing phases, wake and mana; remote copies take position from input), not local-vs-remote logic; input stays uniform. 🟨 Local, remote and AI branching inside states and spells: Rolling, Felling, Mining, Fishing, Casting, Sleeping, Dead, BLINK moving only the local player, and `Player.ts:133-201`.
- `S5.49` ✅ b33bf0b 🟨 Comments and TODOs (plus `app/preload.ts`; `npm run verify:comments` now rejects `//` comments and TODOs in client and server):
  - client: `config.ts:82`, `Main.ts:455`, `Casting.ts:68`, `pipelines/Bounce.ts:51` (`//`), `frags/outline.ts`, `ambience.ts`, `vortex.ts`, `components/Bounce.ts:23`, `loaders/Texture.ts:131`
  - server: `combat.ts:366`

Dead code:
- `S5.50` ✅ 1fcd3be 🟨 About 740 of 2,324 lines in `vfx/emitters.ts` have no callers: burning, cold, poisoned, fireWave, bite, fall, impact, butterfly, lightning, grasp, absorb. Their textures go too.
- `S5.51` ✅ 60e1246 ⬜ `quads.bomb` and `frags/bomb.ts`: the reference fire bomb. Felix: it goes, remove it (this also settles the bomb half of S5.44).
- `S5.52` ✖ data, no runtime cost, works ⬜ `spikeFrames.ts`: 414 lines of ASCII art.
- `S5.53` ✅ 1d4884d ⬜ ~~`Chunk.updateFromPlayer`~~ (removed in 1eaebd0, S5.32a), ~~the empty `client/src/utils/`~~ (untracked, removed locally), ~~the `effects/index.ts` barrel~~, `vfx/index.ts` (✖ not dead: it builds the `vfx` namespace), ~~`mergeObstacles`~~, ~~`isCharging`~~ (removed in e07d383, S5.47a), ~~chart `REVEALED`~~ (fog of war is on: the chart fills in as you walk each run).
- `S5.54` ✖ churn with no player or performance gain ⬜ Unreachable branches; about 20 no-op component overrides; unused exports.

Refactor candidates:
- `S5.55` ✅ 61295c4 🟨 One `MapScene(name)` class to replace 11 identical scene files, plus Forest, Dungeon and Temple, which duplicate Sublevel.
- `S5.56` ✖ code tidiness only, no player-facing gain; not worth it before early access. 🟨 `Main.ts` (1,332 lines): about 45 identical event→socket passthroughs become a forward table; split the socket handlers by domain; one `loadInstance()` for PARTY_START and SUBLEVEL_START.
- `S5.57` ✖ split a file only when a feature change is already working in it; no standalone moves 🟨 Split god files:
  - client: `emitters.ts` 1,417 (was 2,324, S5.50); `quads.ts` 1,788; `water.ts` 1,422; `path.ts` 819; `spells.ts` 650; `Fishing.ts` 607
  - server: `builders/Map.ts` 1,845; `Room.ts` 1,788; `generation.ts` 1,493; `Water.ts` 1,255; `globals.ts` 824; `combat.ts` 810; `player.ts` 624
- `S5.58` ✖ code tidiness only, no player-facing gain; not worth it before early access. 🟨 Duplicate pairs and groups to merge:
  - Felling and Mining (identical states); Fellable and Mineable
  - Wander, Patrol and Amble (one roam loop)
  - the timed-state skeleton
  - the 40-case component switch with its hidden HIVE side effect
  - GLSL boilerplate
  - box blur, texture upload and BFS helpers
  - about 20 copies of one-shot emitter code; one `vfx.burst` registry fixes the duplication and the allocations together
- `S5.59` ✅ bd0a149 🟧 Reeds keep bouncing every 2 s while you stand still in them: ENTITY_OVERLAP fires every step and the bounce only gates on its own 2 s timer (`components/Bounce.ts`).
- `S5.60` ✅ ca10686 🟧 Bears warn the moment they spot you and charge 1.8 s later whatever you do: no chance to back off (`Attack.ts:88`). They should stand off, warn when you come close, and charge only if you keep coming, stay, or hit them.
- `S5.61` ✅ 6e76e7a 🟧 Chests replay the open animation on every drop or take: each `STORAGE_SYNC` fires `STORAGE_CONFIRM`, and `_confirm` plays the animation whether or not the chest is already open (`components/Storage.ts:93`). Found in play.
- `S5.62` ✅ afc51d1 ⬜ The generic Casting state special-cases one spell: `if (config.name === SpellName.DRAGON_FORM)` hides the caster and plays the transform VFX (`Casting.ts:81`). Move it to a `SpellConfig` flag so Casting never names a spell. Found when removing its `@todo` in S5.49.
- `S5.63` ✅ 6e788a1 🟨 Picking up an item and then running through it plays both the stretch and the bounce: the item keeps its `BOUNCE` component during the 600 ms stretch, so `ENTITY_OVERLAP` swaps the stretch pipeline for a bounce slot (`components/Bounce.ts:25`, `Main.ts:529`). Found in play.

---

## 6. Art and maps

Animation bugs:
- `S6.1` ✅ 71513ae 🟧 ✔ Bear and bellan `WARNING` has `frameCount 8`, but the sheet has 14 frames, so 3 directions play frames from the wrong rows (`animations.ts:82,89`).
- `S6.2` ✅ 7df8833 🟧 Herbalist and blacksmith rows are ordered D, L, R, U instead of D, U, L, R, and the up row has 2 of 6 frames. Hidden today only by STAY.
- `S6.3` ✖ not reproducible: the human cast is hidden behind the transform effect; dragon casts and flying use the dragon skin sheets 🟧 The Villain has CASTING and FLYING states with no sheets, so the boss freezes on its last frame while casting.
- `S6.4` ✅ b3430a0 🟨 citizen12's right row faces left. citizen9 idle plays 6 of 12 frames. ~~Hexgeist casting is identical in all 4 directions.~~ (✖ no art for other directions) ~~Apprentice walking uses the idle sheet.~~ (✖ no walk art exists)
- `S6.5` ✖ the STAY workaround is fine: every down-only NPC stays facing down ⬜ Bookkeeper and helper1/2 have down only, which causes empty-anim warnings. About 22 NPCs have blank up, left and right idle rows, protected only by STAY: trim them or add a verifier rule.
- `S6.6` ✅ 792606e ⬜ `beehive`, `bee`, `troll_throwing_rock` and `bog_troll_mud` are loaded with the default 64×64 frame, giving 0 frames.
- `S6.7` ✖ on purpose: no lantern on run, jump and roll ⬜ The player lantern is missing on run, jump and roll, so it pops in and out.

Missing polish:
- `S6.8` ✖ players wake, they don't die; the white hit flash was rejected in S5.42a 🟨 No hurt or death frames anywhere: hurt is an alpha flicker, death is a dissolve. The dead player stands idle at 40% alpha. At minimum add a downed pose and a white hit flash.
- `S6.9` ✖ no run cycles planned for these 🟨 17 damageable farm and village animals have only idle and walk. Heron, bloodgeist, apprentice and hexgeist have no run.
- `S6.10` ✖ fine as they are 🟨 Recolour-only variants: bellan/bear, wolves, grandmother/wanderer. visitor1 and visitor2 borrow the apprentice and bloodgeist sprites outright.
- `S6.11` ✅ 8f994d5 ⬜ HOUSE2 is unused (removed). ~~The tornado is loaded twice (2 × 4.3 MB).~~ (4db752c, S6.25)

Maps:
- `S6.12` ✅ f6c16d7 🟨 `verify:maps` fails on `generated-dungeon*.tmx` and `temple-generated.tmx`: mark them `reference` or delete them.
- `S6.13` ✅ 824b48c 🟨 Dead `Light` objects in blacksmith, glassblower, herbalist and village. ~~`Key` and `Locked_door` in generated-dungeon.~~ (✖ reference map, never loaded)
- `S6.14` ✅ dad50d1 🟨 `tavern.tmx:480-486`: 7 bottle tile-objects show in Tiled but not in game.
- `S6.15` ✅ fefef26 🟨 (fixed by S5.25: Main preloads every map's sheets at boot, so load order no longer matters) The dungeon spawns rat, chicken, rooster and goat without loading their sheets. It works only because the village loaded the sheets first. (The tanner in the tavern is fixed in S3.36a; `schedules.test.ts` now checks scheduled entities.)
- `S6.16` ✖ Felix's own map work, not tracked here 🟨 Visually unfinished: about 6 bare Isles islands (131 detail tiles across the whole map), the sparse Nether, large flat earth patches in the village, the empty windmill interior.
- `S6.17` ✅ 3419f83 ⬜ ~~Empty tile layers in isles and nether.~~ (3419f83) ~~Editor-only layers shipped in `village.json`.~~ (✖ the texture stamps that show entities in Tiled; the client skips them) ~~helper2 is never placed.~~ (✖ placing it is up to Felix)
- `S6.18` ✅ 20650b6 ⬜ windmill uses whole-tile collision only. Worse: it had none. Its `collides` and `opaque` were strings and its tileset had no shapes, so only the world bounds held the player in. Now bool, with shapes measured to the 3 px wall edges; `verify:maps` flags string bool or number properties and `collides` layers with no shaped tiles.

Bloat and orphans:
- `S6.19` ✅ 36984b5 🟧 `maps/water.json` (8.5 MB) is shipped but not in any config.
- `S6.20` ✅ b68627d 🟧 `sprites/collection/` (4.3 MB of source art) is copied into every build.
- `S6.21` ✅ 0c0fb86 🟨 `forest_glade.png` and `dungeon_corridor.png` are 4.3 MB each: convert to WebP. `hero_mountains.png` is used only in the README.
- `S6.22` ☐ ⬜ ~~`mountains_start.mp4` could be re-encoded. ARCO could be woff2.~~ (✖ tiny savings)
  - `S6.22a` ✖ 3.6 KB, still used by the reference `water.tmx` and registered in `tiles.py`. `ledge_waterfalls.png` is only used by `water.tmx`.
  - `S6.22b` ☐ Art: cave, isles and nether have no loading backdrop and fall back to `forest_glade.webp` (`Loading.tsx:8`). Needs three new paintings in the style of `forest_glade` and `dungeon_corridor`; then one line each in `backdrops`.

Texture performance:
- `S6.23` ✖ not relevant enough 🟧 298 textures (about 151 MB RGBA) load at boot, one texture per state. Pack them into atlases and load creature and animal pools per biome.
  - `S6.23a` ✖ not worth it: a released soul stone can put any capturable creature on any map, so the village must hold them all; on-demand loading would be the only real fix Per-biome pools: the shared `entities` list (193 sheets, every creature and animal) is spread into every map, so the village alone needs 260 sheets (137 MB).
  - `S6.23b` ✖ not relevant enough Atlases: one atlas per entity instead of one texture per state. Measure distinct textures drawn per frame in the village and a forest band first; drop to ⬜ if under the batch limit.
- `S6.24` ✖ negligible: png padding compresses away, ~22 MB VRAM 🟧 Heavy padding: zombies, goblins, blade, mage, golem, rat and trolls use only 14–31% of each frame.
- `S6.25` ✅ 4db752c tornado dropped; dragon ✖ needed synchronously at cast, ~19 MB isn't worth the lazy-load plumbing 🟨 The dragon (about 22 MB) and tornado sheets load on every map. Load them lazily, like robes.

---

## 7. Release readiness

Network and accounts: see S0.9, S0.13 and S0.14.
- `S7.1` ✅ 30f999d 🟧 No client/server version handshake.
- `S7.2` ✖ deferred to the domain and TLS work (S4.40), DEVLOG backlog 🟧 Lobby worlds use sequential raw ports from 3001, which is NAT and firewall hostile. Route them through one TLS port.
- `S7.3` ✖ multiplayer game, online only for now; local worlds in the DEVLOG backlog 🟧 No offline or singleplayer mode: decide before early access. A bundled local lobby is feasible.
- `S7.4` ✖ split, all parts closed 🟧 Migrations are `CREATE IF NOT EXISTS` on boot, with no versioning. The JSONB saves have no version field. No backups. `server:clear` truncates production in one command.
  - `S7.4a` ✖ deferred: the schema is additive only; add a `schema_migrations` table with the first non-additive change Migration versioning.
  - `S7.4b` ✖ deferred: a missing field reads as v0 later; add it with the first breaking save change Save version field.
  - `S7.4c` ✖ moved to the DEVLOG backlog Backups.
  - `S7.4d` ✖ not reachable: `clear` only targets the local `docker-compose.dev.yml`, and `server:deploy` ships only `./server/` `server:clear` truncates production.
- `S7.5` ✅ 5d69f56 🟨 ~~Corrupt Redis JSON crashes the world at boot (`load.ts:10`).~~ (✖ not reachable: the keys are only written by an atomic `SETEX` of `JSON.stringify` with a 300 s TTL) No player cap (now `MAX_PLAYERS` 8, refused with "World is full"). ~~No crash reporter or log file.~~ (✖ pm2 logs the lobby and every world, forked with `stdio: inherit`; exit codes are S4.6)

Electron:
- `S7.6` ✖ deferred to release: set appBundleId before the first public build, sign only if shipping outside Steam 🟧 No signing or notarization, and no `appBundleId` (`forge.config.ts`).
- `S7.7` ✅ e6eeda6 🟨 `productName` is missing, so user data, including the player UUID, lives under "client". Set it before release or identities get orphaned.
- `S7.8` ✅ d81a0d0 🟨 ~~The default menu ships, so DevTools are reachable in production.~~ (✖ cheating not a concern) No `setWindowOpenHandler`, so credit links open Electron windows. ~~No CSP. The `webPreferences` aren't pinned.~~
- `S7.9` ✅ 07021bc 🟨 The installers use the default icon (no Squirrel `setupIcon`, no DMG icon). There's a white flash before mount (no `backgroundColor` or `ready-to-show`). No favicon.
- `S7.10` ✅ split 🟨 No asar. `Phaser.AUTO` crashes without WebGL. Zoom ignores DPR, so 125% and 150% scaling shimmer. A minimized authority client stops simulating AI for everyone.
  - `S7.10a` ✅ f6c07df asar packaging.
  - `S7.10b` ✅ dd1e083 WebGL required: check before boot and show a message instead of crashing.
  - `S7.10c` ✅ 4bbc68a Render at device pixels so integer zoom holds at 125% and 150% scaling (only the fractional part of the ratio; 100% and 200% unchanged; 125% now matches a native 1600×900 screen at zoom 3).
  - `S7.10d` ✅ 5637008 Hand authority to a visible player when the holder's window is hidden.
- `S7.11` ✅ split ⬜ `tsconfig.electron.json` fails typecheck (`esModuleInterop`) and isn't in `npm run typecheck`. Package names mix "waking" and "client". Version 0.0.1 is never shown.
  - `S7.11a` ✅ 9475a18 `tsconfig.electron.json` passes (`esModuleInterop`, matching the Vite build) and runs in `npm run typecheck`.
  - `S7.11b` ✅ ccb72c4 Package names: root `waking`, `client`, `server`. Felix names them.
  - `S7.11c` ✅ 83611504 Show version 0.0.1 somewhere, or leave it hidden. Felix decides where.
- `S7.12` ✖ deferred to the UI pass: the font may change; bundle whichever font ships 🟧 Pixelify Sans loads from Google Fonts: offline it falls back to sans-serif, and it's a GDPR issue. Bundle it.
- `S7.13` ☐ ⬜ No auto-update and no Steam integration at all. Felix: Steam is the target, done later.

Legal and meta:
- `S7.14` ◐ 2026-11-11 🟧 No LICENSE or EULA. No license records for third-party packs: CraftPix, Kenney, JC Sounds CC BY, `tiled/_gc`, "Aligned Games". `CREDITS.md` exists since S1.2 and lists the Little Robot Sound Factory library (CC BY 3.0), the ElvGames break sounds and the JC Sounds Nature Ambient Pack and Woodland Music Pack (CC BY 4.0); the rest of the shipped sounds and all art are still unrecorded. Get a written rights transfer for the Fiverr art.
  - `S7.14a` ✖ not needed: crediting each author is enough, no per-file provenance. Sound provenance: every shipped sound traced to pack, original and changes in CREDITS.md.
  - `S7.14b` ✖ not needed: CraftPix and Ngan Nguyen are credited, no per-sheet mapping. Art records: CraftPix packs mapped to shipped sheets and tilesets, Fiverr art, `tiled/_gc`, the dragon.
  - `S7.14c` ✅ d37a172 Check that each credited pack's licence allows commercial use in a game, and that the attribution wording matches what it asks for. Gravity Sound added in 841be9c.
  - `S7.14d` ✅ 6e54f00 LICENSE (proprietary, third-party excluded) and EULA decision.
  - `S7.14e` ☐ Written rights transfer for the Fiverr art.
- `S7.15` ✖ privacy policy deferred to Steam prep; the font is bundled since fab69fc 🟨 No privacy policy. Stored: the client-generated player UUID and saves; no IPs are logged by our code, only possibly by the future host. ~~Bundle Pixelify Sans instead of loading it from Google Fonts (`client/index.html:8`), which sends every player's IP to Google.~~

Tooling and repo:
- `S7.16` ✅ f6c16d7 🟧 No CI. Add typecheck, test, `verify:*` and the vite build.
- `S7.17` ✅ 520bff3 🟨 No save→restore round-trip test, and no tests for storage.move or reconnect.
- `S7.18` ✅ 812c89f 🟨 Pin the Python with Pillow for the `verify:sheets` and `verify:tiles` scripts.
- `S7.19` ✅ c458039 🟨 The README is outdated (it says port 3001; the lobby is 3100).
- `S7.20` ✖ LFS would rewrite history for a solo repo 🟨 Large binaries are tracked; consider LFS.
- `S7.21` ✅ ff7d1d3 ⬜ Stale `tiled/_gc/s.tmx`. The pack images stay as source art.
- `S7.22` ✅ 3974bbb ⬜ Move the deploy key out of the repo root and stop deploying as root.
  - `S7.22a` ✅ 3a89b88 Key moved to `~/.ssh/waken_deploy`, `server:*` scripts use the `waken` host from `~/.ssh/config`.
  - `S7.22b` ✅ 3974bbb Lobby and deploys run as the `waken` user (pm2-waken.service, owns `server/` and `client/`; compose files and `.env` stay root). `server:clear` goes through the root-owned `/usr/local/bin/waken-clear` with a single sudo rule. Password login is off. Root keeps key-only login for admin work (`waken-root` host), by Felix's choice.
