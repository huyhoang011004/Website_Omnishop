export interface ParsedAddressItem {
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  isDefault: boolean;
}

/**
 * Phân tách chuỗi địa chỉ "Số nhà/Đường, Phường/Xã, Quận/Huyện, Tỉnh/Thành" thành mảng địa chỉ có cấu trúc.
 */
export function parseAddressString(addressStr: string): ParsedAddressItem[] {
  const trimmed = addressStr.trim();
  if (!trimmed) {
    return [];
  }

  const parts = trimmed
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return [];
  }

  let streetAddress = 'Chưa cập nhật';
  let ward = 'Chưa cập nhật';
  let district = 'Chưa cập nhật';
  let province = 'Chưa cập nhật';

  if (parts.length >= 4) {
    province = parts[parts.length - 1];
    district = parts[parts.length - 2];
    ward = parts[parts.length - 3];
    streetAddress = parts.slice(0, parts.length - 3).join(', ');
  } else if (parts.length === 3) {
    province = parts[2];
    district = parts[1];
    streetAddress = parts[0];
  } else if (parts.length === 2) {
    province = parts[1];
    streetAddress = parts[0];
  } else {
    streetAddress = parts[0];
  }

  return [
    {
      province,
      district,
      ward,
      streetAddress,
      isDefault: true,
    },
  ];
}
