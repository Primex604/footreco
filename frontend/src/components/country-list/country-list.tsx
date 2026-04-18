import styles from './country-list.module.scss';
import geoDataRaw from "../../assets/worldmap.json";
import { countryService } from '../../services/countryService';
import { useEffect, useState } from 'react';
const geoData = geoDataRaw as any
const flagUrl = `https://hatscripts.github.io/circle-flags/flags/${null}.svg`

interface ListProps {
    selectedFed: string | null;
}

function CountryList({ selectedFed }: ListProps) {
    const [countries, setCountries] = useState<any[]>([]);

    useEffect(() => {
        const fetchCountries = async () => {
            if (selectedFed) {
                // Fetch from IndexedDB via your service
                const list = await countryService.getByConfederation(selectedFed);
                
                // Sort by name for the UI
                const sortedNames = list.map(c => c.name).sort();
                setCountries(sortedNames);
            } else {
                setCountries([]); // Clear list if no federation is selected
            }
        };

        fetchCountries();
    }, [selectedFed])

    return (
        <div className={styles.listContainer}>
            <div className={styles.uiOverlay}>
                <div className={styles.header}>
                    <span className={styles.tag}>GLOBAL ARCHIVE</span>
                    {/* Un pequeño ajuste para que el nombre se vea más imponente */}
                    <h1>{selectedFed ? selectedFed.toUpperCase() : "SELECT REGION"}</h1>
                </div>
            </div>

            {selectedFed && 
                <ul className={styles.nationList}>
                    {countries.map((name: any) => (
                        <li key={name} className={styles.nationItem}>
                            <span className={styles.bullet}></span>
                            {name.toUpperCase()}
                        </li>
                    ))}
                </ul>
            }
        </div>
    );
}

export default CountryList