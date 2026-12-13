import React from 'react';
import CategoryCatalogue from './CategoryCatalogue.jsx';

/**
 * TechMart — Clothing & Apparel Dedicated Catalogue Page
 * Uses the unified CategoryCatalogue design system matching Screenshot 5.
 */
export default function ClothingCatalogue() {
  return (
    <CategoryCatalogue
      categoryKey="Clothing"
      isClothing={true}
      breadcrumb="Clothing"
      title="Clothing"
      subtitle="Discover everyday essentials and styles for every occasion."
      searchPlaceholder="Search styles by name..."
    />
  );
}
