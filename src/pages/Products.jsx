import { useEffect, useState } from 'react';
import api from '../axiosConfig';
import CatalogTile from '../components/CatalogTile';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';
import { optionNames, usePagedCollection } from '../collections';

const availability = [{ value: 'available', label: 'In stock' }, { value: 'sold-out', label: 'Sold out' }];

export default function Products() {
  const [options, setOptions] = useState({ categories: [], designs: [], fabrics: [] });
  const list = usePagedCollection('/customers/products');
  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled(['/master/categories', '/master/designs', '/master/fabric-types']
      .map((url) => api.get(url, { signal: controller.signal }))).then(([categories, designs, fabrics]) => {
      if (!controller.signal.aborted) setOptions({
        categories: categories.value?.data || [],
        designs: designs.value?.data || [],
        fabrics: fabrics.value?.data || [],
      });
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="product-page container py-4">
      <header className="catalog-intro">
        <h1>Handloom collections</h1>
        <p>Find a design, fabric, or weave for your home.</p>
      </header>
      <ListControls list={list} placeholder="Search designs, fabrics, or categories" filters={[
        { name: 'categoryId', label: 'Category', options: optionNames(options.categories) },
        { name: 'designId', label: 'Design', options: optionNames(options.designs) },
        { name: 'fabricTypeId', label: 'Fabric', options: optionNames(options.fabrics) },
        { label: 'Availability', options: availability },
      ]} />
      <ListFeedback list={list} emptyMessage="No products match your search." />
      {!list.loading && !list.error && (
        <div className="catalog-tiles">
          {list.data.items.map((product) => <CatalogTile key={product.id} product={product} />)}
        </div>
      )}
      <Pagination list={list} />
    </div>
  );
}
