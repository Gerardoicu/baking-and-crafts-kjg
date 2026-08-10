package io.github.gerardoicu.bakingandcrafts.clients;

import org.springframework.http.HttpStatus;

class ClientException extends RuntimeException {

	private final ClientErrorCode errorCode;

	private final HttpStatus status;

	ClientException(ClientErrorCode errorCode, HttpStatus status, String message) {
		super(message);
		this.errorCode = errorCode;
		this.status = status;
	}

	ClientErrorCode errorCode() {
		return errorCode;
	}

	HttpStatus status() {
		return status;
	}
}
