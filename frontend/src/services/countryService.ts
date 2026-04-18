import { db, apiUrl, type Country } from "./indexdb";

export const countryService = {

    async initializeCache() {
        const count = await db.countries.count();

        if (count === 0) {
            const response = await fetch(`${apiUrl}/countries/allActive`)

            const data: Country[] = await response.json();
            console.log(data)
            await db.countries.bulkPut(data);
            console.log('IndexedDB populated');
        }
    },

    // Call this when the Map is clicked
    async getByConfederation(confed: string) {
        return await db.countries
            .where('confederation')
            .equals(confed)
            .toArray();
    }
}