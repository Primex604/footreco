import { Request, Response } from "express";
import { client } from '../lib/turso';
import { uuidv7 } from "uuidv7";

// SELECT 
//   tsc.season_id,
//   tsc.szn_label,
//   (SELECT
//     json_group_array(json_object
//     (
//       'name', tst.name,
//       'stage_order', tst.stage_order,
//       'pts_per_win', tst.pts_win,
//       'pts_per_draw', tst.pts_draw,
//       'format', tst.format_type,
//       'previous_stage', prev_st.name,
//       'groups', CASE WHEN tst.format_type = 'groups' 
//         THEN 
//         (
//           SELECT
//             json_group_array(json_object
//               (
//                 'name', tgr.name,
//                 'team_count', tgr.teams_count
//               )
//             )
//           FROM tournament_groups tgr
//           WHERE tgr.stage_id = tst.id
//         )
//         ELSE NULL
//         END
//     )
//   )
//   FROM tournament_stages tst
//   LEFT JOIN tournament_stages prev_st ON prev_st.id = tst.inherits_from_stage_id
//   WHERE tst.config_id = tsc.id
// ) AS stages
// FROM tournaments tour
//   JOIN tournament_szn_config tsc ON tour.id = tsc.tournament_id
// WHERE tour.public_id = '019e864d-e2c0-7ce2-91a5-7c887b82ea01'

export const fetchActiveCountries = async (req: Request, res: Response) => {
    const query = `
        SELECT
            co.public_id AS id,
            co.name,
            co.iso_code AS code,
            fed.acronym as confederation
        FROM 
            countries co
            LEFT JOIN federation_members fm ON fm.country_id = co.id
            LEFT JOIN federations fed ON fed.id = fm.federation_id
        WHERE
            co.is_defunct = 0 
            AND fm.left_year IS NULL;
    `
    
    const result = await client.execute({
        sql: query
    })

    try {
        res.json(result.rows)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch countries'})
    }
}

export const getCountryDetail = async (req: Request, res: Response) => {
    const { id } = req.params

    const query = `
        SELECT 
            c.name AS country_name,
            f.name AS federation_name,
            f.acronym AS federation_acronym,
            t_team.name AS national_team_name,
            t_team.code AS national_team_code,
            (SELECT 
                json_group_array(json_object
                (
                    'id', tour.public_id, 
                    'name', tour.name,
                    'status', CASE WHEN tour.is_defunct = 1 THEN 'inactive' ELSE 'active' END
                )
            )
            FROM tournaments tour 
            WHERE tour.federation_id = f.id) AS domestic_competitions
        FROM countries c
        JOIN federations f ON c.id = f.country_id
        LEFT JOIN teams t_team ON c.id = t_team.country_id AND t_team.is_national_team = 1
        WHERE c.public_id = ?
        ;
    `;

    const result = await client.execute({
        sql: query,
        args: [id as string]
    })

    try {
        const formattedData = result.rows.map(row => ({
            ...row,
            domestic_competitions: typeof row.domestic_competitions === 'string' ? JSON.parse(row.domestic_competitions) : []
        }))
        res.json(formattedData)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch country data'})
    }
}

export const createCountry = async (req: Request, res: Response) => {
    const {name, iso} = req.body

    await client.execute({
        sql: "INSERT INTO countries (name, iso_code, public_id) VALUES (?, ?, ?)",
        args: [name, iso, uuidv7()]
    });
}

export const getPopularCountriesData = async (req: Request, res: Response) => {
    try {
        const countryCodes = req.body.codes;
        const userCountryCode = mapVercelToCode(req)

        if (!countryCodes || !Array.isArray(countryCodes)) {
            return res.status(400).json({ error: 'Invalid or missing country codes array' });
        }

        // 2. If the user's country isn't already in the list, substitute Belgium
        if (!countryCodes.includes(userCountryCode)) {
            const belgiumIndex = countryCodes.indexOf('be');
            
            if (belgiumIndex !== -1) {
                countryCodes[belgiumIndex] = userCountryCode;
            } else {
                // Fallback: If Belgium wasn't found for some reason, add it to the list
                countryCodes.push(userCountryCode);
            }
        }

        const query = `
            SELECT
                co.public_id AS id,
                co.name,
                co.iso_code AS code,
                fed.acronym as confederation
            FROM 
                countries co
                LEFT JOIN federation_members fm ON fm.country_id = co.id
                LEFT JOIN federations fed ON fed.id = fm.federation_id
            WHERE
                co.is_defunct = 0
                AND co.iso_code IN (${countryCodes.map(() => '?').join(',')})
            ;
        `

        const result = await client.execute({
            sql: query,
            args: countryCodes
        })

        try {
            res.json(result.rows)
        } catch (error) {
            res.status(500).json({error: 'Error trying to fetch country data'})
        }

    } catch (error) {
        console.error(error)
        res.status(500).json({error: "Internal server error"})
    }
}

const mapVercelToCode = (req: Request) => {
    const countryHeader = (req.get('x-vercel-ip-country') || 'CL').toLowerCase()
    const regionHeader = (req.get('x-vercel-ip-country-region') || '').toLowerCase()

    if(countryHeader === 'gb' || countryHeader === 'uk'){
        if(regionHeader.includes('scotland'))                           return 'gb-sco'
        if(regionHeader.includes('wales'))                              return 'gb-wls'
        if(regionHeader === 'nir' || regionHeader.includes('ireland'))  return 'gb-nir'

        return 'gb-eng'
    }

    return countryHeader
}