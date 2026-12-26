import type React from 'react';
import styles from './match-ui.module.scss';
import { useTL } from '../../contexts/translationContext';
import { useMatchStore } from '../../contexts/store';
import { TeamBadge } from '../../services/assetService';

export interface TableProps{
    matches: [] | null,
    standings: [] | null
    rules: any | null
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
    venue: string | null,
    venue_city: string | null,
    venue_country: string | null,
    group: string | null,
    home_badge: string | null,
    home_team: string | null,
    home_alt: string | null,
    home_score: number | null,
    home_extra: number | null,
    home_pens: number | null,
    away_team: string | null,
    away_badge: string | null,
    away_alt: string | null,
    away_score: number | null,
    away_extra: number | null,
    away_pens: number | null,
    matchdate: string | null,
    events: EventData[]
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

export const getRowClass = (rowClass: string) => {
    const classes: Record<string, Record<string, string> | string> = {
        'first-qualy': styles.qualySpot,
        'second-qualy': styles.possibleBestThird,
        'gold-spot': styles.goldSpot,
        'silver-spot': styles.silverSpot,
        'bronze-spot': styles.bronzeSpot
    };

    return classes[rowClass] || ''
}

export const CalendarIcon: React.FC<any> = ({matchDate}) => {
    
    const day = matchDate.toLocaleDateString(navigator.language, {
        day: '2-digit'
    });
    const month = matchDate.toLocaleDateString(navigator.language, {
        month: 'short'
    });
    const year = matchDate.toLocaleDateString(navigator.language, {
        year: '2-digit'
    });
    
    const timeStr = matchDate.toLocaleTimeString(navigator.language, {
        hour: '2-digit', minute: '2-digit', hour12: false
    });

    return(
        <a rel="bookmark">
            <abbr title="April">{month}</abbr> {day}<sup></sup> <abbr>{year}</abbr>
            <sub>{timeStr}</sub>
        </a>
    )
}


const getResultMessage = (match: any) => {
    const { t } = useTL();
    const results: Record<string, string> = {
        'home_r': t('match.regular', {team: match.home_team}),
        'away_r': t('match.regular', {team: match.away_team}),
        'home_ex': t('match.extraTime', {team: match.home_team}),
        'away_ex': t('match.extraTime', {team: match.away_team}),
        'home_p': t('match.penalties', {
            team: match.home_team, 
            winnerP: match.home_pens, 
            loserP: match.away_pens
        }),
        'away_p': t('match.penalties', {
            team: match.away_team, 
            winnerP: match.away_pens, 
            loserP: match.home_pens
        }),
        'tie': t('match.tie'),
    }

    if(match.home_score !== null && match.away_score !== null){
        if(match.home_score > match.away_score){
            return results['home_r']
        }
        else if(match.home_score < match.away_score){
            return results['away_r']
        }
        else{
            if(match.home_extra !== null && match.away_extra !== null){
                if(match.home_extra > match.away_extra){
                    return results['home_ex']
                }
                else if(match.home_extra < match.away_extra){
                    return results['away_ex']
                }
                else{
                    if(match.home_pens! > match.away_pens!){
                        return results['home_p']
                    }
                    else if(match.home_pens! < match.away_pens!){
                        return results['away_p']
                    }
                }
            } else {
                return results['tie']
            }
        }
    }

    return ''
}


export const MatchScoreLine: React.FC<MatchDataProps> = ({match, isHeader}) => {
    const matchDate = new Date(match.matchdate!)

    const resultMessage = getResultMessage(match)
    
    const home_agg = match.home_score === null ? null : match.home_extra === null ? match.home_score : match.home_score + match.home_extra
    const away_agg = match.away_score === null ? null : match.away_extra === null ? match.away_score : match.away_score + match.away_extra

    if(isHeader){
        return(
            <div className={styles.headerRow}>
                <TeamBadge path={match.home_badge} size={30} className={styles.badge}/>
                <h2 className={styles.team}>{match.home_team}</h2>
                <span className={styles.score}>
                    {home_agg != null ? home_agg : ' '} - {away_agg != null ? away_agg : ' '}
                    {match.home_pens !== null && match.away_pens !== null && (
                        <span className={styles.score}>({match.home_pens})  ({match.away_pens})</span>
                    )}
                </span>
                <h2 className={styles.team}>{match.away_team}</h2>
                <TeamBadge path={match.away_badge} size={30} className={styles.badge}/>
            </div>
        )
    }

    return(
        <>
            <div className={styles.matchRow}>
                <div className={styles.schedule}>
                    <CalendarIcon matchDate={matchDate} />
                    {/* <p>{`${match.venue}, ${match.venue_city}`}</p> */}
                    {/* <p>{`${match.venue_country}`}</p> */}
                </div>
                <div className={`${styles.team_badge} ${styles.home}`}>
                    <TeamBadge path={match.home_badge} size={30} className={styles.badge}/>
                    <span className={styles.team}>{match.home_team}</span>
                </div>
                <span className={styles.score}>
                    {home_agg != null ? home_agg : ' '} - {away_agg != null ? away_agg : ' '}
                    {match.home_pens !== null && match.away_pens !== null && (
                        <span className={styles.score}>({match.home_pens})  ({match.away_pens})</span>
                    )}
                </span>
                <div className={`${styles.team_badge} ${styles.away}`}>
                    <span className={styles.team}>{match.away_team}</span>
                    <TeamBadge path={match.away_badge} size={30} className={styles.badge}/>
                </div>
            </div>
            <p>{`${match.venue}, ${match.venue_city} - ${match.venue_country}`}</p>
            <span className={styles.resultMessage}>{resultMessage}</span>
        </>
    )
}

export const MatchData: React.FC<MatchDataProps> = ({match}) => {
    const setSelectedMatch = useMatchStore((state:any) => state.setSelectedMatch)

    return (
        <div className={styles.match}>
            <details>
                <summary>
                    <MatchScoreLine match={match} />
                </summary>
                <div>
                    <p>Match Events</p>
                    {match.events.map((data:EventData, idx: number) => {
                        if(data.event !== 'Goal' && data.event !== 'Disciplinary Card') return null

                        return(
                            <div key={idx} className={styles.matchRow}>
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
        </div>
    )
}

export const TournamentTable: React.FC<TableProps> = ({matches, standings, rules}) => {
    const { t } = useTL();
    const rulesType = (typeof rules === 'object' && rules !== null) ? 1 : typeof rules === 'number' ? 2 : 0

    const baseColumns = [
        { key: 'position', label: t('tables.headers.position'), type: 0},
        { key: 'group', label: t('tables.headers.group'), type: 2},
        { key: 'team', label: t('tables.headers.team'), class: styles.team},
        { key: 'points', label: t('tables.headers.points'), class: styles.pts},
        { key: 'played', label: t('tables.headers.played')},
        { key: 'won', label: t('tables.headers.won')},
        { key: 'drawn', label: t('tables.headers.drawn')},
        { key: 'lost', label: t('tables.headers.lost')},
        { key: 'goalsFor', label: t('tables.headers.goalsFor')},
        { key: 'goalsAgainst', label: t('tables.headers.goalsAgainst')},
        { key: 'goalDifference', label: t('tables.headers.goalDifference')},
    ]

    const eventIcons: Record<string, Record<string, string> | string> = {
        'first-qualy': styles.qualySpot,
        'second-qualy': styles.possibleBestThird,
        'gold-spot': styles.goldSpot,
        'silver-spot': styles.silverSpot,
        'bronze-spot': styles.bronzeSpot
    };

    // 1. Filter columns based on rulesType BEFORE mapping
    const visibleColumns = baseColumns.filter(col => {
        if (col.key === 'position' && rulesType === 2) return false;
        if (col.key === 'group' && rulesType !== 2) return false;

        return true;
    });

    return(
        <table className={styles.footTable}>
            <thead>
                <tr>
                    {visibleColumns.map((col) => {
                        if(col.type && col.type !== rulesType) return null

                        return(
                            <th key={col.key}>{col.label}</th>
                        )
                    })}
                </tr>
            </thead>
            {standings && standings.length > 0 && (
            <tbody>
                {standings.map((stand: any, index: number) => {
                    const defaultStyle = 'first-qualy';
                    let className = ''
                    let firstCol = stand.group || null
                    if(rulesType == 0){
                        className = `${eventIcons[stand.class]}`
                        firstCol = stand.rank
                    } else if(rulesType == 2 && index < rules){
                        className = `${eventIcons[defaultStyle] || ''}`
                    }

                    const colData = (data:any) => {
                        if(data.key === 'team'){
                            return (
                                <td key={data.key} className={data.class || ''}>
                                    <div className={styles.teamRow}>
                                        <TeamBadge path={stand.badge} size={20} className={styles.badge}/>
                                        {stand[data.key]}
                                    </div>
                                </td>
                            )
                        }
                        
                        if((data.key === 'position' && rulesType !== 2) || (data.key === 'group' && rulesType == 2)){
                            return <td key={data.key} className={data.class || ''}>{firstCol}</td>
                        }

                        return <td key={data.key} className={data.class || ''}>{stand[data.key]}</td>                        
                    }

                    return(
                        <tr key={index} className={`${className}`}>
                            {visibleColumns.map((col) => {
                                return colData(col)
                            })}
                        </tr>
                    )
                })}
            </tbody>
            )}
            {matches && matches.length > 0 && (
                <tfoot>
                    <tr className={styles.tableExpand}>
                        <td className={styles.expandableFooter} colSpan={10}>
                            <details>
                                <summary className={styles.footerToggle}>Show Matches</summary>

                                <div className={styles.matchesContainer}>
                                        {matches.map((mat: Match, idx: number) => (
                                            <MatchData key={idx} match={mat}/>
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

export const PerformanceTable: React.FC<any> = ({standings}) => {
    const { t } = useTL();
    const columns = [
        { key: 'rank', label: t('tables.headers.rank')},
        { key: 'name', label: t('tables.headers.team'), class: styles.team},
        { key: 'mp', label: t('tables.headers.played')},
        { key: 'wins', label: t('tables.headers.won')},
        { key: 'draws', label: t('tables.headers.drawn')},
        { key: 'losses', label: t('tables.headers.lost')},
        { key: 'gf', label: t('tables.headers.goalsFor')},
        { key: 'ga', label: t('tables.headers.goalsAgainst')},
        { key: 'goalDifference', label: t('tables.headers.goalDifference')},
        { key: 'points', label: t('tables.headers.points')},
        { key: 'pointsPercentage', label: t('tables.headers.pointsPercentage')},
        { key: 'prx_performance', label: t('tables.headers.prxPerformance')},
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
            {standings && standings.length > 0 && (
            <tbody>
                {standings.map((stand: any, index: number) => {
                    const goalDifference = stand.gf - stand.ga
                    const pointPercentage = (stand.points * 100) / stand.totalPts
                    const previousPlacing = standings[index+1]?.placing | 0
                    let className = ''

                    if(stand.placing > previousPlacing){
                        className = styles.separator
                    } else {
                        className = ''
                    }

                    const colData = (data:any) => {
                        if(data.key === 'rank'){
                            return <td key={data.key} className={data.class || ''}>{index+1}</td>
                        }
                        if(data.key === 'name'){
                            return (
                                <td key={data.key} className={data.class || ''}>
                                    <div className={styles.teamRow}>
                                        <TeamBadge path={stand.badge} size={20} className={styles.badge}/>
                                        {stand[data.key]}
                                    </div>
                                </td>
                            )
                        }
                        if(data.key === 'goalDifference'){
                            return <td key={data.key} className={data.class || ''}>{goalDifference}</td>
                        }
                        if(data.key === 'pointsPercentage'){
                            return <td key={data.key} className={data.class || ''}>{`${pointPercentage.toFixed(2)}%`}</td>
                        }

                        return <td key={data.key} className={data.class || ''}>{stand[data.key]}</td>                        
                    }
                    
                    return(
                        <tr key={index} className={className}>
                            {columns.map((col) => {
                                return colData(col)
                            })}
                        </tr>
                    )
                })}
            </tbody>
            )}
        </table>
    )
}

export const HistoryTable: React.FC<any> = ({history}) => {
    const historyColumns = [
        { key: 'tournament', label: 'Tournament'},
        { key: 'stage', label: 'Stage'},
        { key: 'home_team', label: 'Home'},
        { key: 'score', label: 'Score'},
        { key: 'away_team', label: 'Away'},
    ]

    return(
        <table className={styles.footTable}>
            <thead>
                <tr>
                    {historyColumns.map((col) => {
                        return(
                            <th key={col.key}>{col.label}</th>
                        )
                    })}
                </tr>
            </thead>
            <tbody>
            {history && history.length > 0 ? (
                history.map((data: any, index: number) => {
                    const score = `${(data.home_score + Math.max(data.home_extra_time, 0))} - ${(data.away_score + Math.max(data.away_extra_time, 0))}`

                    return(
                        <tr key={index}>
                            {historyColumns.map((col:any) => {
                                if(col.key == 'score') return <td>{score}</td>
                                return(
                                    <td>{data[col.key]}</td>
                                )
                            })}
                        </tr>
                    )
                })
            ) : (
                <td colSpan={historyColumns.length}>
                    No previous matches in this tournament between the two
                </td>
            )}
            </tbody>
        </table>
    )
}