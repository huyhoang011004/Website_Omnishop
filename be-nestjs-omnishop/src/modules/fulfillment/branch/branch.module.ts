import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BranchController } from './branch.controller';
import { BranchService } from './branch.service';
import { BranchRepository } from './repositories/branch.repository';
import { Branch, BranchSchema } from './schemas/branch.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Branch.name, schema: BranchSchema }])],
  controllers: [BranchController],
  providers: [BranchRepository, BranchService],
  exports: [BranchRepository, BranchService],
})
export class BranchModule {}
