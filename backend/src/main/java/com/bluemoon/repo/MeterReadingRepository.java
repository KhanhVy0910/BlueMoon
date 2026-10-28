package com.bluemoon.repo;

import com.bluemoon.domain.MeterReading;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MeterReadingRepository extends JpaRepository<MeterReading, Long> {
    Optional<MeterReading> findByApartmentIdAndPeriodIdAndMeterType(Long apartmentId, Long periodId, String meterType);
    List<MeterReading> findByPeriodId(Long periodId);
    List<MeterReading> findByApartmentId(Long apartmentId);
}
