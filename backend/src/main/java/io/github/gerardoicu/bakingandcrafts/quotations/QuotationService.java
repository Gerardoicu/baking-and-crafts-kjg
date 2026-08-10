package io.github.gerardoicu.bakingandcrafts.quotations;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
		return new QuotationPageResponse(result.getContent(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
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
		BigDecimal subtotal = total(lines, snapshots);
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
		quotation.createDraftRevision(Instant.now());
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
		validatePresentations(requests.stream().map(QuotationDraftLineRequest::presentationId).toList());
		draftLines.deleteByQuotationId(quotation.id());
		for (int index = 0; index < requests.size(); index++) {
			QuotationDraftLineRequest request = requests.get(index);
			draftLines.save(new QuotationDraftLine(
				quotation.id(),
				request.presentationId(),
				request.quantity(),
				request.customizationNote(),
				index + 1
			));
		}
	}

	private void validatePresentations(Collection<UUID> presentationIds) {
		activePresentationSnapshots(presentationIds);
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

	private BigDecimal total(List<QuotationDraftLine> lines, Map<UUID, SellablePresentationSnapshot> snapshots) {
		return MoneyValues.money(lines.stream()
			.map(line -> MoneyValues.lineTotal(snapshots.get(line.presentationId()).currentPrice(), line.quantity()))
			.reduce(BigDecimal.ZERO, BigDecimal::add));
	}

	private QuotationVersionLine versionLine(UUID versionId, QuotationDraftLine line, SellablePresentationSnapshot snapshot) {
		return new QuotationVersionLine(
			versionId,
			snapshot.productName(),
			snapshot.presentationLabel(),
			line.quantity(),
			MoneyValues.money(snapshot.currentPrice()),
			MoneyValues.lineTotal(snapshot.currentPrice(), line.quantity()),
			line.customizationNote(),
			line.sortOrder()
		);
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
