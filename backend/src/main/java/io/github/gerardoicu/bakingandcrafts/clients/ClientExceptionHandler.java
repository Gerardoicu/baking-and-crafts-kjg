package io.github.gerardoicu.bakingandcrafts.clients;

import java.net.URI;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = ClientController.class)
class ClientExceptionHandler {

	@ExceptionHandler(ClientException.class)
	ProblemDetail client(ClientException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(ex.status(), ex.getMessage());
		problem.setType(type(ex.errorCode()));
		problem.setTitle(title(ex.errorCode()));
		problem.setProperty("code", ex.errorCode().name());
		return problem;
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	ProblemDetail validation(MethodArgumentNotValidException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Client request validation failed.");
		problem.setType(type(ClientErrorCode.VALIDATION_FAILED));
		problem.setTitle(title(ClientErrorCode.VALIDATION_FAILED));
		problem.setProperty("code", ClientErrorCode.VALIDATION_FAILED.name());
		problem.setProperty("fields", ex.getBindingResult().getFieldErrors().stream()
			.map(error -> new FieldValidationError(error.getField(), error.getDefaultMessage()))
			.toList());
		return problem;
	}

	private URI type(ClientErrorCode code) {
		return URI.create("https://api.baking-and-crafts-kjg.local/problems/clients/" + code.name().toLowerCase());
	}

	private String title(ClientErrorCode code) {
		return switch (code) {
			case VALIDATION_FAILED -> "Validation failed";
			case CLIENT_NOT_FOUND -> "Client not found";
			case CLIENT_PHONE_CONFLICT -> "Client phone conflict";
			case CLIENT_ALREADY_ACTIVE -> "Client already active";
			case CLIENT_ALREADY_INACTIVE -> "Client already inactive";
		};
	}

	record FieldValidationError(String field, String message) {
	}
}
