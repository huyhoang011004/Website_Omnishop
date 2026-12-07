import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { createImageUploadOptions } from '../../../common/utils/upload.config';
import { Account, AccountRole } from '../account/schemas/account.schema';
import {
  PendingStudentQueryDto,
  UpdateStudentProfileDto,
  VerifyStudentProfileDto,
} from './dto/student-profile.dto';
import { StudentProfileService } from './student-profile.service';

@Controller('student-profile')
@UseGuards(JwtAuthGuard)
export class StudentProfileController {
  constructor(private readonly studentProfileService: StudentProfileService) {}

  @Post('upload-card')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('studentCardImage', createImageUploadOptions('verify', 'hssv', 5)),
  )
  async uploadCard(
    @CurrentUser() user: Account,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const profile = await this.studentProfileService.uploadCard(String(user._id), file);
    return {
      success: true,
      message: 'Tải lên ảnh thẻ HSSV thành công',
      data: profile,
    };
  }

  @Post('update')
  @HttpCode(HttpStatus.OK)
  async updateProfile(@CurrentUser() user: Account, @Body() dto: UpdateStudentProfileDto) {
    const profile = await this.studentProfileService.updateProfile(String(user._id), dto);
    return {
      success: true,
      message: 'Cập nhật thông tin HSSV thành công',
      data: profile,
    };
  }

  @Get('me')
  async getMyProfile(@CurrentUser() user: Account) {
    const profile = await this.studentProfileService.getMyProfile(String(user._id));
    return {
      success: true,
      data: profile,
    };
  }

  @Get('management/pending')
  @UseGuards(RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async getPendingProfiles(@Query() query: PendingStudentQueryDto) {
    const result = await this.studentProfileService.getPendingProfiles(query);
    return {
      success: true,
      data: result.items,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  @Put('management/verify/:id')
  @UseGuards(RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async verifyProfile(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: VerifyStudentProfileDto,
  ) {
    return this.studentProfileService.verifyProfile(id, dto);
  }
}
