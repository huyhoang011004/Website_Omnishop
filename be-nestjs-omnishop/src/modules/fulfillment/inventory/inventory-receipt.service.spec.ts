import { jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { ProductCondition, type Product } from '../../catalog/product/schemas/product.schema';
import type { BranchRepository } from '../branch/repositories/branch.repository';
import { InventoryReceiptService } from './inventory-receipt.service';
import type { InventoryRepository } from './repositories/inventory.repository';
import type { StockReceiptRepository } from './repositories/stock-receipt.repository';
import type { Inventory } from './schemas/inventory.schema';
import { StockReceiptStatus, type StockReceipt } from './schemas/stock-receipt.schema';

function createProductFixture(id: Types.ObjectId, sku: string): Product {
  return {
    _id: id,
    name: 'iPhone 16',
    slug: 'iphone-16',
    images: [],
    category: new Types.ObjectId(),
    brand: 'Apple',
    condition: ProductCondition.NEW,
    warrantyPeriod: '12 tháng',
    ratingsAverage: 0,
    ratingsCount: 0,
    discountDMember: 1,
    tradeInBonus: 0,
    variants: [{ color: 'Đen', price: 20000000, importPrice: 18000000, sku }],
    isActive: true,
  };
}

describe('InventoryReceiptService - MongoDB Transactions', () => {
  const branchId = new Types.ObjectId();
  const productId = new Types.ObjectId();
  const receiptId = new Types.ObjectId();

  let mockSession: {
    withTransaction: jest.Mock<(fn: () => Promise<void>) => Promise<void>>;
    endSession: jest.Mock<() => Promise<void>>;
  };
  let stockReceiptRepository: {
    startSession: jest.Mock<() => Promise<unknown>>;
    generateReceiptNumber: jest.Mock<() => Promise<string>>;
    create: jest.Mock<(data: Partial<StockReceipt>) => Promise<StockReceipt>>;
    findByIdPopulated: jest.Mock<() => Promise<StockReceipt | null>>;
    findById: jest.Mock<() => Promise<StockReceipt | null>>;
    updateById: jest.Mock<() => Promise<StockReceipt | null>>;
    paginateReceipts: jest.Mock<() => Promise<unknown>>;
  };
  let inventoryRepository: {
    incrementStock: jest.Mock<() => Promise<unknown>>;
    findByProductSkuBranch: jest.Mock<() => Promise<Inventory | null>>;
    upsertStock: jest.Mock<() => Promise<unknown>>;
  };
  let productRepository: {
    findById: jest.Mock<() => Promise<Product | null>>;
  };
  let branchRepository: {
    findById: jest.Mock<() => Promise<{ _id: Types.ObjectId } | null>>;
  };
  let receiptService: InventoryReceiptService;

  beforeEach(() => {
    mockSession = {
      withTransaction: jest.fn(async (fn: () => Promise<void>) => {
        await fn();
      }),
      endSession: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    };
    stockReceiptRepository = {
      startSession: jest.fn<() => Promise<unknown>>().mockResolvedValue(mockSession),
      generateReceiptNumber: jest.fn<() => Promise<string>>().mockResolvedValue('SR-2026-001'),
      create: jest.fn<(data: Partial<StockReceipt>) => Promise<StockReceipt>>(),
      findByIdPopulated: jest.fn<() => Promise<StockReceipt | null>>(),
      findById: jest.fn<() => Promise<StockReceipt | null>>(),
      updateById: jest.fn<() => Promise<StockReceipt | null>>(),
      paginateReceipts: jest.fn<() => Promise<unknown>>(),
    };
    inventoryRepository = {
      incrementStock: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
      findByProductSkuBranch: jest.fn<() => Promise<Inventory | null>>(),
      upsertStock: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
    };
    productRepository = {
      findById: jest.fn<() => Promise<Product | null>>(),
    };
    branchRepository = {
      findById: jest.fn<() => Promise<{ _id: Types.ObjectId } | null>>().mockResolvedValue({
        _id: branchId,
      }),
    };

    receiptService = new InventoryReceiptService(
      stockReceiptRepository as unknown as StockReceiptRepository,
      inventoryRepository as unknown as InventoryRepository,
      productRepository as unknown as ProductRepository,
      branchRepository as unknown as BranchRepository,
    );
  });

  it('createStockReceipt chạy trong MongoDB transaction và cộng tồn kho', async () => {
    const product = createProductFixture(productId, 'IP16-BLK');
    const createdReceipt: StockReceipt = {
      _id: receiptId,
      receiptNumber: 'SR-2026-001',
      product: productId,
      variantIndex: 0,
      branch: branchId,
      quantity: 5,
      notes: 'Nhập thêm',
      receiptDate: new Date(),
      status: StockReceiptStatus.COMPLETED,
    };

    productRepository.findById.mockResolvedValue(product);
    stockReceiptRepository.create.mockResolvedValue(createdReceipt);
    stockReceiptRepository.findByIdPopulated.mockResolvedValue(createdReceipt);

    const res = await receiptService.createStockReceipt({
      productId: String(productId),
      variantIndex: 0,
      branchId: String(branchId),
      quantity: 5,
      notes: 'Nhập thêm',
    });

    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    expect(inventoryRepository.incrementStock).toHaveBeenCalledWith(
      productId,
      'IP16-BLK',
      branchId,
      5,
      mockSession,
    );
    expect(res.receiptNumber).toBe('SR-2026-001');
  });

  it('createStockReceipt ném NotFoundException nếu branch không tồn tại và retry khi trùng receiptNumber (11000)', async () => {
    const product = createProductFixture(productId, 'IP16-BLK');
    productRepository.findById.mockResolvedValue(product);
    branchRepository.findById.mockResolvedValueOnce(null);

    await expect(
      receiptService.createStockReceipt({
        productId: String(productId),
        variantIndex: 0,
        branchId: String(branchId),
        quantity: 5,
      }),
    ).rejects.toThrow(NotFoundException);

    const createdReceipt: StockReceipt = {
      _id: receiptId,
      receiptNumber: 'SR-2026-002',
      product: productId,
      variantIndex: 0,
      branch: branchId,
      quantity: 3,
      notes: '',
      receiptDate: new Date(),
      status: StockReceiptStatus.COMPLETED,
    };
    branchRepository.findById.mockResolvedValue({ _id: branchId });
    stockReceiptRepository.create
      .mockRejectedValueOnce({ code: 11000 })
      .mockResolvedValueOnce(createdReceipt);
    stockReceiptRepository.findByIdPopulated.mockResolvedValue(createdReceipt);

    const retried = await receiptService.createStockReceipt({
      productId: String(productId),
      variantIndex: 0,
      branchId: String(branchId),
      quantity: 3,
    });
    expect(retried.receiptNumber).toBe('SR-2026-002');
    expect(mockSession.withTransaction).toHaveBeenCalledTimes(3);
  });

  it('cancelStockReceipt chạy trong MongoDB transaction, hoàn lại tồn kho và đổi status cancelled', async () => {
    const product = createProductFixture(productId, 'IP16-BLK');
    const existingReceipt: StockReceipt = {
      _id: receiptId,
      receiptNumber: 'SR-2026-001',
      product: productId,
      variantIndex: 0,
      branch: branchId,
      quantity: 5,
      notes: '',
      receiptDate: new Date(),
      status: StockReceiptStatus.COMPLETED,
    };
    const cancelledReceipt: StockReceipt = {
      ...existingReceipt,
      status: StockReceiptStatus.CANCELLED,
    };

    stockReceiptRepository.findById.mockResolvedValue(existingReceipt);
    productRepository.findById.mockResolvedValue(product);
    inventoryRepository.findByProductSkuBranch.mockResolvedValue({
      _id: new Types.ObjectId(),
      product: productId,
      sku: 'IP16-BLK',
      branch: branchId,
      stock: 15,
      lowStockThreshold: 5,
    });
    stockReceiptRepository.updateById.mockResolvedValue(cancelledReceipt);

    const res = await receiptService.cancelStockReceipt(String(receiptId));

    expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    expect(inventoryRepository.upsertStock).toHaveBeenCalledWith(
      productId,
      'IP16-BLK',
      branchId,
      10,
      mockSession,
    );
    expect(res.status).toBe(StockReceiptStatus.CANCELLED);
  });

  it('cancelStockReceipt ném BadRequestException nếu phiếu đã bị huỷ', async () => {
    stockReceiptRepository.findById.mockResolvedValue({
      _id: receiptId,
      receiptNumber: 'SR-2026-001',
      product: productId,
      variantIndex: 0,
      branch: branchId,
      quantity: 5,
      notes: '',
      receiptDate: new Date(),
      status: StockReceiptStatus.CANCELLED,
    });

    await expect(receiptService.cancelStockReceipt(String(receiptId))).rejects.toThrow(
      BadRequestException,
    );
    expect(mockSession.endSession).toHaveBeenCalledTimes(1);
  });
});
