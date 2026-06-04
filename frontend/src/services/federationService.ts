import { db, apiUrl, type Federation } from "./indexdb";

export const federationService = {
    async getConfederationTabs() {
        const allConfederations = await db.federations.toArray()


        const dynamicTabs = allConfederations
            .filter(fed => fed.type?.toLowerCase() === 'continental')
            .map(fed => fed.acronym)

            console.log(dynamicTabs)
        const tabList = ['ALL', ...dynamicTabs];

        return tabList
    },

}