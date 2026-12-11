package com.bluemoon.domain;

import jakarta.persistence.*;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;

@Entity
@Table(name = "payment_allocations")
public class PaymentAllocation {
    @EmbeddedId
    public PaymentAllocationId id;

    @Column(nullable = false)
    public BigDecimal amount;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt = LocalDateTime.now();

    @Embeddable
    public static class PaymentAllocationId implements Serializable {
        @Column(name = "payment_id")
        public Long paymentId;
        @Column(name = "invoice_id")
        public Long invoiceId;

        public PaymentAllocationId() {
        }

        public PaymentAllocationId(Long paymentId, Long invoiceId) {
            this.paymentId = paymentId;
            this.invoiceId = invoiceId;
        }

        @Override
        public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof PaymentAllocationId that)) return false;
            return Objects.equals(paymentId, that.paymentId) && Objects.equals(invoiceId, that.invoiceId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(paymentId, invoiceId);
        }
    }
}
