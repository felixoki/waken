import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { scale } from "./ui/scale";

scale.watch();

const root = document.getElementById("root")!;
createRoot(root).render(<App />);