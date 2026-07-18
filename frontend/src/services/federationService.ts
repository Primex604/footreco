import { db, apiUrl, type Federation } from "./indexdb";

export const federationService = {
    async getConfederationTabs(type: string) {
        let allConfederations = [];

        try{
            allConfederations = await db.federations.toArray()

            if(allConfederations.length === 0) {
                console.warn("IndexedDB federations empty. Fetching from API fallback.");
                const res = await fetch(`${apiUrl}/federations`);
                allConfederations = await res.json();
            }
        } catch (error) {
            console.error("IndexedDB read failed. Trying API fallback:", error);
            // Catch-all fallback if IndexedDB throws a hard error (e.g. security block)
            const res = await fetch(`${apiUrl}/federations`);
            allConfederations = await res.json();
        }

        const dynamicTabs = allConfederations
            .filter((fed: Federation) => fed.type?.toLowerCase() === type.toLowerCase())
            .map((fed: Federation) => fed.acronym)

        const tabList = ['POPULAR', 'ALL', ...dynamicTabs];

        return tabList
    },

}