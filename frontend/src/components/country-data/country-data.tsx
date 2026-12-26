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
    const [ data, setData ] = useState<{country: string, coData: any} | null>(null);

    useEffect(() => {
        const syncAndFetch = async() => {
            setData(null);

            if(!countryId) return null

            let currentCountry = selectedCountry

            if(!currentCountry || currentCountry.name.toLowerCase() !== countryId) {
                try {
                    const cachedCountry = await countryService.getCountry(countryId)
                    
                    if (cachedCountry) {
                        setSelectedCountry(cachedCountry);
                        currentCountry = cachedCountry;
                    }
                } catch (error) {
                    console.error("Error loading country data: ", error)
                }
            }

            if(!currentCountry){
                return
            }

            try {
                let fullData = null;
                if (currentCountry.code.toLowerCase() === internationalCode) {
                    fullData = await countryService.getCountryDetail(currentCountry.id, currentCountry.region);
                } else {
                    fullData = await countryService.getCountryDetail(currentCountry.id);
                }

                setData({country: countryId, coData: fullData});
            } catch (error) {
                console.error("Error loading country details: ", error);
            }
        }

        syncAndFetch();
    }, [countryId])
    
    const isDataValid = data && data.country === countryId && data.country === selectedCountry.name.toLowerCase();

    if (!isDataValid) {
            return(
                <>
                    <span>Select a Nation from the list</span>
                </>
            )
        ;
    }

    const isInternational = selectedCountry.code === internationalCode

    return (
        <div className={styles.container}>
            {!isInternational ? 
                <CountryDetail key={countryId} data={data.coData} countryId={data.country} countryCode={selectedCountry.code}/>
            : (
                <InternationalDetail key={countryId} data={data.coData} countryId={data.country} countryCode={selectedCountry.code}/>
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
            <div className={styles.countryHeader}>
                <div className={styles.badgeContainer}>
                    <TeamBadge path={countryCode}/>
                </div>
                <div className={styles.nameContainer}>
                    <span >{countryId?.toUpperCase()}</span>
                </div>
            </div>
            <h2>Competitions</h2>
            {data.map((compData: any, idx: number) => {

                return(
                    <div key={idx} className={styles.listContainer}>
                        <span>{compData.type?.toUpperCase()}</span>
                        <ul className={styles.nationList}>
                            {compData && compData.tournaments.map((comp: any) => {
                                const url = `${comp.name.toLowerCase().replace(/ /g, '-')}`
                                //HARDCODED LIMITS
                                const available = availableComps.includes(comp.name.toUpperCase())
                                return(
                                    <Link key={comp.name} to={`${available ? '/tournaments/'+countryId+'/'+url : ''}`} className={`${available ? styles.nationItem : styles.disabledItem}`} onClick={(e:any) => {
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

    return(
        data.map((compData: any, idx: number) => {
            return(
                <div key={idx}>
                    <div className={styles.countryHeader}>
                        <div className={styles.badgeContainer}>
                            <TeamBadge path={countryCode}/>
                        </div>
                        <div className={styles.nameContainer}>
                            <span >{compData.country_name.toUpperCase()}</span>
                        </div>
                    </div>
                    <CountryDescription countryData={compData} countryId={countryId}/>
                    {/* <div className={styles.ranking_grid}>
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
                    </div> */}
                </div>
            )
        })
    )
}

const CountryDescription = ({countryData, countryId}: any) => {
    const fields = [
        {key: 'federation', label: 'Federation'},
        {key: 'national_team', label: 'Nat. Team'},
        {key: 'tournaments', label: 'Tournaments'},
        // {key: 'country_ranking', label: 'Ranking'},
    ]
    const availableComps = ['FIFA WORLD CUP']

    const displayFieldData = (key: string) => {
        const FieldData: Record<string, React.ComponentType<any>> = {
            'federation': ({countryData}) => 
                <td>
                    {`${countryData['federation_acronym']} - ${countryData['federation_name']}`}
                </td>,
            'tournaments': ({countryData}) => (
                <td>
                    <div className={styles.listContainer}>
                        <ul className={styles.nationList}>
                            {countryData && countryData.tournaments.map((comp: any) => {
                                const url = `${comp.name.toLowerCase().replace(/ /g, '-')}`
                                const available = availableComps.includes(comp.name.toUpperCase())
                                return(
                                    //HARDCODED LIMITS
                                    <Link key={comp.name} to={`${available ? '/tournaments/'+countryId+'/'+url : ''}`} className={`${available ? styles.nationItem : styles.disabledItem}`} onClick={(e:any) => {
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
                </td>
            ),
            'prx_ranking': () => (
                <td>
                    <div className={styles.rank_card}>
                        <div className={styles.logoWrapper}>
                            <img src={prxRanking} className={styles.rankLogo} />
                        </div>
                        <div className={styles.rankData}>
                            <span className={styles.rankNumber}> 2° </span>
                            <span> 5719 pts </span>
                        </div>
                    </div>
                </td>
            ),
            'national_team': ({countryData}:any) => (
                <td>
                    {`${countryData['national_team_name']} (${countryData['national_team_code']})`}
                </td>
            ),
            'default': ({countryData, fieldKey}:any) => (
                <td>{countryData[fieldKey]}</td>
            )
        };

        if(key === 'country_ranking'){
            return FieldData['prx_ranking']
        }
        if(key === 'tournaments'){
            return FieldData[key]
        }
        if(key === 'federation'){
            return FieldData[key]
        }
        if(key === 'national_team'){
            return FieldData[key]
        }
        
        return FieldData['default']
    }

    return(
        <table>
            <tbody>
                <tr>
                    <td colSpan={2}>Here goes a description of the country regarding football and current status</td>
                </tr>
                {fields.map(field => {
                    const DisplayData = displayFieldData(field.key)
                    return(
                        <tr key={field.key}>
                            <td>{field.label}</td>
                            <DisplayData fieldKey={field.key} countryData={countryData}/>
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

export default CountryData