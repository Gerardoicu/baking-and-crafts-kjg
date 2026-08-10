package io.github.gerardoicu.bakingandcrafts.products;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProductPresentationRequest(
	@NotBlank
	@Size(max = 120)
	String label,

	@NotNull
	@DecimalMin(value = "0.01")
	@Digits(integer = 10, fraction = 2)
	BigDecimal currentPrice
) {
}
