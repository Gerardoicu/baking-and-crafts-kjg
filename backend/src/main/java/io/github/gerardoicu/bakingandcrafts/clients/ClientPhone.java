package io.github.gerardoicu.bakingandcrafts.clients;

final class ClientPhone {

	private final String displayValue;

	private final String normalizedValue;

	private ClientPhone(String displayValue, String normalizedValue) {
		this.displayValue = displayValue;
		this.normalizedValue = normalizedValue;
	}

	static ClientPhone from(String phone) {
		if (phone == null || phone.isBlank()) {
			throw new IllegalArgumentException("Client phone is required.");
		}
		String display = phone.trim();
		String digits = display.replaceAll("[^0-9+]", "");
		if (digits.startsWith("00")) {
			digits = "+" + digits.substring(2);
		}
		String normalized = digits.replaceAll("[^0-9]", "");
		if (normalized.length() == 10) {
			normalized = "52" + normalized;
		}
		if (normalized.isBlank()) {
			throw new IllegalArgumentException("Client phone is required.");
		}
		return new ClientPhone(display, normalized);
	}

	static String normalizeSearch(String phone) {
		if (phone == null || phone.isBlank()) {
			return "";
		}
		return phone.replaceAll("[^0-9]", "");
	}

	String displayValue() {
		return displayValue;
	}

	String normalizedValue() {
		return normalizedValue;
	}
}
