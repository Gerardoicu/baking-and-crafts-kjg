package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.Locale;
import java.util.regex.Pattern;

final class ClientName {

	private static final Pattern CONSECUTIVE_WHITESPACE = Pattern.compile("\\s+");

	private final String displayValue;

	private final String normalizedValue;

	private ClientName(String displayValue, String normalizedValue) {
		this.displayValue = displayValue;
		this.normalizedValue = normalizedValue;
	}

	static ClientName from(String name) {
		if (name == null) {
			throw new IllegalArgumentException("Client name is required.");
		}
		String display = CONSECUTIVE_WHITESPACE.matcher(name.trim()).replaceAll(" ");
		if (display.isBlank()) {
			throw new IllegalArgumentException("Client name is required.");
		}
		return new ClientName(display, display.toLowerCase(Locale.ROOT));
	}

	static String normalizeSearch(String search) {
		if (search == null) {
			return "";
		}
		return CONSECUTIVE_WHITESPACE.matcher(search.trim()).replaceAll(" ").toLowerCase(Locale.ROOT);
	}

	String displayValue() {
		return displayValue;
	}

	String normalizedValue() {
		return normalizedValue;
	}
}
