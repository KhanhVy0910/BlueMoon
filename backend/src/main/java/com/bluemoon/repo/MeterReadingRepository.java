package com.bluemoon.repo;

import com.bluemoon.domain.MeterReading;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MeterReadingRepository extends JpaRepository<MeterReading, Long> {
    Optional<MeterReading> findByMeterIdAndBillingPeriodId(Long meterId, Long billingPeriodId);
    List<MeterReading> findByBillingPeriodIdOrderByMeterIdAsc(Long billingPeriodId);
    List<MeterReading> findByBillingPeriodIdAndStatus(Long billingPeriodId, String status);
    List<MeterReading> findByMeterIdOrderByReadingDateDesc(Long meterId);
    Optional<MeterReading> findTopByMeterIdOrderByReadingDateDesc(Long meterId);
    List<MeterReading> findAllByOrderByReadingDateDesc();
    long countByStatus(String status);
    long countByBillingPeriodIdAndStatus(Long billingPeriodId, String status);
}
