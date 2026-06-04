import { db, apiUrl, type Country } from "./indexdb";
export const flagPath = import.meta.env.VITE_ROUND_FLAG_URL
export const flagExtension = import.meta.env.VITE_FLAG_IMG_EXTENSION


export const countryService = {
    
    getFlag(code: string){
        let imagePath = `${flagPath}/${code}.${flagExtension}`

        return imagePath
    },

    async initializeCache() {
        const count = await db.countries.count();

        if (count === 0) {
            const response = await fetch(`${apiUrl}/countries/allActive`)

            const data: Country[] = await response.json();
            await db.countries.bulkPut(data);
        }
    },

    // Call this when the Map is clicked
    async getByConfederation(confed: string) {
        return await db.countries
            .where('confederation')
            .equals(confed)
            .toArray();
    },

    async getCountryDetail(publicId: string) {
        const CACHE_DURATION = 1000 * 60 * 60 * 24;

        const cachedData = await db.countryDetails.get(publicId)

        if (cachedData && (Date.now() - cachedData.timestamp < CACHE_DURATION)) {
            console.log("Serving country detail from Cache");
            console.log(cachedData)
            return cachedData.data;
        }

        // 2. Si no está en caché o es viejo, llamar a la API
        console.log("Fetching country detail from API");
        const response = await fetch(`${apiUrl}/countries/${publicId}/details`);

        if (!response.ok) throw new Error("Failed to fetch country details");

        const freshData = await response.json();

        // 3. Guardar en IndexedDB con un timestamp actual
        await db.countryDetails.put({
            id: publicId,
            data: freshData,
            timestamp: Date.now()
        });

        return freshData;
    },

    async getPopularCountries(){
        const response = await fetch(`${apiUrl}/countries/popular`)

        if(!response.ok) throw new Error("Failed to fetch popular countries data");

        const data = await response.json();

        return data
    }
}