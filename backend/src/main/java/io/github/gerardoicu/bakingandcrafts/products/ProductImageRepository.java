package io.github.gerardoicu.bakingandcrafts.products;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {

	Optional<ProductImage> findByProductId(UUID productId);

	boolean existsByProductId(UUID productId);

	void deleteByProductId(UUID productId);

	@Query("""
		select new io.github.gerardoicu.bakingandcrafts.products.ProductImageMetadataResponse(
			image.product.id,
			image.contentType,
			image.originalFilename,
			image.sizeBytes
		)
		from ProductImage image
		where image.product.id = :productId
		""")
	Optional<ProductImageMetadataResponse> findMetadataByProductId(@Param("productId") UUID productId);
}
