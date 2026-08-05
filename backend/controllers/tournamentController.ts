import { Request, Response } from 'express';
import { client } from '../lib/turso';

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
    }
};

export function buildStandings(matches: MatchInput[], rules: any, ptsPerWin: number, ptsPerDraw: number): TeamRow[] {
    const tiebreakers = rules.format.group_stage_rules.tiebreakers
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

    // 3. Sort rows by Points, then Goal Difference, then Goals Scored
    return standingsArray.sort((a, b) => {
    for (const rule of tiebreakers) {
        const sorter = sorters[rule];
        if (sorter) {
            // Pass a, b, and the matches array coming from function arguments
            const result = sorter(a, b, matches); 
            if (result !== 0) return result;
        }
        }
        return 0; // Absolute tie
    });
}


export const getSeasons = async (req: Request, res: Response) => {
    const { id } = req.params

    const query = `
        SELECT s.year_start
        FROM seasons s
            JOIN tournament_szn_config tsc ON tsc.season_id = s.year_start
            JOIN tournaments t ON t.id = tsc.tournament_id
        WHERE t.public_id = ?
        ORDER BY s.year_start DESC
    `
    const result = await client.execute({
        sql: query,
        args: [id as string]
    })

    try {
        res.json(result.rows)
    } catch (error) {
        res.status(500).json({ error: 'Error trying to fetch country data' })
    }

}

export const getTournamentSeasonData = async (req: Request, res: Response) => {
    const { id } = req.params
    const { season } = req.body
    const latestRequest = req.path.includes('latest');

    let queryFilter = ''
    let filterVar = null
    if (latestRequest) {
        queryFilter = `ORDER BY sea.year_start DESC LIMIT ?`
        filterVar = 1
    } else {
        queryFilter = `AND tsc.season_id = ? ORDER BY sea.year_start`
        filterVar = season
    }

    const query = `
        WITH 
            season_base AS (    
                SELECT 
                    tsc.id AS config_id, 
                    tsc.season_id, 
                    tsc.szn_label,
                    tsc.szn_config
                FROM 
                    tournaments tour
                    JOIN tournament_szn_config tsc ON tour.id = tsc.tournament_id
                    JOIN seasons sea ON sea.year_start = tsc.season_id
                WHERE 
                    tour.public_id = ?
                ${queryFilter}
            ),

            group_teams AS (
                SELECT 
                    tp.group_id,
                    json_group_array(
                        json_object(
                            'name', t.short_name
                        )
                    ) AS teams_json
                FROM 
                    tournament_participants tp
                    JOIN teams t ON t.id = tp.team_id
                GROUP BY tp.group_id
            ),

            match_events_grouped AS (
				SELECT 
					me.match_id,
					json_group_array(
						json_object(
							'event', et.display_name,
                            'team', t.name, 
							'player', pl.name,
							'player_shortname', pl.short_name,
							'time', CASE WHEN me.extra_time IS NOT NULL THEN format('%d+%d''', me.minute, me.extra_time) ELSE format('%d''', me.minute) END,
                            'detail', json(me.detail)
						)
					) AS events
				FROM match_events me
				JOIN event_types et ON et.slug = me.event_type
				JOIN players pl ON pl.id = me.player_id
                JOIN teams t ON t.id = me.team_id
				GROUP BY me.match_id
			),

            stage_matches AS (
                SELECT 
                    mat.stage_id,
                    mat.group_id,
                    json_group_array(
                        json_object(
                            'match_id', mat.public_id,
                            'match_number', mat.stage_match_number,
                            'group', tgr.name,
							'home_badge', CASE 
								WHEN home_t.is_national_team = 1 
                                    THEN co_h.iso_code
                                    ELSE NULL 
                                END,
                            'home_team', home_t.short_name,
                            'home_alt', mat.home_tba_label,
                            'home_score', mat.home_score,
                            'away_score', mat.away_score,
                            'home_extra', mat.home_extra_time,
                            'away_extra', mat.away_extra_time,
                            'home_pens', mat.home_penalties,
                            'away_pens', mat.away_penalties,
                            'away_team', away_t.short_name,
							'away_badge', CASE 
								WHEN home_t.is_national_team = 1 
                                    THEN co_a.iso_code
                                    ELSE NULL 
                                END,
                            'away_alt', mat.away_tba_label,
                            'matchdate', mat.matchdate,
							'events', json(coalesce(meg.events, '[]'))
                        )
                    ) AS matches_json
                FROM matches mat
				LEFT JOIN tournament_groups tgr ON tgr.id = mat.group_id
				LEFT JOIN teams home_t ON home_t.id = mat.home_team_id
				LEFT JOIN teams away_t ON away_t.id = mat.away_team_id
				LEFT JOIN countries co_h ON co_h.id = home_t.country_id
				LEFT JOIN countries co_a ON co_a.id = away_t.country_id
				LEFT JOIN match_events_grouped meg ON meg.match_id = mat.id
				GROUP BY mat.group_id, mat.stage_id
            ),

            stage_groups AS (    
                SELECT 
                    tgr.stage_id,
                    json_group_array(
                        json_object(
                            'name', tgr.name,
                            'team_count', tgr.teams_count,
                            'teams', json(COALESCE(gt.teams_json, '[]')),
                            'matches', json(COALESCE(sm.matches_json, '[]'))
                        )
                    ) AS groups_json
                FROM 
                    tournament_groups tgr
                    LEFT JOIN group_teams gt ON gt.group_id = tgr.id
                    LEFT JOIN stage_matches sm ON sm.group_id = tgr.id
                GROUP BY tgr.stage_id
            ),

            stage_objects AS (
                SELECT 
                    tst.config_id,
                    tst.stage_order,
                    json_object(
                        'name', tst.name,
                        'stage_order', tst.stage_order,
                        'stage_weight', tst.stage_weight,
                        'pts_per_win', tst.pts_win,
                        'pts_per_draw', tst.pts_draw,
                        'format', tst.format_type,
                        'previous_stage', prev_st.name,
                        'groups', CASE WHEN tst.format_type = 'groups' 
                                    THEN json(sg.groups_json) 
                                    ELSE NULL 
                                END,
                        'matches', json(COALESCE(sm_direct.matches_json, '[]'))
                    ) AS stage_json
                FROM 
                    tournament_stages tst
                    LEFT JOIN tournament_stages prev_st ON prev_st.id = tst.inherits_from_stage_id
                    LEFT JOIN stage_groups sg ON sg.stage_id = tst.id
                    LEFT JOIN stage_matches sm_direct ON sm_direct.stage_id = tst.id AND sm_direct.group_id IS NULL
                ORDER BY tst.stage_order 
            )

        SELECT 
            sb.season_id,
            sb.szn_label,
            sb.szn_config,
            json_group_array(json(so.stage_json)) AS stages
        FROM season_base sb
        LEFT JOIN (
            SELECT config_id, stage_json, stage_order
            FROM stage_objects 
        ) so ON so.config_id = sb.config_id
        GROUP BY sb.season_id, sb.szn_label 
        ORDER BY so.stage_order;
    `

    const result = await client.execute({
        sql: query,
        args: [id as string, filterVar]
    })

    try {
        const parsedRows = result.rows.map(row => {
            // 1. Keep your existing string parsing safe check
            const stages = typeof row.stages === 'string' ? JSON.parse(row.stages) : row.stages;
            const rules = typeof row.szn_config === 'string' ? JSON.parse(row.szn_config) : row.szn_config;

            // 2. Loop through every stage to process its groups/matches
            const updatedStages = stages?.map((stage: any) => {
                // If this stage doesn't have groups, skip calculation (e.g., Knockout stages)
                if (!stage.groups) return stage;

                const updatedGroups = stage.groups.map((group: any) => {
                    // Calculate the standings table array dynamically for THIS specific group
                    const standingsTable = buildStandings(group.matches || [], rules, stage.pts_per_win, stage.pts_per_draw);

                    return {
                        ...group,
                        standings: standingsTable
                    };
                });

                return {
                    ...stage,
                    groups: updatedGroups
                };
            });

            const szn_config = typeof row.szn_config === 'string' ? JSON.parse(row.szn_config) : []
            return {
                ...row,
                stages: updatedStages,
                szn_config: szn_config
            };
        });

        const performance = buildPerformanceStandings(parsedRows)
        const performanceArray = Object.entries(performance).map(([teamName, stats]) => {
            const TOTAL_STAGES = parsedRows[0].stages.length
            let rankTier = stats.best_stage

            if (stats.best_stage === TOTAL_STAGES) { 
                rankTier = stats.won_final ? stats.best_stage + 1 : stats.best_stage; // Winner becomes 8, Runner-up becomes 7
            } 
            // Check if the team reached the 3rd place match (stage_order 5 based on your image)
            else if (stats.best_stage === TOTAL_STAGES - 1) { 
                rankTier = stats.won_third_place ? stats.best_stage : stats.best_stage - 1; // 3rd place becomes 6, 4th place becomes 5
            }
            const TOURNAMENT_BASE = parsedRows[0].szn_config.prx_ranking_rules.tournament_base

            const consistencyModifier = stats.positive_streak > stats.negative_streak ? stats.positive_streak : -stats.negative_streak
            // const normalizedPerformance = stats.total_stage_weight > 0 ? + (stats.prx_performance / (stats.total_stage_weight)) : 100
            const normalizedPerformance = TOURNAMENT_BASE + stats.prx_performance + (rankTier * consistencyModifier)

            return {
                name: teamName,
                badge: stats.badge,
                points: stats.points,
                wins: stats.wins,
                draws: stats.draws,
                losses: stats.losses,
                gf: stats.gf,
                ga: stats.ga,
                gd: stats.gf - stats.ga,
                mp: stats.mp,
                totalPts: stats.totalPts,
                prx_performance: (normalizedPerformance).toFixed(2),
                placing: rankTier
            };
        });


        const finalSort = performanceArray.sort((a, b) => {
            if (b.placing !== a.placing) {
                return b.placing - a.placing
            }
            const a_totalPts = (a.points / a.totalPts) * 100
            const b_totalPts = (b.points  / b.totalPts) * 100

            if(b_totalPts !== a_totalPts){
                return b_totalPts - a_totalPts
            }
            
            if(b.points != a.points){
                return b.points - a.points
            }

            if(b.gd != a.gd){
                return b.gd - a.gd
            }

            return b.gf - a.gf
        })

        // 3. Send the fully computed payload with integrated standings tables
        res.json({
            seasonData: parsedRows[0],
            performances: finalSort
        });
    } catch (error) {
        res.status(500).json({ error: 'Error trying to fetch country data' })
    }
}

const buildPerformanceStandings = (data:any) => {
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