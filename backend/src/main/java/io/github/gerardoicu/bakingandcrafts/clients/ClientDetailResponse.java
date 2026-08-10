package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ClientDetailResponse(
	UUID id,
	String name,
	String phone,
	LocalDate birthday,
	boolean active,
	List<ClientAddressResponse> addresses
) {
	static ClientDetailResponse from(Client client, List<ClientAddressResponse> addresses) {
		return new ClientDetailResponse(
			client.id(),
			client.name(),
			client.phone(),
			client.birthday(),
			client.active(),
			addresses
		);
	}
}
