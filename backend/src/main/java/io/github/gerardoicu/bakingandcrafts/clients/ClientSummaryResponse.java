package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ClientSummaryResponse(
	UUID id,
	String name,
	String phone,
	LocalDate birthday,
	boolean active,
	Instant updatedAt
) {
}
