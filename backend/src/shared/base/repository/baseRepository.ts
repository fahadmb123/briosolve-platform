export interface BaseRepository<T, ID = string> {
    findById(id: ID): Promise<T | null>;
    delete?(id: ID): Promise<boolean | void>;
    exists?(id: ID): Promise<boolean>;
    count?(): Promise<number>;
}
