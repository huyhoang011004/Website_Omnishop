import { Module } from '@nestjs/common';
import { BranchModule } from './branch/branch.module';
import { GhnModule } from './ghn/ghn.module';
import { InventoryModule } from './inventory/inventory.module';

@Module({
  imports: [BranchModule, GhnModule, InventoryModule],
  exports: [BranchModule, GhnModule, InventoryModule],
})
export class FulfillmentModule {}
