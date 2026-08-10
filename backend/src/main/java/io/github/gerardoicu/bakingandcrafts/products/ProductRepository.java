package io.github.gerardoicu.bakingandcrafts.products;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ProductRepository extends JpaRepository<Product, UUID> {

	boolean existsByFamilyIdAndNormalizedName(UUID familyId, String normalizedName);

	boolean existsByFamilyIdAndNormalizedNameAndIdNot(UUID familyId, String normalizedName, UUID id);

	@Query("""
		select new io.github.gerardoicu.bakingandcrafts.products.ProductSummaryResponse(
			product.id,
			product.name,
			family.id,
			family.displayName,
			product.active,
			product.updatedAt,
			case when image.id is null then false else true end
		)
		from Product product
		join product.family family
		left join ProductImage image on image.product = product
		where (:search = '' or product.normalizedName like concat('%', :search, '%'))
			and (:familyId is null or family.id = :familyId)
			and (:active is null or product.active = :active)
		""")
	Page<ProductSummaryResponse> search(
		@Param("search") String search,
		@Param("familyId") UUID familyId,
		@Param("active") Boolean active,
		Pageable pageable
	);

	@Query("""
		select product
		from Product product
		join fetch product.family
		where product.id = :id
		""")
	Optional<Product> findByIdWithFamily(@Param("id") UUID id);
}
