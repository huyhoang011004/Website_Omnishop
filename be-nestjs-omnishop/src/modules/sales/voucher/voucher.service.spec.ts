import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Types } from 'mongoose';
import { StudentProfileRepository } from '../../auth-user/student-profile/repositories/student-profile.repository';
import { HssvVerificationStatus } from '../../auth-user/student-profile/schemas/student-profile.schema';
import { CreateVoucherDto } from './dto/voucher.dto';
import { VoucherRepository } from './repositories/voucher.repository';
import { VoucherUsage } from './schemas/voucher-usage.schema';
import { Voucher, VoucherDiscountType } from './schemas/voucher.schema';
import { VoucherCalculatorService } from './voucher-calculator.service';
import { VoucherService } from './voucher.service';

describe('VoucherService & VoucherCalculatorService', () => {
  let voucherService: VoucherService;
  let calculatorService: VoucherCalculatorService;
  let voucherRepo: jest.Mocked<VoucherRepository>;
  let studentProfileRepo: jest.Mocked<StudentProfileRepository>;

  const userId = new Types.ObjectId().toHexString();
  const futureDate = new Date(Date.now() + 86400_000);
  const pastDate = new Date(Date.now() - 86400_000);

  beforeEach(() => {
    voucherRepo = {
      findByCode: jest.fn(),
      findActiveByCode: jest.fn(),
      findValidForCalculation: jest.fn(),
      findAvailableVouchers: jest.fn(),
      countUserVoucherUsage: jest.fn(),
      findMany: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    } as unknown as jest.Mocked<VoucherRepository>;

    studentProfileRepo = {
      findOne: jest.fn(),
    } as unknown as jest.Mocked<StudentProfileRepository>;

    voucherService = new VoucherService(voucherRepo, studentProfileRepo);
    calculatorService = new VoucherCalculatorService(voucherRepo, studentProfileRepo);
  });

  describe('CreateVoucherDto validation', () => {
    it('rejects when expiryDate <= startDate', async () => {
      const dto = plainToInstance(CreateVoucherDto, {
        code: 'SALE10',
        discountType: VoucherDiscountType.FIXED,
        discountValue: 50000,
        startDate: '2026-12-10T00:00:00.000Z',
        expiryDate: '2026-12-09T00:00:00.000Z',
      });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'expiryDate')).toBe(true);
    });

    it('validates nested HssvTierDto fields strictly', async () => {
      const dto = plainToInstance(CreateVoucherDto, {
        code: 'HSSV2026',
        discountType: VoucherDiscountType.HSSV_TIERED,
        startDate: '2026-12-01T00:00:00.000Z',
        expiryDate: '2026-12-30T00:00:00.000Z',
        hssvTiers: [{ minOrderValue: -100 }],
      });
      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('VoucherCalculatorService', () => {
    it('calculates percentage discount with maxDiscount cap', async () => {
      const voucher = {
        _id: new Types.ObjectId(),
        code: 'PCT10',
        discountType: VoucherDiscountType.PERCENTAGE,
        discountValue: 10,
        maxDiscount: 200000,
        minOrderAmount: 1000000,
        isHSSVOnly: false,
        hssvTiers: [],
        startDate: pastDate,
        expiryDate: futureDate,
        usageLimit: 100,
        usedCount: 5,
        maxUsagePerUser: 2,
        isActive: true,
      } as Voucher;

      voucherRepo.findValidForCalculation.mockResolvedValue(voucher);
      voucherRepo.countUserVoucherUsage.mockResolvedValue(0);

      const res = await calculatorService.calculateDiscount('pct10', 5000000, userId);
      expect(res.discount).toBe(200000);
      expect(res.reason).toBeNull();
    });

    it('returns 0 when voucher usageLimit is exhausted', async () => {
      voucherRepo.findValidForCalculation.mockResolvedValue({
        code: 'FULL',
        usageLimit: 10,
        usedCount: 10,
      } as Voucher);

      const res = await calculatorService.calculateDiscount('FULL', 1000000, userId);
      expect(res.discount).toBe(0);
      expect(res.reason).toBe('Mã đã hết hạn hoặc hết lượt');
    });

    it('calculates hssv_tiered without mutating original hssvTiers array', async () => {
      const tiers = [
        { minOrderValue: 5000000, discountAmount: 200000 },
        { minOrderValue: 15000000, discountAmount: 500000 },
        { minOrderValue: 10000000, discountAmount: 300000 },
      ];
      const voucher = {
        _id: new Types.ObjectId(),
        code: 'HSSV',
        discountType: VoucherDiscountType.HSSV_TIERED,
        minOrderAmount: 0,
        isHSSVOnly: true,
        hssvTiers: tiers,
        startDate: pastDate,
        expiryDate: futureDate,
        usageLimit: 50,
        usedCount: 0,
        maxUsagePerUser: 1,
        isActive: true,
      } as Voucher;

      voucherRepo.findValidForCalculation.mockResolvedValue(voucher);
      voucherRepo.countUserVoucherUsage.mockResolvedValue(0);
      studentProfileRepo.findOne.mockResolvedValue({
        isHSSVVerified: HssvVerificationStatus.VERIFIED,
      } as never);

      const res = await calculatorService.calculateDiscount('HSSV', 12000000, userId);
      expect(res.discount).toBe(300000);
      // Thứ tự mảng gốc không bị thay đổi bởi .sort()
      expect(tiers[0].minOrderValue).toBe(5000000);
      expect(tiers[1].minOrderValue).toBe(15000000);
    });
  });

  describe('VoucherService CRUD', () => {
    it('throws BadRequestException on duplicate voucher code', async () => {
      voucherRepo.findByCode.mockResolvedValue({ code: 'DUP' } as Voucher);
      await expect(
        voucherService.createVoucher({
          code: 'dup',
          discountType: VoucherDiscountType.FIXED,
          discountValue: 50000,
          startDate: pastDate.toISOString(),
          expiryDate: futureDate.toISOString(),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when voucher code does not exist', async () => {
      voucherRepo.findActiveByCode.mockResolvedValue(null);
      await expect(voucherService.getVoucherByCode('UNKNOWN')).rejects.toThrow(NotFoundException);
    });
  });

  describe('VoucherRepository.incrementUserUsageIfAvailable', () => {
    function buildRepo() {
      const countDocuments = jest.fn<() => Promise<number>>().mockResolvedValue(0);
      const voucherModel = { db: { collection: jest.fn().mockReturnValue({ countDocuments }) } };
      const usageFindOneChain = { lean: jest.fn().mockReturnThis(), exec: jest.fn<() => Promise<unknown>>().mockResolvedValue(null) };
      const usageUpdateChain = { lean: jest.fn().mockReturnThis(), exec: jest.fn<() => Promise<unknown>>() };
      const voucherUsageModel = {
        findOne: jest.fn().mockReturnValue(usageFindOneChain),
        updateOne: jest.fn<() => Promise<unknown>>().mockResolvedValue({}),
        findOneAndUpdate: jest.fn().mockReturnValue(usageUpdateChain),
      };
      const repo = new VoucherRepository(voucherModel as never, voucherUsageModel as never);
      return { repo, voucherUsageModel, usageUpdateChain };
    }

    it('ignores DuplicateKeyError (11000) during seed and increments atomically', async () => {
      const { repo, voucherUsageModel, usageUpdateChain } = buildRepo();
      voucherUsageModel.updateOne.mockRejectedValueOnce({ code: 11000 });
      usageUpdateChain.exec.mockResolvedValueOnce({ count: 1 } as VoucherUsage);

      await expect(repo.incrementUserUsageIfAvailable('once', userId, 1)).resolves.toBe(true);
    });

    it('returns false gracefully when concurrent transaction hits WriteConflict (112)', async () => {
      const { repo, usageUpdateChain } = buildRepo();
      usageUpdateChain.exec.mockRejectedValueOnce({
        code: 112,
        errorLabels: ['TransientTransactionError'],
      });

      await expect(repo.incrementUserUsageIfAvailable('once', userId, 1)).resolves.toBe(false);
    });
  });
});
