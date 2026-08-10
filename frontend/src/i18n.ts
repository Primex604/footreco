import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import files directly if you chose to place them in 'src/' instead of 'public/'
import enTrans from '../src/locales/en/translation.json';

i18n
    .use(LanguageDetector) // Automatically sniffs out browser language settings
    .use(initReactI18next) // Binds i18next directly to React state context
    .init({
        resources: {
            en: { translation: enTrans }
        },
        fallbackLng: 'en', // Defaults here if user language is unsupported
        interpolation: {
            escapeValue: false // React natively handles XSS safety
        }
    });

export default i18n;
