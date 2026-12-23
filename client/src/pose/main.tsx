import { createRoot } from "react-dom/client";
import { PosePage } from "./PosePage";
import "../theme.css";

createRoot(document.getElementById("pose")!).render(<PosePage />);
