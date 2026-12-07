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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { AccountService } from './account.service';
import {
  AdminCreateAccountDto,
  AdminGetUsersQueryDto,
  AdminUpdateAccountDto,
} from './dto/admin-account.dto';
import { AccountRole } from './schemas/account.schema';

@Controller('accounts/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.ADMIN)
export class AccountAdminController {
  constructor(private readonly accountService: AccountService) {}

  @Get('get-all-users')
  async getAllUsers(@Query() query: AdminGetUsersQueryDto) {
    return this.accountService.getAllUsersForAdmin(query);
  }

  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  async createAccount(@Body() dto: AdminCreateAccountDto) {
    const data = await this.accountService.createAccountByAdmin(dto);
    return {
      success: true,
      message: 'Tạo tài khoản thành công',
      data,
    };
  }

  @Put('update/:id')
  async updateAccount(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: AdminUpdateAccountDto,
  ) {
    const updatedUser = await this.accountService.updateAccountByAdmin(id, dto);
    return {
      success: true,
      message: 'Cập nhật người dùng thành công',
      data: updatedUser,
    };
  }

  @Patch('soft-delete/:id')
  async toggleSoftDelete(@Param('id', ParseObjectIdPipe) id: string) {
    const { user, isDeleted } = await this.accountService.toggleSoftDeleteByAdmin(id);
    return {
      success: true,
      message: isDeleted ? 'Đã khóa tài khoản thành công' : 'Đã mở khóa tài khoản thành công',
      data: user,
    };
  }

  @Delete('delete/:id')
  async hardDelete(@Param('id', ParseObjectIdPipe) id: string) {
    await this.accountService.hardDeleteByAdmin(id);
    return {
      success: true,
      message: 'Đã xóa vĩnh viễn người dùng',
    };
  }
}
