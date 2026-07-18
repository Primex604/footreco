import { db, apiUrl, type Country } from "./indexdb";

export const tournamentService = {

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

    async getLatestSeason(tournamentId: string){
        const response = await fetch(`${apiUrl}/tournaments/${tournamentId}/latest`)

        return response.json()
    },

    hasThirdSpotQualification(rules: any, groupData: any){
        if(rules){
            const thirdPlaceRules = rules.format.advancement.best_third_placed

            if(thirdPlaceRules.enabled){
                let thirdPlacedTeams:any = []
                const thirdPlaceIndex = 2


                groupData.map((data: any) => {
                    const standings = ({
                        ...data.standings[thirdPlaceIndex],
                        group: data.name.replace('Group ', '')
                    })
                    thirdPlacedTeams.push(standings)
                })
                thirdPlacedTeams.sort((a:any, b:any) => {
                    if (b.points !== a.points) {
                        return b.points - a.points;
                    }
                    
                    // 2. If points are equal, sort by goal difference (descending)
                    if (b.goalDifference !== a.goalDifference) {
                        return b.goalDifference - a.goalDifference;
                    }
                    
                    // 3. If goal differences are also equal, sort by goals for (descending)
                    return b.goalsFor - a.goalsFor;
                })
                return {enabled: true, spots: thirdPlaceRules.count_to_advance, teams: thirdPlacedTeams}
            }
        }

        return {enabled: false}
    }
}