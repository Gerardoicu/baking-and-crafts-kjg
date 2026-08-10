package io.github.gerardoicu.bakingandcrafts.products;

import java.util.Locale;
import java.util.regex.Pattern;

final class CatalogName {

	private static final Pattern CONSECUTIVE_WHITESPACE = Pattern.compile("\\s+");

	private final String displayValue;

	private final String normalizedValue;

	private CatalogName(String displayValue, String normalizedValue) {
		this.displayValue = displayValue;
		this.normalizedValue = normalizedValue;
	}

	static CatalogName from(String value, String fieldName) {
		if (value == null) {
			throw new IllegalArgumentException(fieldName + " is required.");
		}
		String displayValue = cleanDisplayValue(value);
		if (displayValue.isBlank()) {
			throw new IllegalArgumentException(fieldName + " is required.");
		}
		return new CatalogName(displayValue, displayValue.toLowerCase(Locale.ROOT));
	}

	static String normalizeSearch(String value) {
		if (value == null) {
			return "";
		}
		return cleanDisplayValue(value).toLowerCase(Locale.ROOT);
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
