package io.github.gerardoicu.bakingandcrafts.products;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductCatalogLookupService {

	private final ProductPresentationRepository presentations;

	ProductCatalogLookupService(ProductPresentationRepository presentations) {
		this.presentations = presentations;
	}

	@Transactional(readOnly = true)
	public Map<UUID, SellablePresentationSnapshot> activePresentationSnapshots(Collection<UUID> presentationIds) {
		List<ProductPresentation> found = presentations.findByIdIn(presentationIds);
		Map<UUID, SellablePresentationSnapshot> snapshots = found.stream()
			.filter(presentation -> presentation.active() && presentation.product().active())
			.map(presentation -> new SellablePresentationSnapshot(
				presentation.id(),
				presentation.product().name(),
				presentation.label(),
				presentation.currentPrice()
			))
			.collect(Collectors.toMap(SellablePresentationSnapshot::presentationId, Function.identity()));
		if (snapshots.size() != presentationIds.stream().distinct().count()) {
			throw new ProductCatalogException(
				ProductCatalogErrorCode.PRODUCT_PRESENTATION_NOT_FOUND,
				HttpStatus.NOT_FOUND,
				"Active product presentation was not found."
			);
		}
		return snapshots;
	}

	@Transactional(readOnly = true)
	public Map<UUID, SellablePresentationSnapshot> presentationSnapshots(Collection<UUID> presentationIds) {
		return presentations.findByIdIn(presentationIds).stream()
			.map(presentation -> new SellablePresentationSnapshot(
				presentation.id(),
				presentation.product().name(),
				presentation.label(),
				presentation.currentPrice()
			))
			.collect(Collectors.toMap(SellablePresentationSnapshot::presentationId, Function.identity()));
	}
}
