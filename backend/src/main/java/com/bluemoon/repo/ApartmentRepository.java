package com.bluemoon.repo;

import com.bluemoon.domain.Apartment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ApartmentRepository extends JpaRepository<Apartment, Long> {
    Optional<Apartment> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Apartment> findByBuildingId(Long buildingId);
    List<Apartment> findByFloorId(Long floorId);
    long countByStatus(String status);
    long countByBuildingIdAndStatus(Long buildingId, String status);
}
