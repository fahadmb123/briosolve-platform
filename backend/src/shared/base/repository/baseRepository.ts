export interface BaseRepository<T, ID = string> {
    findById(id: ID): Promise<T>;
    delete?(id: ID): Promise<boolean | void>;
}
