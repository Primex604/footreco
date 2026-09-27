import { db } from "../indexdb";

export const IdbCountryService = {
    async getCachedCountry(co: string){
        const country = await db.countries.where('name').equalsIgnoreCase(co).first();

        return country || null
    },
}