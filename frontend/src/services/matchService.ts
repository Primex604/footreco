import { db, apiUrl } from "./indexdb";


export const getUserDayBoundariesInUTC = () => {
    const now = new Date();

    // 1. Get local YYYY-MM-DD components
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const dateStr = `${year}-${month}-${day}`;

    // 2. Get the local timezone shift string (e.g., "-04:00")
    const offsetMinutes = now.getTimezoneOffset();
    const sign = offsetMinutes > 0 ? "-" : "+";
    const absMinutes = Math.abs(offsetMinutes);
    const hours = String(Math.floor(absMinutes / 60)).padStart(2, "0");
    const minutes = String(absMinutes % 60).padStart(2, "0");
    const offsetStr = `${sign}${hours}:${minutes}`;

    // 3. Assemble strings matching your DB format: "YYYY-MM-DD HH:MM:SS-04:00"
    return {
        startLocalStr: `${dateStr} 00:00:00${offsetStr}`,
        endLocalStr: `${dateStr} 23:59:59${offsetStr}`
    };
};

export const matchService = {

    async getTodayMatches() {
        try {
            const body = getUserDayBoundariesInUTC()

            const res = await fetch(`${apiUrl}/matches/today`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body)
            })

            return await res.json()
        } catch (error) {
            console.error(error)
            return null
        }
    },

    async getMatchDetail(matchId: string) {
        try {
            const res = await fetch(`${apiUrl}/matches/${matchId}`)
            
            if (!res.ok) throw new Error("Failed to fetch country details");

            const freshData = await res.json();

            return freshData
        } catch (error) {
            console.error(error)
            return null
        }
    }
}