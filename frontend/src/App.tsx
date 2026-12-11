import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import MainMenu from "@/pages/MainMenu";
import Battle from "@/pages/Battle";
import Collection from "@/pages/Collection";
import DeckBuilder from "@/pages/DeckBuilder";
import Chronicle from "@/pages/Chronicle";
import Codex from "@/pages/Codex";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<MainMenu />} />
        <Route path="/battle" element={<Battle />} />
        <Route path="/collection" element={<Collection />} />
        <Route path="/decks" element={<DeckBuilder />} />
        <Route path="/chronicle" element={<Chronicle />} />
        <Route path="/codex" element={<Codex />} />
        <Route path="*" element={<MainMenu />} />
      </Routes>
      <Toaster richColors />
    </>
  );
}
