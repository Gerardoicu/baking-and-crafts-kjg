package io.github.gerardoicu.bakingandcrafts.products;

import org.springframework.http.HttpStatus;

class ProductCatalogException extends RuntimeException {

	private final ProductCatalogErrorCode errorCode;

	private final HttpStatus status;

	ProductCatalogException(ProductCatalogErrorCode errorCode, HttpStatus status, String message) {
		super(message);
		this.errorCode = errorCode;
		this.status = status;
	}

	ProductCatalogErrorCode errorCode() {
		return errorCode;
	}

	HttpStatus status() {
		return status;
	}
}
