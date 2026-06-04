import { createContext, useState, useContext } from "react";

const ThemeContext = createContext({} as any);

// Definimos los esquemas de colores para el mapa y la UI
export const themes: any = {
	classic: {
		name: 'classic',
		ui: {
			bg: '#FDF5E6',
			sidebar: '#F4ECD8',
			text: '#2F2F2F',
			accent: '#8B0000', // Rojo cuero/vintage
		},
		map: {
			water: '#FDF5E6',
			land_fill: '#d2b48c',
			land_active: '#D4AF37',
			land_inactive: '#d2b48c4d',
			border: '#8B4513',
		}
	},
	modern: {
		name: 'modern',
		ui: {
			bg: '#0B0B0B',
			sidebar: '#111111',
			text: '#FFFFFF',
			accent: '#00FF41', // Tu verde neón actual
		},
		map: {
			water: '#0B132B',
			land_fill: '#242B4B',
			land_active: '#D4AF37',
			land_inactive: '#242B4B4d',
			border: '#D4AF37',
		}
	}
};

export const ThemeProvider = ({ children }: any) => {
	const [currentTheme, setCurrentTheme] = useState('modern'); // Empezamos en modo moderno

	const toggleTheme = () => {
		setCurrentTheme(prev => prev === 'modern' ? 'classic' : 'modern');
	};

	const themeData = themes[currentTheme];

	return (
		<ThemeContext.Provider value={{ theme: themeData, toggleTheme }}>
			<div className={`theme-${currentTheme}`}>
				{children}
			</div>
		</ThemeContext.Provider>
	);
};

export const useTheme = () => useContext(ThemeContext);