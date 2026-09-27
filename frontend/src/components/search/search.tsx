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

function Search( {mode}: {mode: 'search' | 'country' | 'tournament'} ){
    const setSelectedCountry = useCountryStore((state:any) => state.setSelectedCountry);
    const [countryList, setCountryList] = useState<any[]>([])
    const [confeds, setConfeds] = useState<any[]>([])
    const [selectedTab, setSelectedTab] = useState<string>()
	const [search, setSearch] = useState('');
    const navigate = useNavigate()

    const regionTabs = ['POPULAR', 'INTERNATIONAL', 'EUROPE', 'S. AMERICA', 'N. AMERICA', 'AFRICA', 'ASIA', 'OCEANIA'];

    useEffect(() => {
        const fetchPopular = async () => {
            try {
                const confederations = await federationService.getConfederationTabs('Continental');

                //HARDCODED LIMIT
                const filteredConfeds = confederations
                // .filter(confed => 
                //     availableConfs.includes(confed.toUpperCase())
                // );

                setConfeds(filteredConfeds) //setConfeds(confederations)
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
        const url = country.name.toLocaleLowerCase()
        navigate(`/search/${url}`)
    }

	
    const leagues = [
		{ id: 'eng', name: 'Premier League', flag: '🇬🇧', color: '#3d195b', url: '/test' },
		{ id: 'esp', name: 'La Liga', flag: '🇪🇸', color: '#ee1c25', url: '/test'  },
		{ id: 'ita', name: 'Serie A', flag: '🇮🇹', color: '#008fd7', url: '/test'  },
		{ id: 'ger', name: 'Bundesliga', flag: '🇩🇪', color: '#d2021b', url: '/test'  },
	];

    return(
        <>
            {(mode === 'search' || !mode) &&
            (
                <div className={styles.dashboard}>
                    <Shortcuts/>
                    {/* <aside className={styles.sidebar}>
						<h3 className={styles.sectionTitle}>TOP LEAGUES</h3>
						<nav>
							{leagues.map(l => (
								<Link to={l.url} viewTransition key={l.id} className={styles.sideItem} >
									<span className={styles.flag}>{l.flag}</span>
									{l.name}
								</Link>
							))}
						</nav>

						<h3 className={styles.sectionTitle}>TOOLS</h3>
						<nav>
							<Link to={'/map'} viewTransition className={styles.sideItem}>
								<span>Search</span>
							</Link>
						</nav>
					</aside> */}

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
                            {regionTabs.map(reg => (
                                <button key={`reg-${reg}`} className={`${styles.tab} ${selectedTab === reg ? styles.active : ''}`} onClick={() => setSelectedTab(reg)}>{reg}</button>
                            ))}
                        </div>
                        
                        <div className={styles.searchWrapper}>
                            <input
                                type="text"
                                placeholder="Search teams, leagues or matches..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className={styles.searchInput}
                            />
                        </div>

                        <nav className={styles.nationList}>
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
                    {/* <SeasonData/> */}
                    <TournamentData/>
                </div>
            )}
        </>
    )
}

export default Search;