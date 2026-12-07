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
import { CurrentUser } from '../../../common/guards/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { OptionalJwtGuard } from '../../../common/guards/optional-jwt.guard';
import { Roles } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { ContactService } from './contact.service';
import {
  QueryContactsDto,
  SubmitContactDto,
  UpdateContactStatusDto,
} from './dto/contact.dto';

@Controller('contacts')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post('submit')
  @UseGuards(OptionalJwtGuard)
  @HttpCode(HttpStatus.CREATED)
  async submitContact(
    @Body() dto: SubmitContactDto,
    @CurrentUser() currentUser: Account | null,
  ) {
    const data = await this.contactService.submitContact(dto, currentUser);
    return {
      success: true,
      message:
        'Thông tin phản hồi của bạn đã được gửi đi thành công. Chúng tôi sẽ liên hệ lại sớm nhất!',
      data,
    };
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async getContacts(@Query() query: QueryContactsDto) {
    const { items, pagination } = await this.contactService.getContacts(query);
    return {
      success: true,
      pagination,
      data: items,
    };
  }

  @Put('update/:contactId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN, AccountRole.STAFF)
  async updateContactStatus(
    @Param('contactId', ParseObjectIdPipe) contactId: string,
    @Body() dto: UpdateContactStatusDto,
    @CurrentUser() currentUser: Account,
  ) {
    const data = await this.contactService.updateContactStatus(contactId, dto, currentUser);
    return {
      success: true,
      message: 'Cập nhật trạng thái phiếu hỗ trợ thành công',
      data,
    };
  }

  @Patch('soft-delete/:contactId')
  @UseGuards(JwtAuthGuard)
  async softDeleteContact(
    @Param('contactId', ParseObjectIdPipe) contactId: string,
    @CurrentUser() currentUser: Account,
  ) {
    const data = await this.contactService.softDeleteContact(contactId, currentUser);
    return {
      success: true,
      message: 'Đã hủy phiếu hỗ trợ thành công',
      data,
    };
  }

  @Delete('delete/:contactId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.ADMIN)
  async deleteContact(@Param('contactId', ParseObjectIdPipe) contactId: string) {
    await this.contactService.deleteContact(contactId);
    return {
      success: true,
      message: 'Xóa phiếu hỗ trợ thành công',
    };
  }
}
