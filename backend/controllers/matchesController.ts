import { Request, Response } from "express";
import { client } from '../lib/turso';

export const getCurrentDayMatches = async (req: Request, res: Response) => {
    const {startLocalStr, endLocalStr} = req.body

    const query = `
        SELECT 
            tsc.szn_label,
            json_group_array(json_object(
                'home_team', home_t.short_name,
                'away_team', away_t.short_name,
                'matchdate', mat.matchdate,
                'match_number', mat.stage_match_number,
                'home_score', mat.home_score,
                'away_score', mat.away_score,
                'home_extra', mat.home_extra_time,
                'away_extra', mat.away_extra_time,
                'home_pens', mat.home_penalties,
                'away_pens', mat.away_penalties,
                'match_status', mat.match_status,
                'match_end_', mat.match_end,
                'home_logo', CASE WHEN home_t.is_national_team = 1 THEN co_h.iso_code ELSE NULL END,
                'away_logo', CASE WHEN away_t.is_national_team = 1 THEN co_a.iso_code ELSE NULL END
            )) AS matchday_data
        FROM matches mat
            LEFT JOIN teams home_t ON home_t.id = mat.home_team_id
            LEFT JOIN teams away_t ON away_t.id = mat.away_team_id
            LEFT JOIN tournament_stages tst ON tst.id = mat.stage_id
            LEFT JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
            LEFT JOIN countries co_h ON co_h.id = home_t.country_id
            LEFT JOIN countries co_a ON co_a.id = away_t.country_id
        WHERE 
            mat.matchdate >= ?
            AND mat.matchdate <= ?
        GROUP BY tsc.szn_label;
    `

    const result = await client.execute({
        sql: query,
        args: [startLocalStr, endLocalStr]
    });

    try {
        const formattedData = result.rows.map(row => ({
            ...row,
            matchday_data: typeof row.matchday_data === 'string' ? JSON.parse(row.matchday_data) : []
        }))
        res.json(formattedData)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch today matches'})
    }
}

const fetchMatchHistory = async (tournamentId: number, homeId: number, awayId: number, matchdate: string) => {
    const dateFilter = matchdate ? `AND mat.matchdate < ?4` : ''

    const query = `
        SELECT 
            tsc.szn_label AS tournament,
            tst.name AS stage,
            mat.matchdate,
            home_t.short_name AS home_team,
            away_t.short_name AS away_team,
            mat.home_score,
            mat.away_score,
            mat.home_extra_time,
            mat.away_extra_time,
            mat.home_penalties,
            mat.away_penalties
        FROM matches mat
        JOIN tournament_stages tst ON tst.id = mat.stage_id
        JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
        JOIN teams home_t ON home_t.id = mat.home_team_id
        JOIN teams away_t ON away_t.id = mat.away_team_id
        JOIN tournaments tt ON tt.id = tsc.tournament_id
        WHERE tt.id = ?1 AND (
            (mat.home_team_id = ?2 AND mat.away_team_id = ?3)
            OR
            (mat.home_team_id = ?3 AND mat.away_team_id = ?2)
        )
        ${dateFilter}
        ORDER BY mat.matchdate
    `
    
    const result = await client.execute({
        sql: query,
        args: [tournamentId, homeId, awayId, matchdate]
    })

    return result.rows
}

export const matchHistory = async (req: Request, res: Response) => {
    const {tournamentId, home_team_id, away_team_id, matchdate} = req.body

    try {
        const data = await fetchMatchHistory(tournamentId, home_team_id, away_team_id, matchdate)

        res.json(data)
    } catch (error) {
        console.error('Error fetching match history: ', error)
        res.status(500).json({error: 'Error trying to get match history'})
    }
}

export const getMatchdetail = async (req: Request, res: Response) => {
    const { id } = req.params

    if(!id){
        res.status(400).json({ error: 'Missing match ID parameter'});
        return;
    }

    const query = `
        WITH 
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
		
		home_squad AS (
			SELECT
				ms.match_id,
				json_group_array(
					json_object(
                        'id', team_h.id,
						'team', team_h.short_name,
						'name', pl_h.name,
                        'short_name', pl_h.short_name,
						'position', ms.formation_pos,
						'shirt_num', ms.shirt_num,
						'match_use', ms.match_use
					)
				) as squad
			FROM match_squads ms
				JOIN matches m ON m.id = ms.match_id
				LEFT JOIN teams team_h ON team_h.id = m.home_team_id
				LEFT JOIN players pl_h ON pl_h.id = ms.player_id
			WHERE ms.team_id = m.home_team_id
            AND m.public_id = ?
		),

        away_squad AS (
            SELECT
				ms.match_id,
				json_group_array(
					json_object(
                        'id', team_a.id,
						'team', team_a.short_name,
						'name', pl_a.name,
                        'short_name', pl_a.short_name,
						'position', ms.formation_pos,
						'shirt_num', ms.shirt_num,
						'match_use', ms.match_use
					)
				) as squad
			FROM match_squads ms
				JOIN matches m ON m.id = ms.match_id
				LEFT JOIN teams team_a ON team_a.id = m.away_team_id
				LEFT JOIN players pl_a ON pl_a.id = ms.player_id
			WHERE ms.team_id = m.away_team_id
            AND m.public_id = ?
        )
                
        SELECT 
            mat.public_id,
            t.id AS tournament_id,
            home_t.id AS home_id,
            away_t.id AS away_id,
            home_t.short_name AS home_team,
            away_t.short_name AS away_team,
            CASE 
                WHEN home_t.is_national_team = 1 THEN co_h.iso_code
                ELSE null
            END as home_badge,
            CASE 
                WHEN away_t.is_national_team = 1 THEN co_a.iso_code
                ELSE null
            END as away_badge,
            mat.matchdate,
            mat.stage_match_number,
            mat.home_score,
            mat.away_score,
            mat.home_extra_time AS home_extra,
            mat.away_extra_time AS away_extra,
            mat.home_penalties AS home_pens,
            mat.away_penalties AS away_pens,
            mat.match_status,
            mat.match_end,
            mat.home_formation,
            mat.away_formation,
            fp_h.layout_data AS home_layout,
            fp_a.layout_data AS away_layout,
            json(coalesce(meg.events, '[]')) AS events,
			hsq.squad AS home_squad,
			asq.squad AS away_squad,
            ven.name AS venue,
            ven.city AS venue_city,
            co.name AS country
        FROM matches mat
            LEFT JOIN teams home_t ON home_t.id = mat.home_team_id
            LEFT JOIN teams away_t ON away_t.id = mat.away_team_id
            LEFT JOIN match_events_grouped meg ON meg.match_id = mat.id
			LEFT JOIN home_squad hsq ON hsq.match_id = mat.id
			LEFT JOIN away_squad asq ON hsq.match_id = mat.id
            LEFT JOIN countries co_h ON co_h.id = home_t.country_id
            LEFT JOIN countries co_a ON co_a.id = away_t.country_id
            LEFT JOIN formation_presets fp_h ON fp_h.formation = mat.home_formation
            LEFT JOIN formation_presets fp_a ON fp_a.formation = mat.away_formation
            LEFT JOIN venues ven ON ven.id = mat.venue_id
            LEFT JOIN countries co ON co.id = ven.country_id
            JOIN tournament_stages tst ON tst.id = mat.stage_id
            JOIN tournament_szn_config tsc ON tsc.id = tst.config_id
            JOIN tournaments t ON t.id = tsc.tournament_id
        WHERE 
            mat.public_id = ?;
    `
    
    try {
        const result = await client.execute({
            sql: query,
            args: [id as string, id as string, id as string]
        })

        const formattedData = await Promise.all(result.rows.map(async row => {
            const { tournament_id, home_id, away_id, matchdate, ...rowData } = row

            let historyData = await fetchMatchHistory(tournament_id as number, home_id as number, away_id as number, matchdate as string)

            return{
                ...rowData,
                matchdate: matchdate,
                home_layout: typeof row.home_layout === 'string' ? JSON.parse(row.home_layout) : [],
                away_layout: typeof row.away_layout === 'string' ? JSON.parse(row.away_layout) : [],
                home_squad: typeof row.home_squad === 'string' ? JSON.parse(row.home_squad) : [],
                away_squad: typeof row.away_squad === 'string' ? JSON.parse(row.away_squad) : [],
                events: typeof row.events === 'string' ? JSON.parse(row.events) : [],
                history: historyData || []
            }
        }))
        res.json(formattedData)
        
    } catch (error) {
        console.error('Error fetching match data: ', error)
        res.status(500).json({error: 'Error trying to fetch match data'})
    }
}