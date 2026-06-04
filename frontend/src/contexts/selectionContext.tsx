import { createContext, useState, useContext } from "react";
import type { Country } from "../services/indexdb";

interface SelectionContextType {
  selectedFed: string | null;
  setSelectedFed: (fed: string | null) => void;
  selectedCountry: Country | null; // Puedes tiparlo con tu interfaz de Country
  setSelectedCountry: (country: Country | null) => void;
}

const SelectionContext = createContext<SelectionContextType | undefined>(undefined);

export const SelectionProvider = ({ children }: any) => {
    const [selectedFed, setSelectedFed] = useState<string | null>(null);
    const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);

    return (
        <SelectionContext.Provider value={{  selectedFed, setSelectedFed, selectedCountry, setSelectedCountry}}>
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