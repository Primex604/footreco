import { createContext, useState, useContext } from "react";
import type { Country, Tournament } from "../services/indexdb";

interface SelectionContextType {
  selectedFed: string | null;
  setSelectedFed: (fed: string | null) => void;
  selectedCountry: Country | null;
  setSelectedCountry: (country: Country | null) => void;
  selectedTournament: Tournament | null;
  setSelectedTournament: (tournament: Tournament | null) => void;
  selectedMatch: any | null;
  setSelectedMatch: (match: any | null) => void
}

const SelectionContext = createContext<SelectionContextType | undefined>(undefined);

export const SelectionProvider = ({ children }: any) => {
    const [selectedFed, setSelectedFed] = useState<string | null>(null);
    const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
    const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null)
    const [selectedMatch, setSelectedMatch] = useState<any>(null)

    return (
        <SelectionContext.Provider value={{  selectedFed, setSelectedFed, selectedCountry, setSelectedCountry, selectedTournament, setSelectedTournament, selectedMatch, setSelectedMatch}}>
            {children}
        </SelectionContext.Provider>
    );
};


export const useSelection = () => {
    const context = useContext(SelectionContext);
    
    // Si el componente no está envuelto en un <SelectionProvider>, lanzamos un error claro
    if (!context) {
        throw new Error("useSelection must be used within a SelectionProvider");
    }
    
    return context;
};