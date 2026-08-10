package io.github.gerardoicu.bakingandcrafts.clients;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;

class ClientServiceTests {

	private static final UUID CLIENT_ID = UUID.fromString("0ff7a706-0eac-45b5-8828-a1f76b58b9ba");

	private final ClientRepository clients = org.mockito.Mockito.mock(ClientRepository.class);

	private final ClientAddressRepository addresses = org.mockito.Mockito.mock(ClientAddressRepository.class);

	private ClientService service;

	@BeforeEach
	void setUp() {
		service = new ClientService(clients, addresses);
	}

	@Test
	void assignsOneBasedSortOrderFromSubmittedAddressOrder() {
		Client client = client();
		when(clients.existsByNormalizedPhone("525512345678")).thenReturn(false);
		when(clients.save(any(Client.class))).thenReturn(client);
		when(addresses.findByClientIdOrderBySortOrderAsc(CLIENT_ID)).thenReturn(List.of());

		service.create(new ClientSaveRequest(
			"Cliente",
			"55 1234 5678",
			LocalDate.parse("1990-05-10"),
			List.of(
				new ClientAddressRequest(null, "Casa", "Direccion uno"),
				new ClientAddressRequest(null, "Trabajo", "Direccion dos")
			)
		));

		ArgumentCaptor<ClientAddress> saved = ArgumentCaptor.forClass(ClientAddress.class);
		verify(addresses, org.mockito.Mockito.times(2)).save(saved.capture());

		assertThat(saved.getAllValues()).extracting(ClientAddress::sortOrder).containsExactly(1, 2);
	}

	@Test
	void updatesAddsAndLogicallyDeactivatesAddressesWithoutDeletingExistingRows() {
		Client client = client();
		UUID existingId = UUID.fromString("f5aa5d26-8b51-4a8b-98c1-e51d5216e31e");
		UUID omittedId = UUID.fromString("625e81dc-83fb-4d0f-8269-f3468b0c8e77");
		ClientAddress existing = address(client, existingId, "Casa", "Anterior", 1);
		ClientAddress omitted = address(client, omittedId, "Trabajo", "Omitida", 2);
		when(clients.findById(CLIENT_ID)).thenReturn(Optional.of(client));
		when(clients.existsByNormalizedPhoneAndIdNot("525598765432", CLIENT_ID)).thenReturn(false);
		when(addresses.findByClientIdOrderBySortOrderAsc(CLIENT_ID)).thenReturn(List.of(existing, omitted));

		service.update(CLIENT_ID, new ClientSaveRequest(
			"Cliente actualizado",
			"55 9876 5432",
			LocalDate.parse("1990-05-10"),
			List.of(
				new ClientAddressRequest(existingId, "Casa", "Actualizada"),
				new ClientAddressRequest(null, "Nueva", "Direccion nueva")
			)
		));

		assertThat(existing.addressText()).isEqualTo("Actualizada");
		assertThat(existing.sortOrder()).isEqualTo(1);
		assertThat(existing.active()).isTrue();
		assertThat(omitted.active()).isFalse();
		verify(addresses).save(any(ClientAddress.class));
	}

	@Test
	void rejectsAddressIdThatDoesNotBelongToClient() {
		Client client = client();
		when(clients.findById(CLIENT_ID)).thenReturn(Optional.of(client));
		when(addresses.findByClientIdOrderBySortOrderAsc(CLIENT_ID)).thenReturn(List.of());

		assertThatThrownBy(() -> service.update(CLIENT_ID, new ClientSaveRequest(
			"Cliente",
			"55 1234 5678",
			LocalDate.parse("1990-05-10"),
			List.of(new ClientAddressRequest(UUID.fromString("13b628af-f4b2-41c9-8461-ac45e0cd7811"), "Casa", "Direccion"))
		))).isInstanceOf(ClientException.class);
	}

	private Client client() {
		Client client = new Client(
			ClientName.from("Cliente"),
			ClientPhone.from("55 1234 5678"),
			LocalDate.parse("1990-05-10"),
			Instant.now()
		);
		ReflectionTestUtils.setField(client, "id", CLIENT_ID);
		return client;
	}

	private ClientAddress address(Client client, UUID id, String label, String addressText, int sortOrder) {
		ClientAddress address = new ClientAddress(client, label, addressText, sortOrder, Instant.now());
		ReflectionTestUtils.setField(address, "id", id);
		return address;
	}
}
