package io.github.gerardoicu.bakingandcrafts.products;

final class ProductName {

	private final String displayValue;

	private final String normalizedValue;

	private ProductName(String displayValue, String normalizedValue) {
		this.displayValue = displayValue;
		this.normalizedValue = normalizedValue;
	}

	static ProductName from(String rawName) {
		CatalogName name = CatalogName.from(rawName, "Product name");
		return new ProductName(name.displayValue(), name.normalizedValue());
	}

	static String normalizeSearch(String search) {
		return CatalogName.normalizeSearch(search);
	}

	String displayValue() {
		return displayValue;
	}

	String normalizedValue() {
		return normalizedValue;
	}
}
