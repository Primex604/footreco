import { createContext, useState, useContext } from "react";
import { useTranslation } from "react-i18next";

const TranslationContext = createContext<any | undefined>(undefined);

export const TranslationProvider = ({children}:any) => {
    const {t, i18n } = useTranslation()

    const changeLanguage = (langCode: string) => {
        i18n.changeLanguage(langCode)
    }

    const value = {
        t,
        currentLanguage: i18n.language,
        changeLanguage,
    }


    return(
        <TranslationContext.Provider value={value}>
            {children}
        </TranslationContext.Provider>
    )
}

export const useTL = () => {
    const context = useContext(TranslationContext);
    
    // Si el componente no está envuelto en un <SelectionProvider>, lanzamos un error claro
    if (!context) {
        throw new Error("useTranslation must be used within a TranslationProvider");
    }
    
    return context;
};