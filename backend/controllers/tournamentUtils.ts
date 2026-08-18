interface MatchInput {
    home_team: string;
    away_team: string;
    home_badge: string;
    away_badge: string;
    home_score: number | null;
    away_score: number | null;
    status: string; // "FINISHED", "SCHEDULED", etc.
}

interface TeamRow {
    team: string;
    badge: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
    rank?: number;
}

const sorters: Record<string, (a: TeamRow, b: TeamRow, matches: MatchInput[]) => number> = {
    'points': (a, b) => b.points - a.points,
    'goal_difference': (a, b) => b.goalDifference - a.goalDifference,
    'goals_for': (a, b) => b.goalsFor - a.goalsFor,

    'head_to_head': (a, b, matches) => {
        const h2hMatches = matches.filter(match =>
            (match.home_team === a.team && match.away_team === b.team) ||
            (match.home_team === b.team && match.away_team === a.team)
        );

        let aPoints = 0;
        let bPoints = 0;

        h2hMatches.forEach(match => {
            if (match.home_score === null || match.away_score === null) return;

            if (match.home_team === a.team) {
                if (match.home_score > match.away_score) aPoints += 3;
                else if (match.home_score < match.away_score) bPoints += 3;
                else { aPoints += 1; bPoints += 1; }
            } else {
                if (match.home_score > match.away_score) bPoints += 3;
                else if (match.home_score < match.away_score) aPoints += 3;
                else { aPoints += 1; bPoints += 1; }
            }
        });

        return bPoints - aPoints;
    },

    '1p_goal_ratio': (a, b) => {
        const a_ratio = a.goalsFor / Math.max(1, a.goalsAgainst)
        const b_ratio = b.goalsFor / Math.max(1, b.goalsAgainst)

        return b_ratio - a_ratio
    },
    //It doesn't sort, it's used to apply a different value
    '2p_tiebreak': (a, b) => {
        return 0
    }
};

const checkTiebreak = () => {

}

export function buildStandings(matches: MatchInput[], tiebreakers: any, ptsPerWin: number, ptsPerDraw: number, progression: any): TeamRow[] {
    const standingsMap: Record<string, TeamRow> = {};
    const initTeam = (teamName: string, badge: string) => {
        if (!standingsMap[teamName]) {
            standingsMap[teamName] = {
                team: teamName, badge: badge, played: 0, won: 0, drawn: 0, lost: 0,
                goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0
            };
        }
    };

    // 1. Accumulate stats from finished matches
    for (const match of matches) {
        if ((match.status && match.status !== 'finished') || match.home_score === null || match.away_score === null) {
            continue;
        }

        initTeam(match.home_team, match.home_badge);
        initTeam(match.away_team, match.away_badge);

        const home = standingsMap[match.home_team];
        const away = standingsMap[match.away_team];

        home.played += 1;
        away.played += 1;
        home.goalsFor += match.home_score;
        home.goalsAgainst += match.away_score;
        away.goalsFor += match.away_score;
        away.goalsAgainst += match.home_score;

        if (match.home_score > match.away_score) {
            home.won += 1; home.points += ptsPerWin;
            away.lost += 1;
        } else if (match.home_score < match.away_score) {
            away.won += 1; away.points += ptsPerWin;
            home.lost += 1;
        } else {
            home.drawn += 1; home.points += ptsPerDraw;
            away.drawn += 1; away.points += ptsPerDraw;
        }
    }

    // 2. Convert map to array and compute Goal Differences
    const standingsArray = Object.values(standingsMap).map(row => ({
        ...row,
        goalDifference: row.goalsFor - row.goalsAgainst
    }));

    const sortedArray = standingsArray.sort((a, b) => {
    for (const rule of tiebreakers) {
            const sorter = sorters[rule];
            if (sorter !== undefined && sorter !== null) {
                const result = sorter(a, b, matches);
                if (result !== 0) return result;
            }
        }
        return 0; // Absolute tie
    });

    const progressionMap = Object.fromEntries(
        //need to change mapping when 2p_tiebreak is present that checks positions 2 and 3 tie
        progression.map((p:any) => {
            const secondPlaceTeam = sortedArray[1]
            const thirdPlaceTeam = sortedArray[2]

            if(p.target == 'tiebreak_po'){
                if(secondPlaceTeam.points !== thirdPlaceTeam.points){
                    return []
                }
            }
            return [p.rank, p.class]
        })
    );

    return sortedArray.map((team, index) => {
        const rank = index + 1;
        return {
        ...team,
        rank,
        class: progressionMap[rank] || null
        };
    });
}

export const buildPerformanceStandings = (data:any) => {
    const teamStats: Record<any, any> = {}
    const prxRankingRules = data[0].szn_config.prx_ranking_rules

    const initTeam = (team: string, badge: string) => {
        if (!teamStats[team]){
            teamStats[team] = { 
                badge: badge,
                wins: 0, 
                draws: 0, 
                losses: 0, 
                points: 0, 
                gf: 0, 
                ga: 0, 
                mp: 0, 
                prx_performance: 0, 
                totalPts: 0,
                won_final: false,
                won_third_place: false,
                best_stage: null,
                total_stage_weight: 0,
                streak: 0,
                win_streak: 0,
                best_win_streak: 0,
                loss_streak: 0,
                worst_loss_streak: 0,
                positive_streak: 0,
                negative_streak: 0
            };
        }
    }

    const checkStreaks = (winning_team: any, losing_team: any, draw: boolean = false) => {
        const STREAK_BASE_LENGTH = 3
        let streakBreakBonus = 1
        if(draw){
            streakBreakBonus = teamStats[losing_team].streak >= STREAK_BASE_LENGTH ? (teamStats[losing_team].streak * 1.5) : 1 //Half point bonus

            teamStats[winning_team].worst_loss_streak = Math.max(teamStats[winning_team].loss_streak, teamStats[winning_team].worst_loss_streak)
            teamStats[winning_team].best_win_streak = Math.max(teamStats[winning_team].win_streak, teamStats[winning_team].best_win_streak)
            teamStats[winning_team].win_streak = 0
            teamStats[winning_team].loss_streak = 0

            
            if(teamStats[winning_team].streak > 0){
                teamStats[winning_team].streak += 1
                teamStats[winning_team].positive_streak += 1
            }
            else if(teamStats[winning_team].streak < 0){
                teamStats[winning_team].streak += 1
                teamStats[winning_team].negative_streak += 1
            }

            if(teamStats[losing_team].streak > 0){
                teamStats[losing_team].streak += 1
                teamStats[losing_team].positive_streak += 1
            }
            else if(teamStats[losing_team].streak < 0){
                teamStats[losing_team].streak -= 1
                teamStats[losing_team].negative_streak += 1
            }
            
        } else {
            //Check winner losing streak
            if(teamStats[winning_team].loss_streak > 0 ){
                teamStats[winning_team].negative_streak = Math.max(teamStats[winning_team].streak, teamStats[winning_team].negative_streak)
                teamStats[winning_team].worst_loss_streak = Math.max(teamStats[winning_team].loss_streak, teamStats[winning_team].worst_loss_streak)
                teamStats[winning_team].streak = 0
                teamStats[winning_team].loss_streak = 0
            //Check winner win streak
            } else {
                teamStats[winning_team].streak += 1
                teamStats[winning_team].win_streak += 1
                teamStats[winning_team].positive_streak += 1
            }
            
            //Check loser winning streak
            if(teamStats[losing_team].win_streak > 0 ){
                streakBreakBonus = teamStats[losing_team].streak >= STREAK_BASE_LENGTH ? teamStats[losing_team].streak : 1 //Full point bonus
    
                teamStats[losing_team].positive_streak = Math.max(teamStats[losing_team].streak, teamStats[losing_team].positive_streak)
                teamStats[losing_team].best_win_streak = Math.max(teamStats[losing_team].win_streak, teamStats[losing_team].best_win_streak)
                teamStats[losing_team].streak = 0
                teamStats[losing_team].win_streak = 0
            //Check loser loss streak
            } else {
                teamStats[losing_team].streak -= 1
                teamStats[losing_team].loss_streak += 1
                teamStats[losing_team].negative_streak += 1
            }
        }

        return streakBreakBonus
    }

    const prxPerformance = (target_score: number, rival_score: number, stage_weight: number, bonus_or_penalty: number) => {
        const difference = target_score - rival_score
        const BASE_PERFORMANCE = 1
        const PERCENTAGE_DIVIDER = 4 //for 0.25 increments
        const BASE_GAP = 3
        const MAX_GAP_MODIFIER = 2.0
        const PERFORMANCE_GAP = Math.abs(difference) - BASE_GAP
        
        const GAP_MODIFIER = Math.min((PERFORMANCE_GAP > 0 ? difference : 0)/PERCENTAGE_DIVIDER, MAX_GAP_MODIFIER)

        let CONTROL_MODIFIER = 0
        if(bonus_or_penalty > 0){
            if(rival_score == 0) CONTROL_MODIFIER += 0.25
            else if(rival_score >= 2) CONTROL_MODIFIER -= 0.15
        } else if (bonus_or_penalty < 0){
            if(target_score == 0) CONTROL_MODIFIER -= 0.25
            else if(target_score >= 2) CONTROL_MODIFIER += 0.15
        }

        const PERFORMANCE = BASE_PERFORMANCE * (1 + GAP_MODIFIER + CONTROL_MODIFIER)

        if(difference > 0){
            return stage_weight + (prxRankingRules.win_factor +  PERFORMANCE)
        } else if(difference === 0) {
            return stage_weight * prxRankingRules.draw_factor
        } else {
            return (stage_weight * prxRankingRules.loss_factor) * PERFORMANCE
        }
    }

    const streakModifier = (team: string) => {
        const BASE_MODIFIER = 0.1

        const currentWinStreak = teamStats[team].win_streak || 0;
        const currentLossStreak = teamStats[team].loss_streak || 0;
        
        if(currentWinStreak > 1){
            return 1 + (BASE_MODIFIER * currentWinStreak)
        }
        if(currentLossStreak > 1){
            return Math.max(BASE_MODIFIER, 1 - (BASE_MODIFIER * currentLossStreak))
        }

        return 1
    }

    const parseMatchData = (match: any, stage: any, maxStage: number) => {
        const { home_team, away_team, home_score, away_score, home_extra, away_extra, home_pens, away_pens, home_badge, away_badge } = match;
        const { pts_per_win, pts_per_draw, stage_weight, stage_order } = stage

        // Skip unplayed matches
        if (home_score === null || away_score === null) return;

        initTeam(home_team, home_badge);
        initTeam(away_team, away_badge);

        const currentStage = stage_order || 0

        if (currentStage > teamStats[home_team].best_stage) {
            teamStats[home_team].best_stage = currentStage;
        }
        if (currentStage > teamStats[away_team].best_stage) {
            teamStats[away_team].best_stage = currentStage;
        }

        const isHomeWinner = home_score > away_score || home_extra > away_extra || home_pens > away_pens;
        if (currentStage === maxStage) {
            teamStats[home_team].won_final = isHomeWinner;
            teamStats[away_team].won_final = !isHomeWinner;
        }
        if (currentStage === maxStage - 1) {
            teamStats[home_team].won_third_place = isHomeWinner;
            teamStats[away_team].won_third_place = !isHomeWinner;
        }

        // Add match counts, goals and totals
        teamStats[home_team].mp += 1;
        teamStats[away_team].mp += 1;
        teamStats[home_team].totalPts += pts_per_win;
        teamStats[away_team].totalPts += pts_per_win;
        teamStats[home_team].gf += home_score;
        teamStats[home_team].gf += home_extra ?? 0;
        teamStats[home_team].ga += away_score;
        teamStats[home_team].ga += away_extra ?? 0;
        teamStats[away_team].gf += away_score;
        teamStats[away_team].gf += away_extra ?? 0;
        teamStats[away_team].ga += home_score;
        teamStats[away_team].ga += home_extra ?? 0;
        teamStats[home_team].total_stage_weight += stage_weight || 0;
        teamStats[away_team].total_stage_weight += stage_weight || 0;

        //90 MINS SCORES
        if (home_score > away_score) {
            teamStats[home_team].wins += 1;
            teamStats[home_team].points += pts_per_win;
            teamStats[away_team].losses += 1;

            const streakBonus = checkStreaks(home_team, away_team)

            teamStats[home_team].prx_performance += prxPerformance(home_score, away_score, stage_weight, 1) + streakModifier(home_team) * streakBonus
            teamStats[away_team].prx_performance += prxPerformance(away_score, home_score, stage_weight, -1) + streakModifier(away_team)

        } else if (away_score > home_score) {
            teamStats[away_team].wins += 1;
            teamStats[away_team].points += pts_per_win;
            teamStats[home_team].losses += 1;

            const streakBonus = checkStreaks(away_team, home_team)

            teamStats[home_team].prx_performance += prxPerformance(home_score, away_score, stage_weight, -1) + streakModifier(home_team)
            teamStats[away_team].prx_performance += prxPerformance(away_score, home_score, stage_weight, 1) + streakModifier(away_team) * streakBonus
        //EXTRA TIME SCORES
        } else if(home_extra !== null && away_extra !== null && home_extra > 0 || away_extra > 0) {
            const homeExtraTime = home_score + home_extra
            const awayExtraTime = away_score + away_extra

            if(home_extra > away_extra){
                teamStats[home_team].wins += 1;
                teamStats[home_team].points += pts_per_win;
                teamStats[away_team].losses += 1;

                const streakBonus = checkStreaks(home_team, away_team)

                teamStats[home_team].prx_performance += prxPerformance(homeExtraTime, awayExtraTime, stage_weight, 0.75) + streakModifier(home_team) * streakBonus
                teamStats[away_team].prx_performance += prxPerformance(awayExtraTime, homeExtraTime, stage_weight, -0.75) + streakModifier(away_team)
            } else if (away_extra > home_extra) {
                teamStats[away_team].wins += 1;
                teamStats[away_team].points += pts_per_win;
                teamStats[home_team].losses += 1;

                const streakBonus = checkStreaks(away_team, home_team)

                teamStats[home_team].prx_performance += prxPerformance(homeExtraTime, awayExtraTime, stage_weight, -0.75) + streakModifier(home_team)
                teamStats[away_team].prx_performance += prxPerformance(awayExtraTime, homeExtraTime, stage_weight, 0.75) + streakModifier(away_team) * streakBonus
            }
        //DRAWS AND PENALTIES
        } else {
            teamStats[home_team].draws += 1;
            teamStats[home_team].points += pts_per_draw;
            teamStats[away_team].draws += 1;
            teamStats[away_team].points += pts_per_draw;
            if(home_pens && away_pens){
                const homeExtraTime = home_score + home_extra
                const awayExtraTime = away_score + away_extra

                if(home_pens > away_pens){
                    const streakBonus = checkStreaks(home_team, away_team, true)

                    teamStats[home_team].prx_performance += prxPerformance(homeExtraTime, awayExtraTime, stage_weight, 0.25) + streakModifier(home_team) * streakBonus
                    teamStats[away_team].prx_performance += prxPerformance(awayExtraTime, homeExtraTime, stage_weight, 0) + streakModifier(away_team)
                } else if (away_pens > home_pens) {
                    const streakBonus = checkStreaks(away_team, home_team, true)

                    teamStats[home_team].prx_performance += prxPerformance(homeExtraTime, awayExtraTime, stage_weight, 0) + streakModifier(home_team)
                    teamStats[away_team].prx_performance += prxPerformance(awayExtraTime, homeExtraTime, stage_weight, 0.25) + streakModifier(away_team) * streakBonus

                }
            } else {
                let homeBonus = 1
                let awayBonus = 1
                if(teamStats[home_team].streak > teamStats[away_team].streak){
                    homeBonus = checkStreaks(home_team, away_team, true)
                } else {
                    awayBonus = checkStreaks(away_team, home_team, true)
                }

                teamStats[home_team].prx_performance += prxPerformance(home_score, away_score, stage_weight, 0) * homeBonus
                teamStats[away_team].prx_performance += prxPerformance(home_score, away_score, stage_weight, 0) * awayBonus
            }
        }
    }

    const maxStage = data[0].stages.length
    data[0].stages.map((stage: any) => {
        //Group stages
        stage.groups?.forEach((group: any) => {
            group.matches?.forEach((match: any) => {
                parseMatchData(match, stage, maxStage)
            })
        })
        //Knockouts and regular
        stage.matches?.forEach((match: any) => {
            parseMatchData(match, stage, maxStage)
        })
    })

    return teamStats
}

export const buildProgressionArray = (stageProgress: any) => {
    let arr: any = []
    if(stageProgress){
        stageProgress.map((pr: any) => {
            Array.from({ length: pr.end - pr.start + 1}, (_, i) => arr.push({
                rank: pr.start + i,
                target: pr.target,
                class: pr.class
            }))
        })
    }

    return arr
}