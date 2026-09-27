import styles from './country-list.module.scss';
import { countryService } from '../../services/country/countryService';
import { useEffect, useState } from 'react';
import type { Country } from '../../services/indexdb';
import { useCountryStore, useFederationStore } from '../../contexts/store';

// import geoDataRaw from "../../assets/worldmap.json";
// const geoData = geoDataRaw as any

function CountryList() {
    const selectedFed = useFederationStore((state:any) => state.selectedFed)
    const setSelectedCountry = useCountryStore((state:any) => state.setSelectedCountry)
    const [countries, setCountries] = useState<any[]>([]);

    useEffect(() => {
        const fetchCountries = async () => {
            if (selectedFed) {
                // Fetch from IndexedDB via your service
                const list = await countryService.getByConfederation(selectedFed);
                
                // Sort by name for the UI
                const sortedNames = [...list].sort((a, b) => a.name.localeCompare(b.name));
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
                    {countries.map((country: Country) => (
                        <li key={country.name} className={styles.nationItem} onClick={() => setSelectedCountry(country)}>
                            <img src={countryService.getFlag(country.code)} width={50}/>
                            {country.name.toUpperCase()}
                        </li>
                    ))}
                </ul>
            }
        </div>
    );
}

export default CountryList