import type React from 'react';
import styles from './match-ui.module.scss';
import { useSelection } from '../../contexts/selectionContext';

export interface TableProps{
    matches: [] | null,
    standings: [] | null
}

export interface MatchDataProps{
    match: Match,
    isHeader?: boolean | undefined
}

export interface EventProps{
    events: EventData[],
    mode: 'simple' | 'detailed'
}

export interface EventData{
    event: string,
    team: string,
    player: string,
    player_shortname: string,
    time: string,
    detail: any
}

export interface Match{
    match_id: string | null,
    match_number: number | null,
    group: string | null,
    home_team: string | null,
    home_alt: string | null,
    home_score: number | null,
    home_extra: number | null,
    home_pens: number | null,
    away_team: string | null,
    away_alt: string | null,
    away_score: number | null,
    away_extra: number | null,
    away_pens: number | null,
    matchdate: string | null,
    events: EventData[]
}

export const MatchEvents: React.FC<EventProps> = ({events, mode}) => {
    if(!events) return null;

    return(
        <>
            {events.map((event:any) => (
                <div className={styles.matchRow}>    
                    <div></div>
                    <div className="events-column home-events">
                        {/* <p>⚽ H. Lozano (24')</p>
                        <p>⚽ S. Giménez (68')</p> */}
                        {event}
                    </div>
                    <div className="match-meta-center">
                    </div>
                    <div className="events-column away-events">
                        <p className="card-red">🟥 P. Tau (82')</p>
                    </div>
                </div>
            ))}
        </>
    )
}

export const renderIcon = (eventData: EventData, skipTime?: boolean ) => {
    const eventIcons: Record<string, Record<string, string> | string> = {
        'Goal': '⚽',
        'Substitution': '🔄',
        'Disciplinary Card': {
            'red': '🟥',
            'yellow': '🟨'
        }
    };

    const mapping = eventIcons[eventData.event];

    // Handle simple string mappings vs nested objects
    let icon: string = '';
    if (typeof mapping === 'string') {
        icon = mapping;
    } else if (mapping && eventData.detail.card_type) {
        icon = mapping[eventData.detail.card_type] || '';
    }

    if (!icon) {
    return '';
    }

    return `${icon} ${!skipTime ? eventData.time : ''}`;
}

export const MatchScoreLine: React.FC<MatchDataProps> = ({match, isHeader}) => {
    const matchDate = new Date(match.matchdate!)
    
    const dayStr = matchDate.toLocaleDateString(navigator.language, {
        day: '2-digit', month: 'short', year: '2-digit'
    });
    
    const timeStr = matchDate.toLocaleTimeString(navigator.language, {
        hour: '2-digit', minute: '2-digit', hour12: false
    });
    
    const home_agg = match.home_score === null ? null : match.home_extra === null ? match.home_score : match.home_score + match.home_extra
    const away_agg = match.away_score === null ? null : match.away_extra === null ? match.away_score : match.away_score + match.away_extra

    console.log(isHeader)
    if(isHeader){
        return(
            <div className={styles.headerRow}>
                <img />
                <h2 className={styles.team}>{match.home_team}</h2>
                <span className={styles.score}>
                    {home_agg != null ? home_agg : ' '} - {away_agg != null ? away_agg : ' '}
                    {match.home_pens !== null && match.away_pens !== null && (
                        <span className={styles.score}>({match.home_pens})  ({match.away_pens})</span>
                    )}
                </span>
                <h2 className={styles.team}>{match.away_team}</h2>
                <img />
            </div>
        )
    }

    return(
        <div className={styles.matchRow}>
            <div className={styles.schedule}>
                <span className={styles.team}>{dayStr}</span>
                <span className={styles.team}>{timeStr}</span>
            </div>
            <span className={styles.team}>{match.home_team}</span>
            <span className={styles.score}>
                {home_agg != null ? home_agg : ' '} - {away_agg != null ? away_agg : ' '}
                {match.home_pens !== null && match.away_pens !== null && (
                    <span className={styles.score}>({match.home_pens})  ({match.away_pens})</span>
                )}
            </span>
            <span className={styles.team}>{match.away_team}</span>
        </div>
    )
}

export const MatchData: React.FC<MatchDataProps> = ({match}) => {
    const { setSelectedMatch } = useSelection()

    return (
        <details>
            <summary>
                <MatchScoreLine match={match} />
            </summary>
            <div>
                <p>Match Events</p>
                {match.events.map((data:EventData) => {
                    if(data.event !== 'Goal' && data.event !== 'Disciplinary Card') return null

                    return(
                        <div className={styles.matchRow}>
                            <div>{match.home_team === data.team ? renderIcon(data) : ''}</div>
                            <div className="events-column home-events">
                                {match.home_team == data.team && (
                                    <p>{data.player_shortname}</p>
                                )}
                            </div>
                            <div className="match-meta-center"></div>
                            <div className="events-column away-events">
                                {match.away_team == data.team && (
                                    <p>{data.player_shortname}</p>
                                )}
                            </div>
                            <div>{match.away_team === data.team ? renderIcon(data) : ''}</div>
                        </div>
                    )
                })}
            </div>
                <button onClick={() => setSelectedMatch(match.match_id)}>Full Detail</button>
        </details>
    )
}

export const TournamentTable: React.FC<TableProps> = ({matches, standings}) => {

    return(
        <table className={styles.footTable}>
            <thead>
                <tr>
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
            {standings && standings.length > 0 && (
            <tbody>
                {standings.map((stand: any, index: number) => {
                    return(
                        <tr className={index < 2 ? styles.qualySpot : index == 2 ? styles.possibleBestThird : ''}>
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
            )}
            {matches && matches.length > 0 && (
                <tfoot>
                    <tr className={styles.tableExpand}>
                        <td className={styles.expandableFooter} colSpan={9}>
                            <details>
                                <summary className={styles.footerToggle}>Show Matches</summary>

                                <div className={styles.matchesContainer}>
                                        {matches.map((mat: Match) => (
                                            <MatchData match={mat}/>
                                        ))}
                                </div>
                            </details>
                        </td>
                    </tr>
                </tfoot>
            )}
        </table>
    )
}