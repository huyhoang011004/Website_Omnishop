import { jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Types } from 'mongoose';
import { BranchScopeGuard } from '../../common/guards/branch-scope.guard';
import { ROLES_KEY } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { getVnPeriodRange, parseVnDateRange } from '../../common/utils/vn-date.helper';
import { Account, AccountRole } from '../auth-user/account/schemas/account.schema';
import type { AnalyticsController as AnalyticsControllerType } from './analytics.controller';
import { AnalyticsPeriod } from './dto/analytics.dto';
import { AnalyticsRepository } from './repositories/analytics.repository';
import { StockAnalyticsRepository } from './repositories/stock-analytics.repository';
import { RevenueAnalyticsService } from './revenue-analytics.service';
import { StockAnalyticsService } from './stock-analytics.service';

jest.unstable_mockModule('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));
jest.unstable_mockModule('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

let AnalyticsControllerRef: typeof AnalyticsControllerType;

beforeAll(async () => {
  ({ AnalyticsController: AnalyticsControllerRef } = await import('./analytics.controller'));
});

describe('AnalyticsModule (RBAC, BranchScope & TZ=UTC)', () => {
  const branchA = new Types.ObjectId();
  const branchB = new Types.ObjectId();

  let repo: jest.Mocked<AnalyticsRepository>;
  let stockRepo: jest.Mocked<StockAnalyticsRepository>;
  let revenueService: RevenueAnalyticsService;
  let stockService: StockAnalyticsService;

  beforeEach(() => {
    repo = {
      aggregateRevenueSummary: jest.fn(),
      aggregateChartData: jest.fn(),
      aggregateOrderStatusSummary: jest.fn(),
      aggregateBranchRanking: jest.fn(),
      aggregateBestSellingProducts: jest.fn(),
    } as unknown as jest.Mocked<AnalyticsRepository>;

    stockRepo = {
      aggregateLowStockProducts: jest.fn(),
      aggregateOldStockProducts: jest.fn(),
      aggregateDashboardOrders: jest.fn(),
      aggregateDashboardInventoryAndVouchers: jest.fn(),
    } as unknown as jest.Mocked<StockAnalyticsRepository>;

    revenueService = new RevenueAnalyticsService(repo);
    stockService = new StockAnalyticsService(stockRepo, repo);
  });

  it('computes +07:00 date boundaries accurately even under TZ=UTC', () => {
    // 2026-12-06T18:00:00Z = 2026-12-07 01:00:00 GMT+7 -> day start is 2026-12-06T17:00:00Z
    const ref = new Date('2026-12-06T18:00:00.000Z');
    const dayRange = getVnPeriodRange('day', ref);
    expect(dayRange.startDate.toISOString()).toBe('2026-12-06T17:00:00.000Z');

    const parsed = parseVnDateRange('2026-12-07', '2026-12-07');
    expect(parsed.startDate.toISOString()).toBe('2026-12-06T17:00:00.000Z');
    expect(parsed.endDate.toISOString()).toBe('2026-12-07T16:59:59.999Z');
  });

  it('allows ADMIN & BRANCH_MANAGER, forces branch scope, and rejects STAFF/USER (TC23)', () => {
    const reflector = new Reflector();
    const classRoles = reflector.get<AccountRole[]>(ROLES_KEY, AnalyticsControllerRef);
    const rankingRoles = reflector.get<AccountRole[]>(
      ROLES_KEY,
      AnalyticsControllerRef.prototype.getBranchRanking,
    );

    expect(classRoles).toEqual([AccountRole.ADMIN, AccountRole.BRANCH_MANAGER]);
    expect(rankingRoles).toEqual([AccountRole.ADMIN]);

    const rolesGuard = new RolesGuard(reflector);
    const makeCtx = (user: Partial<Account>, query: Record<string, unknown> = {}) =>
      ({
        getHandler: () => AnalyticsControllerRef.prototype.getDashboardOverview,
        getClass: () => AnalyticsControllerRef,
        switchToHttp: () => ({
          getRequest: () => ({ user, query, body: {} }),
        }),
      }) as unknown as ExecutionContext;

    expect(() => rolesGuard.canActivate(makeCtx({ role: AccountRole.USER }))).toThrow(
      ForbiddenException,
    );
    expect(() => rolesGuard.canActivate(makeCtx({ role: AccountRole.STAFF }))).toThrow(
      ForbiddenException,
    );
    expect(rolesGuard.canActivate(makeCtx({ role: AccountRole.BRANCH_MANAGER }))).toBe(true);

    const branchGuard = new BranchScopeGuard();
    const reqObj = {
      user: { role: AccountRole.BRANCH_MANAGER, assignedBranch: branchA } as Account,
      query: {},
      body: {},
      scopedBranchId: undefined as string | undefined,
    };
    expect(
      branchGuard.canActivate({
        switchToHttp: () => ({ getRequest: () => reqObj }),
      } as unknown as ExecutionContext),
    ).toBe(true);
    expect(reqObj.scopedBranchId).toBe(branchA.toHexString());

    const crossBranchCtx = {
      switchToHttp: () => ({
        getRequest: () => ({
          user: { role: AccountRole.BRANCH_MANAGER, assignedBranch: branchA },
          query: { branchId: branchB.toHexString() },
          body: {},
        }),
      }),
    } as unknown as ExecutionContext;
    expect(() => branchGuard.canActivate(crossBranchCtx)).toThrow(ForbiddenException);
  });

  it('aggregates chart data (TC21) and dashboard overview (TC20)', async () => {
    repo.aggregateChartData.mockResolvedValue([
      {
        _id: { year: 2026, month: 12, day: 6 },
        totalRevenue: 50000000,
        totalOrders: 2,
        totalProductsSold: 3,
        totalProfit: 8000000,
      },
    ]);

    const chart = await revenueService.getChartData({ period: AnalyticsPeriod.MONTH });
    expect(chart.granularity).toBe('day');
    expect(chart.chartData[0].label).toBe('Ngày 6/12');
    expect(chart.chartData[0].avgOrderValue).toBe(25000000);

    stockRepo.aggregateDashboardOrders.mockResolvedValue({
      todayAgg: [{ total: 5, cancelled: 1, revenue: 100000000, voucherCount: 2 }],
      yesterdayAgg: [{ total: 4, cancelled: 0 }],
      topVoucherAgg: [{ _id: 'SALE50', count: 2 }],
      channelsAgg: [{ _id: 'COD', count: 5 }],
      recentOrders: [],
      branchSpeedAgg: [],
    });
    stockRepo.aggregateDashboardInventoryAndVouchers.mockResolvedValue({
      stockAgg: [{ inStock: 10, lowStock: 2, outOfStock: 1 }],
      oldStockCount: 1,
      expiringVouchers: [],
    });
    stockRepo.aggregateLowStockProducts.mockResolvedValue([]);
    repo.aggregateBestSellingProducts.mockResolvedValue([]);

    const overview = await stockService.getDashboardOverview(branchA.toHexString());
    expect(overview.kpis.newOrdersToday).toBe(5);
    expect(overview.kpis.topVoucherCode).toBe('SALE50');
    expect(overview.channels).toHaveLength(4);
  });
});
