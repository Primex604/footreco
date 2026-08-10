import { useEffect, useState } from 'react';
import styles from './tournament-data.module.scss';
import { useSelection } from '../../contexts/selectionContext';
import { useParams } from 'react-router-dom';
import { tournamentService } from '../../services/tournamentService';
import { MatchData, PerformanceTable, renderTeamBadge, TournamentTable } from '../general/match-ui';

function TournamentData( {mode}: {mode: 'compact' | 'detail' } ){
    const { tournamentId } = useParams<{tournamentId: string}>();
    const { selectedTournament, setSelectedTournament } = useSelection();
    const [ data, setData ] = useState<any>(null);
    const [ seasons, setSeasons ] = useState<any>([]);
    const [ currentSeason, setCurrentSeason ] = useState<number>(0);
    const [ selectedGroup, setSelectedGroup ] = useState(0);
    const [ selectedPhase, setSelectedPhase ] = useState('');

    const StageComponent: Record<string, React.ComponentType<any>> = {
        'group stage': ({ stage, selectedGroup, setSelectedGroup, rules }) => (
            <GroupStage 
                stageData={stage} 
                activeGroup={selectedGroup} 
                changeActiveGroup={setSelectedGroup} 
                rules={rules}
            />
        ),
        'first group stage': ({ stage, selectedGroup, setSelectedGroup, rules }) => (
            <GroupStage 
                stageData={stage} 
                activeGroup={selectedGroup} 
                changeActiveGroup={setSelectedGroup} 
                rules={rules}
            />
        ),
        'second group stage': ({ stage, selectedGroup, setSelectedGroup, rules }) => (
            <GroupStage 
                stageData={stage} 
                activeGroup={selectedGroup} 
                changeActiveGroup={setSelectedGroup} 
                rules={rules}
            />
        ),
        'default': ({stage}) => <KnockoutStage matches={stage.matches}/>
    };

    useEffect(() => {
        const resolveAndFetch = async() => {
            if(!tournamentId) return;

            try {
                const cachedTournament = await tournamentService.getCachedTournament(tournamentId.replaceAll('-',' '))
                const tSeasons = await tournamentService.getTournamentSeasons(cachedTournament.id)
                setSeasons(tSeasons)
                setCurrentSeason(tSeasons[0].year_start)
                
                if((cachedTournament && !selectedTournament) || (cachedTournament != selectedTournament)) {
                    setSelectedTournament(cachedTournament)
                }

                
            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }
        }

        resolveAndFetch()
    }, [tournamentId])

    useEffect(() => {
        if (!selectedTournament) return;

            const fetchData = async () => {
                try {
                    const fullData = await tournamentService.getSeasonData(selectedTournament.id, currentSeason);

                    if(fullData && !fullData.error){
                        console.log(fullData)
                        setData(fullData)
                        setSelectedPhase(fullData.seasonData.stages[0].name)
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
    const activeStageData = currentTournament?.stages?.find(
        (stage: any) => stage.name.toLowerCase() === selectedPhase.toLowerCase()
    );
    
    let hasThirdPlaces = null
    if(selectedPhase.toLowerCase() === 'group stage' ){
        hasThirdPlaces = tournamentService.hasThirdSpotQualification(currentTournament.szn_config, activeStageData.groups)
    }

    const RenderedStage = StageComponent[selectedPhase.toLowerCase()] || StageComponent['default']

    return (
        <div className={styles.container}>
            <div className={styles.tournamentLabel}>
                <h2>{currentTournament.szn_label}</h2>
                {/* <img src={countryService.getFlag(selectedCountry.code)} width={50}/> */}
                {/* <span>{selectedTournament.name}</span> */}
            </div>
            <div className={styles.tournamentDesc}>
                <span>{currentTournament.szn_config.description || ''}</span>
            </div>
            <hr/>

            <span>Season: </span>
            <select onChange={(e) => setCurrentSeason(parseInt(e.target.value))}>
                {seasons.map((season: any, idx: number) => (
                    <option key={idx} value={season.year_start}>{season.year_start}</option>
                ))}
            </select>

            <div className={styles.tableSection}>
                <div className={styles.groupStage}>
                    <div className={styles.tabs}>
                        {currentTournament.stages.map((stage: any, idx: number) => {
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
                            rules={currentTournament.szn_config}
                        />
                    </div>
                </div>
                {hasThirdPlaces && hasThirdPlaces.enabled && selectedPhase.toLowerCase() === 'group stage' &&(
                    <div className={styles.thirdPlaceTable}>
                        <p>Ranking of third-placed teams</p>
                        <TournamentTable standings={hasThirdPlaces.teams} rules={hasThirdPlaces.spots} matches={null}/>
                    </div>
                )}
                <PerformanceTable standings={data.performances} />
            </div>
        </div>
    )
}

const GroupStage = ({stageData, activeGroup, changeActiveGroup, rules}: any) => {
    console.log(stageData)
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
    return(
        <>
            {matches.map((mat: any) => {
                return(
                    <MatchData match={mat} />
                )
            })}
        </>
    )
}

export default TournamentData;