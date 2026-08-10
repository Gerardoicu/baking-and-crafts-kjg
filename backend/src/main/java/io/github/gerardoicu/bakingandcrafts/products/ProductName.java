package io.github.gerardoicu.bakingandcrafts.products;

import java.util.Locale;
import java.util.regex.Pattern;

final class ProductName {

	private static final Pattern CONSECUTIVE_WHITESPACE = Pattern.compile("\\s+");

	private final String displayValue;

	private final String normalizedValue;

	private ProductName(String displayValue, String normalizedValue) {
		this.displayValue = displayValue;
		this.normalizedValue = normalizedValue;
	}

	static ProductName from(String rawName) {
		if (rawName == null) {
			throw new IllegalArgumentException("Product name is required.");
		}
		String displayValue = cleanDisplayValue(rawName);
		if (displayValue.isBlank()) {
			throw new IllegalArgumentException("Product name is required.");
		}
		return new ProductName(displayValue, displayValue.toLowerCase(Locale.ROOT));
	}

	static String normalizeSearch(String search) {
		if (search == null) {
			return "";
		}
		String displayValue = cleanDisplayValue(search);
		return displayValue.toLowerCase(Locale.ROOT);
	}

	String displayValue() {
		return displayValue;
	}

	String normalizedValue() {
		return normalizedValue;
	}

	private static String cleanDisplayValue(String value) {
		return CONSECUTIVE_WHITESPACE.matcher(value.trim()).replaceAll(" ");
	}
}
