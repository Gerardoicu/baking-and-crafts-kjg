package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class ClientService {

	private static final int MAX_PAGE_SIZE = 100;

	private final ClientRepository clients;

	private final ClientAddressRepository addresses;

	ClientService(ClientRepository clients, ClientAddressRepository addresses) {
		this.clients = clients;
		this.addresses = addresses;
	}

	@Transactional(readOnly = true)
	ClientPageResponse search(String search, ClientActiveState activeState, int page, int size) {
		Page<ClientSummaryResponse> result = clients.search(
			ClientName.normalizeSearch(search),
			ClientPhone.normalizeSearch(search),
			activeFilter(activeState),
			PageRequest.of(Math.max(page, 0), normalizedSize(size), Sort.by(Sort.Order.asc("name").ignoreCase()))
		);
		return new ClientPageResponse(result.getContent(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
	}

	@Transactional(readOnly = true)
	ClientDetailResponse find(UUID id) {
		return detail(client(id));
	}

	@Transactional
	ClientDetailResponse create(ClientSaveRequest request) {
		ClientName name = clientName(request.name());
		ClientPhone phone = clientPhone(request.phone());
		ensurePhoneAvailable(phone.normalizedValue(), null);
		Client client = clients.save(new Client(name, phone, request.birthday(), Instant.now()));
		synchronizeAddresses(client, request.addresses());
		return detail(client);
	}

	@Transactional
	ClientDetailResponse update(UUID id, ClientSaveRequest request) {
		Client client = client(id);
		ClientName name = clientName(request.name());
		ClientPhone phone = clientPhone(request.phone());
		ensurePhoneAvailable(phone.normalizedValue(), id);
		client.update(name, phone, request.birthday(), Instant.now());
		synchronizeAddresses(client, request.addresses());
		return detail(client);
	}

	@Transactional
	ClientDetailResponse deactivate(UUID id) {
		Client client = client(id);
		client.deactivate(Instant.now());
		return detail(client);
	}

	@Transactional
	ClientDetailResponse reactivate(UUID id) {
		Client client = client(id);
		client.reactivate(Instant.now());
		return detail(client);
	}

	private Client client(UUID id) {
		return clients.findById(id)
			.orElseThrow(() -> new ClientException(ClientErrorCode.CLIENT_NOT_FOUND, HttpStatus.NOT_FOUND, "Client was not found."));
	}

	private ClientDetailResponse detail(Client client) {
		List<ClientAddressResponse> responses = addresses.findByClientIdOrderBySortOrderAsc(client.id()).stream()
			.map(ClientAddressResponse::from)
			.toList();
		return ClientDetailResponse.from(client, responses);
	}

	private void synchronizeAddresses(Client client, List<ClientAddressRequest> requests) {
		List<ClientAddressRequest> requested = requests == null ? List.of() : requests;
		List<ClientAddress> existing = addresses.findByClientIdOrderBySortOrderAsc(client.id());
		Map<UUID, ClientAddress> existingById = existing.stream()
			.collect(Collectors.toMap(ClientAddress::id, Function.identity()));
		List<UUID> requestedIds = requested.stream()
			.map(ClientAddressRequest::id)
			.filter(Objects::nonNull)
			.toList();
		if (new HashSet<>(requestedIds).size() != requestedIds.size()) {
			throw new ClientException(ClientErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Client address IDs must be unique.");
		}
		if (!existingById.keySet().containsAll(requestedIds)) {
			throw new ClientException(ClientErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Client address does not belong to this client.");
		}
		Instant now = Instant.now();
		for (ClientAddress address : existing) {
			if (!requestedIds.contains(address.id())) {
				address.deactivate(now);
			}
		}
		for (int index = 0; index < requested.size(); index++) {
			ClientAddressRequest request = requested.get(index);
			int sortOrder = index + 1;
			if (request.id() == null) {
				addresses.save(new ClientAddress(client, request.label(), request.addressText(), sortOrder, now));
			}
			else {
				existingById.get(request.id()).update(request.label(), request.addressText(), sortOrder, now);
			}
		}
	}

	private ClientName clientName(String value) {
		try {
			return ClientName.from(value);
		}
		catch (IllegalArgumentException ex) {
			throw new ClientException(ClientErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, ex.getMessage());
		}
	}

	private ClientPhone clientPhone(String value) {
		try {
			return ClientPhone.from(value);
		}
		catch (IllegalArgumentException ex) {
			throw new ClientException(ClientErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, ex.getMessage());
		}
	}

	private void ensurePhoneAvailable(String normalizedPhone, UUID existingId) {
		boolean unavailable = existingId == null
			? clients.existsByNormalizedPhone(normalizedPhone)
			: clients.existsByNormalizedPhoneAndIdNot(normalizedPhone, existingId);
		if (unavailable) {
			throw new ClientException(
				ClientErrorCode.CLIENT_PHONE_CONFLICT,
				HttpStatus.CONFLICT,
				"A client with this Teléfono (WhatsApp) already exists."
			);
		}
	}

	private int normalizedSize(int size) {
		if (size < 1) {
			return 20;
		}
		return Math.min(size, MAX_PAGE_SIZE);
	}

	private Boolean activeFilter(ClientActiveState state) {
		ClientActiveState resolved = state == null ? ClientActiveState.ACTIVE : state;
		return switch (resolved) {
			case ACTIVE -> true;
			case INACTIVE -> false;
			case ALL -> null;
		};
	}
}
