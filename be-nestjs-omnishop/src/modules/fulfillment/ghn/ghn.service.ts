import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  CreateShippingOrderBranch,
  CreateShippingOrderInput,
  CreateShippingOrderResult,
  GhnApiResponse,
  GhnAvailableService,
  GhnCreateOrderData,
  GhnDistrictItem,
  GhnFeeData,
  GhnMasterRecord,
  GhnProvinceItem,
  GhnWardItem,
  ShippingFeeParams,
  ShippingFeeResult,
} from './ghn.types';

const DEFAULT_GHN_API_URL = 'https://dev-online-gateway.ghn.vn/shiip/public-api';
const GHN_TIMEOUT_MS = 5000;

@Injectable()
export class GhnService {
  constructor(private readonly configService: ConfigService) {}

  private get apiUrl(): string {
    return this.configService.get<string>('GHN_API_URL') || DEFAULT_GHN_API_URL;
  }

  private get token(): string {
    return this.configService.get<string>('GHN_TOKEN') || '';
  }

  private get shopId(): string {
    return this.configService.get<string>('GHN_SHOP_ID') || '';
  }

  private async callGhnApi<T>(
    endpoint: string,
    method: 'GET' | 'POST' = 'GET',
    body?: Record<string, unknown>,
  ): Promise<GhnApiResponse<T>> {
    const url = `${this.apiUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Token: this.token,
      ShopId: this.shopId,
    };

    const options: RequestInit = {
      method,
      headers,
      signal: AbortSignal.timeout(GHN_TIMEOUT_MS),
    };

    if (body && method !== 'GET') {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const rawText = await response.text();
    let data: GhnApiResponse<T>;
    try {
      data = JSON.parse(rawText) as GhnApiResponse<T>;
    } catch {
      throw new InternalServerErrorException(
        `GHN API trả về phản hồi không hợp lệ (HTTP ${response.status})`,
      );
    }

    if (!response.ok || data.code !== 200) {
      throw new InternalServerErrorException(data.message || `Lỗi GHN API: ${endpoint}`);
    }

    return data;
  }

  private getField(
    obj: GhnMasterRecord,
    pascalKey: string,
    snakeKey: string,
    fallback: string | number = '',
  ): string | number {
    const pascalVal = obj[pascalKey];
    if (typeof pascalVal === 'string' || typeof pascalVal === 'number') {
      return pascalVal;
    }
    const snakeVal = obj[snakeKey];
    if (typeof snakeVal === 'string' || typeof snakeVal === 'number') {
      return snakeVal;
    }
    return fallback;
  }

  async getShippingFee(params: ShippingFeeParams): Promise<ShippingFeeResult> {
    const {
      fromDistrictId,
      toDistrictId,
      toWardCode,
      weight = 500,
      serviceType = null,
      insuredValue = 0,
    } = params;

    const servicesData = await this.callGhnApi<GhnAvailableService[]>(
      `/shipping-order/available-services?shop_id=${this.shopId}&from_district=${fromDistrictId}&to_district=${toDistrictId}`,
    );

    const availableServices = servicesData.data ?? [];
    if (availableServices.length === 0) {
      throw new InternalServerErrorException('Không có dịch vụ vận chuyển khả dụng cho tuyến này');
    }

    let selectedService = availableServices[0];
    if (serviceType) {
      const match = availableServices.find((s) => s.service_type_id === serviceType);
      if (match) {
        selectedService = match;
      }
    }

    const feeData = await this.callGhnApi<GhnFeeData>(
      `/shipping-order/fee?service_id=${selectedService.service_id}&from_district=${fromDistrictId}&to_district=${toDistrictId}&to_ward=${toWardCode}&weight=${weight}&insurance_value=${insuredValue}`,
    );

    const feeInfo = feeData.data ?? {};

    return {
      fee: feeInfo.total ?? 0,
      serviceId: selectedService.service_id,
      serviceName: selectedService.short_name ?? '',
      estimatedDeliveryTime: feeInfo.leadtime
        ? new Date(feeInfo.leadtime * 1000).toISOString()
        : '',
    };
  }

  async createShippingOrder(
    order: CreateShippingOrderInput,
    branch: CreateShippingOrderBranch,
  ): Promise<CreateShippingOrderResult> {
    const totalWeight = order.orderItems.reduce((sum, item) => sum + item.qty * 500, 0);
    const totalValue = order.totalPrice ?? 0;

    const payload: Record<string, unknown> = {
      shop_id: parseInt(this.shopId, 10),
      required_note: 'KHONG_GIAO_HANG',
      to_name: order.shippingAddress.fullName,
      to_phone: order.shippingAddress.phone,
      to_address: order.shippingAddress.streetAddress,
      to_ward_name: order.shippingAddress.ward,
      to_district_name: order.shippingAddress.district,
      to_province_name: order.shippingAddress.province,
      from_name: branch.ghnFromName || branch.name || 'Di Động Việt',
      from_phone: branch.ghnFromPhone || branch.phone || '',
      from_address: branch.address || '',
      from_ward_name: '',
      from_district_name: '',
      from_province_name: '',
      weight: totalWeight,
      service_id: 2,
      payment_type: 1,
      insurance_value: totalValue,
      note: `Đơn hàng ${order._id}`,
      items: order.orderItems.map((item) => ({
        name: item.name,
        quantity: item.qty,
        price: item.price,
        weight: 500,
      })),
    };

    const data = await this.callGhnApi<GhnCreateOrderData>(
      '/shipping-order/create',
      'POST',
      payload,
    );

    return {
      success: true,
      orderCode: data.data?.order_code ?? '',
      orderId: data.data?.order_id?.toString() ?? '',
      expectedDeliveryTime: data.data?.expected_delivery_time ?? '',
    };
  }

  async getDistricts(provinceId: number): Promise<GhnDistrictItem[]> {
    const data = await this.callGhnApi<GhnMasterRecord[]>('/master-data/district', 'POST', {
      province_id: provinceId,
    });
    return (data.data ?? []).map((d) => ({
      districtId: this.getField(d, 'DistrictID', 'district_id'),
      districtName: this.getField(d, 'DistrictName', 'district_name'),
      provinceId: this.getField(d, 'ProvinceID', 'province_id'),
      type: this.getField(d, 'Type', 'type'),
    }));
  }

  async getWards(districtId: number): Promise<GhnWardItem[]> {
    const data = await this.callGhnApi<GhnMasterRecord[]>(
      `/master-data/ward?district_id=${districtId}`,
      'POST',
      { district_id: districtId },
    );
    return (data.data ?? []).map((w) => ({
      wardCode: this.getField(w, 'WardCode', 'ward_code'),
      wardName: this.getField(w, 'WardName', 'ward_name'),
      districtId: this.getField(w, 'DistrictID', 'district_id'),
    }));
  }

  async getProvinces(): Promise<GhnProvinceItem[]> {
    const data = await this.callGhnApi<GhnMasterRecord[]>('/master-data/province');
    return (data.data ?? []).map((p) => ({
      provinceId: this.getField(p, 'ProvinceID', 'province_id'),
      provinceName: this.getField(p, 'ProvinceName', 'province_name'),
    }));
  }

  async getShippingOrderInfo(orderCode: string): Promise<Record<string, unknown> | null> {
    const data = await this.callGhnApi<Record<string, unknown>>(
      `/v2/shipping-order/detail?order_code=${encodeURIComponent(orderCode)}`,
    );
    return data.data ?? null;
  }
}
