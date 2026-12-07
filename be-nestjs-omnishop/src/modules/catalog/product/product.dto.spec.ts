import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Types } from 'mongoose';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

describe('Product DTO ValidationPipe [Spec-locked]', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false,
  });

  it('giữ nguyên toàn bộ field trong variants và imagesState khi nhận JSON string từ FormData', async () => {
    const categoryId = String(new Types.ObjectId());
    const branchId = String(new Types.ObjectId());

    const result = (await pipe.transform(
      {
        name: 'iPhone 16 Pro Max',
        category: categoryId,
        brand: 'Apple',
        variants: JSON.stringify([
          {
            color: 'Titan',
            ram: '8GB',
            rom: '256GB',
            price: 34990000,
            salePrice: 32990000,
            sku: 'IP16PM-256',
            inventory: [{ branch: branchId, stock: 5 }],
          },
        ]),
        imagesState: JSON.stringify([
          { type: 'file', fileIndex: 0 },
          { type: 'url', url: 'https://cdn.example.com/a.jpg' },
        ]),
      },
      { type: 'body', metatype: CreateProductDto },
    )) as CreateProductDto;

    expect(result.variants).toHaveLength(1);
    expect(result.variants[0]).toMatchObject({
      color: 'Titan',
      ram: '8GB',
      rom: '256GB',
      price: 34990000,
      salePrice: 32990000,
      sku: 'IP16PM-256',
    });
    expect(result.variants[0].inventory?.[0]).toMatchObject({
      branch: branchId,
      stock: 5,
    });
    expect(result.imagesState).toHaveLength(2);
    expect(result.imagesState?.[0]).toMatchObject({ type: 'file', fileIndex: 0 });
    expect(result.imagesState?.[1]).toMatchObject({
      type: 'url',
      url: 'https://cdn.example.com/a.jpg',
    });
  });

  it('ném BadRequestException (400) khi JSON string của variants không hợp lệ trong UpdateProductDto', async () => {
    await expect(
      pipe.transform(
        {
          variants: '{invalid-json',
        },
        { type: 'body', metatype: UpdateProductDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('từ chối attributes chứa nested object không phải chuỗi phẳng', async () => {
    await expect(
      pipe.transform(
        {
          name: 'Áo thun',
          category: String(new Types.ObjectId()),
          brand: 'Coolmate',
          variants: JSON.stringify([
            {
              sku: 'TEE-01',
              price: 200000,
              attributes: { Size: { nested: 'M' } },
            },
          ]),
        },
        { type: 'body', metatype: CreateProductDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
