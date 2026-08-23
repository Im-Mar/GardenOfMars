import {
    StrictMode,
} from "react";

import {
    createRoot,
} from "react-dom/client";

import App from "./App";

import {
    CombatProvider,
} from "./context/CombatContext";

import {
    RollProvider,
} from "./context/RollContext";

import "./index.css";


createRoot(
    document.getElementById(
        "root"
    )!
).render(

    <StrictMode>

        <CombatProvider>

            <RollProvider>

                <App />

            </RollProvider>

        </CombatProvider>

    </StrictMode>

);
