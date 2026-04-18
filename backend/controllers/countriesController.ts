import { Request, Response } from "express";
import { client } from '../lib/turso';
import { uuidv7 } from "uuidv7";

const newId = uuidv7()

export const test = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM countries WHERE public_id IS NULL");

    try{
        res.json(rows)

    } catch(error){
        res.status(500).json({error: 'Error trying to fetch team'})
    }

    console.log(`Migration complete! Updated ${rows.length} countries.`);
};

export const migrate = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM countries WHERE public_id IS NULL");

    // Map the updates into an array of promises
    const updates = rows.map(row =>
        client.execute({
            sql: "UPDATE countries SET public_id = ? WHERE id = ?",
            args: [uuidv7(), row.id]
        })
    );

    // Run them all in parallel
    await Promise.all(updates);
    console.log(`Migration complete! Updated ${rows.length} countries.`);
}

export const fetchActiveCountries = async (req: Request, res: Response) => {
    const query = `
        SELECT
            co.public_id AS id,
            co.name,
            co.iso_code AS code,
            fed.acronym as confederation
        FROM 
            countries co
            INNER JOIN federation_members fm ON fm.country_id = co.id
            INNER JOIN federations fed ON fed.id = fm.federation_id
        WHERE
            co.is_defunct = 0 
            AND co.iso_code != 'un' 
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

export const createCountry = async (req: Request, res: Response) => {
    const {name, iso} = req.body

    await client.execute({
        sql: "INSERT INTO countries (name, iso_code, public_id) VALUES (?, ?, ?)",
        args: [name, iso, uuidv7()]
    });
}