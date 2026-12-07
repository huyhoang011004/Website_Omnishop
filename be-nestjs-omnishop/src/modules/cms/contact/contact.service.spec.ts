import { jest } from '@jest/globals';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { Account, AccountRole } from '../../auth-user/account/schemas/account.schema';
import { ContactService } from './contact.service';
import type { ContactRepository } from './repositories/contact.repository';
import { Contact, ContactStatus, ContactSubject } from './schemas/contact.schema';

describe('ContactService', () => {
  let service: ContactService;
  let contactRepository: {
    create: jest.Mock<(...args: unknown[]) => Promise<Contact>>;
    findPaginatedContacts: jest.Mock<
      (...args: unknown[]) => Promise<{
        items: Contact[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }>
    >;
    findById: jest.Mock<(...args: unknown[]) => Promise<Contact | null>>;
    updateById: jest.Mock<(...args: unknown[]) => Promise<Contact | null>>;
    deleteById: jest.Mock<(...args: unknown[]) => Promise<Contact | null>>;
  };

  const ownerId = new Types.ObjectId();
  const otherUserId = new Types.ObjectId();
  const staffId = new Types.ObjectId();
  const adminId = new Types.ObjectId();
  const contactId = new Types.ObjectId();

  const makeAccount = (id: Types.ObjectId, role: AccountRole, email = 'user@test.com'): Account =>
    ({
      _id: id,
      name: 'Test User',
      email,
      role,
    }) as Account;

  const makeContact = (overrides: Partial<Contact> = {}): Contact => ({
    _id: contactId,
    fullName: 'Nguyen Van A',
    email: 'user@test.com',
    phone: '0901234567',
    subject: ContactSubject.PURCHASE_ADVICE,
    message: 'Cần tư vấn iPhone',
    status: ContactStatus.PENDING,
    notes: '',
    processedBy: null,
    user: ownerId,
    ...overrides,
  });

  beforeEach(() => {
    contactRepository = {
      create: jest.fn<(...args: unknown[]) => Promise<Contact>>(),
      findPaginatedContacts: jest.fn<
        (...args: unknown[]) => Promise<{
          items: Contact[];
          total: number;
          page: number;
          limit: number;
          totalPages: number;
        }>
      >(),
      findById: jest.fn<(...args: unknown[]) => Promise<Contact | null>>(),
      updateById: jest.fn<(...args: unknown[]) => Promise<Contact | null>>(),
      deleteById: jest.fn<(...args: unknown[]) => Promise<Contact | null>>(),
    };

    service = new ContactService(contactRepository as unknown as ContactRepository);
  });

  it('tạo phiếu liên hệ công khai gắn user khi đã đăng nhập hoặc null khi khách vãng lai', async () => {
    const owner = makeAccount(ownerId, AccountRole.USER);
    const created = makeContact();
    contactRepository.create.mockResolvedValue(created);

    const resWithUser = await service.submitContact(
      {
        fullName: 'Nguyen Van A',
        email: 'USER@test.com',
        phone: '0901234567',
        message: 'Cần tư vấn iPhone',
      },
      owner,
    );

    expect(contactRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@test.com',
        subject: ContactSubject.PURCHASE_ADVICE,
        user: ownerId,
      }),
    );
    expect(resWithUser).toEqual(created);

    await service.submitContact(
      {
        fullName: 'Khách',
        email: 'guest@test.com',
        phone: '0900000000',
        message: 'Hỏi giá',
      },
      null,
    );
    expect(contactRepository.create).toHaveBeenLastCalledWith(
      expect.objectContaining({ user: null }),
    );
  });

  it('lấy danh sách liên hệ có lọc và phân trang', async () => {
    const sample = makeContact();
    contactRepository.findPaginatedContacts.mockResolvedValue({
      items: [sample],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    const result = await service.getContacts({
      page: 1,
      limit: 10,
      status: ContactStatus.PENDING,
    });

    expect(contactRepository.findPaginatedContacts).toHaveBeenCalledWith(
      { status: ContactStatus.PENDING },
      1,
      10,
    );
    expect(result.items).toEqual([sample]);
    expect(result.pagination).toEqual({
      totalItems: 1,
      totalPages: 1,
      currentPage: 1,
      limit: 10,
    });
  });

  it('cập nhật trạng thái tuần tự hợp lệ và từ chối chuyển ngược trạng thái', async () => {
    const staff = makeAccount(staffId, AccountRole.STAFF, 'staff@test.com');
    const pendingContact = makeContact({ status: ContactStatus.PENDING });
    const inProgressContact = makeContact({ status: ContactStatus.IN_PROGRESS });

    contactRepository.findById.mockResolvedValueOnce(pendingContact);
    contactRepository.updateById.mockResolvedValueOnce(inProgressContact);

    const updated = await service.updateContactStatus(
      String(contactId),
      { status: ContactStatus.IN_PROGRESS, notes: 'Đã gọi khách' },
      staff,
    );
    expect(updated.status).toBe(ContactStatus.IN_PROGRESS);

    contactRepository.findById.mockResolvedValueOnce(inProgressContact);
    await expect(
      service.updateContactStatus(
        String(contactId),
        { status: ContactStatus.PENDING },
        staff,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  describe('softDeleteContact ownership', () => {
    it('cho phép chủ phiếu (user) tự hủy phiếu', async () => {
      const owner = makeAccount(ownerId, AccountRole.USER);
      const contact = makeContact({ user: ownerId, status: ContactStatus.PENDING });
      const cancelled = makeContact({ status: ContactStatus.CANCELLED, processedBy: ownerId });

      contactRepository.findById.mockResolvedValue(contact);
      contactRepository.updateById.mockResolvedValue(cancelled);

      const result = await service.softDeleteContact(String(contactId), owner);
      expect(result.status).toBe(ContactStatus.CANCELLED);
      expect(contactRepository.updateById).toHaveBeenCalledWith(String(contactId), {
        status: ContactStatus.CANCELLED,
        processedBy: ownerId,
      });
    });

    it('cho phép ADMIN và STAFF hủy phiếu của người khác', async () => {
      const admin = makeAccount(adminId, AccountRole.ADMIN, 'admin@test.com');
      const staff = makeAccount(staffId, AccountRole.STAFF, 'staff@test.com');
      const contact = makeContact({ user: ownerId, status: ContactStatus.PENDING });
      const cancelled = makeContact({ status: ContactStatus.CANCELLED });

      contactRepository.findById.mockResolvedValue(contact);
      contactRepository.updateById.mockResolvedValue(cancelled);

      await expect(service.softDeleteContact(String(contactId), admin)).resolves.toEqual(
        cancelled,
      );
      await expect(service.softDeleteContact(String(contactId), staff)).resolves.toEqual(
        cancelled,
      );
    });

    it('ném ForbiddenException khi user khác (không phải chủ phiếu/ADMIN/STAFF) cố hủy phiếu', async () => {
      const stranger = makeAccount(otherUserId, AccountRole.USER, 'stranger@test.com');
      const contact = makeContact({ user: ownerId, status: ContactStatus.PENDING });

      contactRepository.findById.mockResolvedValue(contact);

      await expect(service.softDeleteContact(String(contactId), stranger)).rejects.toThrow(
        ForbiddenException,
      );
      expect(contactRepository.updateById).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi hủy phiếu đã ở trạng thái Đã xử lý', async () => {
      const admin = makeAccount(adminId, AccountRole.ADMIN);
      const resolvedContact = makeContact({ status: ContactStatus.RESOLVED });

      contactRepository.findById.mockResolvedValue(resolvedContact);

      await expect(service.softDeleteContact(String(contactId), admin)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('ném NotFoundException khi phiếu không tồn tại', async () => {
      const admin = makeAccount(adminId, AccountRole.ADMIN);
      contactRepository.findById.mockResolvedValue(null);

      await expect(service.softDeleteContact(String(contactId), admin)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  it('xóa vĩnh viễn phiếu liên hệ hoặc ném NotFoundException nếu không tồn tại', async () => {
    contactRepository.deleteById.mockResolvedValueOnce(makeContact());
    await expect(service.deleteContact(String(contactId))).resolves.toBeUndefined();

    contactRepository.deleteById.mockResolvedValueOnce(null);
    await expect(service.deleteContact(String(contactId))).rejects.toThrow(NotFoundException);
  });
});
