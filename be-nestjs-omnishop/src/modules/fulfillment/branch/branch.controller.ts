import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import { BranchService } from './branch.service';
import { CreateBranchDto, GetBranchesQueryDto, UpdateBranchDto } from './dto/branch.dto';

@Controller('branches')
export class BranchController {
  constructor(private readonly branchService: BranchService) {}

  @Get()
  async getAllBranches(@Query() query: GetBranchesQueryDto) {
    const includeInactive = query.all === 'true';
    return this.branchService.getAllBranches(includeInactive);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async createBranch(@Body() dto: CreateBranchDto) {
    return this.branchService.createBranch(dto);
  }

  @Get(':id/inventory')
  async getBranchInventory(@Param('id', ParseObjectIdPipe) id: string) {
    return this.branchService.getBranchInventory(id);
  }

  @Get(':id')
  async getBranch(@Param('id', ParseObjectIdPipe) id: string) {
    return this.branchService.getBranchById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async updateBranch(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    return this.branchService.updateBranch(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async deleteBranch(@Param('id', ParseObjectIdPipe) id: string) {
    await this.branchService.deleteBranch(id);
    return {
      success: true,
      message: 'Đã xóa chi nhánh thành công',
    };
  }
}
