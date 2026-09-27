import { db, apiUrl, type Country } from "../indexdb";
import { IdbTournamentService } from "./IdbTournamentService";

export const tournamentService = {

    async getTournament(tournamentName: string) {
        const cachedTournament = await IdbTournamentService.getCachedTournament(tournamentName)

        if(cachedTournament == null) {
            const result = await fetch(`${apiUrl}/tournaments/name/${tournamentName}`)

            const tournament = await result.json()
            return tournament[0]
        }

        return cachedTournament
    },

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

    async getTournamentSummary(tournamentId: string){
        const response = await fetch(`${apiUrl}/tournaments/${tournamentId}`)

        return response.json()
    },

    async getTournamentSeasons(tournamentId: string){
        const response = await fetch(`${apiUrl}/tournaments/${tournamentId}/seasons`)

        return response.json()
    },

    async getSeasonData(tournamentId: string, season?: number){
        // console.log(season)
        if(season === undefined) return this.getLatestSeason(tournamentId)

        const body = {season: season}
        const response = await fetch(`${apiUrl}/tournaments/${tournamentId}/details`,  {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body)
            })

        return response.json()
    },

    async getLatestSeason(tournamentId: string){
        const response = await fetch(`${apiUrl}/tournaments/${tournamentId}/latest`)

        return response.json()
    },

    tiebreakSort(rules: any, a:any, b:any, matches: any){
        const sorters: Record<string, (a: any, b: any) => number> = {
            'points': (a, b) => b.points - a.points,
            'goal_difference': (a, b) => b.goalDifference - a.goalDifference,
            'goals_for': (a, b) => b.goalsFor - a.goalsFor,
            //'goals_for': '',
            //'disciplinary': '',
        };
    },

    hasThirdSpotQualification(rules: any, groupData: any){
        if(rules){
            const thirdPlaceRules = rules.format.group_stage_rules
            const tiebreakers = thirdPlaceRules.tiebreakers

            // console.log(tiebreakers)

            if(thirdPlaceRules.best_third_places){
                let thirdPlacedTeams:any = []
                const thirdPlaceIndex = 2


                groupData.map((data: any) => {
                    // console.log(data)
                    const standings = ({
                        ...data.standings[thirdPlaceIndex],
                        group: data.name.replace('Group ', '')
                    })
                    thirdPlacedTeams.push(standings)
                })
                thirdPlacedTeams.sort((a:any, b:any) => {
                    const test = this.tiebreakSort(thirdPlaceRules, a, b, groupData)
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
                return {enabled: true, spots: thirdPlaceRules.best_third_advance, teams: thirdPlacedTeams}
            }
        }

        return {enabled: false}
    }
}