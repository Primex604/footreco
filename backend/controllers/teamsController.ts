import { Request, Response } from 'express';
import { client } from '../lib/turso';

export const getTeamById = async (req: Request, res: Response) => {
    const { id } = req.params

    try {
        const query = `
            SELECT 
                name, 
                short_name,
                code
            FROM
                teams
            WHERE
                teams.public_id = ?
        `;

        const result = await client.execute({
            sql: query,
            args: [id as string]
        })

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Team not found' });
        }

        res.json(result.rows[0])


    } catch(error){
        res.status(500).json({error: 'Error trying to fetch team'})
    }
};

export const getTeamsByLeague = async (req: Request, res: Response) => {
    // Lógica de Turso aquí...
};