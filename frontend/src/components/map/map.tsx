import styles from './map.module.scss'
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { geoContains } from 'd3-geo'
import geoData from "../../assets/worldmap.json";
import { useState } from 'react';

interface Venue {
    name: string,
    city: string,
    latitude: number,
    longitude: number
}

interface MapProps {
    markers: Venue[];
}

const getMercatorCenter = (venues: any) => {
    if (!venues || venues.length === 0) {
        return { longitude: 0, latitude: 0, scale: 380 }; 
    }

    let minLat = Infinity, maxLat = -Infinity;
    let minLng = Infinity, maxLng = -Infinity;

    venues.forEach((venue: Venue) => {
        if (venue.latitude < minLat) minLat = venue.latitude;
        if (venue.latitude > maxLat) maxLat = venue.latitude;
        if (venue.longitude < minLng) minLng = venue.longitude;
        if (venue.longitude > maxLng) maxLng = venue.longitude;
    });

    const latSpan = maxLat - minLat;
    const lngSpan = maxLng - minLng;

    const maxSpan = Math.max(latSpan, lngSpan) || 0.1; //Fallback to avoid div-by-zero
    // Define Anchor Point A: Large regions (e.g., North America)
    const spanLargeRegion = 55.0; 
    const scaleLargeRegion = 500;

    // Define Anchor Point B: Small regions (e.g., Qatar / single cities)
    const spanSmallRegion = 1.5;   
    const scaleSmallRegion = 12000;

    // Solve the exponential equation system: Scale = A * (maxSpan ^ B)
    // Step 1: Find the exponent curve rate (B)
    const exponentCurve = 
        Math.log(scaleSmallRegion / scaleLargeRegion) / 
        Math.log(spanSmallRegion / spanLargeRegion);

        
    // Step 2: Find the multiplier coefficient (A)
    const baseMultiplier = scaleLargeRegion / Math.pow(spanLargeRegion, exponentCurve);

    // Step 3: Compute the final scale level for the current dataset
    let calculatedScale = baseMultiplier * Math.pow(maxSpan, exponentCurve);

    calculatedScale = Math.max(350, Math.min(calculatedScale, 25000));

    return {
        longitude: (minLng + maxLng) / 2,
        latitude: (minLat + maxLat) / 2,
        scale: calculatedScale || 500
    };
};

function GeoMap({ markers }: MapProps) {
    const [hoveredMarker, setHoveredMarker] = useState<Venue | null>(null);
    const [activeCountry, setActiveCountry] = useState('')

    const center = getMercatorCenter(markers)

    return (
        <div className={styles.mapContainer}>
            <ComposableMap
                // 1. geoMercator or geoAzimuthalEqualArea work well for North America
                width={800}
                height={600}
                projection="geoAzimuthalEqualArea"
                projectionConfig={{
                    center: [0, 0],
                    rotate: [-center.longitude, -center.latitude, 0],
                    scale: center.scale
                }}
            >
                <Geographies geography={geoData}>
                    {({ geographies }) => {
                        if (geographies && geographies.length > 0) {
                            const currentCenterPoint: [number, number] = [center.longitude, center.latitude];
                            
                            const matchedGeo = geographies.find((geo) => 
                                geoContains(geo, currentCenterPoint)
                            );

                            if (matchedGeo) {
                                // Pull property name safely
                                const detectedName = matchedGeo.properties?.name || matchedGeo.properties?.NAME || 'Unknown Region';
                                if (activeCountry !== detectedName) {
                                    // Schedule text header change after render tick
                                    setTimeout(() => setActiveCountry(detectedName), 0);
                                }
                            }
                        }
                        // console.log(activeCountry)
                        return geographies.map((geo) => (
                            <Geography
                                key={geo.rsmKey}
                                geography={geo}
                                // Style to match your dark/blue UI theme
                                fill="#1c2541"
                                stroke="#3a506b"
                                strokeWidth={0.5}
                                style={{
                                    default: { outline: "none" },
                                    hover: { fill: "#5bc0be", outline: "none" }
                                }}
                            />
                        ))
                    }}
                </Geographies>

                {markers.map((marker: Venue) => (
                    <Marker key={marker.name} coordinates={[marker.longitude, marker.latitude]}
                        onMouseEnter={() => setHoveredMarker(marker)}
                        onMouseLeave={() => setHoveredMarker(null)}
                        style={{
                            default: { cursor: "pointer" },
                            hover: { cursor: "pointer" }
                        }}
                    >
                        <circle
                            r={hoveredMarker?.name === marker.name ? 6 : 4}
                            fill={hoveredMarker?.name === marker.name ? "#ffffff" : "#6fffe9"}
                            stroke="#0b132b"
                            strokeWidth={2}
                            style={{ transition: "all 0.2s ease" }}
                        />

                        {/* Native SVG Tooltip (Appears right above the dot) */}
                        {hoveredMarker?.name === marker.name && (
                            <g transform="translate(0, -12)">
                                {/* Tooltip Background Card */}
                                <rect
                                    x="-60"
                                    y="-15"
                                    width="120"
                                    height="22"
                                    rx="4"
                                    fill="#0b132b"
                                    stroke="#6fffe9"
                                    strokeWidth="1"
                                />
                                {/* Tooltip Label Text */}
                                <text
                                    textAnchor="middle"
                                    fill="#ffffff"
                                    fontSize="10px"
                                    fontWeight="bold"
                                    y="-1"
                                >
                                    {`${marker.name}, ${marker.city}`}
                                </text>
                            </g>
                        )}
                    </Marker>
                ))}
            </ComposableMap>
        </div>
    )
}

export default GeoMap;