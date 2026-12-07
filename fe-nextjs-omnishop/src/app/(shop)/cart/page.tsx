'use client';

import Link from 'next/link';
import { ShoppingBag, ChevronRight, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CartItem from '@/features/cart/components/CartItem';
import CartSEOAndFAQ from '@/features/cart/components/CartSEOAndFAQ';
import CartEmptyState from '@/features/cart/components/CartEmptyState';
import CartSummaryBar from '@/features/cart/components/CartSummaryBar';
import CartVoucherModal from '@/features/cart/components/CartVoucherModal';
import RemoveCartItemDialog from '@/features/cart/components/RemoveCartItemDialog';
import { CART_FAQS, CART_SEO_CONTENT } from '@/features/cart/data/cart-seo';
import { useCartPage } from '@/features/cart/hooks/useCartPage';

export default function CartPage() {
  const {
    mounted,
    cartItems,
    selected,
    validItems,
    selectedTotalPrice,
    isAllSelected,
    voucherLoading,
    vouchers,
    appliedVoucher,
    setAppliedVoucher,
    discountAmount,
    setDiscountAmount,
    bestVoucherCode,
    showVoucherModal,
    setShowVoucherModal,
    confirmRemoveOpen,
    setConfirmRemoveOpen,
    alert,
    toggleSelectItem,
    handleUpdateQty,
    handleRemoveItem,
    handleSelectAll,
    handleRequestRemoveSelected,
    handleConfirmRemoveSelected,
    applyVoucherByCode,
    handleChangeVariant,
    handleCheckout,
    applicableVouchers,
  } = useCartPage();

  if (!mounted) {
    return (
      <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
        <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
        <p className='mt-3 text-xs font-medium text-slate-500 animate-pulse'>Đang tải giỏ hàng...</p>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-16'>
      {alert && (
        <div
          className={`fixed bottom-4 right-4 z-50 p-3 rounded-xl shadow-lg border flex items-center gap-2 max-w-sm ${
            alert.type === 'success' ? 'bg-green-50/95 border-green-200 text-green-800' : 'bg-red-50/95 border-red-200 text-red-800'
          }`}
        >
          {alert.type === 'success' ? <CheckCircle size={16} className='text-green-600 shrink-0' /> : <AlertCircle size={16} className='text-red-600 shrink-0' />}
          <span className='text-[11px] font-semibold'>{alert.message}</span>
        </div>
      )}

      <nav className='bg-white border-b border-slate-100 py-2.5 shadow-xs'>
        <div className='max-w-[1400px] mx-auto px-[30px] flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>Trang chủ</Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>Giỏ hàng của bạn</span>
        </div>
      </nav>

      <div className='max-w-[1400px] mx-auto px-[30px] py-6 space-y-6'>
        <div className='flex items-center gap-2.5'>
          <div className='h-8 w-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-sm'>
            <ShoppingBag size={16} />
          </div>
          <div>
            <h1 className='text-base sm:text-lg font-black text-slate-800 uppercase tracking-tight'>Giỏ hàng của bạn</h1>
            <p className='text-[10px] text-slate-400 font-medium'>
              {cartItems.length === 0 ? 'Chưa có sản phẩm nào' : `${cartItems.length} sản phẩm trong giỏ hàng`}
            </p>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <CartEmptyState />
        ) : (
          <div className='space-y-4'>
            <div className='w-full bg-white rounded-2xl border border-slate-100 shadow-xs overflow-visible'>
              <div className='hidden lg:grid lg:grid-cols-[50px_1fr_180px_120px_130px_120px_80px] gap-4 items-center bg-slate-50/70 px-6 py-3.5 border-b border-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-wider'>
                <div className='flex justify-center'>
                  <input type='checkbox' checked={isAllSelected} onChange={handleSelectAll} className='rounded border-slate-300 text-primary w-4 h-4 cursor-pointer' />
                </div>
                <div>Sản Phẩm</div>
                <div>Phân Loại</div>
                <div className='text-center'>Đơn Giá</div>
                <div className='text-center'>Số Lượng</div>
                <div className='text-center'>Số Tiền</div>
                <div className='text-center'>Thao Tác</div>
              </div>

              <div className='divide-y divide-slate-100 bg-white'>
                {cartItems.map((item) => (
                  <CartItem
                    key={`${item.product}|${item.variant}`}
                    item={item}
                    selected={selected.includes(`${item.product}|${item.variant}`)}
                    onToggleSelect={toggleSelectItem}
                    onUpdateQty={handleUpdateQty}
                    onRemove={handleRemoveItem}
                    onChangeVariant={handleChangeVariant}
                  />
                ))}
              </div>
            </div>

            <CartSummaryBar
              totalItemsCount={cartItems.length}
              selectedCount={selected.length}
              isAllSelected={isAllSelected}
              hasAnyValidItem={validItems.length > 0}
              finalPrice={Math.max(0, selectedTotalPrice - discountAmount)}
              discountAmount={discountAmount}
              appliedVoucher={appliedVoucher}
              bestVoucherCode={bestVoucherCode}
              onSelectAll={handleSelectAll}
              onRequestRemoveSelected={handleRequestRemoveSelected}
              onClearVoucher={() => {
                setAppliedVoucher(null);
                setDiscountAmount(0);
              }}
              onOpenVoucherModal={() => setShowVoucherModal(true)}
              onCheckout={handleCheckout}
            />

            <div className='pt-2 flex justify-start'>
              <Button asChild variant='ghost' className='text-[10px] text-primary font-bold hover:bg-red-50 rounded-lg h-8 px-3 cursor-pointer'>
                <Link href='/' className='flex items-center gap-1'>
                  <ArrowRight size={10} className='rotate-180' />
                  <span>Tiếp tục mua sắm</span>
                </Link>
              </Button>
            </div>
          </div>
        )}

        <CartSEOAndFAQ seoContent={CART_SEO_CONTENT} faqs={CART_FAQS} />

        <CartVoucherModal
          open={showVoucherModal}
          applicableVouchers={applicableVouchers}
          vouchers={vouchers}
          bestVoucherCode={bestVoucherCode}
          appliedVoucher={appliedVoucher}
          loading={voucherLoading}
          onClose={() => setShowVoucherModal(false)}
          onApplyVoucher={(v) => applyVoucherByCode(v.code)}
          onManualApply={(code) => void applyVoucherByCode(code)}
        />

        <RemoveCartItemDialog
          open={confirmRemoveOpen}
          count={selected.length}
          loading={voucherLoading}
          onOpenChange={setConfirmRemoveOpen}
          onConfirm={handleConfirmRemoveSelected}
        />
      </div>
    </div>
  );
}
