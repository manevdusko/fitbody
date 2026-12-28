import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { FiUser, FiPackage, FiTrendingUp, FiSettings, FiLogOut, FiStar, FiSearch, FiFilter, FiGrid, FiList, FiEye, FiEdit } from 'react-icons/fi';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useNotifications } from '@/components/Notifications/NotificationSystem';
import { dealerApi } from '@/utils/api';
import { FilterState, Product } from '@/types';
import ProductFilters from '@/components/Product/ProductFilters';
import StockStatusLabel from '@/components/Product/StockStatusLabel';
import { useProductCategories } from '@/hooks/useProductCategories';
import { useRouter } from 'next/router';
import { useLanguage } from '@/contexts/LanguageContext';

const DealerDashboard: React.FC = () => {
  const { user, logout, loading } = useAuth();
  const { addToCart, isLoading: cartLoading } = useCart();
  const { showCartSuccess, showError, clearAllNotifications } = useNotifications();
  const router = useRouter();
  const { t } = useLanguage();

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>({
    categories: [],
    priceRange: [0, 10000],
    goals: [],
    search: '',
  });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const categories = useProductCategories();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showDealerOnly, setShowDealerOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!loading && (!user || !user.is_dealer)) {
      router.push('/dealer/login');
    }
  }, [user, loading, router]);

  // Load products when user is approved
  useEffect(() => {
    if (user && user.is_dealer && user.dealer_status === 'approved') {
      loadProducts();
    }
  }, [user, currentPage, filters, showDealerOnly]);

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const loadProducts = async () => {
    try {
      setProductsLoading(true);
      const response = await dealerApi.getProducts({
        page: currentPage,
        per_page: 12,
        search: filters.search || undefined,
        category: filters.categories.join(',') || undefined,
        stock_status: filters.inStockOnly ? 'instock' : undefined,
        dealer_only: showDealerOnly,
      });
      
      setProducts(response.products);
      setTotalPages(response.meta.total_pages);
    } catch (error) {
      console.error('Error loading dealer products:', error);
      showError('Грешка', 'Неуспешно вчитување на производите');
    } finally {
      setProductsLoading(false);
    }
  };

  const handleAddToCart = async (product: Product) => {
    try {
      await addToCart(product.id, 1);
      showCartSuccess(product.name, {
        label: 'Прегледај кошничка',
        onClick: () => {
          // Clear the notification immediately
          clearAllNotifications();
          const cartButton = document.querySelector('[data-cart-button]') as HTMLButtonElement;
          if (cartButton) {
            cartButton.click();
          }
        }
      });
    } catch (error) {
      showError('Грешка', 'Неуспешно додавање во кошничка');
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/dealer/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black pt-16 sm:pt-20 pb-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user || !user.is_dealer) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'pending': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'rejected': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'suspended': return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved': return t('common.approved');
      case 'pending': return t('common.pending');
      case 'rejected': return t('common.rejected');
      case 'suspended': return t('common.suspended');
      default: return t('common.unknown');
    }
  };

  return (
    <>
      <Head>
        <title>Дилер Табла - FitBody.mk</title>
        <meta name="description" content="Дилерска табла за управување со вашиот профил и пристап до ексклузивни производи." />
      </Head>

      <div className="min-h-screen bg-black pt-16 sm:pt-20 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  {t('common.dealerWelcome')}, <span className="text-blue-500">{user.first_name}</span>
                </h1>
                <p className="text-gray-300">{t('common.accessSpecialPrices')}</p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <FiStar className="text-blue-400" />
                    <span className="text-blue-400 font-semibold">{t('common.approvedDealer')}</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-1">{user.dealer_company}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <FiLogOut size={16} />
                  <span>{t('common.logout')}</span>
                </button>
              </div>
            </div>

            {/* Status Card */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-blue-500/10 p-3 rounded-lg">
                    <FiStar className="text-blue-400" size={24} />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-lg">{user.dealer_company}</h3>
                    <p className="text-gray-400">{user.dealer_business_type}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(user.dealer_status || 'pending')}`}>
                    {getStatusText(user.dealer_status || 'pending')}
                  </div>
                  <p className="text-gray-400 text-sm mt-1">{t('common.profileStatus')}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Show products for approved dealers */}
          {user.dealer_status === 'approved' && (
            <>
              {/* Filters */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gray-900 rounded-lg p-6 border border-gray-800 mb-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  {/* Search */}
                  <div>
                    <label className="block text-white font-medium mb-2">{t('common.search')}</label>
                    <div className="relative">
                      <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        value={filters.search}
                        onChange={(e) => handleFiltersChange({ ...filters, search: e.target.value })}
                        placeholder={t('common.searchProducts')}
                        className="w-full bg-gray-800 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Dealer Only Toggle */}
                  <div>
                    <label className="block text-white font-medium mb-2">{t('common.filterLabel')}</label>
                    <label className="flex items-center space-x-3 bg-gray-800 border border-gray-600 rounded-lg px-4 py-3">
                      <input
                        type="checkbox"
                        checked={showDealerOnly}
                        onChange={(e) => {
                          setShowDealerOnly(e.target.checked);
                          setCurrentPage(1);
                        }}
                        className="w-4 h-4 text-blue-500 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                      />
                      <span className="text-white">{t('common.exclusiveOnly')}</span>
                    </label>
                  </div>

                  {/* View Mode */}
                  <div>
                    <label className="block text-white font-medium mb-2">{t('common.display')}</label>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setViewMode('grid')}
                        className={`p-3 rounded-lg border transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-blue-500 border-blue-500 text-white'
                            : 'bg-gray-800 border-gray-600 text-gray-400 hover:text-white'
                        }`}
                      >
                        <FiGrid size={20} />
                      </button>
                      <button
                        onClick={() => setViewMode('list')}
                        className={`p-3 rounded-lg border transition-colors ${
                          viewMode === 'list'
                            ? 'bg-blue-500 border-blue-500 text-white'
                            : 'bg-gray-800 border-gray-600 text-gray-400 hover:text-white'
                        }`}
                      >
                        <FiList size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>

              <div className="flex flex-col lg:flex-row gap-8">
              <div className="lg:w-64 flex-shrink-0">
                <ProductFilters
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  categories={categories}
                  isOpen={isFilterOpen}
                  onToggle={() => setIsFilterOpen(!isFilterOpen)}
                />
              </div>

              {/* Products */}
              <div className="flex-1 min-w-0">
              {productsLoading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
              ) : products.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-20"
                >
                  <FiFilter className="mx-auto text-gray-600 mb-4" size={64} />
                  <h3 className="text-xl font-semibold text-white mb-2">{t('common.noProductsFound')}</h3>
                  <p className="text-gray-400">{t('common.tryDifferentFiltersShort')}</p>
                </motion.div>
              ) : (
                <>
                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {products.map((product, index) => (
                        <motion.div
                          key={product.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden hover:border-blue-500/50 transition-all duration-300"
                        >
                          <Link 
                            href={`/products/${encodeURIComponent(product.slug)}`}
                          >
                            <div className="relative w-full h-64 bg-gray-800 overflow-hidden">
                              {product.images && product.images.length > 0 ? (
                                <img
                                  src={product.images[0].src}
                                  alt={product.images[0].alt || product.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                  No Image
                                </div>
                              )}
                              {product.is_dealer_only && (
                                <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded text-xs font-bold">
                                  СОРАБОТНИК
                                </div>
                              )}
                            </div>
                          </Link>
                          <div className="p-4">
                            <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                              <h3 className="text-white font-semibold mb-2 line-clamp-2 hover:text-blue-400 transition-colors cursor-pointer">
                                {product.name}
                              </h3>
                            </Link>
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                {product.dealer_price ? (
                                  <div>
                                    <span className="text-blue-400 font-bold text-lg">
                                      MKD {parseFloat(product.dealer_price).toLocaleString()}
                                    </span>
                                    <span className="text-gray-500 line-through text-sm ml-2">
                                      MKD {parseFloat(product.regular_price || product.price).toLocaleString()}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-white font-bold text-lg">
                                    MKD {parseFloat(product.price).toLocaleString()}
                                  </span>
                                )}
                              </div>
                              <StockStatusLabel status={product.stock_status} />
                            </div>
                            <div className="flex space-x-2">
                              <Link href={`/products/${encodeURIComponent(product.slug)}`} className="flex-1">
                                <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2">
                                  <FiEye size={16} />
                                  <span>{t('common.details')}</span>
                                </button>
                              </Link>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {products.map((product, index) => (
                        <motion.div
                          key={product.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="bg-gray-900 rounded-lg border border-gray-800 p-6 hover:border-blue-500/50 transition-all duration-300"
                        >
                          <div className="flex items-start space-x-6">
                            <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                              <div className="w-24 h-24 bg-gray-800 rounded-lg overflow-hidden cursor-pointer group">
                                {product.images && product.images.length > 0 ? (
                                  <img
                                    src={product.images[0].src}
                                    alt={product.images[0].alt || product.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                    No Image
                                  </div>
                                )}
                              </div>
                            </Link>
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div>
                                  <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                                    <h3 className="text-white font-semibold text-lg mb-2 hover:text-blue-400 transition-colors cursor-pointer">
                                      {product.name}
                                    </h3>
                                  </Link>
                                  {product.short_description && (
                                    <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                                      {product.short_description.replace(/<[^>]*>/g, '')}
                                    </p>
                                  )}
                                  <div className="flex items-center space-x-4">
                                    {product.dealer_price ? (
                                      <div>
                                        <span className="text-blue-400 font-bold text-xl">
                                          MKD {parseFloat(product.dealer_price).toLocaleString()}
                                        </span>
                                        <span className="text-gray-500 line-through text-sm ml-2">
                                          MKD {parseFloat(product.regular_price || product.price).toLocaleString()}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-white font-bold text-xl">
                                        MKD {parseFloat(product.price).toLocaleString()}
                                      </span>
                                    )}
                                    <StockStatusLabel status={product.stock_status} />
                                    {product.is_dealer_only && (
                                      <span className="bg-blue-500 text-white px-2 py-1 rounded text-xs font-bold">
                                        СОРАБОТНИК
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex space-x-2">
                                  <Link href={`/products/${encodeURIComponent(product.slug)}`}>
                                    <button className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-3 rounded-lg font-semibold transition-colors flex items-center space-x-2">
                                      <FiEye size={16} />
                                      <span>{t('common.details')}</span>
                                    </button>
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-center mt-12"
                    >
                      <div className="flex space-x-2">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                              currentPage === page
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </>
              )}
              </div>
              </div>
            </>
          )}

          {/* Quick Links for approved dealers */}
          {user.dealer_status === 'approved' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-12 bg-gray-900 rounded-lg p-6 border border-gray-800"
            >
              <h3 className="text-xl font-bold text-white mb-6">{t('common.quickLinks')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Link href="/dealer/blog" className="flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center space-x-3">
                    <FiEdit className="text-orange-400" size={16} />
                    <span className="text-white group-hover:text-orange-400 transition-colors">Blog Management</span>
                  </div>
                  <span className="text-gray-600 group-hover:text-orange-400 transition-colors">→</span>
                </Link>
                <Link href="/dealer/orders" className="flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors group">
                  <span className="text-gray-600 group-hover:text-green-400 transition-colors">→</span>
                </Link>
                <Link href="/dealer/profile" className="flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center space-x-3">
                    <FiSettings className="text-blue-400" size={16} />
                    <span className="text-white group-hover:text-blue-400 transition-colors">{t('common.profile')}</span>
                  </div>
                  <span className="text-gray-600 group-hover:text-blue-400 transition-colors">→</span>
                </Link>
                <Link href="/contact" className="flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors group">
                  <div className="flex items-center space-x-3">
                    <FiUser className="text-purple-400" size={16} />
                    <span className="text-white group-hover:text-purple-400 transition-colors">{t('common.contactSupport')}</span>
                  </div>
                  <span className="text-gray-600 group-hover:text-purple-400 transition-colors">→</span>
                </Link>
              </div>
            </motion.div>
          )}

          {/* Status Messages */}
          {user.dealer_status === 'pending' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-8 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-6"
            >
              <div className="flex items-start space-x-3">
                <div className="bg-yellow-500/20 p-2 rounded-lg">
                  <FiUser className="text-yellow-400" size={20} />
                </div>
                <div>
                  <h4 className="text-yellow-400 font-semibold mb-2">{t('common.profileUnderReview')}</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {t('common.profileUnderReviewDesc')}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {user.dealer_status === 'rejected' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-8 bg-red-500/10 border border-red-500/20 rounded-lg p-6"
            >
              <div className="flex items-start space-x-3">
                <div className="bg-red-500/20 p-2 rounded-lg">
                  <FiUser className="text-red-400" size={20} />
                </div>
                <div>
                  <h4 className="text-red-400 font-semibold mb-2">{t('common.applicationRejected')}</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {t('common.applicationRejectedDesc')}
                  </p>
                  <Link href="/contact" className="inline-flex items-center space-x-2 mt-3 text-red-400 hover:text-red-300 transition-colors">
                    <span>{t('common.contactUs')}</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </>
  );
};

export default DealerDashboard;