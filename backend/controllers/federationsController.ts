import { Request, Response } from "express";
import { client } from '../lib/turso';

export const fetchConfederations = async (req: Request, res: Response) => {
    const query = `
        SELECT
            fed.name,
            fed.acronym,
            fed.fed_type_id AS type
        FROM 
            federations fed
            JOIN countries co ON fed.country_id = co.id
        WHERE
            fed.country_id = 1;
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

// https://www.cleanpng.com/png-asian-football-confederation-logo-paro-f-c-footbal-zoe5xx/