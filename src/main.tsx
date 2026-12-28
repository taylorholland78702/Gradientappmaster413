
  import "./app/utils/pluginStore"; // first: it brings back saved settings before anything reads them
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { watchInstall, registerServiceWorker } from "./app/utils/pwa";
  import { connectPluginHost } from "./app/utils/pluginHost";

  connectPluginHost();
  watchInstall();
  registerServiceWorker();

  createRoot(document.getElementById("root")!).render(<App />);
  