package com.bluemoon.repo;

import com.bluemoon.domain.BillingPeriod;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BillingPeriodRepository extends JpaRepository<BillingPeriod, Long> {
    Optional<BillingPeriod> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
}
