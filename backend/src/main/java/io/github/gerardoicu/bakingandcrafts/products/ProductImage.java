package io.github.gerardoicu.bakingandcrafts.products;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Basic;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "product_images")
class ProductImage {

	@Id
	@GeneratedValue
	private UUID id;

	@OneToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "product_id", nullable = false)
	private Product product;

	@Basic(fetch = FetchType.LAZY)
	@Column(nullable = false)
	private byte[] content;

	@Column(nullable = false, length = 32, name = "content_type")
	private String contentType;

	@Column(length = 255, name = "original_filename")
	private String originalFilename;

	@Column(nullable = false, name = "size_bytes")
	private long sizeBytes;

	@Column(nullable = false, name = "created_at")
	private Instant createdAt;

	@Column(nullable = false, name = "updated_at")
	private Instant updatedAt;

	protected ProductImage() {
	}

	ProductImage(Product product, byte[] content, String contentType, String originalFilename, Instant now) {
		this.product = product;
		this.content = content.clone();
		this.contentType = contentType;
		this.originalFilename = cleanFilename(originalFilename);
		this.sizeBytes = content.length;
		this.createdAt = now;
		this.updatedAt = now;
	}

	void replace(byte[] newContent, String newContentType, String newOriginalFilename, Instant now) {
		this.content = newContent.clone();
		this.contentType = newContentType;
		this.originalFilename = cleanFilename(newOriginalFilename);
		this.sizeBytes = newContent.length;
		this.updatedAt = now;
	}

	UUID id() {
		return id;
	}

	Product product() {
		return product;
	}

	byte[] content() {
		return content.clone();
	}

	String contentType() {
		return contentType;
	}

	String originalFilename() {
		return originalFilename;
	}

	long sizeBytes() {
		return sizeBytes;
	}

	private String cleanFilename(String value) {
		if (value == null || value.isBlank()) {
			return null;
		}
		return value.trim();
	}
}
