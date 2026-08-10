package io.github.gerardoicu.bakingandcrafts.products;

import java.math.BigDecimal;
import java.math.RoundingMode;

final class Money {

	private Money() {
	}

	static BigDecimal scale(BigDecimal value) {
		if (value == null) {
			throw new IllegalArgumentException("Money value is required.");
		}
		return value.setScale(2, RoundingMode.HALF_UP);
	}

	static BigDecimal requirePositive(BigDecimal value) {
		BigDecimal scaled = scale(value);
		if (scaled.signum() <= 0) {
			throw new IllegalArgumentException("Money value must be positive.");
		}
		return scaled;
	}
}
