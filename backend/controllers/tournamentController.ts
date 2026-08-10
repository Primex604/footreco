import { Request, Response } from 'express';
import { client } from '../lib/turso';
import { buildPerformanceStandings, buildProgressionArray, buildStandings } from './tournamentUtils';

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

            stage_progression AS (
                SELECT
                    tsp.stage_id,
                    json_group_array(
                        json_object(
                            'start', tsp.start_rank,
                            'end', tsp.end_rank,
                            'class', tsp.target_label_class
                        )
                    ) AS stage_progression
                FROM 
                    tournament_stage_progression tsp
                    LEFT JOIN tournament_stages tst ON tst.id = tsp.stage_id
                GROUP BY tsp.stage_id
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
                        'matches', json(COALESCE(sm_direct.matches_json, '[]')),
                        'tiebreakers', tst.tiebreakers,
                        'progression', json(COALESCE(sp.stage_progression, '[]'))
                    ) AS stage_json
                FROM 
                    tournament_stages tst
                    LEFT JOIN tournament_stages prev_st ON prev_st.id = tst.inherits_from_stage_id
                    LEFT JOIN stage_groups sg ON sg.stage_id = tst.id
                    LEFT JOIN stage_matches sm_direct ON sm_direct.stage_id = tst.id AND sm_direct.group_id IS NULL
                    LEFT JOIN stage_progression sp ON sp.stage_id = tst.id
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
            const stages = typeof row.stages === 'string' ? JSON.parse(row.stages) : row.stages;

            // 2. Loop through every stage to process its groups/matches
            const updatedStages = stages?.map((stage: any) => {
                // If this stage doesn't have groups, skip calculation (e.g., Knockout stages)
                const {progression, stage_weight, pts_per_draw, pts_per_win, stage_order, tiebreakers, ...displayData} = stage

                if (!stage.groups) return displayData;

                const progressionData = typeof stage.progression === 'string' ? JSON.parse(stage.progression) : stage.progression;
                const stageProgression = buildProgressionArray(progressionData) 

                const updatedGroups = stage.groups.map((group: any) => {
                    // Calculate the standings table array dynamically for THIS specific group
                    const standingsTable = buildStandings(group.matches || [], JSON.parse(tiebreakers), stage.pts_per_win, stage.pts_per_draw, stageProgression);

                    return {
                        ...group,
                        standings: standingsTable
                    };
                });

                return {
                    ...displayData,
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