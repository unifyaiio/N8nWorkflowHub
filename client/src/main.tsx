import { createRoot } from "react-dom/client";
import App from "./App";
import SimpleApp from "./SimpleApp";
import "./index.css";

// Test with simpler app first
createRoot(document.getElementById("root")!).render(<SimpleApp />);
