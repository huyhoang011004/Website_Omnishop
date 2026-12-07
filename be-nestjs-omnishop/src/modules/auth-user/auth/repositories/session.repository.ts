import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseRepository } from '../../../../common/repositories/base.repository';
import { Session } from '../schemas/session.schema';

@Injectable()
export class SessionRepository extends BaseRepository<Session> {
  constructor(@InjectModel(Session.name) sessionModel: Model<Session>) {
    super(sessionModel);
  }

  async findByRefreshToken(refreshToken: string): Promise<Session | null> {
    return this.findOne({ refreshToken });
  }

  async deleteByRefreshToken(refreshToken: string): Promise<Session | null> {
    return this.deleteOne({ refreshToken });
  }

  async deleteAllByUserId(userId: string | Types.ObjectId): Promise<number> {
    const objectId = typeof userId === 'string' ? new Types.ObjectId(userId) : userId;
    return this.deleteMany({ userId: objectId });
  }
}
