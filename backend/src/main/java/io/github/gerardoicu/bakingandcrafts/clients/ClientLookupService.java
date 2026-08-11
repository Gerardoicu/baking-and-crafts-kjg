package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClientLookupService {

	private final ClientRepository clients;

	ClientLookupService(ClientRepository clients) {
		this.clients = clients;
	}

	@Transactional(readOnly = true)
	public ClientSnapshot activeClient(UUID id) {
		Client client = clients.findById(id)
			.filter(Client::active)
			.orElseThrow(() -> new ClientException(ClientErrorCode.CLIENT_NOT_FOUND, HttpStatus.NOT_FOUND, "Active client was not found."));
		return new ClientSnapshot(client.id(), client.name(), client.phone(), client.birthday());
	}

	@Transactional(readOnly = true)
	public Map<UUID, ClientSnapshot> clients(Collection<UUID> ids) {
		return clients.findByIdIn(ids).stream()
			.map(client -> new ClientSnapshot(client.id(), client.name(), client.phone(), client.birthday()))
			.collect(Collectors.toMap(ClientSnapshot::id, Function.identity()));
	}
}
