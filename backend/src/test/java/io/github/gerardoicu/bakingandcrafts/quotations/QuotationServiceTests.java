package io.github.gerardoicu.bakingandcrafts.quotations;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.gerardoicu.bakingandcrafts.clients.ClientLookupService;
import io.github.gerardoicu.bakingandcrafts.clients.ClientSnapshot;
import io.github.gerardoicu.bakingandcrafts.products.ProductCatalogLookupService;
import io.github.gerardoicu.bakingandcrafts.products.SellablePresentationSnapshot;

class QuotationServiceTests {

	private static final UUID QUOTATION_ID = UUID.fromString("b3a51c17-34e5-4d5b-91c2-1dd37f07c6b8");
	private static final UUID CLIENT_ID = UUID.fromString("51c93b72-5113-48e9-9e6c-d6089d608b39");
	private static final UUID PRESENTATION_ONE = UUID.fromString("26829caf-c24e-4d15-b041-04b92e0b7ac0");
	private static final UUID PRESENTATION_TWO = UUID.fromString("ac6a92f0-586a-4752-a447-7b759d7ea78a");

	private final QuotationRepository quotations = org.mockito.Mockito.mock(QuotationRepository.class);
	private final QuotationDraftLineRepository draftLines = org.mockito.Mockito.mock(QuotationDraftLineRepository.class);
	private final QuotationNumberSequenceRepository numberSequences = org.mockito.Mockito.mock(QuotationNumberSequenceRepository.class);
	private final QuotationVersionRepository versions = org.mockito.Mockito.mock(QuotationVersionRepository.class);
	private final QuotationVersionLineRepository versionLines = org.mockito.Mockito.mock(QuotationVersionLineRepository.class);
	private final ClientLookupService clients = org.mockito.Mockito.mock(ClientLookupService.class);
	private final ProductCatalogLookupService productCatalog = org.mockito.Mockito.mock(ProductCatalogLookupService.class);
	private final QuotationPdfGenerator pdfGenerator = org.mockito.Mockito.mock(QuotationPdfGenerator.class);

	private QuotationService service;

	@BeforeEach
	void setUp() {
		service = new QuotationService(quotations, draftLines, numberSequences, versions, versionLines, clients, productCatalog, pdfGenerator);
		when(clients.activeClient(CLIENT_ID)).thenReturn(new ClientSnapshot(CLIENT_ID, "Cliente", "55 1234 5678", LocalDate.parse("1990-05-10")));
		when(productCatalog.activePresentationSnapshots(any())).thenReturn(Map.of(
			PRESENTATION_ONE, new SellablePresentationSnapshot(PRESENTATION_ONE, "Pastel", "18 cm", BigDecimal.valueOf(300)),
			PRESENTATION_TWO, new SellablePresentationSnapshot(PRESENTATION_TWO, "Cupcake", "Docena", BigDecimal.valueOf(240))
		));
		when(productCatalog.presentationSnapshots(any())).thenReturn(Map.of(
			PRESENTATION_ONE, new SellablePresentationSnapshot(PRESENTATION_ONE, "Pastel", "18 cm", BigDecimal.valueOf(300)),
			PRESENTATION_TWO, new SellablePresentationSnapshot(PRESENTATION_TWO, "Cupcake", "Docena", BigDecimal.valueOf(240))
		));
		when(versions.findByQuotationIdOrderByRevisionAsc(QUOTATION_ID)).thenReturn(List.of());
		when(draftLines.findByQuotationIdOrderBySortOrderAsc(QUOTATION_ID)).thenReturn(List.of());
	}

	@Test
	void assignsOneBasedSortOrderFromSubmittedLineOrder() {
		when(quotations.save(any(Quotation.class))).thenAnswer(invocation -> {
			Quotation quotation = invocation.getArgument(0);
			ReflectionTestUtils.setField(quotation, "id", QUOTATION_ID);
			return quotation;
		});

		service.create(new QuotationCreateRequest(
			CLIENT_ID,
			5,
			BigDecimal.valueOf(50),
			null,
			List.of(
				new QuotationDraftLineRequest(PRESENTATION_ONE, 1, "Rosa"),
				new QuotationDraftLineRequest(PRESENTATION_TWO, 2, null)
			)
		));

		ArgumentCaptor<QuotationDraftLine> saved = ArgumentCaptor.forClass(QuotationDraftLine.class);
		org.mockito.Mockito.verify(draftLines, org.mockito.Mockito.times(2)).save(saved.capture());

		assertThat(saved.getAllValues()).extracting(QuotationDraftLine::sortOrder).containsExactly(1, 2);
		assertThat(saved.getAllValues()).extracting(QuotationDraftLine::presentationId).containsExactly(PRESENTATION_ONE, PRESENTATION_TWO);
	}

	@Test
	void keepsExistingDraftReadableWithInactivePresentationSnapshot() {
		Quotation quotation = quotation();
		QuotationDraftLine line = new QuotationDraftLine(QUOTATION_ID, PRESENTATION_ONE, 1, null, 1);
		when(quotations.findById(QUOTATION_ID)).thenReturn(Optional.of(quotation));
		when(draftLines.findByQuotationIdOrderBySortOrderAsc(QUOTATION_ID)).thenReturn(List.of(line));
		when(productCatalog.presentationSnapshots(List.of(PRESENTATION_ONE))).thenReturn(Map.of(
			PRESENTATION_ONE, new SellablePresentationSnapshot(PRESENTATION_ONE, "Pastel inactivo", "18 cm", BigDecimal.valueOf(300))
		));

		QuotationDetailResponse detail = service.find(QUOTATION_ID);

		assertThat(detail.draftLines()).hasSize(1);
		assertThat(detail.draftLines().getFirst().productName()).isEqualTo("Pastel inactivo");
	}

	@Test
	void rejectsIssuingDraftWithInactivePresentationUsingQuotationProblemCode() {
		Quotation quotation = quotation();
		when(quotations.findWithLockById(QUOTATION_ID)).thenReturn(Optional.of(quotation));
		when(draftLines.findByQuotationIdOrderBySortOrderAsc(QUOTATION_ID)).thenReturn(List.of(
			new QuotationDraftLine(QUOTATION_ID, PRESENTATION_ONE, 1, null, 1)
		));
		when(productCatalog.activePresentationSnapshots(any())).thenThrow(new RuntimeException("inactive"));

		assertThatThrownBy(() -> service.issue(QUOTATION_ID))
			.isInstanceOf(QuotationException.class)
			.satisfies(error -> {
				QuotationException exception = (QuotationException) error;
				assertThat(exception.errorCode()).isEqualTo(QuotationErrorCode.QUOTATION_PRESENTATION_UNAVAILABLE);
				assertThat(exception.status()).isEqualTo(HttpStatus.CONFLICT);
			});
	}

	@Test
	void rejectsUpdatingIssuedQuotationWithoutExplicitRevision() {
		Quotation quotation = quotation();
		quotation.markIssued("COT-2026-000001", Instant.now());
		when(quotations.findWithLockById(QUOTATION_ID)).thenReturn(Optional.of(quotation));

		assertThatThrownBy(() -> service.updateDraft(QUOTATION_ID, new QuotationDraftUpdateRequest(
				CLIENT_ID,
				5,
				BigDecimal.valueOf(50),
				null,
				List.of(new QuotationDraftLineRequest(PRESENTATION_ONE, 1, null))
			)))
			.isInstanceOf(QuotationException.class)
			.satisfies(error -> {
				QuotationException exception = (QuotationException) error;
				assertThat(exception.errorCode()).isEqualTo(QuotationErrorCode.QUOTATION_DRAFT_REQUIRED);
				assertThat(exception.status()).isEqualTo(HttpStatus.CONFLICT);
			});
	}

	@Test
	void createsDraftRevisionForIssuedQuotationWithoutChangingIssuedVersions() {
		Quotation quotation = quotation();
		quotation.markIssued("COT-2026-000001", Instant.now());
		when(quotations.findWithLockById(QUOTATION_ID)).thenReturn(Optional.of(quotation));
		when(versions.findByQuotationIdOrderByRevisionAsc(QUOTATION_ID)).thenReturn(List.of());

		QuotationDetailResponse detail = service.createRevision(QUOTATION_ID);

		assertThat(detail.status()).isEqualTo(QuotationStatus.DRAFT);
		assertThat(detail.quotationNumber()).isEqualTo("COT-2026-000001");
		assertThat(detail.currentRevision()).isEqualTo(2);
		org.mockito.Mockito.verify(versions).findByQuotationIdOrderByRevisionAsc(QUOTATION_ID);
		org.mockito.Mockito.verify(versionLines, org.mockito.Mockito.never()).saveAll(org.mockito.Mockito.any());
	}

	@Test
	void issuedSnapshotKeepsClientCatalogAndPriceValuesUsedAtIssueTime() {
		Quotation quotation = quotation();
		QuotationDraftLine draftLine = new QuotationDraftLine(QUOTATION_ID, PRESENTATION_ONE, 2, "Color rosa", 1);
		QuotationNumberSequence sequence = new QuotationNumberSequence(2026);
		when(quotations.findWithLockById(QUOTATION_ID)).thenReturn(Optional.of(quotation));
		when(draftLines.findByQuotationIdOrderBySortOrderAsc(QUOTATION_ID)).thenReturn(List.of(draftLine));
		when(numberSequences.findWithLockByYear(org.mockito.Mockito.anyInt())).thenReturn(sequence);
		when(versions.save(any(QuotationVersion.class))).thenAnswer(invocation -> {
			QuotationVersion version = invocation.getArgument(0);
			ReflectionTestUtils.setField(version, "id", UUID.fromString("050e4fa5-99ee-40c9-9ac2-3d93415a75f9"));
			return version;
		});
		when(versionLines.findByVersionIdOrderBySortOrderAsc(any())).thenReturn(List.of());
		when(productCatalog.activePresentationSnapshots(any())).thenReturn(Map.of(
			PRESENTATION_ONE, new SellablePresentationSnapshot(PRESENTATION_ONE, "Pastel original", "18 cm", BigDecimal.valueOf(300))
		));

		service.issue(QUOTATION_ID);

		ArgumentCaptor<Iterable<QuotationVersionLine>> savedLines = ArgumentCaptor.forClass(Iterable.class);
		org.mockito.Mockito.verify(versionLines).saveAll(savedLines.capture());
		QuotationVersionLine line = savedLines.getValue().iterator().next();

		assertThat(line.productName()).isEqualTo("Pastel original");
		assertThat(line.presentationLabel()).isEqualTo("18 cm");
		assertThat(line.unitPrice()).isEqualByComparingTo("300.00");
		assertThat(line.lineTotal()).isEqualByComparingTo("600.00");
	}

	private Quotation quotation() {
		Quotation quotation = new Quotation(CLIENT_ID, Instant.now());
		ReflectionTestUtils.setField(quotation, "id", QUOTATION_ID);
		return quotation;
	}
}
