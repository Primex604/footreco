import { Request, Response } from 'express';
import { client } from '../lib/turso';
import { buildPerformanceStandings, buildProgressionArray, buildStandings } from './tournamentUtils';

export const fetchTournamentByName = async (req: Request, res: Response) => {
    const { name } = req.params

    if(!name) {
        res.status(400).json({error: 'Missing Tournament name parameter'})
        return;
    }

    const query = `
        SELECT 
            public_id as id,
            name,
            CASE WHEN is_defunct = 1 THEN 'inactive' ELSE 'active' END AS status
        FROM tournaments
        WHERE LOWER(name) = ?1
    `

    try {
        const result = await client.execute({
            sql: query,
            args: [name as string]
        })

        res.json(result.rows)
    } catch (error) {
        console.error('Error fetching tournament data:', error);
        res.status(500).json({ error: 'Error trying to fetch tournament data' })
    }
}

export const getSeasons = async (req: Request, res: Response) => {
    const { id } = req.params

    if(!id){
        res.status(400).json({ error: 'Missing tournament ID parameter'});
        return;
    }

    try {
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
        
        res.json(result.rows)
    } catch (error) {
        console.error('Error fetching season data:', error);
        res.status(500).json({ error: 'Error trying to fetch season data' })
    }
}

const mostCommonMatches = async(tournamentId: string | number, stageFilter: string = 'none') => {
    const filters: any = {
        "none": '',
        "groups": `AND tst.format_type = 'groups'`, 
        "knockouts": `AND tst.format_type = 'knockout'`, 
        "finals": `AND tst.format_type = 'knockout' AND tst.name = 'Final'`, 
        "semifinals": `AND tst.format_type = 'knockout' AND tst.name = 'Semi-finals'`, 
        "quarterfinals": `AND tst.format_type = 'knockout' AND tst.name = 'Quarter-finals'`, 
        "R16": `AND tst.format_type = 'knockout' AND tst.name = 'Round of 16'`, 
    }

    const filter = filters[stageFilter] || ''

    const query = `
        WITH 
            RECURSIVE successors AS (
            SELECT 
                defunct_team_id AS original_team_id,
                successor_team_id AS current_team_id
            FROM team_successors

            UNION ALL

            SELECT 
                us.original_team_id,
                cs.successor_team_id
            FROM successors us
            JOIN team_successors cs ON us.current_team_id = cs.defunct_team_id
        ),
        successor_map AS (
            SELECT original_team_id, current_team_id AS final_successor_team_id
            FROM successors t
            WHERE NOT EXISTS (
                SELECT 1 FROM team_successors WHERE defunct_team_id = t.current_team_id
            )
            GROUP BY original_team_id, current_team_id
        ),
        pairs AS (
            SELECT
                CASE 
                    WHEN
                        coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) 
                        THEN coalesce(home_suc.id, m.home_team_id) 
                        ELSE coalesce(away_suc.id, m.away_team_id)
                    END AS team_a, 
                CASE 
                    WHEN
                        coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) 
                        THEN coalesce(home_suc.id, m.home_team_id) 
                        ELSE coalesce(away_suc.id, m.away_team_id)
                    END AS team_b,
                count(*) AS total_matches
            FROM matches m
                JOIN tournament_stages tst ON tst.id = m.stage_id
                JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
                JOIN tournaments t ON t.id = tsc.tournament_id
                LEFT JOIN successor_map smh ON smh.original_team_id = m.home_team_id
                LEFT JOIN successor_map sma ON sma.original_team_id = m.away_team_id
                LEFT JOIN teams home_suc ON home_suc.id = smh.final_successor_team_id
                LEFT JOIN teams away_suc ON away_suc.id = sma.final_successor_team_id
            WHERE t.public_id = ?1 
                ?2
            GROUP BY 
                CASE WHEN coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) THEN coalesce(home_suc.id, m.home_team_id) ELSE coalesce(away_suc.id, m.away_team_id) END,
                CASE WHEN coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) THEN coalesce(home_suc.id, m.home_team_id) ELSE coalesce(away_suc.id, m.away_team_id) END
            ORDER BY total_matches DESC
        )

        SELECT
            tm_a.short_name,
            tm_b.short_name,
            pa.total_matches
        FROM pairs pa
            JOIN teams tm_a ON tm_a.id = pa.team_a
            JOIN teams tm_b ON tm_b.id = pa.team_b
    `
    const result = await client.execute({
        sql: query,
        args: [tournamentId, filter]
    })

    return result.rows
}

const podiumFinishes = async(tournamentId: string | number) => {
    const query = `
        WITH
            RECURSIVE successors AS (
                SELECT 
                    defunct_team_id AS original_team_id,
                    successor_team_id AS current_team_id
                FROM team_successors

                UNION ALL

                SELECT 
                    us.original_team_id,
                    cs.successor_team_id
                FROM successors us
                JOIN team_successors cs ON us.current_team_id = cs.defunct_team_id
            ),
            successor_map AS (
                SELECT original_team_id, current_team_id AS final_successor_team_id
                FROM successors t
                WHERE NOT EXISTS (
                    SELECT 1 FROM team_successors WHERE defunct_team_id = t.current_team_id
                )
                GROUP BY original_team_id, current_team_id
            )

        SELECT
            coalesce(suc.short_name, tms.short_name) AS team,
            COUNT(*) FILTER (WHERE placing = 1) AS first_places,
            COUNT(*) FILTER (WHERE placing = 2) AS second_places,
            COUNT(*) FILTER (WHERE placing = 3) AS third_places,
            COUNT(*) FILTER (WHERE placing = 4) AS fourth_places
        FROM tournament_participants tp
            JOIN tournament_szn_config tsc ON tsc.id = tp.config_id
            JOIN tournaments t ON t.id = tsc.tournament_id
            JOIN teams tms ON tms.id = tp.team_id
            LEFT JOIN successor_map sm ON sm.original_team_id = tms.id
            LEFT JOIN teams suc ON suc.id = sm.final_successor_team_id
        WHERE t.public_id = ?1 AND tp.placing <= 4
        GROUP BY coalesce(suc.short_name, tms.short_name)
        ORDER BY first_places DESC, second_places DESC, third_places DESC, fourth_places DESC
    `

    const result = await client.execute({
        sql: query,
        args: [tournamentId]
    })

    return result.rows
}

const getAllTimeTable = async(tournamentId: string | number) => {
    const query = `
        WITH
            RECURSIVE successors AS (
                SELECT 
                    defunct_team_id AS original_team_id,
                    successor_team_id AS current_team_id
                FROM team_successors

                UNION ALL

                SELECT 
                    us.original_team_id,
                    cs.successor_team_id
                FROM successors us
                JOIN team_successors cs ON us.current_team_id = cs.defunct_team_id
            ),
            successor_map AS (
                SELECT original_team_id, current_team_id AS final_successor_team_id
                FROM successors t
                WHERE NOT EXISTS (
                    SELECT 1 FROM team_successors WHERE defunct_team_id = t.current_team_id
                )
                GROUP BY original_team_id, current_team_id
            ),
            team_stats AS (
                SELECT
                    tms.id,
                    (CASE 
                        WHEN tms.is_national_team = 1 THEN co.iso_code ELSE NULL
                    END) AS badge,
                    tms.short_name AS team,
                    CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS win,
                    CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
                    CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS loss,
                    CASE 
                        WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN tst.pts_win
                        WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
                        ELSE 0
                    END AS points,
                    CASE 
                        WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 3
                        WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1
                        ELSE 0
                    END AS fixed_points,
                    m.home_score AS goalsFor,
                    m.away_score AS goalsAg,
                    m.home_extra_time AS goalsForExtra,
                    m.away_extra_time AS goalsAgExtra
                FROM
                    matches m
                    JOIN tournament_stages tst ON tst.id = m.stage_id
                    JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
                    JOIN tournaments t ON t.id = tsc.tournament_id
                    JOIN teams tms ON tms.id = m.home_team_id
                    JOIN countries co ON co.id = tms.country_id
                WHERE t.public_id = ?1
                
                UNION ALL
                
                SELECT
                    tms.id,
                    (CASE 
                        WHEN tms.is_national_team = 1 THEN co.iso_code ELSE NULL
                    END) AS badge,
                    tms.short_name as team,
                    CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS win,
                    CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
                    CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS loss,
                    CASE 
                        WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN tst.pts_win
                        WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
                        ELSE 0
                    END AS points,
                    CASE 
                        WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 3
                        WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1
                        ELSE 0
                    END AS fixed_points,
                    m.away_score AS goalsFor,
                    m.home_score AS goalsAg,
                    m.away_extra_time AS goalsForExtra,
                    m.home_extra_time AS goalsAgExtra
                FROM
                    matches m
                    JOIN tournament_stages tst ON tst.id = m.stage_id
                    JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
                    JOIN tournaments t ON t.id = tsc.tournament_id
                    JOIN teams tms ON tms.id = m.away_team_id
                    JOIN countries co ON co.id = tms.country_id
                WHERE t.public_id = ?1
            )
        SELECT 
            coalesce(suc.short_name, ts.team) AS team,
            ts.badge,
            COUNT(*) AS matches_played,
            SUM(ts.win) AS total_wins,
            SUM(ts.draw) AS total_draws,
            SUM(ts.loss) AS total_losses,
            SUM(ts.points) AS total_points,
            SUM(ts.fixed_points) AS total_fixed_points,
            SUM(ts.goalsFor) AS goals_for,
            SUM(ts.goalsAg) AS goals_against,
            SUM(ts.goalsForExtra) AS goals_for_extratime,
            SUM(ts.goalsAgExtra) AS goals_against_extratime
        FROM team_stats ts
            LEFT JOIN successor_map tms ON tms.original_team_id = ts.id
            LEFT JOIN teams suc ON suc.id = tms.final_successor_team_id
        GROUP BY coalesce(suc.short_name, ts.team)
        ORDER BY total_points DESC, total_wins DESC;
    `
    
    const result = await client.execute({
        sql: query,
        args: [tournamentId]
    })

    return result.rows
}

export const getTournamentSeasons = async (req: Request, res: Response) => {
    const { id } = req.params

    if(!id){
        res.status(400).json({ error: 'Missing tournament ID parameter'});
        return;
    }

    try {
        const query = `
            WITH sorted_participants AS (
                SELECT
                    tsc.id AS config_id,
                    tsc.season_id,
                    t.short_name,
                    tp.placing,
                    s.year_start,
                    (CASE 
                        WHEN t.is_national_team = 1 THEN co.iso_code ELSE NULL
                    END) AS badge
                FROM
                    tournament_participants tp
                    JOIN tournament_szn_config tsc ON tsc.id = tp.config_id
                    JOIN teams t ON t.id = tp.team_id
                    JOIN seasons s ON s.year_start = tsc.season_id
                    JOIN countries co ON co.id = t.country_id
                ORDER BY tp.placing ASC  
            ),

            
			host_countries AS (
				SELECT
					th.season_id,
					json_group_array(
						json_object(
							'host', co.name,
							'host_iso', co.iso_code
						)
					) AS host_data
				FROM
					countries co
					JOIN tournament_hosts th ON th.host_country_id = co.id
					JOIN tournament_szn_config tsc ON tsc.id = th.season_id
				GROUP BY th.season_id
			),

            season_assets AS (
				SELECT
					tsc.id as season_id,
                    json_group_array(
                        json_object(
                            'asset_id', ast.cloudinary_p_id,
                            'alt_text', ast.alt_text
                        )
                    ) AS szn_assets
				FROM
					assets ast 
					JOIN entity_badges enb ON enb.asset_id = ast.id
					JOIN tournament_szn_config tsc ON tsc.id = enb.entity_id AND enb.entity_type = 'season'
                GROUP BY season_id
			),

            participants_json AS (
                SELECT
                    config_id,
                    json_group_array(
                        json_object(
                            'team', short_name,
                            'placing', placing,
                            'season', year_start,
							'badge', badge
                        )
                    ) AS szn_participants
                FROM
                    sorted_participants
                GROUP BY season_id 
            )
            SELECT 
                s.year_start,
                tsc.szn_label,
				sas.szn_assets,
                json(coalesce(p.szn_participants, '[]')) AS participants,
				json(coalesce(hc.host_data, '[]')) AS hosts
            FROM seasons s
                JOIN tournament_szn_config tsc ON tsc.season_id = s.year_start
                JOIN tournaments t ON t.id = tsc.tournament_id
                JOIN participants_json p ON p.config_id = tsc.id
				JOIN host_countries hc ON hc.season_id = tsc.id
				LEFT JOIN season_assets sas ON sas.season_id = tsc.id
            WHERE t.public_id = ?1
            GROUP BY s.year_start
            ORDER BY s.year_start DESC;
        `
        const result = await client.execute({
            sql: query,
            args: [id as string]
        })

        const allTimeTable = await getAllTimeTable(id as string)

        const parsedRows = result.rows.map(row => {
            const participants = typeof row.participants === 'string' ? JSON.parse(row.participants) : row.participants;
            const hosts = typeof row.hosts === 'string' ? JSON.parse(row.hosts) : row.hosts;
            const assets = typeof row.szn_assets === 'string' ? JSON.parse(row.szn_assets) : row.szn_assets;

            return {
                ...row,
                participants: participants,
                hosts: hosts,
                szn_assets: assets
            };
        });
        
        res.json({editions: parsedRows, performances: allTimeTable})
    } catch (error) {
        console.error('Error fetching season data:', error);
        res.status(500).json({ error: 'Error trying to fetch tournament data' })
    }
}

export const getTournamentSeasonData = async (req: Request, res: Response) => {
    const { id } = req.params
    const { season } = req.body
    const latestRequest = req.path.includes('latest');

    let targetSeason = season as string
    if(!season || latestRequest){
        const fallbackSeason = await client.execute({
            sql: `SELECT year_start FROM seasons ORDER BY year_start DESC LIMIT 1`,
            args: []
        })

        if(fallbackSeason.rows.length > 0){
            targetSeason = fallbackSeason.rows[0].year_start as string
        } else {
            throw new Error('No seasons found for this tournament')
        }
    }

    const query = `
        WITH 
            season_base AS (    
                SELECT 
                    tsc.id AS config_id, 
                    tsc.season_id, 
                    tsc.szn_label,
                    tsc.szn_config,
					ats.cloudinary_p_id AS season_logo
                FROM 
                    tournaments tour
                    JOIN tournament_szn_config tsc ON tour.id = tsc.tournament_id
                    JOIN seasons sea ON sea.year_start = tsc.season_id
					LEFT JOIN entity_badges eb ON eb.entity_id = tsc.id AND eb.entity_type = 'season'
					LEFT JOIN assets ats ON ats.id = eb.asset_id
                WHERE 
                    tour.public_id = :tournamentId
                    AND tsc.season_id = ?2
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
				FROM 
                    match_events me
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
                            'venue', ven.name,
                            'venue_city', ven.city,
                            'venue_country', co.name,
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
								WHEN away_t.is_national_team = 1 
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
                    LEFT JOIN tournament_stages tst ON tst.id = mat.stage_id
                    LEFT JOIN season_base sb ON sb.config_id = tst.config_id
                    LEFT JOIN venues ven ON ven.id = mat.venue_id
                    LEFT JOIN countries co ON co.id = ven.country_id
				WHERE sb.season_id = ?2
				GROUP BY mat.group_id, mat.stage_id
            ),

            tournament_venues AS (
				SELECT 
					json_group_array(
						json_object(
							'name', v.name,
                            'city', v.city,
							'latitude', v.latitude,
							'longitude', v.longitude
						)
					) AS venues_json
				FROM (
					SELECT DISTINCT mat.venue_id 
					FROM matches mat
					LEFT JOIN tournament_stages tst ON tst.id = mat.stage_id
					LEFT JOIN season_base sb ON sb.config_id = tst.config_id
					WHERE sb.season_id = ?2 AND mat.venue_id IS NOT NULL
				) unique_vids
				JOIN venues v ON v.id = unique_vids.venue_id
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
					LEFT JOIN tournament_stages tst ON tst.id = sm.stage_id
					LEFT JOIN season_base sb ON sb.config_id = tst.config_id
				WHERE sb.season_id = ?2
                GROUP BY tgr.stage_id
            ),

            stage_progression AS (
                SELECT
                    tsp.stage_id,
                    json_group_array(
                        json_object(
                            'start', tsp.start_rank,
                            'end', tsp.end_rank,
                            'target', tsp.target_label,
                            'class', tsp.target_label_class
                        )
                    ) AS stage_progression
                FROM 
                    tournament_stage_progression tsp
                    LEFT JOIN tournament_stages tst ON tst.id = tsp.stage_id
					LEFT JOIN season_base sb ON sb.config_id = tst.config_id
				WHERE sb.season_id = ?2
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
			sb.season_logo,
            json_group_array(json(so.stage_json)) AS stages,
            json(COALESCE((SELECT venues_json FROM tournament_venues), '[]')) AS venues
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
        args: [id as string, targetSeason]
    })

    try {
        const parsedRows = result.rows.map(row => {
            const stages = typeof row.stages === 'string' ? JSON.parse(row.stages) : row.stages;
            const venues = typeof row.venues === 'string' ? JSON.parse(row.venues) : row.venues;

            // 2. Loop through every stage to process its groups/matches
            const updatedStages = stages?.map((stage: any) => {
                // If this stage doesn't have groups, skip calculation (e.g., Knockout stages)
                const {progression, tiebreakers, ...displayData} = stage

                if (!stage.groups) return displayData;

                const progressionData = typeof stage.progression === 'string' ? JSON.parse(stage.progression) : stage.progression;
                const tiebreakerData = typeof stage.tiebreakers === 'string' ? JSON.parse(stage.tiebreakers) : stage.tiebreakers;
                const stageProgression = buildProgressionArray(progressionData) 

                const updatedGroups = stage.groups.map((group: any) => {
                    // Calculate the standings table array dynamically for THIS specific group
                    const standingsTable = buildStandings(group.matches || [], tiebreakerData, stage.pts_per_win, stage.pts_per_draw, stageProgression);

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
                venues: venues,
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
        console.log(error)
        res.status(500).json({ error: 'Error trying to fetch country data' })
    }
}

/*

WITH RECURSIVE ultimate_successors AS (
    -- 1. Base case: Map historical country IDs to immediate successor country IDs
    SELECT 
        defunct_country_id AS original_country_id,
        successor_country_id AS current_country_id
    FROM country_successors

    UNION ALL

    -- 2. Recursive step: Trace consecutive country transitions down the chain
    SELECT 
        us.original_country_id,
        cs.successor_country_id
    FROM ultimate_successors us
    JOIN country_successors cs ON us.current_country_id = cs.defunct_country_id
),
final_country_mappings AS (
    -- 3. Isolate the terminal modern country ID for each defunct country
    SELECT original_country_id, current_country_id AS final_successor_country_id
    FROM ultimate_successors t
    WHERE NOT EXISTS (
        SELECT 1 FROM country_successors WHERE defunct_country_id = t.current_country_id
    )
    GROUP BY original_country_id, current_country_id
),
unified_team_mapping AS (
    -- 4. Map match team IDs to their ultimate team ID destination by routing through country_id
    SELECT 
        t_orig.id AS original_team_id,
        COALESCE(t_succ.id, t_orig.id) AS final_team_id
    FROM teams t_orig
    LEFT JOIN final_country_mappings fcm ON t_orig.country_id = fcm.original_country_id
    LEFT JOIN teams t_succ ON fcm.final_successor_country_id = t_succ.country_id
)
, team_stats AS (
    -- 5. Extract Home metrics using the structural country-to-team mapping matrix
    SELECT
        hm.final_team_id AS resolved_team_id,
        CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS win,
        CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
        CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS loss,
        CASE 
            WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN tst.pts_win
            WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
            ELSE 0
        END AS points
    FROM
        matches m
        JOIN tournament_stages tst ON tst.id = m.stage_id
        JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
        JOIN tournaments t ON t.id = tsc.tournament_id
        JOIN unified_team_mapping hm ON m.home_team_id = hm.original_team_id
    WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
    
    UNION ALL
    
    -- 6. Extract Away metrics using the structural country-to-team mapping matrix
    SELECT
        am.final_team_id AS resolved_team_id,
        CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS win,
        CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
        CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS loss,
        CASE 
            WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN tst.pts_win
            WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
            ELSE 0
        END AS points
    FROM
        matches m
        JOIN tournament_stages tst ON tst.id = m.stage_id
        JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
        JOIN tournaments t ON t.id = tsc.tournament_id
        JOIN unified_team_mapping am ON m.away_team_id = am.original_team_id
    WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
),
aggregated_stats AS (
    -- 7. Group strictly by the correct, consolidated team IDs
    SELECT 
        resolved_team_id,
        COUNT(*) AS matches_played,
        SUM(win) AS total_wins,
        SUM(draw) AS total_draws,
        SUM(loss) AS total_losses,
        SUM(points) AS total_points
    FROM team_stats
    GROUP BY resolved_team_id
)
-- 8. Final presentation layer to pair the clean modern team names with the merged stats
SELECT 
    tms.short_name AS team,
    a.matches_played,
    a.total_wins,
    a.total_draws,
    a.total_losses,
    a.total_points
FROM aggregated_stats a
JOIN teams tms ON tms.id = a.resolved_team_id
ORDER BY a.total_points DESC, a.total_wins DESC;

-------------------


WITH team_stats AS (
	SELECT
		tms.id,
		tms.short_name as team,
		CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS win,
		CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
		CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS loss,
		CASE 
			WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN tst.pts_win
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
			ELSE 0
		END AS points,
		CASE 
			WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 3
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1
			ELSE 0
		END AS fixed_points
	FROM
		matches m
		JOIN tournament_stages tst ON tst.id = m.stage_id
		JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
		JOIN tournaments t ON t.id = tsc.tournament_id
		JOIN teams tms ON tms.id = m.home_team_id
	WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
	
	UNION ALL
	
	SELECT
		tms.id,
		tms.short_name as team,
		CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS win,
		CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
		CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS loss,
		CASE 
			WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN tst.pts_win
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
			ELSE 0
		END AS points,
		CASE 
			WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 3
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1
			ELSE 0
		END AS fixed_points
	FROM
		matches m
		JOIN tournament_stages tst ON tst.id = m.stage_id
		JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
		JOIN tournaments t ON t.id = tsc.tournament_id
		JOIN teams tms ON tms.id = m.away_team_id
	WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
)
SELECT 
	ts.team,
	suc.short_name as succesor,
    coalesce(suc.short_name, ts.team),
    COUNT(*) AS matches_played,
    SUM(ts.win) AS total_wins,
    SUM(ts.draw) AS total_draws,
    SUM(ts.loss) AS total_losses,
    SUM(ts.points) AS total_points,
    SUM(ts.fixed_points) AS total_fixed_points
FROM team_stats ts
	LEFT JOIN team_successors tms ON tms.defunct_team_id = ts.id
	LEFT JOIN teams suc ON suc.id = tms.successor_team_id
GROUP BY coalesce(suc.short_name, ts.team)
ORDER BY total_points DESC, total_wins DESC;


------------------




WITH team_stats AS (
	SELECT
		tms.short_name as team,
		CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS win,
		CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
		CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS loss,
		CASE 
			WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN tst.pts_win
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
			ELSE 0
		END AS points
	FROM
		matches m
		JOIN tournament_stages tst ON tst.id = m.stage_id
		JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
		JOIN tournaments t ON t.id = tsc.tournament_id
		JOIN teams tms ON tms.id = m.home_team_id
	WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
	
	UNION ALL
	
	SELECT
		tms.short_name as team,
		CASE WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN 1 ELSE 0 END AS win,
		CASE WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN 1 ELSE 0 END AS draw,
		CASE WHEN ((home_score > away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time > away_extra_time)) THEN 1 ELSE 0 END AS loss,
		CASE 
			WHEN ((home_score < away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time < away_extra_time)) THEN tst.pts_win
			WHEN ((home_score = away_score AND home_extra_time IS NULL) OR (home_extra_time IS NOT NULL AND home_extra_time = away_extra_time)) THEN tst.pts_draw
			ELSE 0
		END AS points
	FROM
		matches m
		JOIN tournament_stages tst ON tst.id = m.stage_id
		JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
		JOIN tournaments t ON t.id = tsc.tournament_id
		JOIN teams tms ON tms.id = m.away_team_id
	WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'
)
SELECT 
    team,
    COUNT(*) AS matches_played,
    SUM(win) AS total_wins,
    SUM(draw) AS total_draws,
    SUM(loss) AS total_losses,
    SUM(points) AS total_points
FROM team_stats
GROUP BY team
ORDER BY total_points DESC, total_wins DESC;












WITH 
	RECURSIVE successors AS (
		SELECT 
			defunct_team_id AS original_team_id,
			successor_team_id AS current_team_id
		FROM team_successors

		UNION ALL

		SELECT 
			us.original_team_id,
			cs.successor_team_id
		FROM successors us
		JOIN team_successors cs ON us.current_team_id = cs.defunct_team_id
	),
	successor_map AS (
		SELECT original_team_id, current_team_id AS final_successor_team_id
		FROM successors t
		WHERE NOT EXISTS (
			SELECT 1 FROM team_successors WHERE defunct_team_id = t.current_team_id
		)
		GROUP BY original_team_id, current_team_id
	),
	pairs AS (
		SELECT
			CASE 
				WHEN
					coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) 
					THEN coalesce(home_suc.id, m.home_team_id) 
					ELSE coalesce(away_suc.id, m.away_team_id)
				END AS team_a, 
			CASE 
				WHEN
					coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) 
					THEN coalesce(home_suc.id, m.home_team_id) 
					ELSE coalesce(away_suc.id, m.away_team_id)
				END AS team_b,
			tsc.szn_label,
			CASE WHEN coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) THEN coalesce(home_og.short_name, home_t.short_name) ELSE coalesce(away_og.short_name, away_t.short_name) END AS home_matchname,
			CASE WHEN coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) THEN coalesce(home_og.short_name, home_t.short_name) ELSE coalesce(away_og.short_name, away_t.short_name) END AS away_matchname,
			
			CASE WHEN coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) THEN m.home_score ELSE m.away_score END AS team_a_score,
			CASE WHEN coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) THEN m.home_score ELSE m.away_score END AS team_b_score,
			CASE WHEN coalesce(home_suc.id, m.home_team_id) < coalesce(away_suc.id, m.away_team_id) THEN m.home_extra_time ELSE m.away_extra_time END AS team_a_score_ex,
			CASE WHEN coalesce(home_suc.id, m.home_team_id) > coalesce(away_suc.id, m.away_team_id) THEN m.home_extra_time ELSE m.away_extra_time END AS team_b_score_ex
		FROM matches m
			JOIN tournament_stages tst ON tst.id = m.stage_id
			JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
			JOIN tournaments t ON t.id = tsc.tournament_id
			LEFT JOIN successor_map smh ON smh.original_team_id = m.home_team_id
			LEFT JOIN successor_map sma ON sma.original_team_id = m.away_team_id
			LEFT JOIN teams home_t ON home_t.id = m.home_team_id
			LEFT JOIN teams away_t ON away_t.id = m.away_team_id 
			LEFT JOIN teams home_og ON home_og.id = smh.original_team_id 
			LEFT JOIN teams away_og ON away_og.id = sma.original_team_id 
			LEFT JOIN teams home_suc ON home_suc.id = smh.final_successor_team_id
			LEFT JOIN teams away_suc ON away_suc.id = sma.final_successor_team_id
		WHERE t.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01' 
	),
	grouped_pairs AS (
		SELECT
			pa.team_a,
			(CASE 
				WHEN tm_a.is_national_team = 1 THEN co_a.iso_code ELSE NULL
			END) AS badge_a,
			pa.team_b,
			(CASE 
				WHEN tm_b.is_national_team = 1 THEN co_b.iso_code ELSE NULL
			END) AS badge_b,
			json_group_array(
				json_object(
					'edition', pa.szn_label,
					'team_a', pa.home_matchname,
					'team_b', pa.away_matchname,
					'team_a_score', pa.team_a_score,
					'team_b_score', pa.team_b_score, 
					'team_a_extratime', pa.team_a_score_ex,
					'team_b_extratime', pa.team_b_score_ex
				)
			) as matches,
			count(*) AS total_matches
		FROM pairs pa
			JOIN teams tm_a ON tm_a.id = pa.team_a
			JOIN teams tm_b ON tm_b.id = pa.team_b
			JOIN countries co_a ON co_a.id = tm_a.country_id
			JOIN countries co_b ON co_b.id = tm_b.country_id
		GROUP BY 
 			CASE WHEN team_a < team_b THEN team_a ELSE team_b END,
 			CASE WHEN team_a > team_b THEN team_a ELSE team_b END
		ORDER BY total_matches DESC	
	)
	
SELECT
	tm_a.short_name AS team_a,
	tm_b.short_name AS team_b,
	gp.badge_a,
	gp.badge_b,
	gp.total_matches,
	gp.matches
FROM grouped_pairs gp
	JOIN teams tm_a ON tm_a.id = gp.team_a
	JOIN teams tm_b ON tm_b.id = gp.team_b
LIMIT 10
 */