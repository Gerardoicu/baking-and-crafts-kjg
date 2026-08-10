package io.github.gerardoicu.bakingandcrafts.clients;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "client_addresses")
class ClientAddress {

	@Id
	@GeneratedValue
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "client_id", nullable = false)
	private Client client;

	@Column(length = 80)
	private String label;

	@Column(nullable = false, length = 500, name = "address_text")
	private String addressText;

	@Column(nullable = false, name = "sort_order")
	private int sortOrder;

	@Column(nullable = false)
	private boolean active;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected ClientAddress() {
	}

	ClientAddress(Client client, String label, String addressText, int sortOrder, Instant now) {
		this.client = client;
		this.label = clean(label);
		this.addressText = required(addressText);
		this.sortOrder = sortOrder;
		this.active = true;
		this.createdAt = now;
		this.updatedAt = now;
	}

	void update(String label, String addressText, int sortOrder, Instant now) {
		this.label = clean(label);
		this.addressText = required(addressText);
		this.sortOrder = sortOrder;
		this.active = true;
		this.updatedAt = now;
	}

	void deactivate(Instant now) {
		this.active = false;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	UUID clientId() {
		return client.id();
	}

	String label() {
		return label;
	}

	String addressText() {
		return addressText;
	}

	int sortOrder() {
		return sortOrder;
	}

	boolean active() {
		return active;
	}

	private String clean(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}

	private String required(String value) {
		if (value == null || value.isBlank()) {
			throw new IllegalArgumentException("Address is required.");
		}
		return value.trim();
	}
}
