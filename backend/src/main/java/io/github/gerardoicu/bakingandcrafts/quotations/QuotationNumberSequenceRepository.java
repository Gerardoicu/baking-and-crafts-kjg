package io.github.gerardoicu.bakingandcrafts.quotations;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

interface QuotationNumberSequenceRepository extends JpaRepository<QuotationNumberSequence, Integer> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select sequence from QuotationNumberSequence sequence where sequence.year = :year")
	QuotationNumberSequence findWithLockByYear(@Param("year") int year);
}
