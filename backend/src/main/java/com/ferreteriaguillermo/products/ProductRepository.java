package com.ferreteriaguillermo.products;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Set;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByActiveTrueOrderByIdDesc();
    List<Product> findAllByOrderByIdDesc();
    boolean existsBySkuIgnoreCase(String sku);

    /** Catálogo público: activo y con al menos una unidad física. */
    @Query("""
        select p from Product p
        where p.active = true
          and exists (
            select i.productId from Inventory i
            where i.productId = p.id and i.quantity > 0
          )
        order by p.id desc
        """)
    List<Product> findAvailableForCatalog();

    /** Opciones de relleno para recomendaciones: activas, comprables y de la misma categoría. */
    @Query("""
        select p from Product p
        where p.active = true
          and p.category.id = :categoryId
          and p.id not in :excludedIds
          and exists (
            select i.productId from Inventory i
            where i.productId = p.id and i.quantity > 3
          )
        order by p.id desc
        """)
    List<Product> findAvailableInCategoryExcluding(
            @Param("categoryId") Long categoryId,
            @Param("excludedIds") Set<Long> excludedIds);
}
