import Dexie, {type Table} from "dexie";

export const apiUrl = import.meta.env.VITE_API_URL;

export interface Country{
    id: string,
    name: string,
    code: string,
    confederation: string
}

export interface Federation{
    name: string,
    acronym: string,
    type: string,
    displayOrder: number
}

export interface Tournament{
    id: string,
    name: string
}

export class IDXDatabase extends Dexie {
    countries!: Table<Country>;
    countryDetails!: Table<any>;
    federations!: Table<Federation>;

    constructor(){
        super('FootrecoDB');

        this.version(1).stores({
            countries: 'id, name, code, confederation',
            countryDetails: 'id, timestamp',
            federations: 'displayOrder, acronym, type'
        })
    }
}

export const db = new IDXDatabase()