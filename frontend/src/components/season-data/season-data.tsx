import { useEffect, useState, type ChangeEvent } from 'react';
import styles from './season-data.module.scss';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { tournamentService } from '../../services/tournament/tournamentService';
import { MatchData, PerformanceTable, TournamentTable } from '../general/match-ui';
import { useTL } from '../../contexts/translationContext';
import GeoMap from '../map/map';
import { useTournamentStore } from '../../contexts/store';
import { getAssetImage } from '../../services/assetService';

function SeasonData(){
    const { t } = useTL()
    const navigate = useNavigate()
    const location = useLocation();
    const selectedTournament = useTournamentStore((state:any) => state.selectedTournament)
    const setSelectedTournament = useTournamentStore((state:any) => state.setSelectedTournament)
    const { tournamentId } = useParams<{tournamentId: string}>();
    const { seasonId } = useParams<{seasonId: string}>();

    const UITabs = [
        {value: 'venues', label: t('Venues')},
        {value: 'standings', label: t('Standings')},
        {value: 'performance', label: t('Performance')},
        {value: 'stats', label: t('Stats'), blocked: true},
    ]

    const [ data, setData ] = useState<any>(null);
    const [ seasons, setSeasons ] = useState<any>([]);
    const [ currentSeason, setCurrentSeason ] = useState<number>(0);
    const [ selectedView, setSelectedView ] = useState(UITabs[0].value);

    const Views: Record<string, React.ComponentType<any>> = {
        'standings': ({data, selectedPhase, setSelectedPhase}) => (
            <StandingsView
                data={data.seasonData}
                selectedPhase={selectedPhase}
                setSelectedPhase={setSelectedPhase}
            />
        ),
        'performance': ({data}) => (<PerformanceTable standings={data.performances} />),
        'stats': () => (<></>),
        'venues': ({data}) => (<VenuesView data={data}/>),
        'default': () => (<></>)
    }

    useEffect(() => {
        const resolveAndFetch = async() => {
            if(!tournamentId) return;

            try {
                const cachedTournament = await tournamentService.getTournament(tournamentId.replaceAll('-',' '))
                const tSeasons = await tournamentService.getTournamentSeasons(cachedTournament.id)
                setSeasons(tSeasons)
                if(seasonId){
                    setCurrentSeason(parseInt(seasonId))
                } else {
                    setCurrentSeason(tSeasons[0].year_start)
                }
                
                if((cachedTournament && !selectedTournament) || (cachedTournament != selectedTournament)) {
                    setSelectedTournament(cachedTournament)
                }

                
            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }
        }

        resolveAndFetch()
    }, [tournamentId])

    const handleSeasonChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const newSeason = event.target.value
        setCurrentSeason(parseInt(newSeason))

        const pathSegments = location.pathname.split('/');
        pathSegments[pathSegments.length - 1] = newSeason
        
        const newPath = pathSegments.join('/')
        navigate(newPath)
    }

    useEffect(() => {
        if (!selectedTournament) return;

            const fetchData = async () => {
                try {
                    const fullData = await tournamentService.getSeasonData(selectedTournament.id, currentSeason);

                    if(fullData && !fullData.error){
                        console.log(fullData)
                        setData(fullData)
                    } else {
                        setData([])
                    }
                } catch (error) {
                    console.error("Error loading tournament data: ", error)
                }
            };

        fetchData()
    }, [selectedTournament, currentSeason])

    if (!selectedTournament || !data || data.seasonData.length == 0) 
        return(
            <span>Select a Nation from the list</span>
        )
    ;

    const currentTournament = data?.seasonData;
    const RenderedView = Views[selectedView] || Views['default']

    return (
        <div className={styles.container}>
            <div className={styles.tournamentLabel}>
                {getAssetImage(currentTournament.season_logo, '', styles.image)}
                <h2>{currentTournament.szn_label}</h2>
                {/* <img src={countryService.getFlag(selectedCountry.code)} width={50}/> */}
                {/* <span>{selectedTournament.name}</span> */}
            </div>
            <div className={styles.tournamentDesc}>
                <span>{currentTournament.szn_config.description || ''}</span>
            </div>
            <hr/>

            <span>Season: </span>
            <select onChange={(e) => handleSeasonChange(e)}>
                {seasons.map((season: any, idx: number) => (
                    <option key={idx} value={season.year_start} selected={season.year_start == seasonId}>{season.year_start}</option>
                ))}
            </select>

            <div className={styles.tabs}>
                {UITabs.map((tab: any, idx: number) => {
                    const active = tab.value === selectedView
                    const blocked = tab.blocked || false
                    return(
                        <button 
                            key={idx}
                            className={`${styles.tab} ${active ? styles.active : ''} ${blocked ? styles.blocked : ''}`}
                            onClick={() => setSelectedView(tab.value)}
                            disabled={tab.blocked || false}
                        >
                            {tab.label}
                        </button>
                    )
                })}
            </div>
            <RenderedView data={data}/>
        </div>
    )
}

const StandingsView = ({data}:any) => {
    const [ selectedPhase, setSelectedPhase ] = useState(data.stages[0].name);
    const [ selectedGroup, setSelectedGroup ] = useState(0);

    const activeStageData = data?.stages?.find(
        (stage: any) => stage.name.toLowerCase() === selectedPhase.toLowerCase()
    );
    
    let hasThirdPlaces = null
    if(selectedPhase.toLowerCase() === 'group stage' ){
        hasThirdPlaces = tournamentService.hasThirdSpotQualification(data.szn_config, activeStageData.groups)
    }

    const StageComponent: Record<string, React.ComponentType<any>> = {
        'groups': ({ stage, selectedGroup, setSelectedGroup }) => (
            <GroupStage 
                stageData={stage} 
                activeGroup={selectedGroup} 
                changeActiveGroup={setSelectedGroup} 
            />
        ),
        'knockout': ({stage}) => <KnockoutStage matches={stage.matches}/>
    };

    const RenderedStage = StageComponent[activeStageData.format] || StageComponent['default']

    return(
        <div className={styles.tableSection}>
            <div className={styles.groupStage}>
                <div className={styles.tabs}>
                    {data.stages.map((stage: any, idx: number) => {
                        const active = stage.name === selectedPhase
                        return(
                            <button 
                                key={idx}
                                className={`${styles.tab} ${active ? styles.active : ''}`}
                                onClick={() => setSelectedPhase(stage.name)}
                            >
                                {stage.name}
                            </button>
                        )
                    })}
                </div>
                <div key={activeStageData.stage_order}>
                    <RenderedStage 
                        stage={activeStageData} 
                        selectedGroup={selectedGroup} 
                        setSelectedGroup={setSelectedGroup} 
                    />
                </div>
            </div>
            {hasThirdPlaces && hasThirdPlaces.enabled && selectedPhase.toLowerCase() === 'group stage' &&(
                <div className={styles.thirdPlaceTable}>
                    <p>Ranking of third-placed teams</p>
                    <TournamentTable standings={hasThirdPlaces.teams} rules={hasThirdPlaces.spots} matches={null}/>
                </div>
            )}
        </div>
    )
}

const GroupStage = ({stageData, activeGroup, changeActiveGroup}: any) => {
    const groupData = stageData.groups
    if (!groupData || !groupData[activeGroup]) {
        return <div>Loading group data...</div>; 
    }

    const groupMatches = groupData![activeGroup].matches
    const groupStandings = groupData![activeGroup].standings

    const MAX_COLUMNS = 6
    const columns = groupData.length == MAX_COLUMNS ? MAX_COLUMNS : groupData.length / 2

    return(
        <div className={styles.groupSection}>
            <div className={styles.groupTabs} style={{'--grid-cols': columns} as React.CSSProperties} >
                {groupData.map((group: any, index: number) => {
                    const active = index === activeGroup
                    return(
                        <button key={index} className={`${styles.groupTabItem} ${active ? styles.active : ''}`} onClick={() => changeActiveGroup(index)}>{group.name}</button>
                    )
                })}
            </div>
            <TournamentTable matches={groupMatches} standings={groupStandings} rules={null}/>
        </div>
    )
}

const KnockoutStage = ({matches}:any) => {
    return matches.map((mat: any, idx:number) => {
        return(
            <MatchData key={idx} match={mat} />
        )
    })
    
}

const VenuesView = ({data}:any) => {
    const { t } = useTL()
    const currentTournament = data.seasonData
    console.log(currentTournament)

    return(
        <section>
            <h3 className={styles.title}>{t('tournament.venues')}</h3>
            <div className={styles.venuesGrid} style={{'--venue-cols': currentTournament.venues.length / 4} as React.CSSProperties}>
                {currentTournament.venues.map((venue:any, idx:number) => {
                    return (
                        <div className={styles.venue} key={idx}>
                            <p>{venue.city}</p>
                            <hr/>
                            <p>{venue.name}</p>
                        </div>
                    )
                })}
            </div>
            <div className={styles.map}>
                <GeoMap markers={currentTournament.venues}/>
            </div>
        </section>
    )
}

export default SeasonData;