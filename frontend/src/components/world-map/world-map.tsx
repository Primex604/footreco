import { useState } from 'react';
import { ComposableMap, Geographies, Geography, ZoomableGroup } from 'react-simple-maps';
import { useTheme } from '../../contexts/themeContext';
import geoData from "../../assets/worldmap.json";
import styles from './world-map.module.scss';
import { useFederationStore } from '../../contexts/store';

type FederationName = "UEFA" | "CONMEBOL" | "AFC" | "CAF" | "CONCACAF" | "OFC";

function WorldMap() {
    const { theme } = useTheme();
    const selectedFed = useFederationStore((state: any) => state.selectedFed)
    const setSelectedFed = useFederationStore((state: any) => state.setSelectedFed)
    const [hoveredFed, setHoveredFed] = useState<string | null>(null);
    const [position, setPosition] = useState<{
        center: [number, number]; // This is the magic fix
        zoom: number;
    }>({
        center: [0, 10], 
        zoom: 1 
    });

    const fedConfig: Record<FederationName, { center: [number, number]; zoom: number }> = {
        "UEFA":     { center: [40, 50], zoom: 2.5 },
        "CONMEBOL": { center: [-60, -20], zoom: 2 },
        "AFC":      { center: [90, 5], zoom: 1.5 },
        "CAF":      { center: [20, 0], zoom: 2 },
        "CONCACAF": { center: [-100, 30], zoom: 2 },
        "OFC":      { center: [150, -25], zoom: 3 },
    };

    const handleCountryClick = (geo: any) => {
        // 2. Use the 'federation' property you manually added
        const federation = geo.properties.federation;
        if (federation === selectedFed) {
            // Reset to world view if clicking the same federation
            setSelectedFed(null);
            setPosition({ center: [0, 20], zoom: 1 });
        } else {
            setSelectedFed(federation);
            // Set zoom/center from our config
            const config = fedConfig[federation as FederationName] || { center: [0, 20], zoom: 1 };
            setPosition(config);
        }
    };

    return (
        <div className={styles.mapContainer}>
            <ComposableMap
                width={700} 
                height={650} 
                projectionConfig={
                    { scale: 250, center: [0, -17]  }
                }
                className={styles.mapSvg}
            >
                <ZoomableGroup
                    center={position.center}
                    zoom={position.zoom} // Fuerza el zoom inicial
                    minZoom={1} // Impide alejar
                    maxZoom={1} // Impide acercar
                    disablePanning // Bloquea el arrastre con el ratón
                    disableZooming // Bloquea la rueda del ratón/pinch
                >
                    <Geographies geography={geoData}>
                        {({ geographies }) =>
                            geographies.map((geo) => {
                                const currentFed = geo.properties.federation; 
                                const isAntarctica = geo.properties.name === "Antarctica";
                                const isInteractive = currentFed !== null && currentFed !== undefined && !isAntarctica;

                                if (isAntarctica) return null

                                const isHighlighted = isInteractive && (hoveredFed === currentFed || selectedFed === currentFed);
                                const geostyle = {
                                    default: {
                                        fill: isInteractive ? isHighlighted ? theme.map.land_active : theme.map.land_fill : theme.map.land_inactive,
                                        stroke: isInteractive ? isHighlighted ? theme.map.land_active : theme.map.land_fill : theme.map.land_inactive,
                                        strokeWidth: isHighlighted ? 1 : 0,
                                        transition: "all 250ms", // Smooth transition for the glow
                                        outline: "none",
                                        cursor: isInteractive ? "pointer" : "default", 
                                    },
                                    hover: {
                                        fill: isInteractive ? isHighlighted ?  theme.map.land_active : theme.map.land_fill : theme.map.land_inactive,
                                        cursor: isInteractive ? "pointer" : "default", 
                                        stroke: isInteractive ? theme.map.land_active : theme.map.land_fill,
                                        strokeWidth: isInteractive ? 1 : 0,
                                        outline: "none",
                                    },
                                    pressed: {
                                        fill: isInteractive ? "#00ff85" : "#d2b48c",
                                        outline: "none",
                                    },
                                }

                                return (
                                    <Geography
                                        key={geo.rsmKey}
                                        geography={geo}
                                        onMouseEnter={isInteractive ? () => setHoveredFed(currentFed) : undefined}
                                        onMouseLeave={isInteractive ? () => setHoveredFed(null) : undefined}
                                        onClick={isInteractive ? () => handleCountryClick(geo) : undefined}
                                        className={styles.geography}
                                        style={geostyle}
                                    />
                                )
                            })
                        }
                    </Geographies>
                </ZoomableGroup>
            </ComposableMap>

            <div className={styles.gridOverlay} />
        </div>
    );
};

export default WorldMap;

// <div className={styles.uiOverlay}>
//   <div className={styles.header}>
//     <span className={styles.tag}>GLOBAL ARCHIVE</span>
//     <h1>{selectedCountry ? selectedCountry.toUpperCase() : "SELECT REGION"}</h1>
    
//     {selectedCountry && (
//       <div className={styles.details}>
//         <span className={styles.federation}>CONMEBOL Member</span>
        
//         <div className={styles.competitions}>
//           <h3>TOP COMPETITIONS</h3>
//           <ul>
//             <li>Brasileirão Série A</li>
//             <li>Copa do Brasil</li>
//             <li>Copa Libertadores</li>
//             <li className={styles.moreBtn}>
//               <button onClick={handleViewMore}>+</button>
//             </li>
//           </ul>
//         </div>
//       </div>
//     )}
//   </div>
// </div>

// ["Vatican", "Micronesia", "S. Geo. and the Is.", "Br. Indian Ocean Ter.", "Saint Helena", "Pitcairn Is.", "Marshall Is.", "Falkland Is.", "Jersey", "Guernsey", "Isle of Man", "Somaliland", "Palau", "Niue", "Nauru", "W. Sahara", "Monaco", "Kiribati", "St. Pierre and Miquelon", "Wallis and Futuna Is.", "St-Martin", "St-Barthélemy", "Fr. Polynesia", "Fr. S. Antarctic Lands", "Åland", "Greenland", "N. Cyprus", "Indian Ocean Ter.", "Heard I. and McDonald Is.", "Norfolk Island", "Ashmore and Cartier Is.", "Siachen Glacier", "Antarctica"]

// geographies.map((geo) => {
//     const { name, federation } = geo.properties;
    
//     // 1. Get the geometry type and coordinates
//     // TopoJSON/GeoJSON structures vary, but we can usually find a starting point
//     const coords = geo.geometry.coordinates;

//     // 2. THE "OVERSEAS" FILTER
//     // Example: If it's "France" but the latitude is below 40 (French Guiana is ~4), ignore it.
//     // Note: Geometry can be Polygon (2D array) or MultiPolygon (3D array)
//     let isOverseas = false;

//     if (name === "France") {
//         // Simple check: looking at the first coordinate of the polygon
//         const lat = geo.geometry.type === "Polygon" 
//             ? coords[0][0][1] 
//             : coords[0][0][0][1];
            
//         if (lat < 40) isOverseas = true; 
//     }

//     // 3. Combine with your existing null/Antarctica checks
//     if (isOverseas || name === "Antarctica" || !federation) return null;

//     // ... rest of your Geography rendering logic
// })
