package io.github.gerardoicu.bakingandcrafts.products;

import java.net.URI;

import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice(assignableTypes = ProductController.class)
class ProductCatalogExceptionHandler {

	@ExceptionHandler(ProductCatalogException.class)
	ProblemDetail productCatalog(ProductCatalogException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(ex.status(), ex.getMessage());
		problem.setType(type(ex.errorCode()));
		problem.setTitle(title(ex.errorCode()));
		problem.setProperty("code", ex.errorCode().name());
		return problem;
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ProblemDetail validation(MethodArgumentNotValidException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(
			org.springframework.http.HttpStatus.BAD_REQUEST,
			"Product catalog request validation failed."
		);
		problem.setType(type(ProductCatalogErrorCode.VALIDATION_FAILED));
		problem.setTitle(title(ProductCatalogErrorCode.VALIDATION_FAILED));
		problem.setProperty("code", ProductCatalogErrorCode.VALIDATION_FAILED.name());
		problem.setProperty("fields", ex.getBindingResult().getFieldErrors().stream()
			.map(error -> new FieldValidationError(error.getField(), error.getDefaultMessage()))
			.toList());
		return problem;
	}

	@ExceptionHandler(MaxUploadSizeExceededException.class)
	ProblemDetail maxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(
			org.springframework.http.HttpStatus.BAD_REQUEST,
			"Product image must be a JPEG, PNG, or WebP file up to 5 MB."
		);
		problem.setType(type(ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID));
		problem.setTitle(title(ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID));
		problem.setProperty("code", ProductCatalogErrorCode.PRODUCT_IMAGE_INVALID.name());
		return problem;
	}

	private URI type(ProductCatalogErrorCode code) {
		return URI.create("https://api.baking-and-crafts-kjg.local/problems/product-catalog/" + code.name().toLowerCase());
	}

	private String title(ProductCatalogErrorCode code) {
		return switch (code) {
			case VALIDATION_FAILED -> "Validation failed";
			case PRODUCT_NOT_FOUND -> "Product not found";
			case PRODUCT_FAMILY_NOT_FOUND -> "Product family not found";
			case PRODUCT_NAME_CONFLICT -> "Product name conflict";
			case PRODUCT_FAMILY_NAME_CONFLICT -> "Product family name conflict";
			case PRODUCT_FAMILY_ALREADY_ACTIVE -> "Product family already active";
			case PRODUCT_FAMILY_ALREADY_INACTIVE -> "Product family already inactive";
			case PRODUCT_PRESENTATION_NOT_FOUND -> "Product presentation not found";
			case PRODUCT_PRESENTATION_NAME_CONFLICT -> "Product presentation name conflict";
			case PRODUCT_PRESENTATION_ALREADY_ACTIVE -> "Product presentation already active";
			case PRODUCT_PRESENTATION_ALREADY_INACTIVE -> "Product presentation already inactive";
			case PRODUCT_IMAGE_INVALID -> "Product image invalid";
			case PRODUCT_IMAGE_NOT_FOUND -> "Product image not found";
			case PRODUCT_ALREADY_ACTIVE -> "Product already active";
			case PRODUCT_ALREADY_INACTIVE -> "Product already inactive";
		};
	}

	record FieldValidationError(String field, String message) {
	}
}
