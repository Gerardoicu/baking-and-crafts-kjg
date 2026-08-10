package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.LocalDate;
import java.util.UUID;

public record ClientSnapshot(
	UUID id,
	String name,
	String phone,
	LocalDate birthday
) {
}
