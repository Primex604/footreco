import { useEffect, useState } from 'react';
import styles from './match-compact.module.scss';
import { matchService } from '../../services/matchService';
import { useLayoutVisibility } from '../../contexts/layoutContext';
import { useParams } from 'react-router-dom';
import FootballPitch from '../../assets/Football_pitch.svg?react';
import { HistoryTable, MatchScoreLine, renderIcon } from '../general/match-ui';
import { useMatchStore } from '../../contexts/store';

const home = 'H'
const away = 'A'

const Formation: React.FC<any> = ({squadLayout, squad, side}) => {

    return(
        <div className={styles.playersLayer}>
            {squadLayout?.map((pos: any) => {
                const player = squad.find((p: any) => p.position === pos.spot);

                let topShift = ''
                let teamSide = ''
                if(side === home) {
                    topShift = `${pos.map_y - 5}%`
                    teamSide = styles.home
                } else if (side === away){
                    topShift = `${105 - pos.map_y}%`
                    teamSide = styles.away
                }

                return (
                    <div
                        key={`home-${pos.spot}`}
                        className={styles.playerAnchor}
                        style={{
                            left: `${pos.map_x}%`,
                            top: topShift, // Standard coordinates for home team
                        }}
                    >
                        <div className={styles.playerContainer}>
                            <div className={`${styles.playerCircle} ${teamSide}`}>{player?.shirt_num ?? pos.pos}</div>
                            {/* <span className={styles.playerName}>{player?.short_name}</span> */}
                        </div>
                    </div>
                );
            })}
        </div>
    )
}

const TeamLineup: React.FC<any> = ({ squad, filterTerm, events }) => {

    const eventsByPlayer = events?.reduce((acc:any, event:any) => {
        const key = event.player;
        if (!acc[key]) {
            acc[key] = [];
        }
        acc[key].push(event);
        return acc;
    }, {}) || {};

    return (
        <div>
            {squad.filter((player: any) => player.match_use === filterTerm).map((player: any) => {
                const playerEvents = eventsByPlayer[player.name] || [];

                return (
                    <div className={styles.playerData}>
                        <p>{player.shirt_num}</p>
                        <p>{player.name}</p>
                        <div className="player-events">
                            {playerEvents.length > 0 ? (
                                playerEvents.map((evt:any, idx:any) => (
                                <span key={idx} className="event-icon" title={`${evt.event} at ${evt.time}'`}>
                                    {renderIcon(evt, true)}
                                </span>
                                ))
                            ) : (
                                <></>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

const TeamPanel: React.FC<any> = ({data, side}) => {
    const team = side === home ? data.home_team : data.away_team
    const squad = side === home ? data.home_squad : data.away_squad
    const formation = side === home ? data.home_formation : data.away_formation

    return(
         <div className={styles.sidePanel}>
            <h2>{team}</h2>
            <h3>{formation}</h3>
            <p>Starters</p>
            <TeamLineup squad={squad} filterTerm={'starter'} events={data.events} />
            <hr /><p>Subs</p>
            <TeamLineup squad={squad} filterTerm={'sub'} events={data.events} />
            <hr /><p>Unused</p>
            <TeamLineup squad={squad} filterTerm={'unused'} events={data.events} />
        </div>
    )
}

function MatchCompact() {
    const { matchId } = useParams<{ matchId: string }>();
    const { setVisibleSides } = useLayoutVisibility();
    const selectedMatch = useMatchStore((state: any) => state.selectedMatch)
    const setSelectedMatch = useMatchStore((state:any) => state.setSelectedMatch)
    const [data, setData] = useState<any>(null);

    useEffect(() => {
        const resolveAndFetch = async () => {
            if (!matchId) return;

            try {
                if ((matchId && !selectedMatch) || (matchId != selectedMatch)) {
                    setSelectedMatch(matchId)
                }


            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }
        }
        resolveAndFetch()
    }, [matchId]);

    useEffect(() => {
        // If no match is active, hide the right column lane completely
        if (!selectedMatch) {
            setVisibleSides((prev) => ({ ...prev, right: false }));
            return;
        }

        const fetchData = async () => {
            try {
                const fullData = await matchService.getMatchDetail(selectedMatch);
                setData(fullData[0])
                console.log(fullData)
                // Expand the column track back out when a match is selected
                setVisibleSides((prev) => ({ ...prev, right: true }));
            } catch (error) {
                console.error("Error loading tournament data: ", error)
            }
        };

        fetchData()

    }, [selectedMatch])

    // Keep your existing early return statement
    if (!data) return null;

    return (
        <div className={styles.mainContainer}>
            <header>
                <button onClick={() => {setSelectedMatch(null)}}>X</button>
            </header>
            <MatchScoreLine match={data} isHeader={true}/>

            <hr/>
            <div>
                <p>Previous History</p>
                <HistoryTable history={data.history}/>
            </div>
            <hr/>

            <div className={styles.mainTacticalLayout}>
                <TeamPanel data={data} side={home}/>

                <div className={styles.boardWrapper}>
                    <FootballPitch className={styles.pitch} />

                    <div className={styles.playersLayer}>
                        <Formation squad={data.home_squad} squadLayout={data.home_layout} side={home}/>
                        <Formation squad={data.away_squad} squadLayout={data.away_layout} side={away}/>
                        
                    </div>
                </div>

                <TeamPanel data={data} side={away}/>
            </div>
        </div>
    );
}

export default MatchCompact