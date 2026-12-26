import React, { createContext, useContext, useState, type ReactNode } from "react";

type LayoutProps = { left: ReactNode; right: ReactNode };

type LayoutContextType = {
    sides: LayoutProps;
    setSides: React.Dispatch<React.SetStateAction<LayoutProps>>;
    visibleSides: { left: boolean; right: boolean };
    setVisibleSides: React.Dispatch<React.SetStateAction<{ left: boolean; right: boolean }>>;
};

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export function LayoutProvider({ children }: { children: ReactNode }) {
    const [sides, setSides] = useState<LayoutProps>({ left: null, right: null });
    const [visibleSides, setVisibleSides] = useState({ left: true, right: false });

    return (
        <LayoutContext.Provider value={{ sides, setSides, visibleSides, setVisibleSides }}>
            {children}
        </LayoutContext.Provider>
    );
}

export function useLayoutVisibility() {
    const context = useContext(LayoutContext);
    if (!context) {
        throw new Error("useLayoutVisibility must be used within a LayoutProvider");
    }
    return context;
}