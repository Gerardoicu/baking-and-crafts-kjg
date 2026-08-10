package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ClientSaveRequest(
	@NotBlank
	@Size(max = 160)
	String name,

	@NotBlank
	@Size(max = 40)
	String phone,

	@NotNull
	LocalDate birthday,

	@Valid
	List<ClientAddressRequest> addresses
) {
}
