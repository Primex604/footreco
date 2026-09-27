import { create } from 'zustand';

export const useIdbStore = create((set) => ({
    isStoreAvailable: false,
    setStoreAvailable: (availability: boolean) => set({isStoreAvailable: availability})
}))

export const useMatchStore = create((set) => ({
    selectedMatch: null,
    setSelectedMatch: (match: any) => set({selectedMatch: match})
}))

export const useCountryStore = create((set) => ({
    selectedCountry: null,
    setSelectedCountry: (country: any) => set({selectedCountry: country})
}))

export const useFederationStore = create((set) => ({
    selectedFed: null,
    setSelectedFed: (federation: any) => set({selectedFed: federation})
}))

export const useTournamentStore = create((set) => ({
    selectedTournament: null,
    setSelectedTournament: (tournament: any) => set({selectedTournament: tournament})
}))