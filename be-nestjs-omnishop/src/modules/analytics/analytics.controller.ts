import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { BranchScopeGuard } from '../../common/guards/branch-scope.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ScopedBranchId } from '../../common/guards/scoped-branch.decorator';
import { AccountRole } from '../auth-user/account/schemas/account.schema';
import { QueryAnalyticsDto, QueryStockAnalyticsDto } from './dto/analytics.dto';
import { RevenueAnalyticsService } from './revenue-analytics.service';
import { StockAnalyticsService } from './stock-analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard, BranchScopeGuard)
@Roles(AccountRole.ADMIN, AccountRole.BRANCH_MANAGER)
export class AnalyticsController {
  constructor(
    private readonly revenueAnalyticsService: RevenueAnalyticsService,
    private readonly stockAnalyticsService: StockAnalyticsService,
  ) {}

  @Get()
  async getAnalytics(
    @Query() query: QueryAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.revenueAnalyticsService.getAnalyticsData(query, scopedBranchId);
  }

  @Get('best-selling')
  async getBestSellingProducts(
    @Query() query: QueryAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.revenueAnalyticsService.getBestSellingProducts(query, scopedBranchId);
  }

  @Get('chart-data')
  async getChartData(
    @Query() query: QueryAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.revenueAnalyticsService.getChartData(query, scopedBranchId);
  }

  @Get('order-status')
  async getOrderStatusSummary(
    @Query() query: QueryAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.revenueAnalyticsService.getOrderStatusSummary(scopedBranchId || query.branchId);
  }

  @Get('low-stock')
  async getLowStockProducts(
    @Query() query: QueryStockAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.stockAnalyticsService.getLowStockProducts(
      query.threshold ?? 5,
      query.limit ?? 5,
      scopedBranchId || query.branchId,
    );
  }

  @Get('old-stock')
  async getOldStockProducts(
    @Query() query: QueryStockAnalyticsDto,
    @ScopedBranchId() scopedBranchId?: string,
  ) {
    return this.stockAnalyticsService.getOldStockProducts(
      query.days ?? 60,
      query.limit ?? 5,
      scopedBranchId || query.branchId,
    );
  }

  @Get('branch-ranking')
  @Roles(AccountRole.ADMIN)
  async getBranchRanking(@Query() query: QueryAnalyticsDto) {
    return this.revenueAnalyticsService.getBranchRanking(query);
  }

  @Get('dashboard-overview')
  async getDashboardOverview(@ScopedBranchId() scopedBranchId?: string) {
    return this.stockAnalyticsService.getDashboardOverview(scopedBranchId);
  }
}
