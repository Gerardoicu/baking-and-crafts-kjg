package io.github.gerardoicu.bakingandcrafts.clients;

import java.net.URI;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ClientController {

	private final ClientService clientService;

	ClientController(ClientService clientService) {
		this.clientService = clientService;
	}

	@GetMapping("/api/v1/clients")
	ClientPageResponse clients(
		@RequestParam(defaultValue = "") String search,
		@RequestParam(defaultValue = "ACTIVE") ClientActiveState activeState,
		@RequestParam(defaultValue = "0") int page,
		@RequestParam(defaultValue = "20") int size
	) {
		return clientService.search(search, activeState, page, size);
	}

	@PostMapping("/api/v1/clients")
	ResponseEntity<ClientDetailResponse> create(@Valid @RequestBody ClientSaveRequest request) {
		ClientDetailResponse client = clientService.create(request);
		return ResponseEntity.created(URI.create("/api/v1/clients/" + client.id())).body(client);
	}

	@GetMapping("/api/v1/clients/{id}")
	ClientDetailResponse client(@PathVariable UUID id) {
		return clientService.find(id);
	}

	@PutMapping("/api/v1/clients/{id}")
	ClientDetailResponse update(@PathVariable UUID id, @Valid @RequestBody ClientSaveRequest request) {
		return clientService.update(id, request);
	}

	@PostMapping("/api/v1/clients/{id}/deactivate")
	ClientDetailResponse deactivate(@PathVariable UUID id) {
		return clientService.deactivate(id);
	}

	@PostMapping("/api/v1/clients/{id}/reactivate")
	ClientDetailResponse reactivate(@PathVariable UUID id) {
		return clientService.reactivate(id);
	}
}
