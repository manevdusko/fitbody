import React from 'react';
import { StockStatus } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

interface StockStatusLabelProps {
  status: StockStatus;
}

const StockStatusLabel: React.FC<StockStatusLabelProps> = ({ status }) => {
  const { t } = useLanguage();

  return (
    <div className="text-xs">
      {status === 'instock' ? (
        <span className="text-green-400">{t('products.inStock')}</span>
      ) : status === 'outofstock' ? (
        <span className="text-red-400">{t('products.outOfStock')}</span>
      ) : (
        <span className="text-yellow-400">{t('products.onOrder')}</span>
      )}
    </div>
  );
};

export default StockStatusLabel;
