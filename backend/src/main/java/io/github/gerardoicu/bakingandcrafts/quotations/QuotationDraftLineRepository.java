package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface QuotationDraftLineRepository extends JpaRepository<QuotationDraftLine, UUID> {

	List<QuotationDraftLine> findByQuotationIdOrderBySortOrderAsc(UUID quotationId);

	void deleteByQuotationId(UUID quotationId);
}
