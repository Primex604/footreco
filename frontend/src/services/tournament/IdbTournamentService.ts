import { db } from "../indexdb";

export const IdbTournamentService = {
    
    async getCachedTournament(tournamentName: string){
        try {
            const allRecords = await db.countryDetails.toArray()

            const allComps = allRecords
                .flatMap(record => record.data || [])
                .flatMap(federationData => federationData.domestic_competitions || []);

            const match = allComps.find(comp => comp?.name.toLowerCase() === tournamentName)

            return match || null
        } catch (error) {
            console.error(error)
            return null
        }
    },
}