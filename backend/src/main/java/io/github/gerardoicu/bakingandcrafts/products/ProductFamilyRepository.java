package io.github.gerardoicu.bakingandcrafts.products;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface ProductFamilyRepository extends JpaRepository<ProductFamily, UUID> {

	List<ProductFamily> findByActiveTrueOrderBySortOrderAsc();

	List<ProductFamily> findByOrderBySortOrderAsc();

	boolean existsByNormalizedName(String normalizedName);

	boolean existsByNormalizedNameAndIdNot(String normalizedName, UUID id);
}
