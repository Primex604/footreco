import { db, apiUrl, type Country } from "../indexdb";
import { useIdbStore } from "../../contexts/store";
import { IdbCountryService } from "./IdbCountryService";

export const flagPath = import.meta.env.VITE_ROUND_FLAG_URL
export const flagExtension = import.meta.env.VITE_FLAG_IMG_EXTENSION

export const countryService = {
    
    getFlag(code: string){
        let imagePath = `${flagPath}/${code}.${flagExtension}`

        return imagePath
    },

    async getCountry(name: string){
        const cachedCountry = await IdbCountryService.getCachedCountry(name)

        if(cachedCountry == null) {
            const result = await fetch(`${apiUrl}/countries/name/${name}`)

            const country = await result.json()
            return country[0]
        }

        return cachedCountry
    },

    async getCachedCountry(co: string){
        const country = await db.countries.where('name').equalsIgnoreCase(co).first();

        return country || null
    },

    async getByConfederation(confed: string) {
        try {
            let countries = [];

            if(confed && confed.length > 0){
                countries = await db.countries
                    .where('confederation')
                    .equals(confed)
                    .toArray();
            } else {
                countries = await db.countries.toArray()
            }

            // 🚀 THE FALLBACK: If IDB is empty, background seeding hasn't finished yet
            if (countries.length === 0) {
                console.warn(`IndexedDB empty for confed: "${confed || 'ALL'}". Fetching from API fallback.`);
                
                // Fetch the full list from your existing backend route
                const res = await fetch(`${apiUrl}/countries/allActive`);
                const allActiveCountries = await res.json();

                // If a specific confederation was requested, filter it client-side
                if (confed && confed.length > 0) {
                    return allActiveCountries.filter((c: any) => 
                        c.confederation?.toLowerCase() === confed.toLowerCase()
                    );
                }
                
                return allActiveCountries;
            }

            return countries;
        } catch (error) {
            console.error("IndexedDB read error, falling back to API:", error);
        
            // Catch-all safety fallback if IndexedDB crashes or is blocked completely
            const res = await fetch(`${apiUrl}/countries/allActive`);
            const allActiveCountries = await res.json();

            if (confed && confed.length > 0) {
                return allActiveCountries.filter((c: any) => 
                    c.confederation?.toLowerCase() === confed.toLowerCase()
                );
            }
            return allActiveCountries;
        }
    },

    async getCountryDetail(publicId: string, region: string|null = null) {
        try {
            let data = null
            if(region){
                data = await fetchInternationalDetail(publicId, region)
            } else {
                data = await fetchCountryDetail(publicId)
            }

            return data
        } catch (error) {
            console.error("[Co.Serv.detail Error]: ", error)
            return null
        }
    },

    async getPopularCountryCodes(): Promise<string[]> {
        const popularCodes = ['un', 'gb-eng', 'es', 'it', 'de', 'fr', 'be', 'br', 'ar', 'sa', 'us'];
        
        try {
            let userCountryCode = '';

            // 1. Check if we already cached the location locally
            const cachedCode = localStorage.getItem('user_country_code');
            const cachedTime = localStorage.getItem('user_country_expiry');
            const now = Date.now();

             // 2. If valid cache exists (under 24 hours old), use it directly
            if (cachedCode && cachedTime && now < parseInt(cachedTime, 10)) {
                userCountryCode = cachedCode;
            } else {
                // 3. Cache expired or missing -> Ping the API
                console.log("Location cache missing or expired. Pinging Geolocation API...");
                const res = await fetch('https://ipapi.co/json/');
                if (res.ok) {
                    const data = await res.json();
                    userCountryCode = data.country_code?.toLowerCase(); // e.g., 'cl'

                    if (userCountryCode) {
                        // Save to localStorage with a 24-hour expiration window
                        localStorage.setItem('user_country_code', userCountryCode);
                        localStorage.setItem('user_country_expiry', (now + 24 * 60 * 60 * 1000).toString());
                    }
                } else {
                    throw new Error(`Geo API error: ${res.status}`);
                }

            }
            if (userCountryCode && !popularCodes.includes(userCountryCode)) {
                const belgiumIndex = popularCodes.indexOf('be');
                if (belgiumIndex !== -1) {
                    popularCodes[belgiumIndex] = userCountryCode;
                } else {
                    popularCodes.push(userCountryCode);
                }
            }
        } catch (error) {
            console.warn("Geolocation failed, using default popular countries:", error);
        }
        
        return popularCodes;
    },

    async getPopularCountries(){
        try {
            // 1. Get the target list of codes completely client-side
            const targetCodes = await this.getPopularCountryCodes();

            let countries = [];

            try {
                countries = await db.countries
                    .where('code')
                    .anyOf(targetCodes)
                    .toArray();
            } catch (dbError) {
                console.warn("IndexedDB read crashed. Proceeding to API fallback.", dbError);
                countries = []; // Force empty array to trigger the next block safely
            }

            if(countries.length === 0){
                // 🛑 FALLBACK: If IndexedDB is blocked, pass the codes to your generic backend query
                console.warn("IndexedDB unavailable. Fetching data from fallback SQL backend.");
                const response = await fetch(`${apiUrl}/countries/popular`, {
                    method: 'POST', // Use POST here since we are sending a payload array
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ codes: targetCodes })
                });

                countries = await response.json();
            }

            
            return countries.sort((a: Country, b: Country) => {
                return targetCodes.indexOf(a.code) - targetCodes.indexOf(b.code);
            });
        
        } catch (error) {
            console.error("Failed to load popular countries:", error);
            return [];
        }
    },
}

const fetchCountryDetail = async (publicId: string) => {
    const idbAvailable = (useIdbStore.getState() as any).isStoreAvailable

    const storeId = `${publicId}`
    if(idbAvailable){
        const cache = await indexedCountryDetail(storeId)

        if(cache.status) return cache.data

        //If it fails
        console.warn(cache.message)
    }

    const response = await fetch(`${apiUrl}/countries/${publicId}/details`);

    if (!response.ok) throw new Error("Failed to fetch country details");

    const data = await response.json();

    await db.countryDetails.put({
        id: storeId,
        data: data,
        timestamp: Date.now()
    });

    return data
}

const fetchInternationalDetail = async (publicId: string, region: string) => {
    const idbAvailable = (useIdbStore.getState() as any).isStoreAvailable

    const storeId = `${publicId}-${region}`
    if(idbAvailable){
        const cache = await indexedCountryDetail(storeId)

        if(cache && cache.status) return cache.data

        //If it fails
        console.warn(cache.message)
    }

    const response = await fetch(`${apiUrl}/countries/${publicId}/details/${region}`);

    //No try-catch to send error up the ladder
    if (!response.ok) throw new Error("Failed to fetch country details");

    const data = await response.json();

    await db.countryDetails.put({
        id: storeId,
        data: data,
        timestamp: Date.now()
    });

    return data
}

const indexedCountryDetail = async (storeId: string) => {
    const CACHE_DURATION = 1000 * 60 * 60 * 24;
    
    try {
        const cachedData = await db.countryDetails.get(storeId)

        if (cachedData && (Date.now() - cachedData.timestamp < CACHE_DURATION)) {
            return {status: true, data: cachedData.data, message: 'Serving cached data'};
        } else{
            return {status: false, data: null, message: 'Stale cached data, retrieving data from API'}
        }
    } catch (error) {
        return {status: false, data: null, message: 'Error fetching data from Indexeddb, falling back to API'}
    }
}