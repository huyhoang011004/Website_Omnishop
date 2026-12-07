export interface GhnApiResponse<T> {
  code: number;
  message?: string;
  data?: T;
}

export interface GhnAvailableService {
  service_id: number;
  service_type_id: number;
  short_name?: string;
}

export interface GhnFeeData {
  total?: number;
  leadtime?: number;
}

export interface GhnCreateOrderData {
  order_code?: string;
  order_id?: string | number;
  expected_delivery_time?: string;
}

export type GhnMasterRecord = Record<string, unknown>;

export interface ShippingFeeParams {
  fromDistrictId: number;
  toDistrictId: number;
  toWardCode: string;
  weight?: number;
  serviceType?: number | null;
  insuredValue?: number;
}

export interface ShippingFeeResult {
  fee: number;
  serviceId: number;
  serviceName: string;
  estimatedDeliveryTime: string;
}

export interface GhnDistrictItem {
  districtId: string | number;
  districtName: string | number;
  provinceId: string | number;
  type: string | number;
}

export interface GhnWardItem {
  wardCode: string | number;
  wardName: string | number;
  districtId: string | number;
}

export interface GhnProvinceItem {
  provinceId: string | number;
  provinceName: string | number;
}

export interface CreateShippingOrderInput {
  _id: string;
  totalPrice?: number;
  shippingAddress: {
    fullName: string;
    phone: string;
    streetAddress: string;
    ward: string;
    district: string;
    province: string;
  };
  orderItems: Array<{
    name: string;
    qty: number;
    price: number;
  }>;
}

export interface CreateShippingOrderBranch {
  name?: string;
  phone?: string;
  address?: string;
  ghnFromName?: string;
  ghnFromPhone?: string;
}

export interface CreateShippingOrderResult {
  success: boolean;
  orderCode: string;
  orderId: string;
  expectedDeliveryTime: string;
}
