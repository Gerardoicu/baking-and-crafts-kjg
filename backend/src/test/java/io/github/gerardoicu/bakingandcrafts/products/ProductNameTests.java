package io.github.gerardoicu.bakingandcrafts.products;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ProductNameTests {

	@Test
	void normalizesNameWithoutRemovingSpanishLettersOrDiacritics() {
		ProductName name = ProductName.from("  Pastel   de   Piña  Ñandú  ");

		assertThat(name.displayValue()).isEqualTo("Pastel de Piña Ñandú");
		assertThat(name.normalizedValue()).isEqualTo("pastel de piña ñandú");
	}

	@Test
	void rejectsNameThatBecomesBlankAfterCleanup() {
		assertThatThrownBy(() -> ProductName.from("   \t  "))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessage("Product name is required.");
	}

	@Test
	void usesSameNormalizationForSearchInput() {
		assertThat(ProductName.normalizeSearch("  Roles   de   Canela  ")).isEqualTo("roles de canela");
	}
}
