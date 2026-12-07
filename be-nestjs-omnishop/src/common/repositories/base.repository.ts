import {
  ClientSession,
  HydratedDocument,
  Model,
  PopulateOptions,
  ProjectionType,
  QueryOptions,
  Types,
  UpdateQuery,
} from 'mongoose';

export type SortOrderValue = 1 | -1 | 'asc' | 'desc';

export interface PaginationOptions<TFilter = Record<string, unknown>> {
  filter?: TFilter;
  page?: number;
  limit?: number;
  sort?: Record<string, SortOrderValue>;
  select?: ProjectionType<unknown>;
  populate?: PopulateOptions | PopulateOptions[] | string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FindOptions {
  select?: string | Record<string, 0 | 1>;
  populate?: PopulateOptions | PopulateOptions[] | string;
  lean?: boolean;
  session?: ClientSession;
}

export const MAX_PAGINATION_LIMIT = 100;

/**
 * BaseRepository bọc Mongoose Model để tách biệt hoàn toàn tầng truy vấn dữ liệu khỏi Service/Controller.
 */
export abstract class BaseRepository<T extends object> {
  protected constructor(protected readonly model: Model<T>) {}

  async startSession(): Promise<ClientSession> {
    return this.model.db.startSession();
  }

  async create(data: Partial<T>, session?: ClientSession): Promise<T> {
    const doc = new this.model(data);
    const saved = await doc.save(session ? { session } : undefined);
    return saved.toObject() as T;
  }

  async findById(
    id: string | Types.ObjectId,
    options?: FindOptions,
  ): Promise<T | HydratedDocument<T> | null> {
    const query = this.model.findById(id);
    if (options?.select) {
      query.select(options.select);
    }
    if (options?.populate) {
      query.populate(options.populate as PopulateOptions);
    }
    if (options?.session) {
      query.session(options.session);
    }
    if (options?.lean !== false) {
      return (await query.lean().exec()) as T | null;
    }
    return query.exec();
  }

  async findOne(
    filter: Record<string, unknown>,
    options?: FindOptions,
  ): Promise<T | HydratedDocument<T> | null> {
    const query = this.model.findOne(filter);
    if (options?.select) {
      query.select(options.select);
    }
    if (options?.populate) {
      query.populate(options.populate as PopulateOptions);
    }
    if (options?.session) {
      query.session(options.session);
    }
    if (options?.lean !== false) {
      return (await query.lean().exec()) as T | null;
    }
    return query.exec();
  }

  async findMany(
    filter: Record<string, unknown> = {},
    options?: FindOptions & {
      sort?: Record<string, SortOrderValue>;
      limit?: number;
    },
  ): Promise<T[]> {
    const query = this.model.find(filter);
    if (options?.select) {
      query.select(options.select);
    }
    if (options?.sort) {
      query.sort(options.sort);
    }
    if (options?.populate) {
      query.populate(options.populate as PopulateOptions);
    }
    if (options?.limit && options.limit > 0) {
      query.limit(Math.min(options.limit, MAX_PAGINATION_LIMIT));
    }
    if (options?.session) {
      query.session(options.session);
    }
    if (options?.lean !== false) {
      return (await query.lean().exec()) as T[];
    }
    return (await query.exec()) as unknown as T[];
  }

  async paginate(options: PaginationOptions<Record<string, unknown>> = {}): Promise<PaginatedResult<T>> {
    const filter = options.filter ?? {};
    const page = Math.max(1, Math.floor(options.page ?? 1));
    const limit = Math.min(MAX_PAGINATION_LIMIT, Math.max(1, Math.floor(options.limit ?? 10)));
    const skip = (page - 1) * limit;

    const query = this.model.find(filter).skip(skip).limit(limit);
    if (options.sort) {
      query.sort(options.sort);
    }
    if (options.select) {
      query.select(options.select as string | Record<string, 0 | 1>);
    }
    if (options.populate) {
      query.populate(options.populate as PopulateOptions);
    }

    const [items, total] = await Promise.all([
      query.lean().exec() as Promise<T[]>,
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async updateById(
    id: string | Types.ObjectId,
    update: UpdateQuery<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return (await this.model
      .findByIdAndUpdate(id, update, { new: true, runValidators: true, ...options })
      .lean()
      .exec()) as T | null;
  }

  async updateOne(
    filter: Record<string, unknown>,
    update: UpdateQuery<T>,
    options?: QueryOptions<T>,
  ): Promise<T | null> {
    return (await this.model
      .findOneAndUpdate(filter, update, { new: true, runValidators: true, ...options })
      .lean()
      .exec()) as T | null;
  }

  async deleteById(id: string | Types.ObjectId, session?: ClientSession): Promise<T | null> {
    return (await this.model
      .findByIdAndDelete(id, session ? { session } : undefined)
      .lean()
      .exec()) as T | null;
  }

  async deleteOne(filter: Record<string, unknown>, session?: ClientSession): Promise<T | null> {
    return (await this.model
      .findOneAndDelete(filter, session ? { session } : undefined)
      .lean()
      .exec()) as T | null;
  }

  async deleteMany(filter: Record<string, unknown>, session?: ClientSession): Promise<number> {
    const result = await this.model.deleteMany(filter, session ? { session } : undefined).exec();
    return result.deletedCount ?? 0;
  }

  async count(filter: Record<string, unknown> = {}): Promise<number> {
    return this.model.countDocuments(filter).exec();
  }
}
