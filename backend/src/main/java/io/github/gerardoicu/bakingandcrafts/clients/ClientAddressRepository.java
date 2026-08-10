package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface ClientAddressRepository extends JpaRepository<ClientAddress, UUID> {

	List<ClientAddress> findByClientIdOrderBySortOrderAsc(UUID clientId);
}
