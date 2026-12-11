export interface IReadRepository<T, ID = string> {
  findById(id: ID): Promise<T | null>;
}

export interface IWriteRepository<T, CreateInput, UpdateInput, ID = string> {
  create(data: CreateInput): Promise<T>;
  update(id: ID, data: UpdateInput): Promise<T>;
  delete(id: ID): Promise<void>;
}

export interface IBaseRepository<T, CreateInput, UpdateInput, ID = string>
  extends IReadRepository<T, ID>,
    IWriteRepository<T, CreateInput, UpdateInput, ID> {}
