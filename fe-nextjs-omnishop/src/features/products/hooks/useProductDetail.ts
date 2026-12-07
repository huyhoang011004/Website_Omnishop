import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  fetchProductDetail,
  fetchBranches,
  fetchRelatedProducts,
  fetchCurrentFlashSale,
} from '@/features/products/actions/product-detail-actions';
import { useCartStore } from '@/features/cart/hooks/useCartStore';
import { getVariantAttributes } from '@/features/products/utils/variant-attributes';
import type { FlashSaleProductItem } from '@/types/common';
import type { Branch, Category, Product, ProductVariant } from '@/types/product';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function getImageUrl(url: string | undefined | null): string {
  if (!url) return '/placeholder-product.png';
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url}`;
}

export interface ProductDetailAlert {
  type: 'success' | 'error';
  message: string;
}

export interface ProductDetailInitialData {
  product?: Product | null;
  branches?: Branch[];
  relatedProducts?: Product[];
}

export function useProductDetail(id: string, initialData?: ProductDetailInitialData) {
  const router = useRouter();
  const initialProduct = initialData?.product ?? null;
  const initialThumb = initialProduct
    ? initialProduct.images?.find((img) => img.isThumbnail)?.url ||
      initialProduct.images?.[0]?.url ||
      initialProduct.imageUrl ||
      ''
    : '';

  const [product, setProduct] = useState<Product | null>(initialProduct);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>(initialData?.relatedProducts ?? []);
  const [branches, setBranches] = useState<Branch[]>(initialData?.branches ?? []);
  const [loading, setLoading] = useState(!initialProduct);
  const hasInitial = useRef(Boolean(initialProduct));

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImage, setActiveImage] = useState(initialThumb ? getImageUrl(initialThumb) : '');
  const [isLiked, setIsLiked] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [cartQty, setCartQty] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [alert, setAlert] = useState<ProductDetailAlert | null>(null);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 4000);
    return () => clearTimeout(timer);
  }, [alert]);

  useEffect(() => {
    if (!id) return;
    if (hasInitial.current) {
      hasInitial.current = false;
      return;
    }

    async function loadData() {
      try {
        setLoading(true);
        const [productRes, branchesRes, flashSaleRes] = await Promise.all([
          fetchProductDetail(id),
          fetchBranches(),
          fetchCurrentFlashSale(),
        ]);

        if (productRes && productRes.success && productRes.data) {
          const prod: Product = productRes.data;

          if (flashSaleRes?.success && flashSaleRes.data?.products) {
            const fsProduct = (flashSaleRes.data.products as FlashSaleProductItem[]).find((p) => {
              const pId = typeof p.product === 'object' && p.product !== null ? p.product._id : p.product;
              return pId === prod._id;
            });
            if (fsProduct?.flashSalePrice && prod.variants && prod.variants.length > 0) {
              prod.variants = prod.variants.map((v: ProductVariant) => ({
                ...v,
                salePrice: fsProduct.flashSalePrice,
              }));
            }
          }

          setProduct(prod);

          const rawThumb =
            prod.images?.find((img) => img.isThumbnail)?.url ||
            prod.images?.[0]?.url ||
            prod.imageUrl ||
            '';
          setActiveImage(getImageUrl(rawThumb));

          const relatedRes = await fetchRelatedProducts(prod._id);
          if (relatedRes && relatedRes.success) {
            setRelatedProducts(relatedRes.data || []);
          }
        }

        if (branchesRes && branchesRes.success) {
          setBranches(branchesRes.branches || branchesRes.data || []);
        }
      } catch (err) {
        console.error('Failed to load product details:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  const handleAddToCart = async () => {
    if (!product || !product.variants || product.variants.length === 0) return false;

    const activeVariant = product.variants[selectedVariantIdx];
    if (!activeVariant) return false;

    setIsAddingToCart(true);
    try {
      const rawThumb =
        activeVariant.variantImage ||
        product.images?.find((img) => img.isThumbnail)?.url ||
        product.images?.[0]?.url ||
        product.imageUrl ||
        '/placeholder-product.png';

      const catSlug =
        typeof product.category === 'object' && product.category !== null
          ? (product.category as Category).slug || 'san-pham'
          : 'san-pham';

      const newItem = {
        product: product._id,
        variant: activeVariant._id || activeVariant.id || '',
        name: product.name,
        imageUrl: rawThumb.startsWith('http') ? rawThumb : `${API_BASE}${rawThumb}`,
        quantity: cartQty,
        price: Number(activeVariant.price),
        salePrice: Number(activeVariant.salePrice ?? activeVariant.price),
        selectedColor: activeVariant.color,
        selectedStorage:
          activeVariant.ram && activeVariant.rom
            ? `${activeVariant.ram}/${activeVariant.rom}`
            : activeVariant.storage || '',
        selectedAttributes: getVariantAttributes(activeVariant),
        slug: product.slug,
        categorySlug: catSlug,
      };

      const success = await useCartStore.getState().addItem(newItem);
      if (success) {
        setAlert({ type: 'success', message: `Đã thêm ${cartQty} sản phẩm vào giỏ hàng!` });
        return true;
      }
      setAlert({ type: 'error', message: 'Không thể thêm vào giỏ hàng' });
      return false;
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối khi thêm vào giỏ hàng' });
      return false;
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || !product.variants || product.variants.length === 0) return;

    const activeVariant = product.variants[selectedVariantIdx];
    if (!activeVariant) return;

    setIsBuyingNow(true);
    try {
      router.push(
        `/checkout?buyNow=true&productId=${product._id}&variantId=${activeVariant._id}&qty=${cartQty}`,
      );
    } catch {
      setAlert({ type: 'error', message: 'Lỗi kết nối khi tiến hành mua ngay' });
    } finally {
      setIsBuyingNow(false);
    }
  };

  return {
    product,
    relatedProducts,
    branches,
    loading,
    selectedVariantIdx,
    setSelectedVariantIdx,
    activeImage,
    setActiveImage,
    isLiked,
    setIsLiked,
    isDescExpanded,
    setIsDescExpanded,
    cartQty,
    setCartQty,
    isAddingToCart,
    isBuyingNow,
    alert,
    setAlert,
    handleAddToCart,
    handleBuyNow,
  };
}
