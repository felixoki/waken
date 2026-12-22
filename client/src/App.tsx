import { useEffect, useRef, useState } from "react";
import { config } from "./game/config";
import { director } from "./game/director";
import Phaser from "phaser";

import { Inventory } from "./ui/Inventory";
import { Entities } from "./ui/Entities";
import { Notes } from "./ui/Notes";
import { Boss } from "./ui/Boss";
import { Hotbar } from "./ui/Hotbar";
import { Menu } from "./ui/Menu";
import { Dialogue } from "./ui/Dialogue";
import { Party, PartyButton } from "./ui/Party";
import { Stats } from "./ui/Stats";
import { Economy } from "./ui/Economy";
import { Loading } from "./ui/Loading";
import { Location } from "./ui/Location";
import { Chart } from "./ui/Chart";
import { Tools } from "./ui/Tools";
import { Storage } from "./ui/Storage";
import { Crafter } from "./ui/Crafter";
import { Improvements } from "./ui/Improvements";
import { Effects } from "./ui/Effects";
import { Toasts } from "./ui/Toasts";
import { DamageNumbers } from "./ui/DamageNumbers";
import { Settings } from "./ui/Settings";
import { Provider } from "./ui/Provider";
import { Tooltip } from "./ui/Tooltip";
import { Fishing } from "./ui/Fishing";
import { Console } from "./ui/Console";
import { Wake } from "./ui/Wake";
import { JoinRequest } from "./ui/JoinRequest";
import { Performance } from "./ui/Performance";

function App() {
  const game = useRef<Phaser.Game | null>(null);
  const [inGame, setInGame] = useState(false);

  useEffect(() => {
    if (game.current || !inGame) return;

    game.current = new Phaser.Game(config);
    if (import.meta.env.DEV)
      Object.assign(window, { director: director(game.current) });

    return () => {
      game.current?.destroy(true);
      game.current = null;
    };
  }, [inGame]);

  if (!inGame) return <Menu ready={() => setInGame(true)} />;

  return (
    <div>
      <div id="game" className="w-screen h-screen"></div>
      <Loading />
      <Location />
      <Chart />
      <Entities />
      <Notes />
      <Boss />
      <DamageNumbers />
      <Tooltip />
      <Fishing />
      <Party />
      <PartyButton />
      <Wake />
      <JoinRequest />
      <div className="fixed bottom-0 left-0 p-4 flex flex-col gap-4">
        <Toasts />
        <Effects />
        <Stats />
      </div>
      <div className="fixed top-4 left-4 flex flex-row gap-4">
        <Provider>
        <div className="flex flex-col gap-4">
          <div className="bg-black/25 rounded-lg p-4">
            <Hotbar />
            <Inventory />
          </div>
          <Dialogue />
          <Tools />
        </div>
        <Storage />
        <Crafter />
        <Improvements />
        <Economy />
        </Provider>
      </div>
      <Settings />
      <Performance game={game} />
      {import.meta.env.DEV && <Console />}
    </div>
  );
}

export default App;
