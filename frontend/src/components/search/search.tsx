import { Link, useNavigate } from 'react-router-dom';
import styles from './search.module.scss';
import { useEffect, useState } from 'react';
import { countryService } from '../../services/country/countryService';
import { federationService } from '../../services/federationService';
import CountryData from '../country-data/country-data';
import TournamentData from '../tournament-data/tournament-data';
import type { Country } from '../../services/indexdb';
import { useCountryStore } from '../../contexts/store';
import SeasonData from '../season-data/season-data';
import Shortcuts from '../shortcuts/shortcuts';
import { TeamBadge } from '../../services/assetService';
import { useLayoutVisibility } from '../../contexts/layoutContext';

function Search( {mode}: {mode: 'search' | 'country' | 'tournament'} ){
    const setSelectedCountry = useCountryStore((state:any) => state.setSelectedCountry);
    const { setVisibleSides } = useLayoutVisibility();
    const [countryList, setCountryList] = useState<any[]>([])
    const [selectedTab, setSelectedTab] = useState<string>()
	const [search, setSearch] = useState('');
    const navigate = useNavigate()

    const globalTabs = ['POPULAR', 'INTERNATIONAL']
    const regionTabs = ['EUROPE', 'S. AMERICA', 'N. AMERICA', 'AFRICA', 'ASIA', 'OCEANIA'];

    useEffect(() => {
        const fetchPopular = async () => {
            try {
                const confederations = await federationService.getConfederationTabs('Continental');

                //HARDCODED LIMIT
                const filteredConfeds = confederations
                // .filter(confed => 
                //     availableConfs.includes(confed.toUpperCase())
                // );

                //setConfeds(filteredConfeds) //setConfeds(confederations)
                setSelectedTab(filteredConfeds[0]) //setSelectedTab(confederations[0])
            } catch (error) {
                console.error(error);
            }
        }

        if(mode === 'search' && countryList.length === 0){
            fetchPopular()
        }

    }, [mode, countryList.length])

    useEffect(() => {
        const fetchCountries = async () => {
            try {
                let list:any;
                switch(selectedTab?.toLowerCase()){
                    case 'popular':
                        list = await countryService.getPopularCountries();
                        break;
                    default:
                        list = await federationService.getRegionFederations(selectedTab!);
                        break;
                }
                setCountryList(list);
            } catch (error) {
                console.error(error)
            }
        }
        if(selectedTab){
            fetchCountries()
        }
    }, [selectedTab])

    const handleCountryClick = (country: Country) => {
        setSelectedCountry(country)
        setVisibleSides((prev) => ({ ...prev, right: true }));
        const url = country.name.toLocaleLowerCase()
        navigate(`/tournaments/${url}`)
    }

    return(
        <>
            {(mode === 'search' || !mode) &&
            (
                <div className={styles.dashboard}>
                    <div className={styles.nationsContainer}>
                        {/* <h1>Popular Countries</h1>
                        <div className={styles.popularGrid}>
                            {popularCo.map(co => (
                                <li key={co.name} className={styles.nationItem} onClick={() => setSelectedCountry(co)}>
                                    <img src={countryService.getFlag(co.code)} width={50}/>
                                </li>
                            ))}
                            <li key={'search'} className={styles.searchIcon}>
                                <i className={"fa-solid fa-magnifying-glass"}></i>
                            </li>
                        </div> */}

                        {/* <h1>Full List</h1> */}
                        <div className={styles.tabs}>
                            {globalTabs.map(reg => (
                                <button key={`reg-${reg}`} className={`${styles.tab} ${selectedTab === reg ? styles.active : ''}`} onClick={() => setSelectedTab(reg)}>{reg}</button>
                            ))}
                            
                        </div>
                        <div className={styles.tabs}>
                            {regionTabs.map(reg => (
                                <button key={`reg-${reg}`} className={`${styles.tab} ${selectedTab === reg ? styles.active : ''}`} onClick={() => setSelectedTab(reg)}>{reg}</button>
                            ))}
                        </div>

                        <nav className={styles.nationList}>
                            {/* <div className={styles.searchWrapper}>
                                <input
                                    type="text"
                                    placeholder="Search: Countries or Tournaments"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className={styles.searchInput}
                                />
                            </div> */}
                            {countryList.map(co => {
                                return(
                                    <li key={co.name} className={styles.nationItem} onClick={() => handleCountryClick(co)}>
                                        <TeamBadge path={co.code} className={styles.img}/>
                                        {co.name.toUpperCase()}
                                    </li>
                                )
                            })}
                        </nav>
                    </div>
                </div>
            )}

            {mode === 'country' && (
                <div className={styles.dashboard_2}>
                    <CountryData/>
                </div>
            )}

            {mode === 'tournament' && (
                <div className={styles.dashboard_2}>
                    <TournamentData/>
                </div>
            )}
        </>
    )
}

export default Search;