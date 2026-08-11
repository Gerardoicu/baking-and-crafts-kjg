package io.github.gerardoicu.bakingandcrafts.quotations;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

interface QuotationRepository extends JpaRepository<Quotation, UUID> {

	@Lock(LockModeType.OPTIMISTIC)
	@Query("select quotation from Quotation quotation where quotation.id = :id")
	Optional<Quotation> findWithLockById(@Param("id") UUID id);

	@Query("""
		select new io.github.gerardoicu.bakingandcrafts.quotations.QuotationSummaryResponse(
			quotation.id,
			quotation.quotationNumber,
			quotation.status,
			quotation.currentRevision,
			quotation.clientId,
			null,
			null,
			quotation.updatedAt,
			null,
			null,
			null,
			null
		)
		from Quotation quotation
		where (:clientId is null or quotation.clientId = :clientId)
		""")
	Page<QuotationSummaryResponse> search(@Param("clientId") UUID clientId, Pageable pageable);
}
