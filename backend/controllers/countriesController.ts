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

export const fetchCountryByName = async (req: Request, res: Response) => {
    let name = req.params.name
    const regionTabs = ['EUROPE', 'S. AMERICA', 'N. AMERICA', 'AFRICA', 'ASIA', 'OCEANIA'];

    const isInternational = regionTabs.indexOf(name as string)

    let searchFilter = 'LOWER(co.name) = ?1'
    if(isInternational){
        searchFilter = `LOWER(co.name) = 'international' AND LOWER(reg.name) = ?1`
    }

    const query = `
        SELECT
            co.public_id AS id,
            CASE WHEN co.name = 'International' THEN reg.display_name ELSE co.name END AS name,
            co.iso_code AS code,
            reg.name AS region
        FROM 
            federations fed 
            LEFT JOIN countries co ON fed.country_id = co.id
            LEFT JOIN federation_members fm ON fm.country_id = co.id
            LEFT JOIN federation_regions freg ON freg.federation_id = fed.id
            LEFT JOIN regions reg ON reg.name = freg.region_id
        WHERE
            ${searchFilter}
    `
    
    try {
        const result = await client.execute({
            sql: query,
            args: [name as string]
        })

        res.json(result.rows)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch country'})
    }
}

export const fetchActiveCountries = async (req: Request, res: Response) => {
    let region  = req.body?.region
    let regFilter = 'AND reg.display_name = ?1'
    if(region == null){
        regFilter = ''
    }
    const query = `
        SELECT
            co.public_id AS id,
            CASE WHEN co.name = 'International' THEN reg.display_name ELSE co.name END AS name,
            co.iso_code AS code,
            reg.name AS region
        FROM 
            federations fed 
            LEFT JOIN countries co ON fed.country_id = co.id
            LEFT JOIN federation_members fm ON fm.country_id = co.id
            LEFT JOIN federation_regions freg ON freg.federation_id = fed.id
            LEFT JOIN regions reg ON reg.name = freg.region_id
        WHERE
            co.is_defunct = 0 
            ${regFilter}
        GROUP BY co.name
        ORDER BY co.id;
    `
    
    const result = await client.execute({
        sql: query,
        args: [region]
    })

    try {
        res.json(result.rows)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch countries'})
    }
}

export const getInternationalDetail = async (req: Request, res: Response) => {
    const { id, region } = req.params

    const query = `
        WITH 
            intl_tournaments AS (
                SELECT
                    co.name,
                    tour.public_id,
                    tour.name AS tournament,
                    CASE WHEN tour.is_defunct = 1 THEN 'inactive' ELSE 'active' END AS status,
                    tour.is_club_comp
                FROM tournaments tour
                    LEFT JOIN federations fed ON fed.id = tour.federation_id
                    LEFT JOIN countries co ON co.id = fed.country_id
                    LEFT JOIN federation_regions freg ON freg.federation_id = fed.id
                WHERE co.public_id = ?1
                    AND freg.region_id = ?2
            )
        SELECT
			intl.name,
			CASE WHEN intl.is_club_comp = 1 THEN 'club' ELSE 'national' END AS type,
			json_group_array(json_object(
				'id', intl.public_id,
				'name', intl.tournament,
				'status', intl.status
			)) AS tournaments
		FROM intl_tournaments intl
		GROUP BY intl.is_club_comp
    `

    try {
        const result = await client.execute({
            sql: query,
            args: [id as string, region as string]
        })

        const formattedData = result.rows.map((row) => ({
            ...row,
            tournaments: typeof row.tournaments === 'string' ? JSON.parse(row.tournaments) : []
        }))

        res.json(formattedData)
    } catch (error) {
        res.status(500).json({error: 'Error trying to fetch country data'})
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
            WHERE tour.federation_id = f.id) AS tournaments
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
            tournaments: typeof row.tournaments === 'string' ? JSON.parse(row.tournaments) : []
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