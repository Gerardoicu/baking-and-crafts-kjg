package io.github.gerardoicu.bakingandcrafts.quotations;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class QuotationController {

	private final QuotationService quotationService;

	QuotationController(QuotationService quotationService) {
		this.quotationService = quotationService;
	}

	@GetMapping("/api/v1/quotations")
	QuotationPageResponse quotations(
		@RequestParam(required = false) UUID clientId,
		@RequestParam(defaultValue = "0") int page,
		@RequestParam(defaultValue = "20") int size
	) {
		return quotationService.search(clientId, page, size);
	}

	@PostMapping("/api/v1/quotations")
	ResponseEntity<QuotationDetailResponse> create(@Valid @RequestBody QuotationCreateRequest request) {
		QuotationDetailResponse quotation = quotationService.create(request);
		return ResponseEntity.created(URI.create("/api/v1/quotations/" + quotation.id())).body(quotation);
	}

	@GetMapping("/api/v1/quotations/{id}")
	QuotationDetailResponse quotation(@PathVariable UUID id) {
		return quotationService.find(id);
	}

	@PutMapping("/api/v1/quotations/{id}/draft")
	QuotationDetailResponse updateDraft(@PathVariable UUID id, @Valid @RequestBody QuotationDraftUpdateRequest request) {
		return quotationService.updateDraft(id, request);
	}

	@PostMapping("/api/v1/quotations/{id}/issue")
	QuotationVersionResponse issue(@PathVariable UUID id) {
		return quotationService.issue(id);
	}

	@PostMapping("/api/v1/quotations/{id}/revisions")
	QuotationDetailResponse revision(@PathVariable UUID id) {
		return quotationService.createRevision(id);
	}

	@PostMapping("/api/v1/quotations/{id}/reactivate")
	QuotationDetailResponse reactivate(@PathVariable UUID id) {
		return quotationService.reactivate(id);
	}

	@GetMapping("/api/v1/quotations/{id}/versions")
	List<QuotationVersionResponse> versions(@PathVariable UUID id) {
		return quotationService.versions(id);
	}

	@GetMapping("/api/v1/quotations/{id}/versions/{versionId}/pdf")
	ResponseEntity<byte[]> pdf(@PathVariable UUID id, @PathVariable UUID versionId) {
		return ResponseEntity.ok()
			.contentType(MediaType.APPLICATION_PDF)
			.header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
				.filename(quotationService.pdfFilename(id, versionId))
				.build()
				.toString())
			.body(quotationService.pdf(id, versionId));
	}

	@GetMapping("/api/v1/quotations/{id}/versions/{versionId}/share")
	QuotationShareResponse share(@PathVariable UUID id, @PathVariable UUID versionId) {
		return quotationService.share(id, versionId);
	}
}
