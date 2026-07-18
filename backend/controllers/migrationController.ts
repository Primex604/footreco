import { Request, Response } from "express";
import { client } from '../lib/turso';
import { uuidv7 } from "uuidv7";

const newId = uuidv7();

export const migrateCountries = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM countries WHERE public_id IS NULL");

    if (rows.length === 0) return res.json({ message: "Nothing to migrate" });

    // Preparamos todas las sentencias en un solo arreglo
    const statements = rows.map(row => ({
        sql: "UPDATE countries SET public_id = ? WHERE id = ?",
        args: [uuidv7(), row.id]
    }));

    try {
        // Ejecutamos todo en una sola transacción atómica
        await client.batch(statements, "write");

        console.log(`Migration complete! Updated ${rows.length} records.`);
        res.json({ success: true, updated: rows.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const migrateTeams = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM teams WHERE public_id IS NULL");

    if (rows.length === 0) return res.json({ message: "Nothing to migrate" });

    // Preparamos todas las sentencias en un solo arreglo
    const statements = rows.map(row => ({
        sql: "UPDATE teams SET public_id = ? WHERE id = ?",
        args: [uuidv7(), row.id]
    }));

    try {
        // Ejecutamos todo en una sola transacción atómica
        await client.batch(statements, "write");

        console.log(`Migration complete! Updated ${rows.length} records.`);
        res.json({ success: true, updated: rows.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const migrateTournaments = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM tournaments WHERE public_id IS NULL");

    if (rows.length === 0) return res.json({ message: "Nothing to migrate" });

    // Preparamos todas las sentencias en un solo arreglo
    const statements = rows.map(row => ({
        sql: "UPDATE tournaments SET public_id = ? WHERE id = ?",
        args: [uuidv7(), row.id]
    }));

    try {
        // Ejecutamos todo en una sola transacción atómica
        await client.batch(statements, "write");

        console.log(`Migration complete! Updated ${rows.length} records.`);
        res.json({ success: true, updated: rows.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};

export const migrateMatches = async (req: Request, res: Response) => {
    const { rows } = await client.execute("SELECT id FROM matches WHERE public_id IS NULL");

    if (rows.length === 0) return res.json({ message: "Nothing to migrate" });

    // Preparamos todas las sentencias en un solo arreglo
    const statements = rows.map(row => ({
        sql: "UPDATE matches SET public_id = ? WHERE id = ?",
        args: [uuidv7(), row.id]
    }));

    try {
        // Ejecutamos todo en una sola transacción atómica
        await client.batch(statements, "write");

        console.log(`Migration complete! Updated ${rows.length} records.`);
        res.json({ success: true, updated: rows.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
};