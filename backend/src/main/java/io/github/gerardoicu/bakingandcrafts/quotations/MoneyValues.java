package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.math.RoundingMode;

final class MoneyValues {

	private MoneyValues() {
	}

	static BigDecimal money(BigDecimal value) {
		if (value == null) {
			throw new IllegalArgumentException("Money value is required.");
		}
		BigDecimal scaled = value.setScale(2, RoundingMode.HALF_UP);
		if (scaled.signum() < 0) {
			throw new IllegalArgumentException("Money value cannot be negative.");
		}
		return scaled;
	}

	static BigDecimal percent(BigDecimal value) {
		BigDecimal scaled = money(value);
		if (scaled.compareTo(BigDecimal.valueOf(100)) > 0) {
			throw new IllegalArgumentException("Deposit percentage must be between 0 and 100.");
		}
		return scaled;
	}

	static BigDecimal lineTotal(BigDecimal unitPrice, int quantity) {
		return money(unitPrice.multiply(BigDecimal.valueOf(quantity)));
	}

	static BigDecimal percentAmount(BigDecimal total, BigDecimal percent) {
		return money(total.multiply(percent).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
	}
}
