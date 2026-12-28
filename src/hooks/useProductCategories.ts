import { useState, useEffect } from 'react';
import { ProductCategory } from '@/types';
import { productsApi } from '@/utils/api';
import { useLanguage } from '@/contexts/LanguageContext';

export const useProductCategories = () => {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const { currentLanguage } = useLanguage();

  useEffect(() => {
    let ignore = false;

    productsApi.getCategories(currentLanguage)
      .then((loaded: ProductCategory[]) => {
        if (!ignore) setCategories(loaded);
      })
      .catch((err: unknown) => {
        console.error('Error loading product categories:', err);
      });

    return () => {
      ignore = true;
    };
  }, [currentLanguage]);

  return categories;
};
