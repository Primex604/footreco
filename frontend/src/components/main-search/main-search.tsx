import { useState } from 'react';
import styles from './main-search.module.scss';
import WorldMap from '../world-map/world-map';
import CountryList from '../country-list/country-list';

function MainSearch(){
    const [selectedFed, setSelectedFed] = useState<string | null>(null);

    return(
        <div className={styles.layout}>
            <CountryList selectedFed={selectedFed} />

            <main className={styles.mapFocus}>
                <WorldMap 
                    selectedFed={selectedFed} 
                    setSelectedFed={setSelectedFed}
                />
                {/* Floating Tag over map like "SOUTH AMERICA" in your image */}
                {selectedFed && <div className={styles.mapTag}>{selectedFed}</div>}
            </main>
        </div>
    )
}

export default MainSearch;