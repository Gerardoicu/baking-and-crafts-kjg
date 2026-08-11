package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface QuotationVersionRepository extends JpaRepository<QuotationVersion, UUID> {

	List<QuotationVersion> findByQuotationIdOrderByRevisionAsc(UUID quotationId);

	List<QuotationVersion> findByQuotationIdIn(List<UUID> quotationIds);

	Optional<QuotationVersion> findByQuotationIdAndId(UUID quotationId, UUID id);
}
