import Dexie, {type Table} from "dexie";

export const apiUrl = 'http://localhost:3000/api'

export interface Country{
    id: string,
    name: string,
    code: string,
    confederation: string
}

export class IDXDatabase extends Dexie {
    countries!: Table<Country>;

    constructor(){
        super('FootrecoDB');

        this.version(1).stores({
            countries: 'code, confederation'
        })
    }
}

export const db = new IDXDatabase()