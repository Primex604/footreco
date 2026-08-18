import styles from './country-data.module.scss';
import { useEffect, useState } from 'react';
import { countryService } from '../../services/countryService';
import prxRanking from '/PRX_ranking.svg';
import fifaRanking from '/FIFA_ranking.svg';
import { Link, useParams } from 'react-router-dom';
import { useCountryStore } from '../../contexts/store';

const fifaRankingUrl = 'https://inside.fifa.com/fifa-world-ranking/men'

function CountryData(){
    const { countryId } = useParams<{countryId: string}>();
    const selectedCountry = useCountryStore((state:any) => state.selectedCountry)
    const setSelectedCountry = useCountryStore((state:any) => state.setSelectedCountry)
    const [ data, setData ] = useState<any>(null);

    useEffect(() => {
        const resolveAndFetch = async() => {
            if(!countryId) return;

            try {
                const cachedCountry = await countryService.getCachedCountry(countryId)

                if((cachedCountry && !selectedCountry) || (cachedCountry != selectedCountry)) {
                    setSelectedCountry(cachedCountry)
                }
            } catch (error) {
                console.error("Error loading country data: ", error)
            }
        }

        resolveAndFetch()
    }, [countryId])

    useEffect(() => {
        if (!selectedCountry) return;

        const fetchData = async () => {
            const fullData = await countryService.getCountryDetail(selectedCountry.id);
            setData(fullData);
        };

        fetchData()
    }, [selectedCountry])

    if (!selectedCountry || !data) 
        return(
            <>
                <span>Select a Nation from the list</span>
            </>
        )
    ;

    //HARDCODED LIMIT FOR ONLY FIFA NAT TEAM COMPS
    const compData = data[0]
    const availableComps = ['FIFA WORLD CUP']

    return (
        <div className={styles.container}>
            <div className={styles.countryHeader}>
                <img src={countryService.getFlag(selectedCountry.code)} width={50}/>
                <span>{compData.country_name}</span>
            </div>

            {selectedCountry.name !== 'International' && (
                <>
                    <p className='description'>
                        Here goes a description of the country regarding football and current status
                    </p>
                    <div className={styles.ranking_grid}>
                        <div className={styles.rank_card}>
                            <a className={styles.logoWrapper} href={fifaRankingUrl} target="_blank" rel="noopener noreferrer">
                                <img src={fifaRanking} className={styles.fifaLogo}/>
                            </a>
                            <div className={styles.rankData}>
                                <span className={styles.rankNumber}> 1° </span>
                                <span> 3641 pts </span>
                            </div>
                        </div>
                        <div className={styles.rank_card}>
                            <div className={styles.logoWrapper}>
                                <img src={prxRanking} className={styles.rankLogo} />
                            </div>
                            <div className={styles.rankData}>
                                <span className={styles.rankNumber}> 2° </span>
                                <span> 5719 pts </span>
                            </div>
                        </div>
                    </div>
                </>
            )}
            <h2>Competitions</h2>
                <div className={styles.listContainer}>
                    <ul className={styles.nationList}>
                        {compData.domestic_competitions.map((comp: any) => {
                            const url = `${comp.name.toLowerCase().replace(/ /g, '-')}`
                            const available = availableComps.includes(comp.name.toUpperCase())
                            return(
                                //HARDCODED LIMITS
                                <Link key={comp.id} to={`${available ? '/search/'+countryId+'/'+url : ''}`} className={`${available ? styles.nationItem : styles.disabledItem}`} onClick={(e:any) => {
                                        if(!available){
                                            e.preventDefault()
                                        }
                                    }}>
                                    {comp.name}
                                </Link>
                            )
                        })}
                    </ul>
                </div>
        </div>

    )
}

export default CountryData