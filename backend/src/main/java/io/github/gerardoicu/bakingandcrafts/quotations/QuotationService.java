package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collection;
import java.util.Comparator;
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

import io.github.gerardoicu.bakingandcrafts.clients.ClientLookupService;
import io.github.gerardoicu.bakingandcrafts.clients.ClientSnapshot;
import io.github.gerardoicu.bakingandcrafts.products.ProductCatalogLookupService;
import io.github.gerardoicu.bakingandcrafts.products.SellablePresentationSnapshot;

@Service
class QuotationService {

	private static final ZoneId BUSINESS_ZONE = ZoneId.of("America/Mexico_City");

	private final QuotationRepository quotations;

	private final QuotationDraftLineRepository draftLines;

	private final QuotationNumberSequenceRepository numberSequences;

	private final QuotationVersionRepository versions;

	private final QuotationVersionLineRepository versionLines;

	private final ClientLookupService clients;

	private final ProductCatalogLookupService productCatalog;

	private final QuotationPdfGenerator pdfGenerator;

	QuotationService(
		QuotationRepository quotations,
		QuotationDraftLineRepository draftLines,
		QuotationNumberSequenceRepository numberSequences,
		QuotationVersionRepository versions,
		QuotationVersionLineRepository versionLines,
		ClientLookupService clients,
		ProductCatalogLookupService productCatalog,
		QuotationPdfGenerator pdfGenerator
	) {
		this.quotations = quotations;
		this.draftLines = draftLines;
		this.numberSequences = numberSequences;
		this.versions = versions;
		this.versionLines = versionLines;
		this.clients = clients;
		this.productCatalog = productCatalog;
		this.pdfGenerator = pdfGenerator;
	}

	@Transactional(readOnly = true)
	QuotationPageResponse search(UUID clientId, int page, int size) {
		Page<QuotationSummaryResponse> result = quotations.search(
			clientId,
			PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Order.desc("updatedAt")))
		);
		return new QuotationPageResponse(enrichSummaries(result.getContent()), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
	}

	@Transactional
	QuotationDetailResponse create(QuotationCreateRequest request) {
		ClientSnapshot client = clients.activeClient(request.clientId());
		Quotation quotation = quotations.save(new Quotation(client.id(), Instant.now()));
		updateDraftLines(quotation, request.lines());
		quotation.updateDraft(
			client.id(),
			request.validityDays() == null ? 5 : request.validityDays(),
			request.depositPercent() == null ? BigDecimal.valueOf(50) : request.depositPercent(),
			request.notes(),
			Instant.now()
		);
		return detail(quotation);
	}

	@Transactional(readOnly = true)
	QuotationDetailResponse find(UUID id) {
		return detail(quotation(id));
	}

	@Transactional
	QuotationDetailResponse updateDraft(UUID id, QuotationDraftUpdateRequest request) {
		Quotation quotation = quotationWithLock(id);
		if (quotation.status() != QuotationStatus.DRAFT) {
			throw new QuotationException(
				QuotationErrorCode.QUOTATION_DRAFT_REQUIRED,
				HttpStatus.CONFLICT,
				"Create a new draft revision before editing this quotation."
			);
		}
		ClientSnapshot client = clients.activeClient(request.clientId());
		quotation.updateDraft(client.id(), request.validityDays(), request.depositPercent(), request.notes(), Instant.now());
		updateDraftLines(quotation, request.lines());
		return detail(quotation);
	}

	@Transactional
	QuotationVersionResponse issue(UUID id) {
		Quotation quotation = quotationWithLock(id);
		if (quotation.status() != QuotationStatus.DRAFT) {
			throw new QuotationException(QuotationErrorCode.QUOTATION_DRAFT_REQUIRED, HttpStatus.CONFLICT, "Quotation must have a draft revision before issuing.");
		}
		List<QuotationDraftLine> lines = draftLines.findByQuotationIdOrderBySortOrderAsc(id);
		if (lines.isEmpty()) {
			throw new QuotationException(QuotationErrorCode.QUOTATION_LINES_REQUIRED, HttpStatus.BAD_REQUEST, "Quotation requires at least one line.");
		}
		ClientSnapshot client = clients.activeClient(quotation.clientId());
		Map<UUID, SellablePresentationSnapshot> snapshots = activePresentationSnapshots(lines.stream()
			.map(QuotationDraftLine::presentationId)
			.collect(Collectors.toSet()));
		Instant now = Instant.now();
		if (quotation.quotationNumber() == null) {
			quotation.markIssued(nextQuotationNumber(now), now);
		}
		else {
			quotation.markIssued(quotation.quotationNumber(), now);
		}
		BigDecimal subtotal = total(lines);
		BigDecimal total = MoneyValues.money(subtotal);
		BigDecimal deposit = MoneyValues.percentAmount(total, quotation.draftDepositPercent());
		QuotationVersion version = versions.save(new QuotationVersion(
			quotation,
			now,
			LocalDate.now(BUSINESS_ZONE).plusDays(quotation.draftValidityDays()),
			client.name(),
			client.phone(),
			client.birthday(),
			subtotal,
			total,
			deposit
		));
		versionLines.saveAll(lines.stream()
			.map(line -> versionLine(version.id(), line, snapshots.get(line.presentationId())))
			.toList());
		draftLines.deleteByQuotationId(id);
		return version(version);
	}

	@Transactional
	QuotationDetailResponse createRevision(UUID id) {
		Quotation quotation = quotationWithLock(id);
		if (quotation.status() == QuotationStatus.DRAFT) {
			return detail(quotation);
		}
		QuotationVersion latestVersion = latestVersion(id);
		List<QuotationVersionLine> latestLines = versionLines.findByVersionIdOrderBySortOrderAsc(latestVersion.id());
		if (latestLines.stream().anyMatch(line -> line.presentationId() == null)) {
			throw new QuotationException(
				QuotationErrorCode.QUOTATION_PRESENTATION_UNAVAILABLE,
				HttpStatus.CONFLICT,
				"Previous quotation version cannot be copied because its product presentation reference is unavailable."
			);
		}
		quotation.createDraftRevision(latestVersion, BUSINESS_ZONE, Instant.now());
		draftLines.deleteByQuotationId(id);
		draftLines.saveAll(latestLines.stream()
			.map(line -> new QuotationDraftLine(
				id,
				line.presentationId(),
				line.quantity(),
				line.unitPrice(),
				line.customizationNote(),
				line.sortOrder()
			))
			.toList());
		return detail(quotation);
	}

	@Transactional
	QuotationDetailResponse reactivate(UUID id) {
		return createRevision(id);
	}

	@Transactional(readOnly = true)
	List<QuotationVersionResponse> versions(UUID quotationId) {
		quotation(quotationId);
		return versions.findByQuotationIdOrderByRevisionAsc(quotationId).stream()
			.map(this::version)
			.toList();
	}

	@Transactional(readOnly = true)
	byte[] pdf(UUID quotationId, UUID versionId) {
		return pdfGenerator.generate(version(quotationVersion(quotationId, versionId)));
	}

	@Transactional(readOnly = true)
	String pdfFilename(UUID quotationId, UUID versionId) {
		QuotationVersionResponse version = version(quotationVersion(quotationId, versionId));
		return version.quotationNumber() + "-R" + version.revision() + ".pdf";
	}

	@Transactional(readOnly = true)
	QuotationShareResponse share(UUID quotationId, UUID versionId) {
		QuotationVersionResponse version = version(quotationVersion(quotationId, versionId));
		String message = "Hola " + version.clientName() + ", te comparto tu cotización " + version.quotationNumber()
			+ " Rev. " + version.revision() + " por $" + version.total() + ".";
		String whatsappUrl = "https://wa.me/" + version.clientPhone().replaceAll("[^0-9]", "")
			+ "?text=" + URLEncoder.encode(message, StandardCharsets.UTF_8);
		return new QuotationShareResponse(
			message,
			whatsappUrl,
			"Descarga el PDF y adjúntalo manualmente en WhatsApp; el navegador no puede adjuntarlo en silencio."
		);
	}

	private Quotation quotation(UUID id) {
		return quotations.findById(id)
			.orElseThrow(() -> new QuotationException(QuotationErrorCode.QUOTATION_NOT_FOUND, HttpStatus.NOT_FOUND, "Quotation was not found."));
	}

	private Quotation quotationWithLock(UUID id) {
		return quotations.findWithLockById(id)
			.orElseThrow(() -> new QuotationException(QuotationErrorCode.QUOTATION_NOT_FOUND, HttpStatus.NOT_FOUND, "Quotation was not found."));
	}

	private QuotationVersion quotationVersion(UUID quotationId, UUID versionId) {
		return versions.findByQuotationIdAndId(quotationId, versionId)
			.orElseThrow(() -> new QuotationException(QuotationErrorCode.QUOTATION_VERSION_NOT_FOUND, HttpStatus.NOT_FOUND, "Quotation version was not found."));
	}

	private void updateDraftLines(Quotation quotation, List<QuotationDraftLineRequest> requests) {
		if (requests == null || requests.isEmpty()) {
			throw new QuotationException(QuotationErrorCode.QUOTATION_LINES_REQUIRED, HttpStatus.BAD_REQUEST, "Quotation requires at least one line.");
		}
		List<QuotationDraftLine> existing = draftLines.findByQuotationIdOrderBySortOrderAsc(quotation.id());
		Map<UUID, QuotationDraftLine> existingById = existing.stream()
			.collect(Collectors.toMap(QuotationDraftLine::id, Function.identity()));
		List<UUID> requestedExistingIds = requests.stream()
			.map(QuotationDraftLineRequest::id)
			.filter(Objects::nonNull)
			.toList();
		if (requestedExistingIds.stream().distinct().count() != requestedExistingIds.size()) {
			throw new QuotationException(QuotationErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Quotation line IDs must be unique.");
		}
		if (!existingById.keySet().containsAll(requestedExistingIds)) {
			throw new QuotationException(QuotationErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Quotation line does not belong to this draft.");
		}
		for (QuotationDraftLineRequest request : requests) {
			if (request.id() != null && !existingById.get(request.id()).presentationId().equals(request.presentationId())) {
				throw new QuotationException(QuotationErrorCode.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Existing quotation line presentation cannot be changed.");
			}
		}
		List<UUID> newPresentationIds = requests.stream()
			.filter(request -> request.id() == null)
			.map(QuotationDraftLineRequest::presentationId)
			.toList();
		Map<UUID, SellablePresentationSnapshot> newSnapshots = newPresentationIds.isEmpty()
			? Map.of()
			: activePresentationSnapshots(newPresentationIds);
		List<QuotationDraftLine> omitted = existing.stream()
			.filter(line -> !requestedExistingIds.contains(line.id()))
			.toList();
		draftLines.deleteAll(omitted);
		for (int index = 0; index < requests.size(); index++) {
			QuotationDraftLineRequest request = requests.get(index);
			if (request.id() == null) {
				draftLines.save(new QuotationDraftLine(
					quotation.id(),
					request.presentationId(),
					request.quantity(),
					newSnapshots.get(request.presentationId()).currentPrice(),
					request.customizationNote(),
					index + 1
				));
			}
			else {
				existingById.get(request.id()).update(request.quantity(), request.customizationNote(), index + 1);
			}
		}
	}

	private Map<UUID, SellablePresentationSnapshot> activePresentationSnapshots(Collection<UUID> presentationIds) {
		try {
			return productCatalog.activePresentationSnapshots(presentationIds);
		}
		catch (RuntimeException ex) {
			throw new QuotationException(
				QuotationErrorCode.QUOTATION_PRESENTATION_UNAVAILABLE,
				HttpStatus.CONFLICT,
				"Quotation contains an inactive or unavailable product presentation."
			);
		}
	}

	private String nextQuotationNumber(Instant now) {
		int year = now.atZone(BUSINESS_ZONE).getYear();
		QuotationNumberSequence sequence = numberSequences.findWithLockByYear(year);
		if (sequence == null) {
			sequence = numberSequences.saveAndFlush(new QuotationNumberSequence(year));
			sequence = numberSequences.findWithLockByYear(year);
		}
		return "COT-" + year + "-" + String.format("%06d", sequence.nextValue());
	}

	private BigDecimal total(List<QuotationDraftLine> lines) {
		return MoneyValues.money(lines.stream()
			.map(line -> MoneyValues.lineTotal(line.quotedUnitPrice(), line.quantity()))
			.reduce(BigDecimal.ZERO, BigDecimal::add));
	}

	private QuotationVersionLine versionLine(UUID versionId, QuotationDraftLine line, SellablePresentationSnapshot snapshot) {
		return new QuotationVersionLine(
			versionId,
			line.presentationId(),
			snapshot.productName(),
			snapshot.presentationLabel(),
			line.quantity(),
			MoneyValues.money(line.quotedUnitPrice()),
			MoneyValues.lineTotal(line.quotedUnitPrice(), line.quantity()),
			line.customizationNote(),
			line.sortOrder()
		);
	}

	private List<QuotationSummaryResponse> enrichSummaries(List<QuotationSummaryResponse> summaries) {
		if (summaries.isEmpty()) {
			return summaries;
		}
		Map<UUID, io.github.gerardoicu.bakingandcrafts.clients.ClientSnapshot> clientsById = clients.clients(summaries.stream()
			.map(QuotationSummaryResponse::clientId)
			.collect(Collectors.toSet()));
		List<UUID> quotationIds = summaries.stream().map(QuotationSummaryResponse::id).toList();
		Map<UUID, QuotationVersion> latestByQuotationId = versions.findByQuotationIdIn(quotationIds).stream()
			.collect(Collectors.groupingBy(
				QuotationVersion::quotationId,
				Collectors.collectingAndThen(
					Collectors.maxBy(Comparator.comparingInt(QuotationVersion::revision)),
					optional -> optional.orElse(null)
				)
			));
		List<UUID> latestVersionIds = latestByQuotationId.values().stream()
			.filter(Objects::nonNull)
			.map(QuotationVersion::id)
			.toList();
		Map<UUID, BigDecimal> latestTotalsByVersionId = latestVersionIds.isEmpty()
			? Map.of()
			: versionLines.findByVersionIdIn(latestVersionIds).stream()
				.collect(Collectors.groupingBy(
					QuotationVersionLine::versionId,
					Collectors.reducing(
						BigDecimal.ZERO,
						QuotationVersionLine::lineTotal,
						BigDecimal::add
					)
				));
		Map<UUID, BigDecimal> draftTotals = draftLines.findByQuotationIdIn(quotationIds).stream()
			.collect(Collectors.groupingBy(
				QuotationDraftLine::quotationId,
				Collectors.reducing(
					BigDecimal.ZERO,
					line -> MoneyValues.lineTotal(line.quotedUnitPrice(), line.quantity()),
					BigDecimal::add
				)
			));
		return summaries.stream()
			.map(summary -> {
				io.github.gerardoicu.bakingandcrafts.clients.ClientSnapshot client = clientsById.get(summary.clientId());
				QuotationVersion latest = latestByQuotationId.get(summary.id());
				BigDecimal total = latest == null
					? MoneyValues.money(draftTotals.getOrDefault(summary.id(), BigDecimal.ZERO))
					: MoneyValues.money(latestTotalsByVersionId.getOrDefault(latest.id(), latest.total()));
				return new QuotationSummaryResponse(
					summary.id(),
					summary.quotationNumber(),
					summary.status(),
					summary.currentRevision(),
					summary.clientId(),
					client == null ? "" : client.name(),
					client == null ? "" : client.phone(),
					summary.updatedAt(),
					latest == null ? null : latest.id(),
					latest == null ? null : latest.revision(),
					latest == null ? null : latest.issuedAt(),
					total
				);
			})
			.toList();
	}

	private QuotationVersion latestVersion(UUID quotationId) {
		return versions.findByQuotationIdOrderByRevisionAsc(quotationId).stream()
			.max(Comparator.comparingInt(QuotationVersion::revision))
			.orElseThrow(() -> new QuotationException(QuotationErrorCode.QUOTATION_VERSION_NOT_FOUND, HttpStatus.NOT_FOUND, "Quotation version was not found."));
	}

	private QuotationDetailResponse detail(Quotation quotation) {
		List<QuotationDraftLine> draftEntities = draftLines.findByQuotationIdOrderBySortOrderAsc(quotation.id());
		Map<UUID, SellablePresentationSnapshot> draftSnapshots = draftEntities.isEmpty()
			? Map.of()
			: productCatalog.presentationSnapshots(draftEntities.stream().map(QuotationDraftLine::presentationId).toList());
		List<QuotationDraftLineResponse> draft = draftEntities.stream()
			.map(line -> QuotationDraftLineResponse.from(line, draftSnapshots.get(line.presentationId())))
			.toList();
		List<QuotationVersionResponse> issuedVersions = versions.findByQuotationIdOrderByRevisionAsc(quotation.id()).stream()
			.map(this::version)
			.toList();
		return new QuotationDetailResponse(
			quotation.id(),
			quotation.quotationNumber(),
			quotation.status(),
			quotation.currentRevision(),
			quotation.clientId(),
			quotation.draftValidityDays(),
			quotation.draftDepositPercent(),
			quotation.draftNotes(),
			draft,
			issuedVersions
		);
	}

	private QuotationVersionResponse version(QuotationVersion version) {
		List<QuotationVersionLineResponse> lines = versionLines.findByVersionIdOrderBySortOrderAsc(version.id()).stream()
			.map(QuotationVersionLineResponse::from)
			.toList();
		return QuotationVersionResponse.from(version, lines);
	}
}
