package io.github.gerardoicu.bakingandcrafts.products;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProductPresentationRepository extends JpaRepository<ProductPresentation, UUID> {

	List<ProductPresentation> findByProductIdOrderByLabelAsc(UUID productId);

	List<ProductPresentation> findByProductIdAndActiveTrueOrderByLabelAsc(UUID productId);

	boolean existsByProductIdAndNormalizedLabel(UUID productId, String normalizedLabel);

	boolean existsByProductIdAndNormalizedLabelAndIdNot(UUID productId, String normalizedLabel, UUID id);

	@EntityGraph(attributePaths = { "product", "product.family" })
	Optional<ProductPresentation> findWithProductById(UUID id);

	@EntityGraph(attributePaths = { "product", "product.family" })
	List<ProductPresentation> findByIdIn(Iterable<UUID> ids);
}
