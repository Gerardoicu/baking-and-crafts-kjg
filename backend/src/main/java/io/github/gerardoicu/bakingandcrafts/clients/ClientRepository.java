package io.github.gerardoicu.bakingandcrafts.clients;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ClientRepository extends JpaRepository<Client, UUID> {

	boolean existsByNormalizedPhone(String normalizedPhone);

	boolean existsByNormalizedPhoneAndIdNot(String normalizedPhone, UUID id);

	@Query("""
		select new io.github.gerardoicu.bakingandcrafts.clients.ClientSummaryResponse(
			client.id,
			client.name,
			client.phone,
			client.birthday,
			client.active,
			client.updatedAt
		)
		from Client client
		where (:search = ''
			or client.normalizedName like concat('%', :search, '%')
			or client.normalizedPhone like concat('%', :phoneSearch, '%'))
			and (:active is null or client.active = :active)
		""")
	Page<ClientSummaryResponse> search(
		@Param("search") String search,
		@Param("phoneSearch") String phoneSearch,
		@Param("active") Boolean active,
		Pageable pageable
	);

	Optional<Client> findById(UUID id);

	List<Client> findByIdIn(Iterable<UUID> ids);
}
