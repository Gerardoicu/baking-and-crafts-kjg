package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "clients")
class Client {

	@Id
	@GeneratedValue
	private UUID id;

	@Column(nullable = false, length = 160)
	private String name;

	@Column(nullable = false, length = 160, name = "normalized_name")
	private String normalizedName;

	@Column(nullable = false, length = 40)
	private String phone;

	@Column(nullable = false, unique = true, length = 32, name = "normalized_phone")
	private String normalizedPhone;

	@Column(nullable = false)
	private LocalDate birthday;

	@Column(nullable = false)
	private boolean active;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected Client() {
	}

	Client(ClientName name, ClientPhone phone, LocalDate birthday, Instant now) {
		this.name = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.phone = phone.displayValue();
		this.normalizedPhone = phone.normalizedValue();
		this.birthday = birthday;
		this.active = true;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	String name() {
		return name;
	}

	String phone() {
		return phone;
	}

	String normalizedPhone() {
		return normalizedPhone;
	}

	LocalDate birthday() {
		return birthday;
	}

	boolean active() {
		return active;
	}

	Instant updatedAt() {
		return updatedAt;
	}

	void update(ClientName name, ClientPhone phone, LocalDate birthday, Instant now) {
		this.name = name.displayValue();
		this.normalizedName = name.normalizedValue();
		this.phone = phone.displayValue();
		this.normalizedPhone = phone.normalizedValue();
		this.birthday = birthday;
		this.updatedAt = now;
	}

	void deactivate(Instant now) {
		if (!active) {
			throw new ClientException(ClientErrorCode.CLIENT_ALREADY_INACTIVE, org.springframework.http.HttpStatus.CONFLICT, "Client is already inactive.");
		}
		active = false;
		updatedAt = now;
	}

	void reactivate(Instant now) {
		if (active) {
			throw new ClientException(ClientErrorCode.CLIENT_ALREADY_ACTIVE, org.springframework.http.HttpStatus.CONFLICT, "Client is already active.");
		}
		active = true;
		updatedAt = now;
	}
}
