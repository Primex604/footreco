import styles from './country-data.module.scss';
import { useSelection } from '../../contexts/selectionContext';
import { useEffect, useState } from 'react';
import { countryService } from '../../services/countryService';

function CountryData(){
    const { selectedCountry } = useSelection()
    const [data, setData] = useState<any>(null);

    useEffect(() => {
        if (!selectedCountry) return;

        // 2. La llamada a la API sucede AQUÍ de forma reactiva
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

    console.log(data[0])
    console.log(selectedCountry)

    return (
        <div className={styles.container}>
            <img src={countryService.getFlag(selectedCountry.code)} width={50}/>
            <span>{data[0].country_name}</span>

            {selectedCountry.name !== 'International' && (
                <>
                    <p className='description'>
                        Here goes a description of the country regarding football and current status
                    </p>
                    <div className={styles.ranking_grid}>
                        <div className={styles.rank_card}>
                            <span> FIFA Rank</span>
                            <span> 1° </span>
                            <span> 3641 pts </span>
                        </div>
                        <div className={styles.rank_card}>
                            <span> ELO Rank</span>
                            <span> 1°</span>
                            <span> 2418 pts </span>
                        </div>
                        <div className={styles.rank_card}>
                            <span> PRX Power Rank</span>
                            <span> 2° </span>
                            <span> 5719 pts </span>
                        </div>
                    </div>
                </>
            )}
            <nav>
                {data[0].domestic_competitions.map((comp:any) => (
                    <li>
                        {comp.name}
                    </li>
                ))}
            </nav>
        </div>

    )
}

export default CountryData