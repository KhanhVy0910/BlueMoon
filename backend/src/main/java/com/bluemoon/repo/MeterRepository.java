package com.bluemoon.repo;

import com.bluemoon.domain.Meter;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MeterRepository extends JpaRepository<Meter, Long> {
    Optional<Meter> findByMeterCode(String meterCode);
    List<Meter> findByApartmentId(Long apartmentId);
    List<Meter> findByApartmentIdAndStatus(Long apartmentId, String status);
    Optional<Meter> findFirstByApartmentIdAndMeterTypeAndStatus(Long apartmentId, String meterType, String status);
    List<Meter> findAllByOrderByMeterCodeAsc();
}
