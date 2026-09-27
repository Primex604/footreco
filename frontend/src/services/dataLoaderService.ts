import { db, apiUrl, type Country, type Federation } from "./indexdb";

export const dataLoaderService = {
    async isDbAvailable(): Promise<boolean> {
        try {
            if (!window.indexedDB) return false;
            
            // Test opening a connection to ensure it isn't blocked by privacy settings
            const dbName = "availability_test";
            const req = window.indexedDB.open(dbName);
            
            return new Promise((resolve) => {
                req.onsuccess = () => {
                    window.indexedDB.deleteDatabase(dbName);
                    resolve(true);
                };
                req.onerror = () => resolve(false);
            });
        } catch {
            return false;
        }
    },

    async initializeCache() {
        const countries = await db.countries.count();
        const federations = await db.federations.count();

        if (countries === 0) {
            const response = await fetch(`${apiUrl}/countries/allActive`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ region: null })
            })

            const coData: Country[] = await response.json();
            await db.countries.bulkPut(coData);
        }

        // if (federations === 0) {
        //     const response = await fetch(`${apiUrl}/federations`)

        //     const fedData: Federation[] = await response.json();
        //     const formattedFeds = fedData.map((fed, index) => ({
        //         ...fed,
        //         displayOrder: index
        //     }))
        //     await db.federations.bulkPut(formattedFeds)
        // }
        
    },

    // Call this when the Map is clicked
    async getByConfederation(confed: string) {
        return await db.countries
            .where('confederation')
            .equals(confed)
            .toArray();
    },

}