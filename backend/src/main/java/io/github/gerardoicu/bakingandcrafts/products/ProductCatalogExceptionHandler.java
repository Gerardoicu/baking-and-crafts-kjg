package io.github.gerardoicu.bakingandcrafts.products;

import java.net.URI;

import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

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

	private URI type(ProductCatalogErrorCode code) {
		return URI.create("https://api.baking-and-crafts-kjg.local/problems/product-catalog/" + code.name().toLowerCase());
	}

	private String title(ProductCatalogErrorCode code) {
		return switch (code) {
			case VALIDATION_FAILED -> "Validation failed";
			case PRODUCT_NOT_FOUND -> "Product not found";
			case PRODUCT_FAMILY_NOT_FOUND -> "Product family not found";
			case PRODUCT_NAME_CONFLICT -> "Product name conflict";
			case PRODUCT_ALREADY_ACTIVE -> "Product already active";
			case PRODUCT_ALREADY_INACTIVE -> "Product already inactive";
		};
	}

	record FieldValidationError(String field, String message) {
	}
}
