import styles from './country-data.module.scss';
import { useEffect, useState } from 'react';
import { countryService } from '../../services/country/countryService';
import prxRanking from '/PRX_ranking.svg';
import fifaRanking from '/FIFA_ranking.svg';
import { Link, useParams } from 'react-router-dom';
import { useCountryStore } from '../../contexts/store';
import { TeamBadge } from '../../services/assetService';

const fifaRankingUrl = 'https://inside.fifa.com/fifa-world-ranking/men'
const internationalCode = 'ww'

function CountryData(){
    const { countryId } = useParams<{countryId: string}>();
    const selectedCountry = useCountryStore((state:any) => state.selectedCountry)
    const setSelectedCountry = useCountryStore((state:any) => state.setSelectedCountry)
    const [ data, setData ] = useState<any>(null);

    useEffect(() => {
        const resolveAndFetch = async() => {
            if(!countryId || selectedCountry !== null) return;

            try {
                const cachedCountry = await countryService.getCountry(countryId)

                if((cachedCountry !== null && !selectedCountry) || (cachedCountry != selectedCountry)) {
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
            let fullData = null
            if(selectedCountry.code.toLowerCase() === internationalCode){
                fullData = await countryService.getCountryDetail(selectedCountry.id, selectedCountry.region)
            } else {
                fullData = await countryService.getCountryDetail(selectedCountry.id);
            }
            setData(fullData);
        };

        fetchData()
    }, [countryId, selectedCountry])

    if (!selectedCountry || !data) {
            return(
                <>
                    <span>Select a Nation from the list</span>
                </>
            )
        ;
    }

    console.log(data)
    
    return (
        <div className={styles.container}>
            {selectedCountry.code !== internationalCode ? 
                <CountryDetail data={data} countryId={countryId} countryCode={selectedCountry.code}/>
             : (
                <InternationalDetail data={data} countryId={countryId} countryCode={selectedCountry.code}/>
            )}
        </div>

    )
}

interface Detail {
    data: any,
    countryId: string | undefined,
    countryCode: string
}

const InternationalDetail = ({data, countryId, countryCode}: Detail) => {
    const availableComps = ['FIFA WORLD CUP']

    return(
        <>
            <h2>Competitions</h2>
            {data.map((compData: any) => {

                return(
                    <div className={styles.listContainer}>
                        <span>{compData.type?.toUpperCase()}</span>
                        <ul className={styles.nationList}>
                            {compData && compData.tournaments.map((comp: any) => {
                                const url = `${comp.name.toLowerCase().replace(/ /g, '-')}`
                                //HARDCODED LIMITS
                                const available = availableComps.includes(comp.name.toUpperCase())
                                return(
                                    <Link key={comp.name} to={`${available ? '/search/'+countryId+'/'+url : ''}`} className={`${available ? styles.nationItem : styles.disabledItem}`} onClick={(e:any) => {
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
                )
            })}
        </>
    )
}

const CountryDetail = ({data, countryId, countryCode}: Detail) => {
    //HARDCODED LIMIT FOR ONLY FIFA NAT TEAM COMPS
    const compData = data[0]
    const availableComps = ['FIFA WORLD CUP']

    return(
        <>
            <div className={styles.countryHeader}>
                <TeamBadge path={countryCode}/>
                <span>{compData.country_name}</span>
            </div>
            <p className={styles.description}>
                <span>{`Federation: ${compData.federation_name}\n\r`}</span>
                <span>{`Acronym: ${compData.federation_acronym}\n\r`}</span>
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
            
            <h2>Competitions</h2>
            <div className={styles.listContainer}>
                <ul className={styles.nationList}>
                    {compData && compData.tournaments.map((comp: any) => {
                        const url = `${comp.name.toLowerCase().replace(/ /g, '-')}`
                        const available = availableComps.includes(comp.name.toUpperCase())
                        return(
                            //HARDCODED LIMITS
                            <Link key={comp.name} to={`${available ? '/search/'+countryId+'/'+url : ''}`} className={`${available ? styles.nationItem : styles.disabledItem}`} onClick={(e:any) => {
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
        </>
    )
}

const CountryDescription = () => {
    const fields = [
        {key: 'federation_acronym', label: 'Acronym'},
        {key: 'federation_name', label: 'Federation'},
    ]
    return(
        <table>


        </table>
    )
}

export default CountryData