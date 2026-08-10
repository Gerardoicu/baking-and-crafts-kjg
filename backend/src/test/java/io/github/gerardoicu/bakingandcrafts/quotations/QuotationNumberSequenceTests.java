package io.github.gerardoicu.bakingandcrafts.quotations;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class QuotationNumberSequenceTests {

	@Test
	void incrementsYearlyValuesSequentially() {
		QuotationNumberSequence sequence = new QuotationNumberSequence(2026);

		assertThat(sequence.nextValue()).isEqualTo(1);
		assertThat(sequence.nextValue()).isEqualTo(2);
		assertThat(sequence.nextValue()).isEqualTo(3);
	}
}
