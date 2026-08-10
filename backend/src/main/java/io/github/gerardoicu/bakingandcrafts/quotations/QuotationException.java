package io.github.gerardoicu.bakingandcrafts.quotations;

import org.springframework.http.HttpStatus;

class QuotationException extends RuntimeException {

	private final QuotationErrorCode errorCode;

	private final HttpStatus status;

	QuotationException(QuotationErrorCode errorCode, HttpStatus status, String message) {
		super(message);
		this.errorCode = errorCode;
		this.status = status;
	}

	QuotationErrorCode errorCode() {
		return errorCode;
	}

	HttpStatus status() {
		return status;
	}
}
