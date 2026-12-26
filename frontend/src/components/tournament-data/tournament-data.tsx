import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import styles from './tournament-data.module.scss';
import { useTournamentStore } from '../../contexts/store';
import { tournamentService } from '../../services/tournament/tournamentService';
import { useTL } from '../../contexts/translationContext';
import { getAssetImage, TeamBadge } from '../../services/assetService';

function TournamentData(){
    const selectedTournament = useTournamentStore((state:any) => state.selectedTournament)
    const setSelectedTournament = useTournamentStore((state:any) => state.setSelectedTournament)
    const { tournamentId } = useParams<{tournamentId: string}>();
    
    const UITabs = [
        {id: 'edition', label: 'Editions', active: true},
        {id: 'performance', label: 'Team Performances', active: true},
        {id: 'stats', label: 'Player Stats', active: false},
    ]

    const Views: Record<string, React.ComponentType<any>> = {
        'edition': ({data}) => (
            <TournamentEditions editions={data?.editions} />
        ),
        'performance': ({data}) => (<PerformanceView performances={data.performances} finishes={data.editions} />),
        'stats': () => (<></>),
        'default': () => (<></>)
    }
    
    const [ selectedView, setSelectedView ] = useState(UITabs[0].id)
    const [ data, setData ] = useState<any>(null);

    useEffect(() => {
        const syncAndFetch = async () => {
            setData(null)
            
            if(!tournamentId) return;

            try {
                const cleanId = tournamentId.replaceAll('-',' ')
                const cachedTournament = await tournamentService.getTournament(cleanId)

                let currentTournament = selectedTournament
                
                if((cachedTournament && !selectedTournament) || (cachedTournament !== selectedTournament)) {
                    setSelectedTournament(cachedTournament)
                    currentTournament = cachedTournament
                }

                if(!currentTournament) return

                const fullData = await tournamentService.getTournamentSummary(currentTournament.id);

                if(fullData && !fullData.error){
                    setData(fullData)
                } else {
                    setData([])
                }
            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }

        }

        syncAndFetch()
    }, [tournamentId])

    if(!data){
        return (<span>Loading...</span>)
    }

    const RenderedView = Views[selectedView] || Views['default']

    return (
        <div className={styles.container}>
            <header>
                <h2>

                {selectedTournament?.name}
                </h2>
            </header>
            <article>{'Description of tournament'}</article>
            <div className={styles.tabs}>
                {UITabs.map((tab: any, idx: number) => {
                    const current = tab.id === selectedView
                    const active = tab.active || false
                    return(
                        <button 
                            key={idx}
                            className={`${styles.tab} ${current ? styles.active : ''} ${active ? '' : styles.blocked}`}
                            onClick={() => setSelectedView(tab.id)}
                            disabled={tab.blocked || false}
                        >
                            {tab.label}
                        </button>
                    )
                })}
            </div>
            <RenderedView data={data} />
        </div>
    )
}

const TournamentEditions = ({editions} : any) => {
    const location = useLocation(); // Extracts the current route info
    const mainHeaders = [
        {key: 'edition', label: 'Edition', colSpan: 3},
        {key: 'podium', label: 'Podium', colSpan: 4},
    ]
    const subHeaders = [
        {key: 'number', label: 'N°', mainH: 'edition'},
        {key: 'hosts', label: 'Host(s)', mainH: 'edition'},
        {key: 'szn_label', label: 'Season', mainH: 'edition'},
        {key: 'champion', label: 'Champion', mainH: 'podium', rank: 1},
        {key: 'runnerup', label: 'Runner-up', mainH: 'podium', rank: 2},
        {key: 'thirdplace', label: 'Third Place', mainH: 'podium', rank: 3},
        {key: 'fourthplace', label: 'Fourth Place', mainH: 'podium', rank: 4},
    ]

    console.log(editions)

    return(
        <table className={styles.footTable}>
            <thead>
                <tr>
                    {mainHeaders.map((head) => (
                        <th key={head.key} rowSpan={1} colSpan={head.colSpan}>{head.label}</th>
                    ))}
                </tr>
                <tr>
                    {subHeaders.map((head) => {
                        const rowSpan = head.key == 'podium' ? 1 : 2
                        const colSpan = head.key == 'podium' ? 4 : 1
                        return(
                            <th rowSpan={rowSpan} colSpan={colSpan}  key={head.key}>{head.label}</th>
                        )
                    })}
                </tr>
            </thead>
            <tbody>
                {editions && editions.map((edition: any, idx: number) => {
                    return(
                        <tr key={idx}>
                            {subHeaders.map((head, sIdx) => {
                                const headerMap: Record<string, Record<string, () => React.JSX.Element> | any> = {
                                    'edition': {
                                        'number': () => <td key={`n-${sIdx}`}>{editions.length - (idx)}</td>,
                                        'hosts': () => 
                                            <td key={`host-${sIdx}`}>
                                                {edition.hosts.map((co:any) => (
                                                <div className={styles.podiumPos} key={`${co.host_iso}-${idx}`}>
                                                    <TeamBadge path={co.host_iso} size={20}/>
                                                    {co.host}
                                                </div>
                                                ))}
                                            </td>,
                                        'szn_label': () =>  
                                            <td key={`key-${sIdx}`}>
                                                <Link key={head.key} to={`${location.pathname}/${edition.year_start}`} >
                                                    <div className={styles.seasonContainer}>
                                                        {getAssetImage(image.asset_id, image.alt_text, styles.image)}
                                                        {/* {edition[head.key]} */}
                                                    </div>
                                                </Link>
                                            </td>,
                                    },
                                    'podium': () => {
                                        const podium = edition.participants
                                        const pod = podium[(head.rank! - 1)]

                                        return (
                                            <td key={`podium-${sIdx}`}>
                                                <div className={styles.podiumPos}>
                                                    <TeamBadge path={pod.badge} size={50}/>
                                                    {pod.team}
                                                </div>
                                            </td>
                                        ) 
                                    },
                                    'default': () => <td key={`key-${sIdx}`}>{`${edition[head.key]}`}</td>
                                };
                                
                                const mapData = headerMap[head.mainH]
                                const image = edition.szn_assets[0]

                                return (typeof mapData === 'function' ? mapData() : mapData[head.key]()) || mapData['default']
                            })}
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

const PerformanceView = ({performances, finishes}:any) => {
    const options = [
        {key: 'all_time', label: 'All-Time Table', active: true},
        {key: 'summary', label: 'Placing Summary', active: false},
        {key: 'medal', label: 'Medal Table', active: false},
        {key: 'general', label: 'General Records', active: false},
    ]

    const [ selectedOption, setSelectedOption ] = useState(options[0].key)

    const ViewComponent: Record<string, React.ComponentType<any>> = {
        'all_time': ({ data }) => (<AllTimeTable performances={data}/>
        ),
        'summary': ({data}) => <></>,
        'medal': ({data}) => <></>,
        'general': ({data}) => <></>,
        'default': ({data}) => <></>
    };

    const RenderedComponent = ViewComponent[selectedOption] || ViewComponent['default']

    return(
        <>
            <div className={styles.tabs}>
                {options.map((op: any, index: number) => {
                    // const current = op.id === selectedView
                    const active = op.active || false

                    return(
                        <button 
                            key={index}  
                            className={`${styles.tab}  ${active ? '' : styles.blocked}`}
                            onClick={() => setSelectedOption(op.key)}
                        >
                            {op.label}
                        </button>
                    )
                })}
            </div>
            <RenderedComponent data={performances} />
        </>
    )
}

const AllTimeTable = ({performances}:any) => {
    const { t } = useTL();

    const columns = [
        { key: 'rank', label: t('tables.headers.rank')},
        { key: 'team', label: t('tables.headers.team'), class: styles.team},
        { key: 'matches_played', label: t('tables.headers.played')},
        { key: 'total_wins', label: t('tables.headers.won')},
        { key: 'total_draws', label: t('tables.headers.drawn')},
        { key: 'total_losses', label: t('tables.headers.lost')},
        { key: 'goals_for', label: t('tables.headers.goalsFor')},
        { key: 'goals_against', label: t('tables.headers.goalsAgainst')},
        { key: 'goals_for_extratime', label: t('GFex')},
        { key: 'goals_against_extratime', label: t('GAex')},
        { key: 'goals_for_total', label: t('GF Total')},
        { key: 'goals_against_total', label: t('GA Total')},
        { key: 'goal_difference', label: t('tables.headers.goalDifference')},
        { key: 'total_points', label: t('tables.headers.points')},
        { key: 'total_fixed_points', label: t('Pts Fixed')},
    ]

    return(
        <table className={styles.footTable}>
            <thead>
                <tr>
                    {columns.map((col) => (
                        <th key={col.key}>{col.label}</th>
                    ))}
                </tr>
            </thead>
            {performances && performances.length > 0 && (
            <tbody>
                {performances.map((perf: any, index: number) => {
                    const colData = (data:any) => {
                        const values: Record<string, any> = {
                            'rank': index + 1,
                            'goals_for_total': perf['goals_for'] + (perf['goals_for_extratime'] || 0),
                            'goals_against_total': perf['goals_against'] + (perf['goals_against_extratime'] || 0),
                            'goal_difference': (perf['goals_for'] + (perf['goals_for_extratime'] || 0)) - (perf['goals_against'] + (perf['goals_against_extratime'] || 0)),
                            'team': 
                                <div className={styles.teamRow}>
                                    <TeamBadge path={perf.badge} size={30}/>
                                    <span>{perf[data.key]}</span>
                                </div>
                            ,
                        }

                        return <td key={data.key} className={data.class || ''}>{values[data.key] ?? perf[data.key]}</td>                   
                    }
                    
                    return(
                        <tr key={index}>
                            {columns.map((col) => (
                                colData(col)
                            ))}
                        </tr>
                    )
                })}
            </tbody>
            )}
        </table>
    )
}

export default TournamentData;