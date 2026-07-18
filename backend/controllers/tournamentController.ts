import { Request, Response } from 'express';
import { client } from '../lib/turso';

interface MatchInput {
    home_team: string;
    away_team: string;
    home_score: number | null;
    away_score: number | null;
    status: string; // "FINISHED", "SCHEDULED", etc.
}

interface TeamRow {
    team: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    goalDifference: number;
    points: number;
}

export function buildStandings(matches: MatchInput[]): TeamRow[] {
    const standingsMap: Record<string, TeamRow> = {};
    const initTeam = (teamName: string) => {
        if (!standingsMap[teamName]) {
            standingsMap[teamName] = {
                team: teamName, played: 0, won: 0, drawn: 0, lost: 0,
                goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0
            };
        }
    };

    // 1. Accumulate stats from finished matches
    for (const match of matches) {
        if ((match.status && match.status !== 'finished') || match.home_score === null || match.away_score === null) {
            continue;
        }

        initTeam(match.home_team);
        initTeam(match.away_team);

        const home = standingsMap[match.home_team];
        const away = standingsMap[match.away_team];

        home.played += 1;
        away.played += 1;
        home.goalsFor += match.home_score;
        home.goalsAgainst += match.away_score;
        away.goalsFor += match.away_score;
        away.goalsAgainst += match.home_score;

        if (match.home_score > match.away_score) {
            home.won += 1; home.points += 3;
            away.lost += 1;
        } else if (match.home_score < match.away_score) {
            away.won += 1; away.points += 3;
            home.lost += 1;
        } else {
            home.drawn += 1; home.points += 1;
            away.drawn += 1; away.points += 1;
        }
    }

    // 2. Convert map to array and compute Goal Differences
    const standingsArray = Object.values(standingsMap).map(row => ({
        ...row,
        goalDifference: row.goalsFor - row.goalsAgainst
    }));

    // 3. Sort rows by Points, then Goal Difference, then Goals Scored
    return standingsArray.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        return b.goalsFor - a.goalsFor;
    });
}

export const getTournamentSeasonData = async (req: Request, res: Response) => {
    const { id } = req.params
    const latestRequest = req.path.includes('latest');

    let queryFilter = ''
    let filterVar = null
    if (latestRequest) {
        queryFilter = `ORDER BY sea.year_start DESC LIMIT ?`
        filterVar = 1
    } else {
        queryFilter = `AND tsc.season_id = ? ORDER BY sea.year_start`
        filterVar = 2025
    }

    const query = `
        WITH 
            season_base AS (    
                SELECT 
                    tsc.id AS config_id, 
                    tsc.season_id, 
                    tsc.szn_label,
                    tsc.szn_rules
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
                    mat.group_id, -- Keep this here so you have a key to join against later
                    json_group_array(
                        json_object(
                            'match_id', mat.public_id,
                            'match_number', mat.stage_match_number,
                            'group', tgr.name,
                            'home_team', home_t.short_name,
                            'home_alt', mat.home_tba_label,
                            'home_score', mat.home_score,
                            'away_score', mat.away_score,
                            'home_extra', mat.home_extra_time,
                            'away_extra', mat.away_extra_time,
                            'home_pens', mat.home_penalties,
                            'away_pens', mat.away_penalties,
                            'away_team', away_t.short_name,
                            'away_alt', mat.away_tba_label,
                            'matchdate', mat.matchdate,
							'events', json(coalesce(meg.events, '[]'))
                        )
                    ) AS matches_json
                FROM matches mat
				LEFT JOIN tournament_groups tgr ON tgr.id = mat.group_id
				LEFT JOIN teams home_t ON home_t.id = mat.home_team_id
				LEFT JOIN teams away_t ON away_t.id = mat.away_team_id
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
                        'pts_per_win', tst.pts_win,
                        'pts_per_draw', tst.pts_draw,
                        'format', tst.format_type,
                        'previous_stage', prev_st.name,
                        'groups', CASE WHEN tst.format_type = 'groups' 
                                    THEN json(sg.groups_json) 
                                    ELSE NULL 
                                END,
                        'matches', json(CASE 
                            WHEN sg.groups_json IS NULL THEN COALESCE(sm_direct.matches_json, '[]')
                            ELSE '[]' 
                        END)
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
            sb.szn_rules,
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

            // 2. Loop through every stage to process its groups/matches
            const updatedStages = stages?.map((stage: any) => {
                // If this stage doesn't have groups, skip calculation (e.g., Knockout stages)
                if (!stage.groups) return stage;

                const updatedGroups = stage.groups.map((group: any) => {
                    // Calculate the standings table array dynamically for THIS specific group
                    const standingsTable = buildStandings(group.matches || []);

                    return {
                        ...group,
                        standings: standingsTable // Inject the clean table alongside your matches array!
                    };
                });

                return {
                    ...stage,
                    groups: updatedGroups
                };
            });

            const szn_rules = typeof row.szn_rules === 'string' ? JSON.parse(row.szn_rules) : []
            return {
                ...row,
                stages: updatedStages,
                szn_rules: szn_rules
            };
        });

        // 3. Send the fully computed payload with integrated standings tables
        res.json(parsedRows);
    } catch (error) {
        res.status(500).json({ error: 'Error trying to fetch country data' })
    }
}