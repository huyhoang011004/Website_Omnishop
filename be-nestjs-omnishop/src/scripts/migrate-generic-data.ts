import mongoose, { Types } from 'mongoose';
import {
  DEFAULT_STORE_SETTINGS_KEY,
  StoreSettingSchema,
} from '../modules/settings/schemas/store-setting.schema';
import { CategorySchema } from '../modules/catalog/category/schemas/category.schema';
import { ProductSchema } from '../modules/catalog/product/schemas/product.schema';
import { HomeSectionSchema } from '../modules/cms/home-section/schemas/home-section.schema';

export interface LegacyVariantShape {
  sku?: string;
  price?: number;
  color?: string;
  ram?: string;
  rom?: string;
  attributes?: Record<string, string>;
}

export function mapLegacyVariantToAttributes(variant: LegacyVariantShape): {
  changed: boolean;
  attributes: Record<string, string>;
} {
  const current = { ...(variant.attributes ?? {}) };
  let changed = false;

  if (variant.color && !current['Màu sắc'] && !current['Màu']) {
    current['Màu sắc'] = variant.color;
    changed = true;
  }
  if (variant.ram && !current['RAM']) {
    current['RAM'] = variant.ram;
    changed = true;
  }
  if (variant.rom && !current['ROM']) {
    current['ROM'] = variant.rom;
    changed = true;
  }

  return { changed, attributes: current };
}

export interface MigrationDeps {
  storeSettingModel: {
    findOneAndUpdate: (
      filter: Record<string, unknown>,
      update: { $setOnInsert?: Record<string, unknown> },
    ) => Promise<{ created?: boolean } | unknown>;
  };
  categoryModel: {
    find: (filter: Record<string, unknown>) => Promise<
      Array<{
        _id: Types.ObjectId;
        name: string;
        parentCategory?: Types.ObjectId | object | null;
        isActive?: boolean;
        displayOrder?: number;
      }>
    >;
  };
  productModel: {
    find: (filter: Record<string, unknown>) => Promise<
      Array<{
        _id: Types.ObjectId;
        variants: LegacyVariantShape[];
      }>
    >;
    updateOne: (
      filter: { _id: Types.ObjectId },
      update: { $set: { variants: LegacyVariantShape[] } },
    ) => Promise<unknown>;
  };
  homeSectionModel: {
    findOneAndUpdate: (
      filter: Record<string, unknown>,
      update: { $setOnInsert?: Record<string, unknown> },
    ) => Promise<{ created?: boolean } | unknown>;
  };
}

export interface MigrationSummary {
  storeSettingInitialized: boolean;
  updatedProducts: number;
  createdHomeSections: number;
}

export async function runGenericDataMigration(deps: MigrationDeps): Promise<MigrationSummary> {
  const settingsRes = (await deps.storeSettingModel.findOneAndUpdate(
    { key: DEFAULT_STORE_SETTINGS_KEY },
    {
      $setOnInsert: {
        key: DEFAULT_STORE_SETTINGS_KEY,
        storeName: 'OmniShop',
        tagline: 'Nền tảng mua sắm trực tuyến',
        primaryColor: '#be1e2d',
        hotline: '1800.6018',
        supportEmail: 'support@omnishop.vn',
        freeShippingThreshold: 500000,
        defaultShippingFee: 30000,
        multiBranchEnabled: true,
        enableTradeIn: false,
        enableStudentVerification: false,
        enableFlashSale: true,
        enableChatbot: true,
      },
    },
  )) as { created?: boolean } | null;

  const products = await deps.productModel.find({});
  let updatedProducts = 0;

  for (const product of products) {
    let productChanged = false;
    const nextVariants = (product.variants ?? []).map((variant) => {
      const mapped = mapLegacyVariantToAttributes(variant);
      if (mapped.changed) {
        productChanged = true;
      }
      return {
        ...variant,
        attributes: mapped.attributes,
      };
    });

    if (productChanged) {
      await deps.productModel.updateOne(
        { _id: product._id },
        { $set: { variants: nextVariants } },
      );
      updatedProducts += 1;
    }
  }

  const rootCategories = (await deps.categoryModel.find({ parentCategory: null, isActive: true }))
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
    .slice(0, 6);

  let createdHomeSections = 0;
  for (let idx = 0; idx < rootCategories.length; idx += 1) {
    const cat = rootCategories[idx];
    const res = (await deps.homeSectionModel.findOneAndUpdate(
      { category: cat._id },
      {
        $setOnInsert: {
          title: cat.name,
          subtitle: `Khám phá ${cat.name} nổi bật`,
          category: cat._id,
          brandFilter: [],
          themeColor: '#be1e2d',
          limit: 10,
          order: idx,
          isActive: true,
        },
      },
    )) as { created?: boolean } | null;

    if (res?.created) {
      createdHomeSections += 1;
    }
  }

  return {
    storeSettingInitialized: Boolean(settingsRes?.created),
    updatedProducts,
    createdHomeSections,
  };
}

async function main(): Promise<void> {
  const uri = process.env.MONGODB_CONNECTION_STRING;
  if (!uri) {
    throw new Error('Thiếu biến môi trường MONGODB_CONNECTION_STRING');
  }

  await mongoose.connect(uri);
  try {
    const StoreSettingModel = mongoose.model('StoreSetting', StoreSettingSchema);
    const CategoryModel = mongoose.model('Category', CategorySchema);
    const ProductModel = mongoose.model('Product', ProductSchema);
    const HomeSectionModel = mongoose.model('HomeSection', HomeSectionSchema);

    const summary = await runGenericDataMigration({
      storeSettingModel: {
        findOneAndUpdate: async (filter, update) => {
          const existing = await StoreSettingModel.findOne(filter).lean().exec();
          if (existing) return { created: false };
          await StoreSettingModel.findOneAndUpdate(filter, update, { upsert: true });
          return { created: true };
        },
      },
      categoryModel: {
        find: (filter) => CategoryModel.find(filter).lean().exec(),
      },
      productModel: {
        find: (filter) => ProductModel.find(filter).lean().exec(),
        updateOne: (filter, update) => ProductModel.updateOne(filter, update).exec(),
      },
      homeSectionModel: {
        findOneAndUpdate: async (filter, update) => {
          const existing = await HomeSectionModel.findOne(filter).lean().exec();
          if (existing) return { created: false };
          await HomeSectionModel.findOneAndUpdate(filter, update, { upsert: true });
          return { created: true };
        },
      },
    });

    console.log('Migration hoàn tất:', JSON.stringify(summary));
  } finally {
    await mongoose.disconnect();
  }
}

const entryScript = process.argv[1] ?? '';
if (
  entryScript.endsWith('migrate-generic-data.ts') ||
  entryScript.endsWith('migrate-generic-data.js')
) {
  void main();
}
