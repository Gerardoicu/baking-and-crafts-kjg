package io.github.gerardoicu.bakingandcrafts.quotations;

import java.net.URI;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = QuotationController.class)
class QuotationExceptionHandler {

	@ExceptionHandler(QuotationException.class)
	ProblemDetail quotation(QuotationException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(ex.status(), ex.getMessage());
		problem.setType(type(ex.errorCode()));
		problem.setTitle(title(ex.errorCode()));
		problem.setProperty("code", ex.errorCode().name());
		return problem;
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ProblemDetail validation(MethodArgumentNotValidException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Quotation request validation failed.");
		problem.setType(type(QuotationErrorCode.VALIDATION_FAILED));
		problem.setTitle(title(QuotationErrorCode.VALIDATION_FAILED));
		problem.setProperty("code", QuotationErrorCode.VALIDATION_FAILED.name());
		problem.setProperty("fields", ex.getBindingResult().getFieldErrors().stream()
			.map(error -> new FieldValidationError(error.getField(), error.getDefaultMessage()))
			.toList());
		return problem;
	}

	private URI type(QuotationErrorCode code) {
		return URI.create("https://api.baking-and-crafts-kjg.local/problems/quotations/" + code.name().toLowerCase());
	}

	private String title(QuotationErrorCode code) {
		return switch (code) {
			case VALIDATION_FAILED -> "Validation failed";
			case QUOTATION_NOT_FOUND -> "Quotation not found";
			case QUOTATION_DRAFT_REQUIRED -> "Quotation draft required";
			case QUOTATION_LINES_REQUIRED -> "Quotation lines required";
			case QUOTATION_VERSION_NOT_FOUND -> "Quotation version not found";
			case QUOTATION_PRESENTATION_UNAVAILABLE -> "Quotation presentation unavailable";
		};
	}

	record FieldValidationError(String field, String message) {
	}
}
