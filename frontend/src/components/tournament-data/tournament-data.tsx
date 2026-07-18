import { useEffect, useState } from 'react';
import styles from './tournament-data.module.scss';
import { useSelection } from '../../contexts/selectionContext';
import { useParams } from 'react-router-dom';
import { tournamentService } from '../../services/tournamentService';
import { TournamentTable } from '../general/match-ui';

function TournamentData( {mode}: {mode: 'compact' | 'detail' } ){
    const { tournamentId } = useParams<{tournamentId: string}>();
    const { selectedTournament, setSelectedTournament } = useSelection();
    const [ data, setData ] = useState<any>(null);
    const [ selectedGroup, setSelectedGroup ] = useState(0);
    const [ selectedPhase, setSelectedPhase ] = useState('');

    const StageComponent: Record<string, React.ComponentType<any>> = {
        'group stage': ({ stage, selectedGroup, setSelectedGroup, rules }) => (
            <GroupStage 
                groupData={stage.groups} 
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
                const fullData = await tournamentService.getLatestSeason(selectedTournament.id);
                setData(fullData)
                setSelectedPhase(fullData[0].stages[0].name)
            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }
        };

        fetchData()
    }, [selectedTournament])

    if (!selectedTournament || !data || data.length == 0) 
        return(
            <>
                <span>Select a Nation from the list</span>
            </>
        )
    ;

    const currentTournament = data?.[0];
    const activeStageData = currentTournament?.stages?.find(
        (stage: any) => stage.name.toLowerCase() === selectedPhase.toLowerCase()
    );
    
    const RenderedStage = StageComponent[selectedPhase.toLowerCase()] || StageComponent['default']

    return (
        <div className={styles.container}>
            <div className={styles.tournamentLabel}>
                {/* <img src={countryService.getFlag(selectedCountry.code)} width={50}/> */}
                <span>{selectedTournament.name}</span>
            </div>
            <div className={styles.tournamentDesc}>
                <span>{'Description of tournament'}</span>
            </div>
            <hr/>

            <span>Season: </span>
            <select>
                <option>2026</option>
            </select>

            <div>
                <h2>{currentTournament.szn_label}</h2>
                <div className={styles.tabs}>
                    {currentTournament.stages.map((stage: any) => {
                        const active = stage.name === selectedPhase
                        return(
                            <button 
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
                        rules={currentTournament.szn_rules}
                    />
                </div>
            </div>
        </div>
    )
}

const GroupStage = ({groupData, activeGroup, changeActiveGroup, rules}: any) => {
    if (!groupData || !groupData[activeGroup]) {
        return <div>Loading group data...</div>; 
    }

    const groupMatches = groupData![activeGroup].matches
    const groupStandings = groupData![activeGroup].standings
    const thirdPlaceQualification = tournamentService.hasThirdSpotQualification(rules, groupData)

    return(
        <>
            <div className={styles.groupTabs}>
                {groupData.map((group: any, index: number) => {
                    const active = index === activeGroup
                    return(
                        <button className={`${styles.groupTabItem} ${active ?? styles.active}`} onClick={() => changeActiveGroup(index)}>{group.name}</button>
                    )
                })}
            </div>
            <TournamentTable matches={groupMatches} standings={groupStandings} />
            {thirdPlaceQualification.enabled === true && (
                <>
                    <p>Ranking of third-placed teams</p>
                    <table className={styles.footTable}>
                        <thead>
                            <tr>
                                <th>Group</th>
                                <th>Team</th>
                                <th>Pts</th>
                                <th>Pld</th>
                                <th>W</th>
                                <th>D</th>
                                <th>L</th>
                                <th>GF</th>
                                <th>GA</th>
                                <th>GD</th>
                            </tr>
                        </thead>
                        <tbody>
                            {thirdPlaceQualification.teams.map((stand: any, index: number) => {
                                return(
                                    <tr className={index < thirdPlaceQualification.spots ? styles.qualySpot : ''}>
                                        <td>{stand.group}</td>
                                        <td>{stand.team}</td>
                                        <td>{stand.points}</td>
                                        <td>{stand.played}</td>
                                        <td>{stand.won}</td>
                                        <td>{stand.drawn}</td>
                                        <td>{stand.lost}</td>
                                        <td>{stand.goalsFor}</td>
                                        <td>{stand.goalsAgainst}</td>
                                        <td>{stand.goalDifference}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </>
            )}
        </>
    )
}

const KnockoutStage = ({matches}:any) => {
    return(
        <>
            {matches.map((mat: any) => {
                const date = new Date(mat.matchdate)
                const home_agg = (mat.home_score === null) ? null : mat.home_score + mat.home_extra
                const away_agg = (mat.away_score === null) ? null : mat.away_score + mat.away_extra
                return(
                    <details>
                        <summary>
                            <div className={styles.matchRow}>
                                <div className={styles.schedule}>
                                    <span className={styles.team}>{date.toLocaleDateString(navigator.language, {
                                        day: '2-digit',
                                        month: 'short',
                                        year: '2-digit'
                                    })}</span>
                                    <span className={styles.team}>{date.toLocaleTimeString(navigator.language, {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: false
                                    })}</span>
                                </div>
                                <span className={`${styles.team} ${!mat.home_team ? styles.placeholder : ''}`}>{mat.home_team || mat.home_alt}</span>
                                
                                <div className={styles.scoreBox}>
                                    <span className={styles.score}>{mat.match_end != null ? mat.match_end : ' '}</span>
                                    <span className={styles.score}>{home_agg == null || away_agg == null ? `M${mat.match_number}` : `${home_agg} - ${away_agg}`}</span>
                                    {mat.home_pens !== null && mat.away_pens !== null && (
                                        <span className={styles.score}>({mat.home_pens})  ({mat.away_pens})</span>
                                    )}
                                </div>
                                <span className={`${styles.team} ${!mat.away_team ? styles.placeholder : ''}`}>{mat.away_team || mat.away_alt}</span>
                            </div>
                        </summary>
                        <div>
                            <div className="events-column home-events">
                                <p>⚽ H. Lozano (24')</p>
                                <p>⚽ S. Giménez (68')</p>
                            </div>
                            <div className="match-meta-center">
                                <p className="stadium">Azteca Stadium</p>
                                <p className="referee">Referee: Michael Oliver</p>
                            </div>
                            <div className="events-column away-events">
                                <p className="card-red">🟥 P. Tau (82')</p>
                            </div>
                        </div>
                    </details>
                )
            })}
        </>
    )
}

export default TournamentData;