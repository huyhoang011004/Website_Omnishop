import { jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import type { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { JwtService } from '@nestjs/jwt';
import { Model, Types } from 'mongoose';
import type { JwtAuthGuard as JwtAuthGuardType } from '../../../common/guards/jwt-auth.guard';
import { ROLES_KEY } from '../../../common/guards/roles.decorator';
import { RolesGuard } from '../../../common/guards/roles.guard';
import type { AccountRepository } from '../../auth-user/account/repositories/account.repository';
import { AccountRole } from '../../auth-user/account/schemas/account.schema';
import type { CategoryRepository } from '../../catalog/category/repositories/category.repository';
import type { ProductRepository } from '../../catalog/product/repositories/product.repository';
import { ProductCondition, type Product } from '../../catalog/product/schemas/product.schema';
import type { BranchRepository } from '../branch/repositories/branch.repository';
import type { InventoryQueryService as InventoryQueryServiceType } from './inventory-query.service';
import type { InventoryController as InventoryControllerType } from './inventory.controller';
import {
  DEFAULT_LOW_STOCK_THRESHOLD,
  GLOBAL_CONFIG_SKU,
  InventoryRepository,
} from './repositories/inventory.repository';
import { Inventory } from './schemas/inventory.schema';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let InventoryQueryServiceCtor: typeof InventoryQueryServiceType;
let InventoryControllerCtor: typeof InventoryControllerType;
let JwtAuthGuardCtor: typeof JwtAuthGuardType;

beforeAll(async () => {
  ({ InventoryQueryService: InventoryQueryServiceCtor } = await import('./inventory-query.service'));
  ({ InventoryController: InventoryControllerCtor } = await import('./inventory.controller'));
  ({ JwtAuthGuard: JwtAuthGuardCtor } = await import('../../../common/guards/jwt-auth.guard'));
});

function createProductFixture(id: Types.ObjectId, name: string, sku: string, stock: number): Product {
  return {
    _id: id,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    images: [{ url: '/uploads/test.jpg', isUploaded: true, isThumbnail: true, alt: name }],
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
    inventories: [{ product: id, sku, branch: new Types.ObjectId(), stock }],
  };
}

describe('Inventory Module (Repository Aggregation, Query Service, Guards)', () => {
  const branchId = new Types.ObjectId();
  const productId = new Types.ObjectId();

  describe('InventoryRepository - Aggregation & GLOBAL_CONFIG_DUMMY fallback', () => {
    it('xây dựng MongoDB Aggregation pipeline ($lookup, $filter, $facet) cho low-stock & out-of-stock', async () => {
      const lowStockProduct = createProductFixture(new Types.ObjectId(), 'Low Stock', 'SKU-3', 3);

      const toArrayMock = jest
        .fn<() => Promise<unknown[]>>()
        .mockResolvedValue([{ total: [{ count: 1 }], paginatedData: [lowStockProduct] }]);
      const aggregateMock = jest.fn(() => ({ toArray: toArrayMock }));

      const mockModel = {
        db: { collection: jest.fn(() => ({ aggregate: aggregateMock })) },
        findOne: jest.fn(),
      } as unknown as Model<Inventory>;

      const repo = new InventoryRepository(mockModel);
      const result = await repo.aggregateProductsByStockStatus({
        categoryFilter: {},
        targetBranchIds: [branchId],
        threshold: 5,
        stockFilter: 'low-stock',
        page: 1,
        limit: 10,
      });

      expect(result.total).toBe(1);
      expect(result.items[0]?.name).toBe('Low Stock');

      const pipeline = (aggregateMock.mock.calls as unknown[][])[0]?.[0] as Record<
        string,
        unknown
      >[];
      expect(pipeline.some((stage) => '$lookup' in stage)).toBe(true);
      expect(pipeline.some((stage) => '$facet' in stage)).toBe(true);
      const matchStatusStage = pipeline.find(
        (stage) =>
          '$match' in stage &&
          typeof stage.$match === 'object' &&
          stage.$match !== null &&
          'overallStatus' in (stage.$match as Record<string, unknown>),
      );
      expect(matchStatusStage).toEqual({ $match: { overallStatus: 'low-stock' } });
    });

    it('fallback GLOBAL_CONFIG_DUMMY -> bất kỳ config -> mặc định 5 cho lowStockThreshold', async () => {
      const repo = new InventoryRepository({} as Model<Inventory>);
      const findOneSpy = jest
        .spyOn(repo, 'findOne')
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ lowStockThreshold: 8 } as Inventory);

      const legacy = await repo.getLowStockConfig();
      expect(findOneSpy).toHaveBeenNthCalledWith(1, { sku: GLOBAL_CONFIG_SKU });
      expect(findOneSpy).toHaveBeenNthCalledWith(2, {});
      expect(legacy.lowStockThreshold).toBe(8);

      findOneSpy.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
      const fallback = await repo.getLowStockConfig();
      expect(fallback.lowStockThreshold).toBe(DEFAULT_LOW_STOCK_THRESHOLD);
    });
  });

  describe('InventoryQueryService', () => {
    let service: InventoryQueryServiceType;
    let inventoryRepository: {
      getLowStockConfig: jest.Mock<() => Promise<{ lowStockThreshold: number }>>;
      aggregateProductsByStockStatus: jest.Mock<() => Promise<{ items: Product[]; total: number }>>;
      upsertStock: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
      upsertLowStockThreshold: jest.Mock<(threshold: number) => Promise<Inventory>>;
    };
    let branchRepository: {
      findMany: jest.Mock<() => Promise<Array<{ _id: Types.ObjectId }>>>;
      findById: jest.Mock<(id: string) => Promise<{ _id: Types.ObjectId } | null>>;
    };
    let productRepository: {
      findById: jest.Mock<(id: string) => Promise<Product | null>>;
      findOneWithRelations: jest.Mock<(filter: Record<string, unknown>) => Promise<Product | null>>;
    };

    beforeEach(() => {
      inventoryRepository = {
        getLowStockConfig: jest
          .fn<() => Promise<{ lowStockThreshold: number }>>()
          .mockResolvedValue({ lowStockThreshold: 5 }),
        aggregateProductsByStockStatus: jest.fn(),
        upsertStock: jest.fn<() => Promise<unknown>>().mockResolvedValue(null),
        upsertLowStockThreshold: jest.fn(),
      };
      branchRepository = {
        findMany: jest.fn<() => Promise<Array<{ _id: Types.ObjectId }>>>().mockResolvedValue([
          { _id: branchId },
        ]),
        findById: jest.fn(),
      };
      productRepository = {
        findById: jest.fn(),
        findOneWithRelations: jest.fn(),
      };
      const categoryRepository = {
        findById: jest.fn(),
        findBySlug: jest.fn(),
        findMany: jest.fn(),
      } as unknown as CategoryRepository;
      const configService = { get: jest.fn(() => 'http://localhost:5000') } as unknown as ConfigService;

      service = new InventoryQueryServiceCtor(
        inventoryRepository as unknown as InventoryRepository,
        branchRepository as unknown as BranchRepository,
        categoryRepository,
        productRepository as unknown as ProductRepository,
        configService,
      );
    });

    it('trả về danh sách low-stock, out-of-stock và by-branch theo kết quả aggregation', async () => {
      const lowProduct = createProductFixture(new Types.ObjectId(), 'iPhone 15 Low', 'IP15-LOW', 2);
      const outProduct = createProductFixture(new Types.ObjectId(), 'iPhone 15 Out', 'IP15-OUT', 0);

      inventoryRepository.aggregateProductsByStockStatus
        .mockResolvedValueOnce({ items: [lowProduct], total: 1 })
        .mockResolvedValueOnce({ items: [outProduct], total: 1 })
        .mockResolvedValueOnce({ items: [lowProduct], total: 1 });

      const lowRes = await service.getLowStockProducts({ page: 1, limit: 10 });
      expect(lowRes.threshold).toBe(5);
      expect(lowRes.products[0]?.name).toBe('iPhone 15 Low');

      const outRes = await service.getOutOfStockProducts({ page: 1, limit: 10 });
      expect(outRes.products[0]?.name).toBe('iPhone 15 Out');

      const branchRes = await service.getProductsByBranch({
        branchId: String(branchId),
        stockFilter: 'low-stock',
      });
      expect(branchRes.pagination.totalItems).toBe(1);
    });

    it('updateProductStock kiểm tra branch tồn tại và upsert tồn kho theo SKU', async () => {
      const product = createProductFixture(productId, 'iPhone 16', 'IP16-BLK', 10);
      productRepository.findById.mockResolvedValue(product);
      branchRepository.findById.mockResolvedValueOnce(null);

      await expect(
        service.updateProductStock(String(productId), 0, String(branchId), 20),
      ).rejects.toThrow(NotFoundException);

      branchRepository.findById.mockResolvedValueOnce({ _id: branchId });
      productRepository.findOneWithRelations.mockResolvedValue(product);

      await service.updateProductStock(String(productId), 0, String(branchId), 20);
      expect(inventoryRepository.upsertStock).toHaveBeenCalledWith(
        productId,
        'IP16-BLK',
        branchId,
        20,
      );
    });

    it('updateLowStockThreshold gọi upsertLowStockThreshold với giá trị mới', async () => {
      const saved = { lowStockThreshold: 12 } as Inventory;
      inventoryRepository.upsertLowStockThreshold.mockResolvedValue(saved);

      const res = await service.updateLowStockThreshold(12);
      expect(res.lowStockThreshold).toBe(12);
    });
  });

  describe('Security Guards trên InventoryController', () => {
    it('InventoryController khóa bằng JwtAuthGuard, RolesGuard và @Roles(ADMIN, STAFF)', async () => {
      const guards = Reflect.getMetadata(GUARDS_METADATA, InventoryControllerCtor) as unknown[];
      expect(guards).toEqual([JwtAuthGuardCtor, RolesGuard]);

      const roles = Reflect.getMetadata(ROLES_KEY, InventoryControllerCtor) as AccountRole[];
      expect(roles).toEqual([AccountRole.ADMIN, AccountRole.STAFF]);

      const reflector = new Reflector();
      const rolesGuard = new RolesGuard(reflector);
      const handler = InventoryControllerCtor.prototype.getLowStockProducts;

      const userCtx = {
        switchToHttp: () => ({ getRequest: () => ({ user: { role: AccountRole.USER } }) }),
        getHandler: () => handler,
        getClass: () => InventoryControllerCtor,
      } as unknown as ExecutionContext;
      expect(() => rolesGuard.canActivate(userCtx)).toThrow(ForbiddenException);

      const staffCtx = {
        switchToHttp: () => ({ getRequest: () => ({ user: { role: AccountRole.STAFF } }) }),
        getHandler: () => handler,
        getClass: () => InventoryControllerCtor,
      } as unknown as ExecutionContext;
      expect(rolesGuard.canActivate(staffCtx)).toBe(true);

      const jwtGuard = new JwtAuthGuardCtor(
        { verifyAsync: jest.fn() } as unknown as JwtService,
        { getOrThrow: jest.fn() } as unknown as ConfigService,
        { findById: jest.fn() } as unknown as AccountRepository,
      );
      const unauthCtx = {
        switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
        getHandler: () => handler,
        getClass: () => InventoryControllerCtor,
      } as unknown as ExecutionContext;
      await expect(jwtGuard.canActivate(unauthCtx)).rejects.toThrow(UnauthorizedException);
    });
  });
});
