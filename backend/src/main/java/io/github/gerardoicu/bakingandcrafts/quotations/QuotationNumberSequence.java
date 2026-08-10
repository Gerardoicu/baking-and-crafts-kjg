package io.github.gerardoicu.bakingandcrafts.quotations;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "quotation_number_sequences")
class QuotationNumberSequence {

	@Id
	private int year;

	@Column(nullable = false, name = "last_value")
	private int lastValue;

	protected QuotationNumberSequence() {
	}

	QuotationNumberSequence(int year) {
		this.year = year;
		this.lastValue = 0;
	}

	int nextValue() {
		lastValue += 1;
		return lastValue;
	}
}
