
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { TankProvider } from "./context/TankProvider.jsx";
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <TankProvider>
      <App />
    </TankProvider>
  </StrictMode>
);
