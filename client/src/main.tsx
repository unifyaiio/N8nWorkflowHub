import { createRoot } from "react-dom/client";
import App from "./App";
import TestApp from "./TestApp";
import "./index.css";

// Temporary test to debug the issue
createRoot(document.getElementById("root")!).render(<TestApp />);
