import { Types } from 'mongoose';
import {
  type LegacyVariantShape,
  mapLegacyVariantToAttributes,
  runGenericDataMigration,
} from './migrate-generic-data';

describe('migrate-generic-data (Spec-locked)', () => {
  it('chuyển đổi color/ram/rom sang attributes và giữ nguyên attributes đã có', () => {
    const firstPass = mapLegacyVariantToAttributes({
      color: 'Titan Đen',
      ram: '8GB',
      rom: '256GB',
    });
    expect(firstPass.changed).toBe(true);
    expect(firstPass.attributes).toEqual({
      'Màu sắc': 'Titan Đen',
      RAM: '8GB',
      ROM: '256GB',
    });

    const secondPass = mapLegacyVariantToAttributes({
      color: 'Titan Đen',
      ram: '8GB',
      rom: '256GB',
      attributes: firstPass.attributes,
    });
    expect(secondPass.changed).toBe(false);
    expect(secondPass.attributes).toEqual(firstPass.attributes);
  });

  it('chạy migration 2 lần liên tiếp là idempotent, không tạo bản ghi trùng', async () => {
    const categoryId = new Types.ObjectId();
    const productId = new Types.ObjectId();

    const storeSettingsStore: Array<Record<string, unknown>> = [];
    const homeSectionsStore: Array<Record<string, unknown>> = [];
    const productsStore: Array<{ _id: Types.ObjectId; variants: LegacyVariantShape[] }> = [
      {
        _id: productId,
        variants: [
          {
            sku: 'IP16-BLK-256',
            color: 'Đen',
            ram: '8GB',
            rom: '256GB',
            price: 20000000,
            attributes: {} as Record<string, string>,
          },
        ],
      },
    ];
    const categoriesStore = [
      {
        _id: categoryId,
        name: 'Điện thoại',
        parentCategory: null,
        isActive: true,
        displayOrder: 1,
        variantAttributes: [] as string[],
        specTemplates: [] as string[],
      },
    ];

    const deps = {
      storeSettingModel: {
        findOneAndUpdate: async (
          filter: Record<string, unknown>,
          update: { $setOnInsert?: Record<string, unknown> },
        ) => {
          let existing = storeSettingsStore.find((s) => s.key === filter.key);
          if (!existing && update.$setOnInsert) {
            existing = { ...update.$setOnInsert };
            storeSettingsStore.push(existing);
            return { created: true };
          }
          return { created: false };
        },
      },
      categoryModel: {
        find: async () => categoriesStore,
      },
      productModel: {
        find: async () => productsStore,
        updateOne: async (
          filter: { _id: Types.ObjectId },
          update: { $set: { variants: LegacyVariantShape[] } },
        ) => {
          const target = productsStore.find((p) => String(p._id) === String(filter._id));
          if (target) {
            target.variants = update.$set.variants;
          }
        },
      },
      homeSectionModel: {
        findOneAndUpdate: async (
          filter: Record<string, unknown>,
          update: { $setOnInsert?: Record<string, unknown> },
        ) => {
          const existing = homeSectionsStore.find(
            (h) => String(h.category) === String(filter.category),
          );
          if (!existing && update.$setOnInsert) {
            homeSectionsStore.push({ ...update.$setOnInsert });
            return { created: true };
          }
          return { created: false };
        },
      },
    };

    const run1 = await runGenericDataMigration(deps);
    expect(run1.storeSettingInitialized).toBe(true);
    expect(run1.updatedProducts).toBe(1);
    expect(run1.createdHomeSections).toBe(1);
    expect(storeSettingsStore).toHaveLength(1);
    expect(homeSectionsStore).toHaveLength(1);
    expect(productsStore[0]?.variants[0]?.attributes).toEqual({
      'Màu sắc': 'Đen',
      RAM: '8GB',
      ROM: '256GB',
    });

    const run2 = await runGenericDataMigration(deps);
    expect(run2.storeSettingInitialized).toBe(false);
    expect(run2.updatedProducts).toBe(0);
    expect(run2.createdHomeSections).toBe(0);
    expect(storeSettingsStore).toHaveLength(1);
    expect(homeSectionsStore).toHaveLength(1);
  });
});
