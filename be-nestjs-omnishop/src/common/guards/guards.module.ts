import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AccountRepository } from '../../modules/auth-user/account/repositories/account.repository';
import { Account, AccountSchema } from '../../modules/auth-user/account/schemas/account.schema';
import { BranchScopeGuard } from './branch-scope.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { OptionalJwtGuard } from './optional-jwt.guard';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Account.name, schema: AccountSchema }]),
    JwtModule.register({}),
  ],
  providers: [AccountRepository, JwtAuthGuard, RolesGuard, OptionalJwtGuard, BranchScopeGuard],
  exports: [
    AccountRepository,
    JwtAuthGuard,
    RolesGuard,
    OptionalJwtGuard,
    BranchScopeGuard,
    JwtModule,
  ],
})
export class GuardsModule {}
