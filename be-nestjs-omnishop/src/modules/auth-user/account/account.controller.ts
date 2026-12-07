import {
  Body,
  Controller,
  Delete,
  Get,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { createImageUploadOptions } from '../../../common/utils/upload.config';
import { AccountService } from './account.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Account } from './schemas/account.schema';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Get('profile')
  async getProfile(@CurrentUser() user: Account) {
    const data = await this.accountService.getProfile(String(user._id));
    return {
      success: true,
      data,
    };
  }

  @Put('profile')
  async updateProfile(@CurrentUser() user: Account, @Body() dto: UpdateProfileDto) {
    const updatedUser = await this.accountService.updateProfile(String(user._id), dto);
    return {
      success: true,
      message: 'Cập nhật thông tin tài khoản thành công',
      data: updatedUser,
    };
  }

  @Put('profile/avatar')
  @UseInterceptors(FileInterceptor('avatar', createImageUploadOptions('avatars', 'avatar', 5)))
  async updateAvatar(
    @CurrentUser() user: Account,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const updatedUser = await this.accountService.updateAvatar(String(user._id), file);
    return {
      success: true,
      message: 'Cập nhật ảnh đại diện thành công',
      data: updatedUser,
    };
  }

  @Put('change-password')
  async changePassword(@CurrentUser() user: Account, @Body() dto: ChangePasswordDto) {
    await this.accountService.changePassword(String(user._id), dto);
    return {
      success: true,
      message: 'Đổi mật khẩu thành công',
    };
  }

  @Delete('profile')
  async deleteOwnProfile(@CurrentUser() user: Account) {
    await this.accountService.softDeleteOwnProfile(String(user._id));
    return {
      success: true,
      message: 'Tài khoản đã được xóa mềm thành công',
    };
  }
}
