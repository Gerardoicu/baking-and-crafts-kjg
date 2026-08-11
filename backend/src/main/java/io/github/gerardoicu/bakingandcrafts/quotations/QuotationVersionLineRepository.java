package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface QuotationVersionLineRepository extends JpaRepository<QuotationVersionLine, UUID> {

	List<QuotationVersionLine> findByVersionIdOrderBySortOrderAsc(UUID versionId);

	List<QuotationVersionLine> findByVersionIdIn(List<UUID> versionIds);
}
