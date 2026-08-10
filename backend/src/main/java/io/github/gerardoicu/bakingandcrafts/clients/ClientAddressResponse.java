package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.UUID;

public record ClientAddressResponse(
	UUID id,
	String label,
	String addressText,
	int sortOrder,
	boolean active
) {
	static ClientAddressResponse from(ClientAddress address) {
		return new ClientAddressResponse(
			address.id(),
			address.label(),
			address.addressText(),
			address.sortOrder(),
			address.active()
		);
	}
}
