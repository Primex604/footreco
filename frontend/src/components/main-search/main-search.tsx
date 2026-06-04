import { useState } from 'react';
import styles from './main-search.module.scss';
import WorldMap from '../world-map/world-map';
import CountryList from '../country-list/country-list';
import CountryData from '../country-data/country-data';

function MainSearch(){
    const [selectedFed, setSelectedFed] = useState<string | null>(null);

    return(
        <div className={styles.layout}>
            <CountryList />

            <main className={styles.mapFocus}>
                <WorldMap />
                {/* Floating Tag over map like "SOUTH AMERICA" in your image */}
                {/* {selectedFed && <div className={styles.mapTag}>{selectedFed}</div>} */}
            </main>
                <CountryData/>
        </div>
    )
}

export default MainSearch;