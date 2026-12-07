import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import {
  QueryContactsDto,
  SubmitContactDto,
  UpdateContactStatusDto,
} from './dto/contact.dto';
import { ContactRepository } from './repositories/contact.repository';
import { Contact, ContactStatus, ContactSubject } from './schemas/contact.schema';

export interface ContactPaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

@Injectable()
export class ContactService {
  constructor(private readonly contactRepository: ContactRepository) {}

  async submitContact(dto: SubmitContactDto, currentUser?: Account | null): Promise<Contact> {
    return this.contactRepository.create({
      fullName: dto.fullName,
      email: dto.email.toLowerCase(),
      phone: dto.phone,
      subject: dto.subject ?? ContactSubject.PURCHASE_ADVICE,
      message: dto.message,
      user: currentUser?._id ?? null,
    });
  }

  async getContacts(
    query: QueryContactsDto,
  ): Promise<{ items: Contact[]; pagination: ContactPaginationMeta }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const filter: Record<string, unknown> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.subject) {
      filter.subject = query.subject;
    }

    const result = await this.contactRepository.findPaginatedContacts(filter, page, limit);
    return {
      items: result.items,
      pagination: {
        totalItems: result.total,
        totalPages: Math.ceil(result.total / result.limit),
        currentPage: result.page,
        limit: result.limit,
      },
    };
  }

  async updateContactStatus(
    contactId: string,
    dto: UpdateContactStatusDto,
    currentUser: Account,
  ): Promise<Contact> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) {
      throw new NotFoundException('Không tìm thấy phiếu yêu cầu này');
    }

    const updatePayload: Partial<Contact> = {
      processedBy: currentUser._id,
    };

    if (dto.status && dto.status !== contact.status) {
      this.validateStatusTransition(contact, dto.status, currentUser);
      updatePayload.status = dto.status;
    }

    if (dto.notes !== undefined) {
      updatePayload.notes = dto.notes;
    }

    const updated = await this.contactRepository.updateById(contactId, updatePayload);
    if (!updated) {
      throw new NotFoundException('Không tìm thấy phiếu yêu cầu này');
    }

    return updated;
  }

  async softDeleteContact(contactId: string, currentUser: Account): Promise<Contact> {
    const contact = await this.contactRepository.findById(contactId);
    if (!contact) {
      throw new NotFoundException('Không tìm thấy phiếu yêu cầu');
    }

    const isPrivileged =
      currentUser.role === AccountRole.ADMIN || currentUser.role === AccountRole.STAFF;
    const isOwner =
      contact.user !== null &&
      contact.user !== undefined &&
      String(contact.user) === String(currentUser._id);

    if (!isPrivileged && !isOwner) {
      throw new ForbiddenException(
        'Quyền truy cập bị từ chối: Chỉ có Admin, Nhân viên hoặc chính người tạo phiếu mới có quyền hủy',
      );
    }

    if (contact.status === ContactStatus.RESOLVED) {
      throw new BadRequestException('Không thể hủy phiếu hỗ trợ đã được xử lý xong');
    }

    const updated = await this.contactRepository.updateById(contactId, {
      status: ContactStatus.CANCELLED,
      processedBy: currentUser._id,
    });
    if (!updated) {
      throw new NotFoundException('Không tìm thấy phiếu yêu cầu');
    }

    return updated;
  }

  async deleteContact(contactId: string): Promise<void> {
    const deleted = await this.contactRepository.deleteById(contactId);
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy phiếu để xóa');
    }
  }

  private validateStatusTransition(
    contact: Contact,
    nextStatus: ContactStatus,
    currentUser: Account,
  ): void {
    if (
      contact.status === ContactStatus.RESOLVED ||
      contact.status === ContactStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Không thể thay đổi trạng thái của phiếu đã ở trạng thái "${contact.status}"`,
      );
    }

    if (nextStatus === ContactStatus.IN_PROGRESS && contact.status !== ContactStatus.PENDING) {
      throw new BadRequestException(
        'Chỉ có thể chuyển sang "Đang xử lý" khi trạng thái hiện tại là "Chưa xử lý"',
      );
    }

    if (nextStatus === ContactStatus.RESOLVED && contact.status !== ContactStatus.IN_PROGRESS) {
      throw new BadRequestException(
        'Chỉ có thể chuyển sang "Đã xử lý" khi trạng thái hiện tại là "Đang xử lý"',
      );
    }

    if (nextStatus === ContactStatus.PENDING) {
      throw new BadRequestException('Không thể chuyển trạng thái quay trở lại "Chưa xử lý"');
    }

    if (nextStatus === ContactStatus.CANCELLED) {
      const isPrivileged =
        currentUser.role === AccountRole.ADMIN || currentUser.role === AccountRole.STAFF;
      const isCreator =
        (contact.user !== null &&
          contact.user !== undefined &&
          String(contact.user) === String(currentUser._id)) ||
        (Boolean(contact.email) &&
          Boolean(currentUser.email) &&
          contact.email.toLowerCase() === currentUser.email.toLowerCase());

      if (!isPrivileged && !isCreator) {
        throw new ForbiddenException(
          'Quyền truy cập bị từ chối: Chỉ có Admin hoặc chính người tạo phiếu mới có quyền hủy',
        );
      }
    }
  }
}
